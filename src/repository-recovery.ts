import Database from 'better-sqlite3';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { captureRepositoryBaseline } from './repository.js';
import { Sanitizer, writeReport } from './evidence.js';

const json = (path: string): any => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
const hash = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex');

// Inspection never replays an action or releases ownership. A caller cannot supply a "drained" flag.
export function inspectRepositoryInterruption(bundle: string): { status: string; bundle: string; nonce: string; baseline: string; taskSha256: string; reportSha256: string; observations: { id: string; disposition: string; sha256: string | null }[]; fixtureTransport: boolean } {
  if (!/^C:\\ProgramData\\EnterpriseAgentP5-[a-f0-9]{32}$/.test(bundle)) throw new Error('Protected P5 bundle required');
  const m = json(join(bundle, 'manifest.json')), r = json(join(bundle, 'authority/receipt.json')), a = json(join(bundle, 'authority/approval.json'));
  if (r.bundle !== bundle || m.purpose !== 'p5-disposable-python' || m.nonce !== r.nonce || hash(join(bundle, 'manifest.json')) !== r.manifestSha256
    || hash(join(bundle, 'authority/plan.json')) !== m.planSha256 || a.source !== 'interactive-administrator' || a.approverSid !== m.ownerSid
    || a.nonce !== m.nonce || a.planSha256 !== m.planSha256 || a.manifestSha256 !== r.manifestSha256) throw new Error('Recovery setup approval differs');
  const policy = json(join(bundle, 'authority/policy.json'));
  if (policy.allow !== true || policy.nonce !== m.nonce || hash(join(bundle, 'authority/policy.json')) !== m.policySha256) throw new Error('Current enterprise policy denies recovery');
  for (const [file, expected] of Object.entries({ ...m.coordinator, ...m.runtimes })) if (hash(file) !== expected) throw new Error('Recovery implementation/runtime changed');
  for (const [file, expected] of Object.entries(m.files)) if (hash(join(bundle, file)) !== expected) throw new Error('Recovery worker changed');
  for (const [file, expected] of Object.entries(m.gitMetadata)) if (hash(join(bundle, 'workspace/.git', file)) !== expected) throw new Error('Recovery Git state changed');
  const dbPath = join(bundle, 'authority/task.sqlite');
  const db = new Database(dbPath, { readonly: true, fileMustExist: true });
  let reportHash = '', baseline = ''; const observations: { id: string; disposition: string; sha256: string | null }[] = [];
  try {
    const state = JSON.parse((db.prepare('SELECT state FROM task').get() as { state: string }).state);
    if (!['cancelled', 'paused'].includes(state.phase)) throw new Error('Only an interrupted task can be inspected for recovery');
    const evidence = db.prepare('SELECT path,sha256 FROM evidence WHERE path=?').get(state.report) as { path: string; sha256: string } | undefined;
    if (!evidence || hash(evidence.path) !== evidence.sha256 || !evidence.path.startsWith(join(bundle, 'authority/artifacts') + '\\')) throw new Error('Final interruption evidence missing or changed');
    const report = json(evidence.path); reportHash = evidence.sha256;
    if (report.workerCleanup !== true || report.outcome !== state.outcome) throw new Error('Worker cleanup remains uncertain');
    const expected = report.lastKnownBaseline;
    const current = captureRepositoryBaseline(join(bundle, 'workspace'), expected.files.map((f: any) => f.path), expected.preexistingChanges);
    if (current.fingerprint !== expected.fingerprint) throw new Error('Late or unknown repository effects require direction; do not replay');
    baseline = current.fingerprint;
    for (const row of db.prepare('SELECT id,intent,result FROM actions ORDER BY rowid').all() as { id: string; intent: string; result: string | null }[]) {
      const intent = JSON.parse(row.intent), saved = row.result ? JSON.parse(row.result) : null;
      const requestPath = join(bundle, 'requests', row.id + '.json');
      if (!existsSync(requestPath)) {
        if (saved?.disposition !== 'not-dispatched') throw new Error('Launch intent remains uncertain');
        observations.push({ id: row.id, disposition: 'not-dispatched', sha256: null }); continue;
      }
      const request = json(requestPath), file = join(bundle, 'reports', row.id + '.json'), observed = json(file);
      if (request.nonce !== m.nonce || request.planSha256 !== m.planSha256 || request.id !== row.id || request.sequence !== intent.sequence
        || JSON.stringify(request.action) !== JSON.stringify(intent.action) || observed.nonce !== m.nonce || observed.id !== row.id
        || observed.sequence !== request.sequence || observed.workerSid !== m.workerSid || observed.drained !== true) throw new Error('Native outcome remains uncertain');
      observations.push({ id: row.id, disposition: saved ? 'recorded-result' : 'late-result-observed-no-replay', sha256: hash(file) });
    }
  } finally { db.close(); }
  const ownership = new Database(join(bundle, 'authority/ownership.sqlite'), { readonly: true, fileMustExist: true });
  try {
    for (const table of ['owners', 'activity']) if ((ownership.prepare('SELECT count(*) n FROM ' + table).get() as { n: number }).n !== 0) throw new Error('Unresolved ownership prevents recovery');
    if ((ownership.prepare('SELECT count(*) n FROM ownership_history').get() as { n: number }).n !== 1) throw new Error('Cleanup provenance missing');
  } finally { ownership.close(); }
  if (!/^[a-f0-9]{32}$/.test(m.nonce) || !/^S-1-5-[0-9-]+$/.test(m.ownerSid)) throw new Error('Recovery identity invalid');
  const ps = `$ErrorActionPreference='Stop';$i=[Security.Principal.WindowsIdentity]::GetCurrent();if($i.User.Value -ne '${m.ownerSid}' -or ([Security.Principal.WindowsPrincipal]::new($i)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Original non-elevated owner required'};$s=New-Object -ComObject Schedule.Service;$s.Connect();try{$null=$s.GetFolder('\\').GetTask('EnterpriseAgentP5-${m.nonce}');throw 'Task still exists'}catch{if($_.Exception.HResult -eq -2147024894 -or $_.Exception.InnerException.HResult -eq -2147024894){'recovery-task-absent'}else{throw}}`;
  if (execFileSync(join(process.env['SystemRoot']!, 'System32/WindowsPowerShell/v1.0/powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true, timeout: 10000 }).trim() !== 'recovery-task-absent') throw new Error('Task lifetime uncertain');
  return { status: 'interruption-inspected-no-replay', bundle, nonce: m.nonce, baseline, taskSha256: hash(dbPath), reportSha256: reportHash, observations, fixtureTransport: m.fixtureTransport === true };
}

export function requestRepositoryResume(bundle: string): { path: string; sha256: string } {
  // Reinspect on every explicit request; never accept a saved inspection as current authority.
  const inspection = inspectRepositoryInterruption(bundle);
  return writeReport(join(bundle, 'authority/recovery'), { source: 'explicit-owner-resume-request', observedAt: new Date().toISOString(), inspection,
    disposition: 'fresh-protected-runner-and-plan-approval-required', approvalReused: false, actionsReplayed: 0 }, new Sanitizer([]));
}
