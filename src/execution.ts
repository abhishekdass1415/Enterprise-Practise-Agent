import Database from 'better-sqlite3';
import type { ChildProcess } from 'node:child_process';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { nativeQualificationPermission, qualificationPolicy } from './policy.js';

export type JobFixture = { helper: string; helperSha256: string; executable: string; executableSha256: string;
  args: readonly string[]; timeoutMs: number };
export type JobObservation = { activity: string; status: 'drained' | 'uncertain'; primaryExit: number | null };
export type ScheduledFixture = { bundle: string; nonce: string; bridgeSha256: string; verifierSha256: string };
function pinnedFile(path: string, expected: string): string {
  if (!isAbsolute(path) || !/^[a-f0-9]{64}$/i.test(expected)) throw new Error('Pinned absolute executable required');
  const actual = realpathSync(path);
  if (!statSync(actual).isFile() || createHash('sha256').update(readFileSync(actual)).digest('hex') !== expected.toLowerCase()) throw new Error('Executable hash changed');
  return actual;
}
function quoteWindows(value: string): string {
  if (/[\0\r\n]/.test(value)) throw new Error('Invalid fixture argument');
  return '"' + value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/g, '$1$1') + '"';
}

export type WorkspaceIdentity = { key: string; root: string; commonDirectory: string };
function fileIdentity(path: string): string {
  const info = statSync(path, { bigint: true });
  if (!info.isDirectory() || info.ino === 0n) throw new Error('Stable local directory identity unavailable');
  return `${info.dev}:${info.ino}`;
}
export function workspaceIdentity(selected: string): WorkspaceIdentity {
  const root = realpathSync(selected);
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const top = realpathSync(git('rev-parse', '--show-toplevel'));
  if (fileIdentity(root) !== fileIdentity(top)) throw new Error('Select the repository root; nested paths are unsupported');
  let enclosing = false;
  try { execFileSync('git', ['-C', dirname(root), 'rev-parse', '--show-toplevel'], { stdio: 'ignore' }); enclosing = true; } catch { /* no enclosing repository */ }
  if (enclosing) throw new Error('Nested repositories are unsupported until overlapping ownership is modeled');
  const commonDirectory = realpathSync(resolve(root, git('rev-parse', '--git-common-dir')));
  // ponytail: serialize linked worktrees by shared Git metadata until independent safety is demonstrated.
  const key = createHash('sha256').update(fileIdentity(commonDirectory)).digest('hex');
  return { key, root, commonDirectory };
}

