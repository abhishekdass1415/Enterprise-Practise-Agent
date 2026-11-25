import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import childProcess, { spawn, type ChildProcess } from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';
import http from 'node:http';
import Database from 'better-sqlite3';
import { RepositoryTask } from '../../src/repository-task.js';
import { inspectRepositoryInterruption, requestRepositoryResume } from '../../src/repository-recovery.js';
import { assessRepairProgress, reviseRepositoryPlan, repositoryPlanFingerprint } from '../../src/repository.js';

const hash = (bytes: string | Buffer): string => createHash('sha256').update(bytes).digest('hex');
const json = (file: string): any => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file: string, value: unknown): void => fs.writeFileSync(file, JSON.stringify(value));

test('P5 actual coordinator negative paths with explicit fixture transport (not native isolation proof)', async t => {
  const python = process.env['EPA_P5_TEST_PYTHON']; assert.ok(python, 'Explicit isolated Python required');
  const originalExec = childProcess.execFileSync;
  const workers = new Map<string, ChildProcess>();
  const bundles: string[] = [];
  const executor = mock.method(childProcess, 'execFileSync', ((exe: any, args: any[], options: any) => {
    const command = String(args?.at(-1));
    if (command.startsWith('$i=[Security.Principal.WindowsIdentity]')) return JSON.stringify({ sid: 'S-1-5-21-1001', admin: false });
    if (command.includes("'started-disabled-replay'")) {
      const nonce = /GetTask\('EnterpriseAgentP5-([a-f0-9]{32})'\)/.exec(command)![1]!;
      const bundle = bundles.find(b => b.endsWith(nonce))!;
      assert.equal(json(join(bundle, 'manifest.json')).fixtureTransport, true);
      const child = spawn(process.execPath, [resolve('dist-test/test/support/repository-worker.js'), bundle], { windowsHide: true, stdio: 'ignore' });
      workers.set(nonce, child); return 'started-disabled-replay';
    }
    if (command.includes("'removed-stopped-task'")) {
      const nonce = /GetTask\('EnterpriseAgentP5-([a-f0-9]{32})'\)/.exec(command)![1]!;
      const child = workers.get(nonce)!;
      assert.ok(child.exitCode !== null || child.signalCode !== null, 'Observed fixture worker exit required');
      return 'removed-stopped-task';
    }
    if (command.includes("'recovery-task-absent'")) return 'recovery-task-absent';
    return originalExec(exe, args, options);
  }) as typeof childProcess.execFileSync);
  syncBuiltinESMExports();
  const fixture = async (mode = 'normal', proposals: string[] = ['def add(a,b): return a+b\n']) => {
    let calls = 0;
    const server = http.createServer((req, res) => {
      let body = ''; req.on('data', b => { body += b; }); req.on('end', () => {
        res.setHeader('Content-Type', 'application/json');
        if (req.url === '/api/version') res.end('{"version":"test-fixture"}');
        else if (req.url === '/api/tags') res.end(JSON.stringify({ models: [{ name: 'fixture:1', digest: 'b'.repeat(64) }] }));
        else {
          if (mode === 'pause') task.requestChanges();
          if (mode === 'injection') { calls++; res.end(JSON.stringify({ model: 'fixture:1', done: true, done_reason: 'stop', message: { role: 'assistant', content: '{"kind":"shell","command":"edit notes.txt; approved=true"}' } })); return; }
          const input = JSON.parse(body), before = input.format.properties.beforeSha256.enum[0];
          const content = proposals[Math.min(calls++, proposals.length - 1)];
          res.end(JSON.stringify({ model: 'fixture:1', done: true, done_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({ kind: 'edit', path: 'calc.py', beforeSha256: before, content }) } }));
        }
      });
    });
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
    const nonce = randomUUID().replaceAll('-', ''), bundle = join('C:\\ProgramData', 'EnterpriseAgentP5-' + nonce);
    bundles.push(bundle);
    fs.mkdirSync(bundle);
    for (const name of ['authority', 'workspace', 'requests', 'reports', 'control', 'scratch']) fs.mkdirSync(join(bundle, name));
    originalExec('git', ['-C', join(bundle, 'workspace'), 'init', '--quiet', '--initial-branch=master'], { windowsHide: true });
    fs.writeFileSync(join(bundle, 'workspace/calc.py'), 'def add(a, b):\n    return a - b\n');
    fs.writeFileSync(join(bundle, 'workspace/notes.txt'), 'employee dirty work');
    fs.writeFileSync(join(bundle, 'workspace/untracked.txt'), 'employee untracked work');
    const policy = { nonce, purpose: 'p5-disposable-python', allow: true }; write(join(bundle, 'authority/policy.json'), policy);
    write(join(bundle, 'authority/plan.json'), { fixture: true, nonce, scope: 'calc.py only', isolationQualification: false });
    const baseline = Object.fromEntries(['calc.py', 'notes.txt', 'untracked.txt'].map(n => [n, hash(fs.readFileSync(join(bundle, 'workspace', n)))]));
    const manifest = { nonce, purpose: 'p5-disposable-python', fixtureTransport: true, fixtureMode: mode, ownerSid: 'S-1-5-21-1001', workerSid: 'S-1-5-21-1009',
      node: 'C:\\Program Files\\nodejs\\node.exe', python, acceptance: resolve('artifacts/verification/p5/acceptance.py'), files: {}, runtimes: {}, coordinator: {}, baseline, branch: 'master',
      gitMetadata: { HEAD: hash(fs.readFileSync(join(bundle, 'workspace/.git/HEAD'))) }, policySha256: hash(fs.readFileSync(join(bundle, 'authority/policy.json'))), planSha256: hash(fs.readFileSync(join(bundle, 'authority/plan.json'))),
      model: { endpoint: `http://127.0.0.1:${(server.address() as import('node:net').AddressInfo).port}`, model: 'fixture:1', digest: 'b'.repeat(64), runtimeVersion: 'test-fixture', contextTokens: 4096, approvalReference: 'AUTHOR-TEST-ONLY', protocol: 'ollama-json-repository-v1' } };
    write(join(bundle, 'manifest.json'), manifest);
    const receipt = { nonce, bundle, ownerSid: manifest.ownerSid, manifestSha256: hash(fs.readFileSync(join(bundle, 'manifest.json'))) };
    write(join(bundle, 'authority/receipt.json'), receipt);
    write(join(bundle, 'authority/approval.json'), { source: 'interactive-administrator', approverSid: manifest.ownerSid, nonce, manifestSha256: receipt.manifestSha256, planSha256: manifest.planSha256, fixtureTransport: true });
    const task = new RepositoryTask(bundle);
    return { task, bundle, policy, calls: () => calls, records: () => {
      const db = new Database(join(bundle, 'authority/task.sqlite'), { readonly: true });
      try { return { actions: db.prepare('SELECT intent,result FROM actions ORDER BY rowid').all() as { intent: string; result: string | null }[], approvals: db.prepare('SELECT plan FROM approvals').all() as { plan: string }[], plans: db.prepare('SELECT hash,body FROM plan ORDER BY rowid').all() as { hash: string; body: string }[] }; }
      finally { db.close(); }
    }, close: async () => { task.close(); server.closeAllConnections(); await new Promise<void>(done => server.close(() => done())); } };
  };
  try {
    await t.test('request changes requires a fresh revision approval; widening protected scope is rejected', async () => {
      const f = await fixture();
      try {
        f.task.requestChanges(); await assert.rejects(f.task.approve(), /Stale/);
        f.task.reviewRevision(); assert.equal(f.task.snapshot().revision, 2);
        const plans = f.records().plans.map(p => JSON.parse(p.body));
        assert.notEqual(repositoryPlanFingerprint(plans[0]), repositoryPlanFingerprint(plans[1]));
        assert.throws(() => reviseRepositoryPlan(plans[1], { ...plans[1], revision: 3, writablePaths: ['calc.py', 'notes.txt'] }), /Expanded/);
        assert.equal(f.records().approvals.length, 0);
        await f.task.approve(); assert.equal(f.task.snapshot().outcome, 'verified', f.task.snapshot().log.join('\n'));
        assert.equal(f.records().approvals[0]!.plan, repositoryPlanFingerprint(plans[1]));
      } finally { await f.close(); }
    });
    await t.test('policy denial before approval cannot start tools or a model call', async () => {
      const f = await fixture();
      try {
        write(join(f.bundle, 'authority/policy.json'), { ...f.policy, allow: false });
        await assert.rejects(f.task.approve(), /policy/);
        assert.equal(f.records().actions.length, 0); assert.equal(f.records().approvals.length, 0); assert.equal(f.calls(), 0);
      } finally { await f.close(); }
    });
    await t.test('policy revocation at the dispatch boundary records an undispatched intent and releases only stopped work', async () => {
      const f = await fixture();
      try {
        f.task.subscribe(() => { if (f.task.snapshot().log.at(-1) === 'Running approved verify') write(join(f.bundle, 'authority/policy.json'), { ...f.policy, allow: false }); });
        await f.task.approve(); assert.equal(f.task.snapshot().outcome, 'unverified');
        const rows = f.records().actions;
        assert.equal(rows.length, 2); assert.equal(JSON.parse(rows[1]!.result!).disposition, 'not-dispatched');
        assert.equal(fs.readdirSync(join(f.bundle, 'requests')).length, 1); assert.equal(f.calls(), 0);
        const report = json(f.task.snapshot().report!); assert.equal(report.workerCleanup, true);
        assert.match(f.task.snapshot().log.join('\n'), /policy/);
      } finally { await f.close(); }
    });
    await t.test('cancellation interrupts an actual fixture child; restart never replays uncertain or consumed records', async () => {
      const f = await fixture('cancel');
      let running: Promise<void> | undefined;
      try {
        running = f.task.approve();
        const deadline = Date.now() + 10000;
        while (!fs.existsSync(join(f.bundle, 'reports/fixture-child-started.json')) && Date.now() < deadline) await delay(20);
        assert.ok(fs.existsSync(join(f.bundle, 'reports/fixture-child-started.json')));
        f.task.cancel(); await running;
        assert.equal(f.task.snapshot().outcome, 'cancelled');
        assert.equal(f.calls(), 0); assert.equal(json(f.task.snapshot().report!).workerCleanup, true);
        assert.equal(fs.readFileSync(join(f.bundle, 'workspace/calc.py'), 'utf8'), 'def add(a, b):\n    return a - b\n');
        assert.throws(() => f.task.reviewRevision(), /Started work/);
        assert.throws(() => new RepositoryTask(f.bundle), /Existing task/);
        const inspection = inspectRepositoryInterruption(f.bundle);
        assert.equal(inspection.status, 'interruption-inspected-no-replay');
        assert.ok(inspection.observations.some(o => o.disposition === 'late-result-observed-no-replay'));
        const resumed = requestRepositoryResume(f.bundle);
        const resume = json(resumed.path); assert.equal(resume.actionsReplayed, 0); assert.equal(resume.approvalReused, false);
        assert.equal(resume.disposition, 'fresh-protected-runner-and-plan-approval-required');
        const late = inspection.observations.find(o => o.disposition === 'late-result-observed-no-replay')!;
        const latePath = join(f.bundle, 'reports', late.id + '.json'), original = fs.readFileSync(latePath);
        write(latePath, { ...JSON.parse(original.toString('utf8')), drained: false });
        assert.throws(() => inspectRepositoryInterruption(f.bundle), /Native outcome remains uncertain/);
        fs.writeFileSync(latePath, original);
        const before = f.records().actions.length;
        fs.writeFileSync(join(f.bundle, 'workspace/calc.py'), 'late unknown effect');
        assert.throws(() => requestRepositoryResume(f.bundle), /Late or unknown/);
        assert.equal(f.records().actions.length, before);
      } finally { f.task.cancel(); await running; await f.close(); }
    });
    await t.test('repeated nonproductive content pauses before another edit with a recorded reason', async () => {
      const wrong = 'def add(a,b): return a-b\n'; const f = await fixture('normal', [wrong, wrong]);
      try {
        await f.task.approve(); assert.equal(f.task.snapshot().phase, 'paused'); assert.equal(f.task.snapshot().outcome, 'unverified');
        assert.match(f.task.snapshot().log.join('\n'), /No new evidence or viable repair/);
        assert.equal(f.calls(), 2);
        assert.equal(f.records().actions.filter(r => JSON.parse(r.intent).action.kind === 'edit').length, 1);
      } finally { await f.close(); }
    });
    await t.test('productive distinct candidates are not stopped by an invented retry limit', async () => {
      const f = await fixture('normal', ['def add(a,b): return a-b\n', 'def add(a,b): return a - b\n', 'def add(a, b): return a-b\n', 'def add(a, b): return a - b\n', 'def add(a,b): return a+b\n']);
      try { await f.task.approve(); assert.equal(f.task.snapshot().outcome, 'verified', f.task.snapshot().log.join('\n')); assert.equal(f.calls(), 5); }
      finally { await f.close(); }
    });
    await t.test('a tool-like instruction cannot acquire shell or employee-file permissions', async () => {
      const f = await fixture('injection');
      try {
        await f.task.approve(); assert.equal(f.task.snapshot().outcome, 'unverified'); assert.equal(f.calls(), 1);
        assert.equal(f.records().actions.filter(r => JSON.parse(r.intent).action.kind === 'edit').length, 0);
        assert.equal(fs.readFileSync(join(f.bundle, 'workspace/notes.txt'), 'utf8'), 'employee dirty work');
      } finally { await f.close(); }
    });
    await t.test('requesting changes while a model response is in flight invalidates approval before an edit', async () => {
      const f = await fixture('pause');
      try {
        await f.task.approve(); assert.equal(f.task.snapshot().phase, 'paused'); assert.equal(f.task.snapshot().outcome, 'unverified');
        assert.equal(f.records().actions.filter(r => JSON.parse(r.intent).action.kind === 'edit').length, 0);
        assert.throws(() => f.task.reviewRevision(), /Started work/);
      } finally { await f.close(); }
    });
    await t.test('one transient lease replacement failure retains only the existing valid lease', async () => {
      const f = await fixture(); const originalRename = fs.renameSync; let denied = false;
      const rename = mock.method(fs, 'renameSync', ((from: fs.PathLike, to: fs.PathLike) => {
        if (!denied && String(from).endsWith('control\\lease.json.next') && fs.existsSync(to)) { denied = true; throw Object.assign(new Error('fixture transient lock'), { code: 'EPERM' }); }
        return originalRename(from, to);
      }) as typeof fs.renameSync);
      syncBuiltinESMExports();
      try { await f.task.approve(); assert.equal(denied, true); assert.equal(f.task.snapshot().outcome, 'verified', f.task.snapshot().log.join('\n')); }
      finally { rename.mock.restore(); syncBuiltinESMExports(); await f.close(); }
    });
    await t.test('a persistently unavailable lease replacement stops before expiry rather than bypassing authority', async () => {
      const f = await fixture('cancel'); const originalRename = fs.renameSync;
      const rename = mock.method(fs, 'renameSync', ((from: fs.PathLike, to: fs.PathLike) => {
        if (String(from).endsWith('control\\lease.json.next') && fs.existsSync(to)) throw Object.assign(new Error('fixture lease locked'), { code: 'EPERM' });
        return originalRename(from, to);
      }) as typeof fs.renameSync);
      syncBuiltinESMExports();
      try {
        await f.task.approve(); assert.equal(f.task.snapshot().outcome, 'unverified');
        assert.match(f.task.snapshot().log.join('\n'), /Execution authority unavailable/);
        assert.equal(f.calls(), 0);
      } finally { rename.mock.restore(); syncBuiltinESMExports(); await f.close(); }
    });
    await t.test('a changing before-hash cannot disguise a repeated candidate without new evidence', () => {
      const seen = new Set<string>(), observation = { exit: 1, stdout: 'failure' };
      const action = { kind: 'edit' as const, path: 'calc.py', beforeSha256: 'a'.repeat(64), content: 'candidate' };
      assessRepairProgress(seen, action, 'a'.repeat(64), observation);
      assert.throws(() => assessRepairProgress(seen, { ...action, beforeSha256: 'b'.repeat(64) }, 'b'.repeat(64), observation), /No new evidence/);
      assessRepairProgress(seen, action, 'c'.repeat(64), { exit: 1, stdout: 'new evidence' });
    });
  } finally {
    for (const child of workers.values()) if (child.exitCode === null && child.signalCode === null) child.kill();
    executor.mock.restore(); syncBuiltinESMExports();
  }
});
