import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WorkspaceRegistry, workspaceIdentity } from '../src/execution.js';
import { worker, stop } from './support/process.js';
import { Store } from '../src/store.js';
import { FixtureTask } from '../src/task.js';
import { Sanitizer } from '../src/evidence.js';
import { action, approve, passed } from './support/fixture.js';

function repository() {
  const directory = mkdtempSync(join(tmpdir(), 'agent-ownership-'));
  const root = join(directory, 'repo'); mkdirSync(root);
  execFileSync('git', ['init', '-b', 'main', root], { stdio: 'ignore' });
  return { directory, root, path: join(directory, 'owners.sqlite') };
}

test('two independent processes cannot acquire one workspace; owner death never permits timed stealing', async () => {
  const { root, directory, path } = repository();
  const owner = await worker('owner', directory, root);
  assert.equal(owner.message['acquired'], true);
  const competitor = await worker('owner', directory, root);
  assert.equal(competitor.message['acquired'], false); await stop(competitor.child);
  await stop(owner.child);
  const next = new WorkspaceRegistry(path);
  try { assert.throws(() => next.acquire(root, 'new-session', 'new-task'), /busy or uncertain/); }
  finally { next.close(); }
});

test('canonical aliases and case spellings collide; separate repositories remain independent', () => {
  const { root, directory, path } = repository();
  const alias = join(directory, 'alias'); symlinkSync(root, alias, 'junction');
  const registry = new WorkspaceRegistry(path);
  try {
    const lease = registry.acquire(root, 'session-a', 'task-a');
    assert.equal(workspaceIdentity(alias).key, lease.identity.key);
    assert.throws(() => registry.acquire(alias, 'session-b', 'task-b'), /busy/);
    if (process.platform === 'win32') {
      assert.equal(workspaceIdentity(root.toUpperCase()).key, lease.identity.key);
      assert.throws(() => registry.acquire(root.toUpperCase(), 'session-c', 'task-c'), /busy/);
    }
    const other = join(directory, 'other'); mkdirSync(other); execFileSync('git', ['init', other], { stdio: 'ignore' });
    const independent = registry.acquire(other, 'session-d', 'task-d'); independent.release();
    lease.release();
    const replacement = registry.acquire(alias, 'session-e', 'task-e'); replacement.release();
  } finally { registry.close(); }
});

