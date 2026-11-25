import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FixtureTask } from '../src/task.js';
import { action, approve, fixture, passed, secret } from './support/fixture.js';

test('human approval -> durable intent -> synthetic observation -> sanitized evidence', async () => {
  const { task, store } = fixture();
  try {
    task.submit(`Check ${secret}`);
    assert.equal(task.snapshot().phase, 'awaiting_approval');
    assert.equal(task.snapshot().approvals.length, 0);
    approve(task);
    await task.step(action, async (_action, context) => {
      assert.equal(context.authority.approval?.revision, 1);
      assert.equal(context.task.id, task.snapshot().id);
      const records = JSON.stringify(store.inspect(task.snapshot().id));
      assert.ok(records.includes('fixture-check')); assert.ok(records.includes('"result":null'));
      return { ...passed, evidence: `Result ${secret}\x1b[2J` };
    });
    const state = task.snapshot();
    assert.equal(state.outcome, 'verified');
    const exported = readFileSync(state.report!, 'utf8');
    assert.ok(exported.includes('synthetic check only'));
    assert.ok(exported.includes('No repository changes'));
    for (const exposed of [exported, JSON.stringify(state), JSON.stringify(store.inspect(state.id))]) {
      assert.ok(!exposed.includes(secret)); assert.ok(!exposed.includes('\\u001b'));
    }
  } finally { store.close(); }
});

test('productive repairs have no count cap; exact repeated evidence pauses', async () => {
  const { task, store } = fixture();
  try {
    task.submit('Repair synthetic fixture'); approve(task);
    for (let n = 0; n < 6; n++) {
      await task.step(action, async () => ({ passed: false, evidence: `New observed failure ${n}`, nextStep: `Investigate evidence ${n}` }));
      assert.equal(task.snapshot().phase, 'executing');
    }
    await task.step(action, async () => ({ passed: false, evidence: 'New observed failure 5', nextStep: 'Investigate evidence 5' }));
    assert.equal(task.snapshot().phase, 'paused');
    assert.match(task.snapshot().question!, /No new evidence/);
    let called = false;
    await task.step(action, async () => { called = true; return passed; });
    assert.equal(called, false);
  } finally { store.close(); }
});

test('productive failures can finish after more than three repairs', async () => {
  const { task, store } = fixture();
  try {
    task.submit('Productive repair'); approve(task);
    for (let n = 0; n < 5; n++) await task.step(action, async () => ({ passed: false, evidence: `Evidence ${n}`, nextStep: `Step ${n + 1}` }));
    await task.step(action, async () => passed);
    assert.equal(task.snapshot().outcome, 'verified'); assert.equal(task.snapshot().attempts, 6);
  } finally { store.close(); }
});

test('one in-flight observation; cancellation preserves late result without verified status', async () => {
  const { task, store } = fixture();
  try {
    task.submit('Cancellation fixture'); approve(task);
    let resolve!: (value: unknown) => void;
    const running = task.step(action, () => new Promise(done => { resolve = done; }));
    await assert.rejects(task.step(action, async () => passed), /One observation/);
    task.cancel(); resolve(passed); await running;
    assert.equal(task.snapshot().outcome, 'cancelled');
    assert.match(JSON.stringify(store.inspect(task.snapshot().id)), /Synthetic check passed/);
    assert.throws(() => approve(task), /approval/);
  } finally { store.close(); }
});

test('steering invalidates authority while result is pending and requires revised approval', async () => {
  const { task, store } = fixture();
  try {
    task.submit('Initial task'); approve(task);
    let resolve!: (value: unknown) => void;
    const running = task.step(action, () => new Promise(done => { resolve = done; }));
    task.humanDirection({ kind: 'changes', text: 'Narrow the task' });
    resolve(passed); await running;
    assert.equal(task.snapshot().phase, 'awaiting_approval');
    assert.equal(task.snapshot().plan?.revision, 2);
    assert.equal(task.snapshot().outcome, null);
    approve(task); await task.step(action, async () => passed);
    assert.equal(task.snapshot().outcome, 'verified');
  } finally { store.close(); }
});

test('unavailable observation never grants verified status or exposes raw exceptions', async () => {
  const { task, store } = fixture();
  try {
    task.submit('Error path'); approve(task);
    await task.step(action, async () => { throw new Error(secret); });
    assert.equal(task.snapshot().outcome, 'failed');
    assert.ok(!JSON.stringify(store.inspect(task.snapshot().id)).includes(secret));
  } finally { store.close(); }
});

test('no viable next step pauses immediately and malformed observations cannot verify', async () => {
  for (const observation of [
    { passed: false, evidence: 'No candidate', nextStep: 'none' },
    { ...passed, verified: true },
    { passed: 'true', evidence: secret, nextStep: 'continue' }
  ]) {
    const { task, store } = fixture();
    try {
      task.submit('Unusable result'); approve(task);
      await task.step(action, async () => observation);
      assert.equal(task.snapshot().phase, 'paused');
      assert.notEqual(task.snapshot().outcome, 'verified');
      assert.ok(!readFileSync(task.snapshot().report!, 'utf8').includes(secret));
    } finally { store.close(); }
  }
});

test('failed approval persistence revokes in-memory execution authority', async () => {
  const { task, store } = fixture();
  task.submit('Fail storage'); store.close();
  assert.throws(() => approve(task), /persistence failed/);
  assert.equal(task.snapshot().phase, 'paused');
  let called = false;
  await assert.rejects(task.step(action, async () => { called = true; return passed; }), /persistence failed/);
  assert.equal(called, false);
});

test('artifact failure cannot leave a persisted verified snapshot', async () => {
  const { store, sanitizer, directory, policy } = fixture();
  try {
    const blockedDirectory = join(directory, 'a-file'); writeFileSync(blockedDirectory, 'preserve this file');
    const task = new FixtureTask(store, sanitizer, blockedDirectory, 'synthetic-repo', 'main', () => policy);
    task.submit('Artifact failure'); approve(task);
    await assert.rejects(task.step(action, async () => passed), /persistence failed/);
    const records = store.inspect(task.snapshot().id) as { task: { snapshot: string } };
    assert.notEqual((JSON.parse(records.task.snapshot) as { outcome: unknown }).outcome, 'verified');
    assert.equal(task.snapshot().outcome, 'blocked');
    assert.equal(readFileSync(blockedDirectory, 'utf8'), 'preserve this file');
  } finally { store.close(); }
});

test('cancellation at durable intent prevents observation invocation', async () => {
  const { task, store } = fixture();
  try {
    task.submit('Cancel at intent'); approve(task);
    const unsubscribe = task.subscribe(() => {
      if (task.snapshot().phase === 'executing' && task.snapshot().attempts === 1) task.cancel();
    });
    let invoked = false;
    await task.step(action, async () => { invoked = true; return passed; });
    unsubscribe();
    assert.equal(invoked, false); assert.equal(task.snapshot().outcome, 'cancelled');
    assert.match(JSON.stringify(store.inspect(task.snapshot().id)), /not-invoked/);
  } finally { store.close(); }
});
