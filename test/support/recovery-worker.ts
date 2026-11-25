import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { Store } from '../../src/store.js';
import { FixtureTask } from '../../src/task.js';
import { Sanitizer, writeReport } from '../../src/evidence.js';
import { WorkspaceRegistry } from '../../src/execution.js';
import { spawn } from 'node:child_process';
import Database from 'better-sqlite3';

const [mode, directory, repository] = process.argv.slice(2);
if (!directory) throw new Error('Fixture directory required');
if (mode === 'owner' || mode === 'owner-survivor') {
  const registry = new WorkspaceRegistry(join(directory, 'owners.sqlite'));
  try {
    const lease = registry.acquire(repository!, 'child-session', 'child-task');
    if (mode === 'owner-survivor') {
      lease.beginActivity(); // An unqualified process tree can never be cleared by direct-parent disappearance.
      const child = spawn(process.execPath, ['--input-type=commonjs', '-e',
        "require('node:fs').writeFileSync(process.argv[1], String(process.pid)); process.send({ready:true}); setInterval(() => {}, 1000)", join(directory, 'survivor.txt')],
        { detached: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
      child.once('message', () => process.send?.({ acquired: true, survivor: child.pid }));
    } else process.send?.({ acquired: true });
  } catch { process.send?.({ acquired: false }); registry.close(); process.exit(0); }
} else {
  const store = new Store(join(directory, 'state.sqlite'));
  const sanitizer = new Sanitizer(['fixture-secret-DO-NOT-EXPOSE']);
  const task = new FixtureTask(store, sanitizer, join(directory, 'reports'), directory, 'main',
    () => ({ allowFixtureChecks: true, sanitizationAvailable: true }));
  task.submit('Crash boundary fixture'); task.humanDirection({ kind: 'approve', revision: 1 });
  store.intent('crash-attempt', task.snapshot().id, { kind: 'fixture-check', hypothesis: 'Crash fixture', nextStep: 'Inspect' });
  if (mode !== 'intent') {
    store.invoked('crash-attempt');
    writeFileSync(join(directory, 'effect.txt'), 'controlled fixture effect');
  }
  if (mode === 'orphan') writeReport(join(directory, 'reports'), { synthetic: true }, sanitizer);
  if (mode === 'result') store.result('crash-attempt', { passed: true, evidence: 'Synthetic effect observed', nextStep: 'Inspect' });
  if (mode === 'transaction') {
    const interrupted = new Database(join(directory, 'state.sqlite'));
    interrupted.exec('BEGIN IMMEDIATE');
    const uncommitted = task.snapshot(); uncommitted.phase = 'finished'; uncommitted.outcome = 'verified';
    interrupted.prepare('UPDATE tasks SET snapshot=? WHERE id=?').run(JSON.stringify(uncommitted), uncommitted.id);
    // Intentionally never commit: the parent kills this fixture after the ready message.
  }
  process.send?.({ task: task.snapshot().id });
}
setInterval(() => {}, 1000);
