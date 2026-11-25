// Reviewer harness, not a production CLI or model fallback. Uses only fresh synthetic state.
import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Store } from '../../../dist/store.js';
import { FixtureTask } from '../../../dist/task.js';
import { Sanitizer } from '../../../dist/evidence.js';

if (!process.argv[2] || !process.stdin.isTTY) throw new Error('Use an interactive terminal and supply a new approved fixture-state directory');
const directory = resolve(process.argv[2]); mkdirSync(directory);
const ui = createInterface({ input: process.stdin, output: process.stdout });
let store = new Store(join(directory, 'fixture.sqlite'));
const sanitizer = new Sanitizer([]);
const policy = () => ({ allowFixtureChecks: true, sanitizationAvailable: true });
try {
  console.log('P2 RECOVERY FIXTURE — no real model, repository change or shell execution');
  const task = new FixtureTask(store, sanitizer, join(directory, 'reports'), 'synthetic-repository', 'demo-main', policy);
  task.submit('Inspect and resume a synthetic interrupted intent');
  console.log(JSON.stringify(task.snapshot().plan, null, 2));
  if ((await ui.question('Type approve to approve this synthetic plan, or anything else to stop: ')) !== 'approve') process.exitCode = 1;
  else {
    task.humanDirection({ kind: 'approve', revision: 1 });
    store.intent('demo-intent', task.snapshot().id, { kind: 'fixture-check', hypothesis: 'Synthetic intent only', nextStep: 'Inspect' });
    store.close(); // Deliberate interruption before invocation; no observer is called.
    store = new Store(join(directory, 'fixture.sqlite'));
    const recovered = FixtureTask.recover(store, sanitizer, join(directory, 'reports'), task.snapshot().id, 'synthetic-repository', 'demo-main', policy);
    console.log(JSON.stringify({ phase: recovered.task.snapshot().phase, outcome: recovered.task.snapshot().outcome, issues: recovered.inspection.issues }, null, 2));
    console.log('This harness wrote only an intent and invoked no runner. Original records remain; nothing has been replayed or reverted.');
    if ((await ui.question('After inspecting this known fixture, type reconcile to record your inspection: ')) === 'reconcile') {
      recovered.task.humanDirection({ kind: 'reconcile', attempt: 'demo-intent', note: 'Reviewer inspected known fixture: intent committed, no observer invoked, no child or source effects.' });
      const current = store.inspectRecovery(task.snapshot().id, join(directory, 'reports'));
      if ((await ui.question('Type resume to explicitly resume using the current inspection: ')) === 'resume') {
        recovered.task.humanDirection({ kind: 'resume', inspection: current.token });
        console.log(JSON.stringify({ phase: recovered.task.snapshot().phase, plan: recovered.task.snapshot().plan }, null, 2));
        console.log('A revised plan is awaiting review. No action was replayed, and no verified outcome is claimed.');
      }
    }
  }
} finally { ui.close(); store.close(); }