test('linked worktrees serialize through common metadata; nested repositories fail closed', () => {
  const { root, directory, path } = repository();
  execFileSync('git', ['-C', root, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--allow-empty', '-m', 'Temporary ownership fixture'], { stdio: 'ignore' });
  const linked = join(directory, 'linked');
  execFileSync('git', ['-C', root, 'worktree', 'add', '-b', 'fixture-linked', linked], { stdio: 'ignore' });
  const registry = new WorkspaceRegistry(path);
  try {
    const lease = registry.acquire(root, 'a', 'a');
    assert.equal(workspaceIdentity(linked).key, lease.identity.key);
    assert.throws(() => registry.acquire(linked, 'b', 'b'), /busy/);
    const nested = join(root, 'nested'); mkdirSync(nested); execFileSync('git', ['init', nested], { stdio: 'ignore' });
    assert.throws(() => workspaceIdentity(nested), /Nested repositories/);
    lease.release();
  } finally { registry.close(); }
});

test('uncertain cancellation holds ownership until actual trusted fixture child exit is observed', async () => {
  const { root, path } = repository();
  const registry = new WorkspaceRegistry(path);
  const competing = new WorkspaceRegistry(path);
  const lease = registry.acquire(root, 'session', 'task');
  const activity = lease.beginActivity();
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
  const observed = lease.observeFixtureChild(activity, child);
  try {
    assert.throws(() => lease.release(), /uncertain/);
    assert.throws(() => competing.acquire(root, 'other', 'other'), /busy/);
    // A cancellation request alone is not exit evidence.
    await stop(child); await observed;
    lease.release();
    const next = competing.acquire(root, 'next', 'next'); next.release();
  } finally { await stop(child); registry.close(); competing.close(); }
});

test('unrecorded launch gap and surviving descendant uncertainty retain ownership after direct child exit', async () => {
  const { root, path } = repository();
  const registry = new WorkspaceRegistry(path);
  try {
    const lease = registry.acquire(root, 'session', 'task');
    lease.beginActivity(); // Unknown tree/launch gap remains unresolved even when another known leaf exits.
    const parentActivity = lease.beginActivity();
    const child = spawn(process.execPath, ['-e', 'process.exit(0)'], { stdio: 'ignore' });
    await lease.observeFixtureChild(parentActivity, child);
    assert.throws(() => lease.release(), /uncertain/);
    registry.close();
    const reopened = new WorkspaceRegistry(path);
    try { assert.throws(() => reopened.acquire(root, 'replacement', 'replacement'), /busy or uncertain/); }
    finally { reopened.close(); }
  } catch (error) { registry.close(); throw error; }
});

test('an actual surviving descendant keeps the crashed owner registry unavailable', async () => {
  const { root, directory, path } = repository();
  const owner = await worker('owner-survivor', directory, root);
  const survivor = Number(owner.message['survivor']);
  assert.ok(Number.isSafeInteger(survivor) && survivor > 0);
  try {
    await stop(owner.child);
    assert.doesNotThrow(() => process.kill(survivor, 0));
    const registry = new WorkspaceRegistry(path);
    try { assert.throws(() => registry.acquire(root, 'new-session', 'new-task'), /busy or uncertain/); }
    finally { registry.close(); }
  } finally {
    await stop(owner.child);
    // Fixture cleanup only: this PID was just returned by our controlled child, never used to authorize takeover.
    try { process.kill(survivor, 'SIGKILL'); } catch { /* already exited */ }
  }
});

test('coordinator attempts fixture interruption, preserves cancellation and observes exit before release', async () => {
  const { root, directory, path } = repository();
  const registry = new WorkspaceRegistry(path); const store = new Store(join(directory, 'tasks.sqlite'));
  const task = new FixtureTask(store, new Sanitizer([]), join(directory, 'reports'), workspaceIdentity(root).root, 'main', () => ({ allowFixtureChecks: true, sanitizationAvailable: true }));
  const lease = registry.acquire(root, task.snapshot().sessionId, task.snapshot().id);
  task.attachWorkspace(lease); task.submit('Controlled cancellation'); approve(task);
  let interruptionRequested = false;
  let child: ReturnType<typeof spawn> | undefined;
  try {
    const running = task.step(action, async (_action, _context, signal) => {
      const activity = lease.beginActivity();
      child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
      const observed = lease.observeFixtureChild(activity, child);
      signal.addEventListener('abort', () => { interruptionRequested = true; child?.kill(); }, { once: true });
      await observed;
      return { passed: false, evidence: 'Trusted fixture exit observed after cancellation', nextStep: 'Inspect preserved effects' };
    });
    task.cancel(); await running;
    assert.equal(interruptionRequested, true); assert.equal(task.snapshot().outcome, 'cancelled');
    assert.match(JSON.stringify(store.inspect(task.snapshot().id)), /exit observed after cancellation/);
    lease.release();
  } finally { if (child) await stop(child); store.close(); registry.close(); }
});

test('coordinator cannot invoke after its attached ownership is released', async () => {
  const { root, directory, path } = repository();
  const registry = new WorkspaceRegistry(path); const store = new Store(join(directory, 'tasks.sqlite'));
  try {
    const task = new FixtureTask(store, new Sanitizer([]), join(directory, 'reports'), workspaceIdentity(root).root, 'main', () => ({ allowFixtureChecks: true, sanitizationAvailable: true }));
    const lease = registry.acquire(root, task.snapshot().sessionId, task.snapshot().id);
    task.attachWorkspace(lease); task.submit('Ownership loss'); approve(task); lease.release();
    let invoked = false;
    await task.step(action, async () => { invoked = true; return passed; });
    assert.equal(invoked, false); assert.equal(task.snapshot().outcome, 'blocked');
  } finally { store.close(); registry.close(); }
});