// Cooperative ownership only. This does not contain tool processes or defeat a malicious peer.
// Every cooperating process must use the same enterprise-approved local registry path.
export class WorkspaceRegistry {
  private readonly db: Database.Database;
  private readonly processInstance = randomUUID();
  private readonly recoveryInspections = new Map<string, { identity: WorkspaceIdentity; fingerprint: string; session: string; task: string }>();
  constructor(path: string) {
    this.db = new Database(path);
    this.db.pragma('foreign_keys = ON'); this.db.pragma('synchronous = FULL');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS owners(workspace TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, session TEXT NOT NULL, task TEXT NOT NULL, pid INTEGER NOT NULL, instance TEXT NOT NULL, identity TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS activity(id TEXT PRIMARY KEY, token TEXT REFERENCES owners(token), state TEXT NOT NULL CHECK(state IN ('pending','exited')), body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS ownership_history(token TEXT PRIMARY KEY, body TEXT NOT NULL);
    `);
  }
  acquire(repository: string, session: string, task: string): WorkspaceLease {
    if (!session || !task) throw new Error('Session and task identity required');
    const identity = workspaceIdentity(repository); const token = randomUUID();
    try {
      this.db.prepare('INSERT INTO owners VALUES (?,?,?,?,?,?,?)').run(identity.key, token, session, task, process.pid, this.processInstance, JSON.stringify(identity));
    } catch { throw new Error('Workspace writer is busy or uncertain; no timed takeover'); }
    return new WorkspaceLease(this, identity, token, session, task);
  }
  private recoveryState(identity: WorkspaceIdentity): { fingerprint: string; owner: Record<string, any>; activity: Record<string, any>[] } {
    if (workspaceIdentity(identity.root).key !== identity.key) throw new Error('Workspace changed during recovery');
    const owner = this.db.prepare('SELECT * FROM owners WHERE workspace=?').get(identity.key) as Record<string, any> | undefined;
    if (!owner || !Number.isSafeInteger(owner['pid']) || owner['pid'] < 1) throw new Error('Recoverable owner identity unavailable');
    if (process.platform !== 'win32' || !process.env['SystemRoot']) throw new Error('Native Windows recovery inspection required');
    // An absent PID can establish death; a live/reused PID or any inspection error blocks recovery.
    const absent = execFileSync(join(process.env['SystemRoot'], 'System32/WindowsPowerShell/v1.0/powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; try { $p=[System.Diagnostics.Process]::GetProcessById(${owner['pid']}); throw 'Owner process is present or PID reused' } catch { if ($_.Exception.InnerException -isnot [System.ArgumentException]) { throw }; 'absent' }`],
      { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    if (absent !== 'absent') throw new Error('Previous owner lifetime uncertain');
    const activity = this.db.prepare('SELECT * FROM activity WHERE token=? ORDER BY id').all(owner['token']) as Record<string, any>[];
    for (const row of activity) {
      const body = JSON.parse(String(row['body'])) as Record<string, unknown>;
      if (row['state'] !== 'exited' && !(row['state'] === 'pending' && body['stage'] === 'job-uncertain' && body['drainObserved'] === true)) {
        throw new Error('Unresolved effects or process tree; cannot recover ownership');
      }
    }
    return { owner, activity, fingerprint: createHash('sha256').update(JSON.stringify({ owner, activity })).digest('hex') };
  }
  inspectRecovery(repository: string): { inspectionId: string; session: string; task: string } {
    const identity = workspaceIdentity(repository), state = this.recoveryState(identity), inspectionId = randomUUID();
    this.recoveryInspections.set(inspectionId, { identity, fingerprint: state.fingerprint, session: String(state.owner['session']), task: String(state.owner['task']) });
    return { inspectionId, session: String(state.owner['session']), task: String(state.owner['task']) };
  }
  resumeRecovered(inspectionId: string, session: string, task: string): WorkspaceLease {
    const inspected = this.recoveryInspections.get(inspectionId); this.recoveryInspections.delete(inspectionId);
    if (!inspected || inspected.session !== session || inspected.task !== task) throw new Error('Fresh matching recovery inspection required');
    const state = this.recoveryState(inspected.identity);
    if (state.fingerprint !== inspected.fingerprint) throw new Error('Recovery evidence changed; inspect again');
    const token = randomUUID();
    this.db.transaction(() => {
      const current = this.db.prepare('SELECT * FROM owners WHERE workspace=?').get(inspected.identity.key);
      const activity = this.db.prepare('SELECT * FROM activity WHERE token=? ORDER BY id').all(state.owner['token']);
      if (createHash('sha256').update(JSON.stringify({ owner: current, activity })).digest('hex') !== inspected.fingerprint) throw new Error('Concurrent recovery change');
      this.db.prepare('INSERT INTO ownership_history VALUES (?,?)').run(state.owner['token'], JSON.stringify({ owner: state.owner, activity: state.activity,
        recoveredAt: new Date().toISOString(), inspectionId, reconciledKnownDrains: state.activity.filter(row => row['state'] === 'pending').map(row => row['id']) }));
      this.db.prepare('DELETE FROM activity WHERE token=?').run(state.owner['token']);
      this.db.prepare('DELETE FROM owners WHERE token=?').run(state.owner['token']);
      this.db.prepare('INSERT INTO owners VALUES (?,?,?,?,?,?,?)').run(inspected.identity.key, token, session, task, process.pid, this.processInstance, JSON.stringify(inspected.identity));
    })();
    // Ownership only: no execution, task outcome, approval or verification is granted by recovery.
    return new WorkspaceLease(this, inspected.identity, token, session, task);
  }
  assertOwner(identity: WorkspaceIdentity, token: string): void {
    const row = this.db.prepare('SELECT pid,instance FROM owners WHERE workspace=? AND token=?').get(identity.key, token) as { pid: number; instance: string } | undefined;
    if (!row || row.pid !== process.pid || row.instance !== this.processInstance || workspaceIdentity(identity.root).key !== identity.key) throw new Error('Workspace ownership changed');
  }
  begin(identity: WorkspaceIdentity, token: string): string {
    this.assertOwner(identity, token); const id = randomUUID();
    this.db.prepare('INSERT INTO activity VALUES (?,?,?,?)').run(id, token, 'pending', JSON.stringify({ stage: 'intent', at: new Date().toISOString() }));
    return id;
  }
  observeFixtureChild(identity: WorkspaceIdentity, token: string, id: string, child: ChildProcess): Promise<void> {
    this.assertOwner(identity, token);
    const changed = this.db.prepare("UPDATE activity SET body=? WHERE id=? AND token=? AND state='pending' AND json_extract(body,'$.stage')='intent'")
      .run(JSON.stringify({ stage: 'child-observed', pid: child.pid ?? null, at: new Date().toISOString() }), id, token);
    if (changed.changes !== 1 || !child.pid) throw new Error('Child identity unavailable; ownership remains held');
    // Trusted leaf fixtures only. P3 must supervise real descendant trees; a general child's exit is insufficient.
    // Only this live ChildProcess exit observation resolves this fixture activity, never a PID lookup or timer.
    return new Promise((resolveExit, reject) => {
      const exit = (code: number | null, signal: NodeJS.Signals | null) => {
        try {
          this.assertOwner(identity, token);
          this.db.prepare("UPDATE activity SET state='exited',body=? WHERE id=? AND token=? AND state='pending'")
            .run(JSON.stringify({ stage: 'exit-observed', pid: child.pid, code, signal }), id, token);
          resolveExit();
        } catch { reject(new Error('Exit evidence could not be persisted; ownership remains held')); }
      };
      if (child.exitCode !== null || child.signalCode !== null) exit(child.exitCode, child.signalCode);
      else child.once('exit', exit);
    });
  }
  // Qualification-only integration. JobHost controls lifetime, not filesystem/network permission.
  // No product task/UI caller may use this as an alternative to the unqualified AgentUser broker.
  async runJobFixture(identity: WorkspaceIdentity, token: string, fixture: JobFixture, signal: AbortSignal): Promise<JobObservation> {
    this.assertOwner(identity, token);
    if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('Native x64 Windows qualification required');
    if (signal.aborted) throw new Error('Cancelled before launch');
    if (!Number.isSafeInteger(fixture.timeoutMs) || fixture.timeoutMs < 1 || fixture.timeoutMs > 60000) throw new Error('Invalid fixture command timeout');
    const pending = this.db.prepare("SELECT count(*) AS n FROM activity WHERE token=? AND state='pending'").get(token) as { n: number };
    if (pending.n) throw new Error('Prior execution uncertain; reconcile before another launch');
    const helper = pinnedFile(fixture.helper, fixture.helperSha256), executable = pinnedFile(fixture.executable, fixture.executableSha256);
    const args = fixture.args.map(quoteWindows).join(' ');
    const systemRoot = process.env['SystemRoot']; if (!systemRoot) throw new Error('Windows runtime unavailable');
    const creation = execFileSync(join(systemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${process.pid}).StartTime.ToFileTimeUtc().ToString()`],
      { encoding: 'utf8', windowsHide: true }).trim();
    if (!/^\d+$/.test(creation)) throw new Error('Coordinator identity unavailable');
    this.assertOwner(identity, token);
    if (signal.aborted) throw new Error('Cancelled before launch');
    const activity = this.begin(identity, token);
    // Persist attributable intent before any target process exists. Never store fixture argv or environment as evidence.
    const persist = (state: 'pending' | 'exited', body: object) => {
      this.assertOwner(identity, token);
      const changed = this.db.prepare("UPDATE activity SET state=?,body=? WHERE id=? AND token=? AND state='pending'")
        .run(state, JSON.stringify(body), activity, token);
      if (changed.changes !== 1) throw new Error('Execution evidence changed; ownership remains held');
    };
    persist('pending', { stage: 'job-intent', helperSha256: fixture.helperSha256, executableSha256: fixture.executableSha256,
      at: new Date().toISOString() });
    return new Promise((resolveObservation, reject) => {
      let output = '', oversized = false, launchError = false;
      const child = spawn(helper, [executable, args, identity.root, String(fixture.timeoutMs), String(process.pid), creation],
        { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: { SystemRoot: systemRoot, WINDIR: systemRoot, TEMP: identity.root, TMP: identity.root } });
      // Only the trusted helper reads this pipe; the target inherits no handles.
      const cancel = () => { if (!child.stdin.destroyed) child.stdin.end('cancel\n'); else child.kill('SIGKILL'); };
      child.stdin.on('error', () => { launchError = true; child.kill('SIGKILL'); });
      signal.addEventListener('abort', cancel, { once: true }); if (signal.aborted) cancel();
      child.stdout.on('data', (bytes: Buffer) => {
        if (output.length + bytes.length > 65536) { oversized = true; cancel(); } else output += bytes.toString('utf8');
      });
      child.stderr.resume(); // Helper emits no workload output; do not surface unsanitized errors.
      child.once('error', () => { launchError = true; });
      child.once('close', (code, terminated) => {
        signal.removeEventListener('abort', cancel);
        let drained = false, drainObserved = false; let primaryExit: number | null = null;
        try {
          const events: unknown[] = output.trim().split(/\r?\n/).map(line => JSON.parse(line));
          const start = events[0] as Record<string, unknown>, end = events[1] as Record<string, unknown>;
          drainObserved = events.length === 2 && start?.['event'] === 'started' && Number.isSafeInteger(start['pid']) && Number(start['pid']) > 0
            && end?.['event'] === 'drained' && end['activeProcesses'] === 0 && Number.isSafeInteger(end['primaryExit'])
            && code === end['primaryExit'] && !terminated && !launchError && !oversized;
          drained = drainObserved && !signal.aborted;
          if (drainObserved) primaryExit = Number(end['primaryExit']);
        } catch { /* Missing, partial or malformed receipt cannot release ownership. */ }
        try {
          persist(drained ? 'exited' : 'pending', { stage: drained ? 'job-drain-observed' : 'job-uncertain',
            helperPid: child.pid ?? null, code, signal: terminated, drainObserved, primaryExit, at: new Date().toISOString() });
          resolveObservation({ activity, status: drained ? 'drained' : 'uncertain', primaryExit: drained ? primaryExit : null });
        } catch (error) { reject(error); }
      });
    });
  }
  // Explicit reconciliation of this controller's persisted, already validated live drain observation.
  // No caller-provided boolean, worker prose or PID lookup can resolve an unknown job.
  reconcileStoppedJob(identity: WorkspaceIdentity, token: string, activity: string): void {
    this.assertOwner(identity, token);
    const result = this.db.prepare("UPDATE activity SET state='exited',body=json_set(body,'$.stage','job-drain-reconciled','$.reconciledAt',?) WHERE id=? AND token=? AND state='pending' AND json_extract(body,'$.stage')='job-uncertain' AND json_extract(body,'$.drainObserved')=1")
      .run(new Date().toISOString(), activity, token);
    if (result.changes !== 1) throw new Error('No attributable job drain to reconcile; ownership remains held');
  }
  // One pre-provisioned, immutable qualification suite; not a production command dispatcher.
  async runScheduledFixture(identity: WorkspaceIdentity, token: string, fixture: ScheduledFixture, signal: AbortSignal): Promise<JobObservation> {
    this.assertOwner(identity, token);
    if (!/^[a-f0-9]{32}$/.test(fixture.nonce) || fixture.bundle !== `C:\\ProgramData\\EnterpriseAgentP3-${fixture.nonce}`) throw new Error('Invalid protected fixture binding');
    if (workspaceIdentity(join(fixture.bundle, 'workspace')).key !== identity.key) throw new Error('Fixture belongs to another workspace');
    const bridge = pinnedFile(join(fixture.bundle, 'authority/scheduled-fixture-bridge.ps1'), fixture.bridgeSha256);
    pinnedFile(join(fixture.bundle, 'authority/verify-agentuser-trial.ps1'), fixture.verifierSha256);
    const policyPath = join(fixture.bundle, 'authority/qualification-policy.json');
    const policyFingerprint = qualificationPolicy(policyPath, fixture.nonce);
    const manifest = JSON.parse(readFileSync(join(fixture.bundle, 'manifest.json'), 'utf8')) as Record<string, unknown>;
    const owner=this.db.prepare('SELECT session,task FROM owners WHERE workspace=? AND token=?').get(identity.key,token) as {session:string;task:string};
    const binding={nonce:fixture.nonce,workspaceKey:identity.key,workspaceRoot:identity.root,session:owner.session,task:owner.task,
      manifestSha256:createHash('sha256').update(readFileSync(join(fixture.bundle,'manifest.json'))).digest('hex'),
      bridgeSha256:fixture.bridgeSha256,verifierSha256:fixture.verifierSha256,workerSid:String(manifest['workerSid']),
      executorSha256:createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex'),
      policyModuleSha256:createHash('sha256').update(readFileSync(new URL('./policy.js',import.meta.url))).digest('hex'),
      ownerSid:String(manifest['ownerSid']),repository:String(manifest['repository'])};
    const authority=join(fixture.bundle,'authority');
    const permissionFingerprint=nativeQualificationPermission(authority,binding);
    const controlDirectory = join(fixture.bundle, 'control');
    if (manifest['applicationDispatch'] !== true || lstatSync(controlDirectory).isSymbolicLink()) throw new Error('Controller-loss protection is not provisioned');
    const systemRoot = process.env['SystemRoot']; if (process.platform !== 'win32' || !systemRoot) throw new Error('Native Windows required');
    const invoke = (operation: string): Record<string, unknown> => {
      if (operation !== 'stop' && (qualificationPolicy(policyPath, fixture.nonce) !== policyFingerprint
        || nativeQualificationPermission(authority,binding)!==permissionFingerprint)) throw new Error('Native permission changed; new review required');
      // Every bridge operation has the same fixed task/bundle target; no command text or credentials.
      const raw = execFileSync(join(systemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
        ['-NoProfile', '-NonInteractive', '-File', bridge, '-Operation', operation],
        { encoding: 'utf8', windowsHide: true, timeout: 10000, maxBuffer: 65536, stdio: ['ignore', 'pipe', 'pipe'] });
      const result = JSON.parse(raw.replace(/^\uFEFF/, '')) as Record<string, unknown>;
      if (result['nonce'] !== fixture.nonce) throw new Error('Unattributable bridge result');
      return result;
    };
    const initial = invoke('inspect');
    if (signal.aborted || initial['running'] !== 0 || initial['enabled'] !== true) throw new Error('Fixture unavailable or cancelled before launch');
    const pending = this.db.prepare("SELECT count(*) AS n FROM activity WHERE token=? AND state='pending'").get(token) as { n: number };
    if (pending.n) throw new Error('Prior execution uncertain; no scheduled replay');
    const activity = this.begin(identity, token);
    const persist = (state: 'pending' | 'exited', stage: string) => {
      this.assertOwner(identity, token);
      const changed = this.db.prepare("UPDATE activity SET state=?,body=? WHERE id=? AND token=? AND state='pending'")
        .run(state, JSON.stringify({ stage, nonce: fixture.nonce, bridgeSha256: fixture.bridgeSha256, permissionFingerprint, at: new Date().toISOString() }), activity, token);
      if (changed.changes !== 1) throw new Error('Scheduled activity changed; ownership remains held');
    };
    persist('pending', 'scheduled-intent');
    const epoch = randomUUID(); let sequence = 0, revoked = false, heartbeat: NodeJS.Timeout | undefined;
    const renew = (active: boolean) => {
      const temporary = join(controlDirectory, 'lease.next');
      writeFileSync(temporary, JSON.stringify({ nonce: fixture.nonce, epoch, sequence: sequence++, active, expiresAt: Date.now() + 5000 }));
      renameSync(temporary, join(controlDirectory, 'lease.json'));
    };
    try {
      renew(true);
      heartbeat = setInterval(() => {
        try {
          if (signal.aborted || qualificationPolicy(policyPath, fixture.nonce) !== policyFingerprint) throw new Error('Control revoked');
          if(nativeQualificationPermission(authority,binding)!==permissionFingerprint)throw new Error('Approval scope changed');
          this.assertOwner(identity, token); renew(true);
        } catch { revoked = true; try { renew(false); } catch { /* Worker rejects stale control if publication fails. */ } }
      }, 500);
      if (signal.aborted) { persist('pending', 'scheduled-cancelled-before-dispatch'); return { activity, status: 'uncertain', primaryExit: null }; }
      const start = invoke('start'); if (start['status'] !== 'started') throw new Error('No attributed start');
      const deadline = Date.now() + 90000; let status: Record<string, unknown>;
      do {
        await delay(250);
        if (signal.aborted || revoked) { invoke('stop'); throw new Error('Stop requested; effects require inspection'); }
        this.assertOwner(identity, token); status = invoke('status');
        if (status['running'] === 0) break;
      } while (Date.now() < deadline);
      if (status['running'] !== 0 || status['lastResult'] !== 0) throw new Error('Worker result missing or failed');
      const verified = invoke('verify');
      const checks = verified['checks'];
      if (verified['status'] !== 'owner-verified-local-trial-pass' || !checks || typeof checks !== 'object'
        || Object.values(checks).some(value => value !== true)) throw new Error('Protected owner verification did not pass');
      if (invoke('cleanup')['status'] !== 'removed') throw new Error('Task cleanup not established');
      persist('exited', 'scheduled-owner-verified');
      return { activity, status: 'drained', primaryExit: 0 };
    } catch {
      try { invoke('stop'); } catch { /* A stop request is not proof of completed effects. */ }
      persist('pending', 'scheduled-uncertain');
      return { activity, status: 'uncertain', primaryExit: null };
    } finally {
      if (heartbeat) clearInterval(heartbeat);
      try { renew(false); } catch { /* No subsequent execution may rely on an old lease. */ }
    }
  }
  completeRepositoryActivity(identity: WorkspaceIdentity, token: string, activity: string, bundle: string, sequence: number): void {
    this.assertOwner(identity, token);
    if (!/^C:\\ProgramData\\EnterpriseAgentP[567]-[a-f0-9]{32}$/.test(bundle) || !Number.isSafeInteger(sequence) || sequence < 0
      || workspaceIdentity(join(bundle, 'workspace')).key !== identity.key) throw new Error('Invalid protected repository run');
    const json = (path: string): any => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
    const digest = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex');
    const manifest = json(join(bundle, 'manifest.json')), receipt = json(join(bundle, 'authority/receipt.json')),
      approval = json(join(bundle, 'authority/approval.json')), stopped = json(join(bundle, 'reports/stopped.json'));
    const phase = bundle.startsWith('C:\\ProgramData\\EnterpriseAgentP7-') ? 'P7' : bundle.startsWith('C:\\ProgramData\\EnterpriseAgentP6-') ? 'P6' : 'P5';
    const purpose = phase === 'P7' ? 'p7-public-dataset-task' : phase === 'P6' ? 'p6-disposable-languages' : 'p5-disposable-python';
    if (receipt.bundle !== bundle || manifest.purpose !== purpose || bundle !== `C:\\ProgramData\\EnterpriseAgent${phase}-${manifest.nonce}` || receipt.nonce !== manifest.nonce
      || receipt.manifestSha256 !== digest(join(bundle, 'manifest.json')) || approval.manifestSha256 !== receipt.manifestSha256
      || approval.planSha256 !== manifest.planSha256 || approval.source !== 'interactive-administrator' || approval.approverSid !== receipt.ownerSid
      || manifest.planSha256 !== digest(join(bundle, 'authority/plan.json')) || stopped.nonce !== manifest.nonce
      || stopped.workerSid !== manifest.workerSid || stopped.sequence !== sequence) throw new Error('Repository stop/approval evidence differs');
    for (const [name, hash] of Object.entries(manifest.files)) if (digest(join(bundle, name)) !== hash) throw new Error('Repository worker implementation changed');
    if (!/^S-1-5-[0-9-]+$/.test(manifest.workerSid) || manifest.node !== 'C:\\Program Files\\nodejs\\node.exe') throw new Error('Unexpected worker definition');
    const requests = readdirSync(join(bundle, 'requests')).filter(name => /^[a-f0-9]{32}\.json$/.test(name));
    if (requests.length !== sequence) throw new Error('Repository actions remain unresolved');
    const seen = new Set<number>();
    for (const name of requests) {
      const request = json(join(bundle, 'requests', name)), report = json(join(bundle, 'reports', name));
      if (request.nonce !== manifest.nonce || request.planSha256 !== manifest.planSha256 || request.id + '.json' !== name
        || report.id !== request.id || report.nonce !== manifest.nonce || report.sequence !== request.sequence
        || report.workerSid !== manifest.workerSid || report.drained !== true || !Number.isSafeInteger(request.sequence)
        || request.sequence < 1 || request.sequence > sequence || seen.has(request.sequence)) throw new Error('Unresolved or mismatched repository activity');
      seen.add(request.sequence);
    }
    const task = 'EnterpriseAgent' + phase + '-' + manifest.nonce;
    // Fixed, nonce-validated task only; never accept a caller's PID or "drained" boolean.
    const proof = execFileSync(join(process.env['SystemRoot']!, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; $s=New-Object -ComObject Schedule.Service; $s.Connect(); $f=$s.GetFolder('\\'); $t=$f.GetTask('${task}'); $d=$t.Definition; $principalSid=if($d.Principal.UserId -match '^S-1-5-[0-9-]+$'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value}; if($principalSid -ne '${manifest.workerSid}' -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Actions.Item(1).Path -ne 'C:\\Program Files\\nodejs\\node.exe' -or $d.Actions.Item(1).Arguments -ne '"${bundle}\\worker.mjs"' -or $d.Actions.Item(1).WorkingDirectory -ne '${bundle}'){throw 'Task identity changed'}; if($t.Enabled -or @($t.GetInstances(0)).Count -ne 0){throw 'Worker not stopped'}; $f.DeleteTask('${task}',0); 'removed-stopped-task'`],
      { encoding: 'utf8', windowsHide: true, timeout: 10000 }).trim();
    if (proof !== 'removed-stopped-task') throw new Error('Task cleanup uncertain');
    const changed = this.db.prepare("UPDATE activity SET state='exited',body=? WHERE id=? AND token=? AND state='pending'")
      .run(JSON.stringify({ stage: 'repository-worker-stopped', bundle, sequence, manifestSha256: receipt.manifestSha256, stoppedSha256: digest(join(bundle, 'reports/stopped.json')), at: new Date().toISOString() }), activity, token);
    if (changed.changes !== 1) throw new Error('Repository activity no longer current');
  }
  release(identity: WorkspaceIdentity, token: string): void {
    this.db.transaction(() => {
      this.assertOwner(identity, token);
      const pending = this.db.prepare("SELECT count(*) AS n FROM activity WHERE token=? AND state='pending'").get(token) as { n: number };
      if (pending.n) throw new Error('Effects or child lifetime uncertain; ownership remains held');
      this.db.prepare('INSERT INTO ownership_history VALUES (?,?)').run(token, JSON.stringify({
        owner: this.db.prepare('SELECT * FROM owners WHERE token=?').get(token),
        activity: this.db.prepare('SELECT * FROM activity WHERE token=?').all(token),
        releasedAt: new Date().toISOString()
      }));
      this.db.prepare('DELETE FROM activity WHERE token=?').run(token);
      this.db.prepare('DELETE FROM owners WHERE workspace=? AND token=?').run(identity.key, token);
    })();
  }
  close(): void { this.db.close(); } // Closing never releases uncertain ownership.
}

export class WorkspaceLease {
  constructor(private readonly registry: WorkspaceRegistry, readonly identity: WorkspaceIdentity, private readonly token: string,
    readonly sessionId: string, readonly taskId: string) {}
  assertCurrent(): void { this.registry.assertOwner(this.identity, this.token); }
  beginActivity(): string { return this.registry.begin(this.identity, this.token); }
  observeFixtureChild(activity: string, child: ChildProcess): Promise<void> { return this.registry.observeFixtureChild(this.identity, this.token, activity, child); }
  runJobFixture(fixture: JobFixture, signal: AbortSignal): Promise<JobObservation> { return this.registry.runJobFixture(this.identity, this.token, fixture, signal); }
  reconcileStoppedJob(activity: string): void { this.registry.reconcileStoppedJob(this.identity, this.token, activity); }
  runScheduledFixture(fixture: ScheduledFixture, signal: AbortSignal): Promise<JobObservation> { return this.registry.runScheduledFixture(this.identity, this.token, fixture, signal); }
  completeRepositoryActivity(activity: string, bundle: string, sequence: number): void { this.registry.completeRepositoryActivity(this.identity, this.token, activity, bundle, sequence); }
  release(): void { this.registry.release(this.identity, this.token); }
}
