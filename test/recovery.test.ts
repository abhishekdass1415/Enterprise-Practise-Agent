import test from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/store.js';
import { FixtureTask } from '../src/task.js';
import { Sanitizer, writeReport } from '../src/evidence.js';
import { fixture, approve, action, passed } from './support/fixture.js';
import { worker, stop } from './support/process.js';

test('actual process death at intent, effect, orphan and observed-result boundaries preserves distinctions', async () => {
  for (const mode of ['intent', 'invoked', 'orphan', 'result', 'transaction']) {
    const directory = mkdtempSync(join(tmpdir(), 'agent-crash-'));
    const { child, message } = await worker(mode, directory); await stop(child);
    const store = new Store(join(directory, 'state.sqlite'));
    try {
      const check = store.inspectRecovery(String(message['task']), join(directory, 'reports'));
      if (mode === 'intent') assert.match(check.issues.join('\n'), /No invocation recorded/);
      if (mode === 'invoked') assert.match(check.issues.join('\n'), /Effects uncertain/);
      if (mode === 'transaction') {
        assert.notEqual(check.snapshot.outcome, 'verified');
        assert.match(check.issues.join('\n'), /Effects uncertain/);
      }
      if (mode === 'orphan') assert.match(check.issues.join('\n'), /Orphan artifact/);
      if (mode !== 'intent') assert.equal(readFileSync(join(directory, 'effect.txt'), 'utf8'), 'controlled fixture effect');
      assert.equal(check.snapshot.phase, 'executing');
      const recovery = FixtureTask.recover(store, new Sanitizer([]), join(directory, 'reports'), check.snapshot.id, directory, 'main', () => ({ allowFixtureChecks: true, sanitizationAvailable: true }));
      assert.equal(recovery.task.snapshot().phase, 'paused');
      assert.notEqual(recovery.task.snapshot().outcome, 'verified');
      if (mode !== 'result') assert.throws(() => recovery.task.humanDirection({ kind: 'resume', inspection: recovery.inspection.token }), /unresolved/);
      else {
        recovery.task.humanDirection({ kind: 'resume', inspection: recovery.inspection.token });
        assert.equal(recovery.task.snapshot().phase, 'awaiting_approval');
        assert.equal(recovery.task.snapshot().attempts, 0); // No old action was replayed.
      }
    } finally { store.close(); }
  }
});

test('reconciliation is explicit, attributable, then resume consumes a fresh inspection once', () => {
  const { task, store, directory, sanitizer, policy } = fixture();
  try {
    task.submit('Reconcile fixture'); approve(task);
    store.intent('pending', task.snapshot().id, action); store.invoked('pending');
    const recovery = FixtureTask.recover(store, sanitizer, join(directory, 'reports'), task.snapshot().id, 'C:/synthetic-repository', 'fixture-branch', () => policy);
    assert.throws(() => recovery.task.humanDirection({ kind: 'resume', inspection: recovery.inspection.token }), /unresolved/);
    recovery.task.humanDirection({ kind: 'reconcile', attempt: 'pending', note: 'Controlled fixture effect inspected; no child exists; keep original files' });
    const check = store.inspectRecovery(task.snapshot().id, join(directory, 'reports'));
    recovery.task.humanDirection({ kind: 'resume', inspection: check.token });
    assert.equal(recovery.task.snapshot().phase, 'awaiting_approval');
    assert.equal(recovery.task.snapshot().plan?.revision, 2);
    assert.throws(() => store.acceptResume(task.snapshot().id, check.token), /inspection/);
    assert.match(JSON.stringify(store.inspect(task.snapshot().id)), /Controlled fixture effect inspected/);
  } finally { store.close(); }
});

