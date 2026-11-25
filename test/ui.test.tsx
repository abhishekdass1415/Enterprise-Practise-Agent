import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToString } from 'ink';
import { TaskView } from '../src/ui.js';
import { action, approve, fixture, passed, secret } from './support/fixture.js';

test('terminal shows fixture identity, full review scope, choices and truthful final evidence', async () => {
  const { task, store } = fixture();
  try {
    task.submit(`Fixture ${secret}`);
    const before = renderToString(<TaskView state={task.snapshot()} />, { columns: 160 }).replace(/\s+/g, ' ');
    for (const text of ['FIXTURE DEMO', 'Repository:', 'Branch:', 'Plan revision 1', 'Scope:', 'Actions:', 'Checks:', 'Uncertainties:', 'Approve / Request changes / Cancel']) {
      assert.ok(before.includes(text), text);
    }
    assert.ok(!before.includes(secret)); assert.ok(!before.includes('Outcome: verified'));
    approve(task); await task.step(action, async () => passed);
    const after = renderToString(<TaskView state={task.snapshot()} />, { columns: 160 }).replace(/\s+/g, ' ');
    assert.ok(after.includes('Outcome: verified'));
    assert.ok(after.includes('no repository changes'));
    assert.ok(after.includes('Human review required'));
  } finally { store.close(); }
});
