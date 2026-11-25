import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, fork, spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import Database from 'better-sqlite3';
import { WorkspaceRegistry, type JobFixture } from '../../src/execution.js';

const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const helper = resolve('tools/execution-helper/mxc-v1.0.1/job-host.exe');
function fixture(args: string[], timeoutMs = 5000): JobFixture {
  return { helper, helperSha256: hash(helper), executable: process.execPath, executableSha256: hash(process.execPath), args, timeoutMs };
}
function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'epa-job-ownership-')), root = join(directory, 'repo'); mkdirSync(root);
  execFileSync('git', ['init', '--quiet', root]);
  const path = join(directory, 'owners.sqlite'), registry = new WorkspaceRegistry(path), competitor = new WorkspaceRegistry(path);
  return { root, path, registry, competitor, lease: registry.acquire(root, 'session', 'task') };
}
test('application observes actual job drain before releasing workspace; quoting preserves argv', async () => {
  const { root, registry, competitor, lease } = setup();
  try {
    const expected = ['a"b', 'C:\\space dir\\'];
    const run = lease.runJobFixture(fixture(['-e', "require('node:fs').writeFileSync('argv.json',JSON.stringify(process.argv.slice(1)));process.exit(7)", ...expected]), new AbortController().signal);
    assert.throws(() => lease.release(), /uncertain/);
    assert.throws(() => competitor.acquire(root, 'other', 'other'), /busy/);
    const observation = await run;
    assert.equal(observation.status, 'drained'); assert.equal(observation.primaryExit, 7);
    assert.deepEqual(JSON.parse(readFileSync(join(root, 'argv.json'), 'utf8')), expected);
    lease.release(); const next = competitor.acquire(root, 'next', 'next'); next.release();
  } finally { registry.close(); competitor.close(); }
});
test('application cancellation preserves uncertain intent and blocks release and another launch', async () => {
  const { root, path, registry, competitor, lease } = setup(); const controller = new AbortController();
  try {
    const job = fixture(['-e', "require('node:fs').writeFileSync('started','yes');setInterval(()=>{},1000)"]);
    const run = lease.runJobFixture(job, controller.signal);
    for (let i = 0; i < 100 && !existsSync(join(root, 'started')); i++) await delay(25);
    assert.equal(existsSync(join(root, 'started')), true);
    const database = new Database(path, { readonly: true });
    try { assert.equal((database.prepare("SELECT count(*) AS n FROM activity WHERE state='pending'").get() as { n: number }).n, 1); }
    finally { database.close(); }
    controller.abort(); const observation = await run;
    assert.equal(observation.status, 'uncertain'); assert.equal(observation.primaryExit, null);
    assert.throws(() => lease.release(), /uncertain/);
    assert.throws(() => competitor.acquire(root, 'other', 'other'), /busy/);
    await assert.rejects(lease.runJobFixture(job, new AbortController().signal), /reconcile/);
    const leaf = spawn(process.execPath, ['-e', 'process.exit(0)'], { stdio: 'ignore', windowsHide: true });
    const leafClosed = new Promise<void>(resolveExit => leaf.once('close', () => resolveExit()));
    assert.throws(() => lease.observeFixtureChild(observation.activity, leaf), /ownership remains held/);
    await leafClosed;
    lease.reconcileStoppedJob(observation.activity);
    assert.throws(() => lease.reconcileStoppedJob(observation.activity), /No attributable/);
    lease.release(); const next = competitor.acquire(root, 'next', 'next'); next.release();
  } finally { controller.abort(); registry.close(); competitor.close(); }
});
test('unobserved intent cannot be reconciled using an activity id or unrelated leaf result', () => {
  const { registry, competitor, lease } = setup();
  try {
    const activity = lease.beginActivity();
    assert.throws(() => lease.reconcileStoppedJob(activity), /No attributable/);
    assert.throws(() => lease.reconcileStoppedJob('fabricated'), /No attributable/);
    assert.throws(() => lease.release(), /uncertain/);
  } finally { registry.close(); competitor.close(); }
});
test('scheduled fixture binding rejects invalid targets before intent or task invocation', async () => {
  const { registry, competitor, lease } = setup();
  try {
    await assert.rejects(lease.runScheduledFixture({ bundle: 'C:\\unapproved', nonce: '0'.repeat(32),
      bridgeSha256: '0'.repeat(64), verifierSha256: '0'.repeat(64) }, new AbortController().signal), /Invalid protected fixture binding/);
    lease.release();
  } finally { registry.close(); competitor.close(); }
});
test('required helper tampering blocks launch; observed command timeout remains a failed check with known drain', async () => {
  const { registry, competitor, lease } = setup();
  try {
    const job = fixture(['-e', 'setInterval(()=>{},1000)'], 100);
    await assert.rejects(lease.runJobFixture({ ...job, helperSha256: '0'.repeat(64) }, new AbortController().signal), /hash changed/);
    const observation = await lease.runJobFixture(job, new AbortController().signal);
    assert.equal(observation.status, 'drained'); assert.equal(observation.primaryExit, 124);
    lease.release();
  } finally { registry.close(); competitor.close(); }
});
test('explicit new-controller recovery requires dead owner and fresh matching inspection; preserves history', async () => {
  const { root, path, registry, competitor, lease } = setup(); lease.release();
  const child = fork(fileURLToPath(new URL('./job-recovery-worker.js', import.meta.url)), [dirname(path), root, 'known-drain'], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
  const ready = once(child, 'message'); const closed = once(child, 'close');
  try {
    await ready;
    assert.throws(() => registry.inspectRecovery(root), /Owner process|Command failed/);
    child.kill('SIGKILL'); await closed;
    assert.throws(() => registry.acquire(root, 'other', 'other'), /busy/);
    const first = registry.inspectRecovery(root);
    assert.throws(() => registry.resumeRecovered(first.inspectionId, first.session, 'different-task'), /matching recovery/);
    const stale = registry.inspectRecovery(root);
    const db = new Database(path);
    try { db.prepare("UPDATE owners SET instance=instance||'-changed'").run(); } finally { db.close(); }
    assert.throws(() => registry.resumeRecovered(stale.inspectionId, stale.session, stale.task), /evidence changed/);
    const current = registry.inspectRecovery(root);
    const resumed = registry.resumeRecovered(current.inspectionId, current.session, current.task);
    assert.throws(() => registry.resumeRecovered(current.inspectionId, current.session, current.task), /matching recovery/);
    resumed.assertCurrent(); resumed.release();
    const next = competitor.acquire(root, 'new', 'new'); next.release();
    const history = new Database(path, { readonly: true });
    try {
      const records = history.prepare('SELECT body FROM ownership_history').all() as { body: string }[];
      assert.equal(records.map(row => JSON.parse(row.body) as { reconciledKnownDrains?: string[] }).filter(row => row.reconciledKnownDrains?.length === 1).length, 1);
    } finally { history.close(); }
  } finally { if (child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await closed; } registry.close(); competitor.close(); }
});
test('controller death with unknown effects never permits explicit recovery', async () => {
  const { root, path, registry, competitor, lease } = setup(); lease.release();
  const child = fork(fileURLToPath(new URL('./job-recovery-worker.js', import.meta.url)), [dirname(path), root, 'unknown'], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
  const ready = once(child, 'message'), closed = once(child, 'close');
  try {
    await ready; child.kill('SIGKILL'); await closed;
    assert.throws(() => registry.inspectRecovery(root), /Unresolved effects/);
    assert.throws(() => registry.acquire(root, 'other', 'other'), /busy/);
  } finally { if (child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await closed; } registry.close(); competitor.close(); }
});