test('missing, mismatched, unfinalized and orphan artifacts block resumed verification; originals preserved', async () => {
  const { task, store, directory, sanitizer } = fixture();
  try {
    task.submit('Artifacts'); approve(task); await task.step(action, async () => passed);
    const report = task.snapshot().report!;
    writeFileSync(report, 'tampered');
    assert.match(store.inspectRecovery(task.snapshot().id, join(directory, 'reports')).issues.join('\n'), /Mismatched/);
    renameSync(report, report + '.preserved');
    assert.match(store.inspectRecovery(task.snapshot().id, join(directory, 'reports')).issues.join('\n'), /Missing/);
    writeFileSync(join(directory, 'reports', 'interrupted.json.pending'), 'sanitized partial fixture');
    writeReport(join(directory, 'reports'), { orphan: true }, sanitizer);
    const check = store.inspectRecovery(task.snapshot().id, join(directory, 'reports'));
    assert.match(check.issues.join('\n'), /Unfinalized/); assert.match(check.issues.join('\n'), /Orphan/);
    assert.throws(() => store.acceptResume(task.snapshot().id, check.token), /unresolved/);
    assert.equal(readFileSync(report + '.preserved', 'utf8'), 'tampered');
  } finally { store.close(); }
});

test('stale inspection, malformed snapshot and forged normalized approval cannot establish authority', () => {
  const { task, store, directory } = fixture();
  try {
    task.submit('Stale inspection'); approve(task);
    const check = store.inspectRecovery(task.snapshot().id, join(directory, 'reports'));
    store.intent('new-intent', task.snapshot().id, action);
    assert.throws(() => store.acceptResume(task.snapshot().id, check.token), /stale or unresolved/);
    const raw = new Database(join(directory, 'state.sqlite'));
    try {
      const state = task.snapshot(); state.approvals = [];
      raw.prepare('UPDATE tasks SET snapshot=? WHERE id=?').run(JSON.stringify(state), state.id);
      assert.throws(() => store.inspectRecovery(state.id, join(directory, 'reports')), /Approval authority mismatch/);
      raw.prepare('UPDATE tasks SET snapshot=? WHERE id=?').run('{"mode":"fixture"}', state.id);
      assert.throws(() => store.inspectRecovery(state.id, join(directory, 'reports')), /Invalid persisted task/);
    } finally { raw.close(); }
  } finally { store.close(); }
});

test('foreign-key transaction failure rolls back task and approval changes', () => {
  const { task, store } = fixture();
  try {
    task.submit('Atomic authority'); const old = JSON.stringify(store.inspect(task.snapshot().id));
    const forged = task.snapshot(); forged.phase = 'executing';
    forged.approvals.push({ id: 'forged', revision: 999, source: 'human-ui', scope: [], at: new Date().toISOString() });
    assert.throws(() => store.save(forged), /FOREIGN KEY/);
    assert.equal(JSON.stringify(store.inspect(task.snapshot().id)), old);
  } finally { store.close(); }
});

test('failed versioned migration preserves the prior database and version', () => {
  const { task, store, directory } = fixture(); task.submit('Keep prior data'); store.close();
  const path = join(directory, 'state.sqlite');
  const raw = new Database(path); raw.pragma('user_version = 1'); raw.close();
  assert.throws(() => new Store(path), /duplicate column/);
  const reopened = new Database(path);
  try {
    assert.equal(reopened.pragma('user_version', { simple: true }), 1);
    assert.match(JSON.stringify(reopened.prepare('SELECT snapshot FROM tasks').all()), /Keep prior data/);
  } finally { reopened.close(); }
});

test('successful legacy migration preserves observed results', () => {
  const directory = mkdtempSync(join(tmpdir(), 'agent-migration-')); const path = join(directory, 'state.sqlite');
  const legacy = new Database(path);
  legacy.exec(`CREATE TABLE sessions(id TEXT PRIMARY KEY,repository TEXT,branch TEXT);
    CREATE TABLE tasks(id TEXT PRIMARY KEY,session_id TEXT,snapshot TEXT);
    CREATE TABLE attempts(id TEXT PRIMARY KEY,task_id TEXT,intent TEXT,result TEXT);
    INSERT INTO attempts VALUES ('old','task','{"fixture":true}','{"passed":false}');`);
  legacy.close();
  const migrated = new Store(path); migrated.close();
  const observed = new Database(path);
  try {
    assert.equal(observed.pragma('user_version', { simple: true }), 2);
    const row = observed.prepare('SELECT stage,result FROM attempts WHERE id=?').get('old') as { stage: string; result: string };
    assert.equal(row.stage, 'observed'); assert.equal(row.result, '{"passed":false}');
  } finally { observed.close(); }
});
