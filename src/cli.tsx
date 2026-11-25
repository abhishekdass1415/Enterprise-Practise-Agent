import { execFileSync } from 'node:child_process';
import { mkdirSync, realpathSync, lstatSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { render } from 'ink';
import { Sanitizer } from './evidence.js';
import { productionReadiness } from './policy.js';
import { Store } from './store.js';
import { FixtureTask } from './task.js';
import { Conversation, PublicTaskConversation } from './ui.js';
import { PilotTask } from './pilot-task.js';

const args = process.argv.slice(2);
function fixtureDirectory(value: string): string {
  const directory = resolve(value), info = lstatSync(directory);
  if (!info.isDirectory() || info.isSymbolicLink() || realpathSync(directory).toLowerCase() !== directory.toLowerCase()) throw new Error('Physical fixture directory required');
  return directory;
}
if (args.length === 3 && args[0] === '--public-task' && args[1] === '--bundle' && args[2]) {
  let task: PilotTask|undefined; let running: Promise<void>|null = null;
  try {
    if (!process.stdin.isTTY) throw new Error('Interactive task review required');
    task = new PilotTask(args[2]); const selected = task;
    const app = render(<PublicTaskConversation task={selected} start={() => {
      if (running) return Promise.reject(new Error('Task already started; inspect before recovery'));
      running = selected.approve(); return running;
    }} quit={() => app.unmount()} />, { exitOnCtrlC: false });
    await app.waitUntilExit(); if (running) await running;
  } catch { console.error('Public task unavailable or stopped. Inspect protected setup/state and evidence; no fallback, automatic provisioning or replay.'); process.exitCode=1; }
  finally { task?.close(); }
} else if (args.length === 1 && args[0] === '--version') {
  console.log('enterprise-practise-agent 0.1.0');
} else if (args.length === 1 && args[0] === '--doctor') {
  console.log(JSON.stringify({ status: 'development-qualification-build', node: process.version, platform: process.platform, architecture: process.arch,
    generalRepositoryExecution: 'blocked', inference: 'separately managed; not inspected by this command',
    nativeControls: 'require separate reviewed provisioning', telemetry: 'none', centralUpload: 'none', evidenceDeletion: 'manual reviewed action only' }));
} else if ([5, 7].includes(args.length) && ['--inspect-fixture', '--export-fixture'].includes(args[0]!) && args[1] === '--state-dir' && args[3] === '--task'
  && args[2] && args[4] && (args[0] === '--inspect-fixture' ? args.length === 5 : args.length === 7 && args[5] === '--output-dir' && !!args[6])) {
  let store: Store | undefined;
  try {
    const directory = fixtureDirectory(args[2]); store = new Store(join(directory, 'fixture.sqlite'), { readOnly: true });
    const sanitizer = new Sanitizer([]);
    if (args[0] === '--inspect-fixture') {
      const inspection = store.inspectRecovery(args[4], join(directory, 'reports'));
      console.log(JSON.stringify(sanitizer.json({ snapshot: inspection.snapshot, issues: inspection.issues, fingerprint: inspection.fingerprint,
        authority: 'Inspection only; no execution, reconciliation or resume approval' })));
    } else console.log(JSON.stringify({ status: 'fixture-evidence-exported', evidence: store.exportFixture(args[4], join(directory, 'reports'), resolve(args[6]!), sanitizer) }));
  } catch { console.error('Fixture inspection/export blocked. Check physical paths, current schema, task identity and artifact integrity. Source records preserved.'); process.exitCode = 1; }
  finally { store?.close(); }
} else if (args.length === 5 && args[0] === '--resume-fixture' && args[1] === '--state-dir' && args[2] && args[3] === '--task' && args[4]) {
  let store: Store | undefined;
  try {
    if (!process.stdin.isTTY) throw new Error('Interactive resume direction required');
    const directory = fixtureDirectory(args[2]);
    const repository = realpathSync(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    const branch = execFileSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    store = new Store(join(directory, 'fixture.sqlite'), { existingOnly: true });
    const { task, inspection } = FixtureTask.recover(store, new Sanitizer([]), join(directory, 'reports'), args[4], repository, branch, () => ({ allowFixtureChecks: true, sanitizationAvailable: true }));
    if (inspection.snapshot.phase === 'finished') throw new Error('Finished task requires a separate new task');
    const selectedStore = store, taskId = args[4];
    const app = render(<Conversation task={task} recoveryIssues={inspection.issues} resume={() => {
      const current = selectedStore.inspectRecovery(taskId, join(directory, 'reports'));
      task.humanDirection({ kind: 'resume', inspection: current.token });
    }} quit={() => app.unmount()} />, { exitOnCtrlC: false });
    await app.waitUntilExit();
  } catch { console.error('Fixture resume blocked. Explicit interactive direction, same repository/branch and current inspected state are required. No replay or rollback.'); process.exitCode = 1; }
  finally { store?.close(); }
} else if (args.length === 1 && ['--repository-demo', '--repository-negative-demo', '--repository-refresh-demo'].includes(args[0]!)) {
  try { await (await import('./repository-ui.js')).startRepositoryDemo(args[0] === '--repository-negative-demo' ? 'negative' : args[0] === '--repository-refresh-demo' ? 'refresh' : 'original'); }
  catch { console.error('P5 disposable integration unavailable. Check protected setup approval and an unused bundle. No automatic provisioning, replay or fallback.'); process.exitCode = 1; }
} else if (args.length !== 3 || args[0] !== '--fixture' || args[1] !== '--state-dir' || !args[2]) {
  console.error(productionReadiness().reason);
  console.error('Explicit harmless demo: npm.cmd start -- --fixture --state-dir <approved-empty-fixture-state-directory>');
  process.exitCode = 1;
} else if (!process.stdin.isTTY) {
  console.error('Fixture conversation requires an interactive terminal.'); process.exitCode = 1;
} else {
  let store: Store | undefined;
  try {
    const repository = realpathSync(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    const branch = execFileSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    // P1 cannot recover/reuse an existing state directory safely; P2 owns that qualification.
    const directory = resolve(args[2]); mkdirSync(directory);
    store = new Store(join(directory, 'fixture.sqlite'));
    const task = new FixtureTask(store, new Sanitizer([]), join(directory, 'reports'), repository, branch,
      () => ({ allowFixtureChecks: true, sanitizationAvailable: true }));
    const app = render(<Conversation task={task} quit={() => app.unmount()} />, { exitOnCtrlC: false });
    await app.waitUntilExit();
  } catch {
    console.error('Fixture startup/session failed. Launch inside an existing repository on a branch and check the explicit state directory. No repository was created.');
    process.exitCode = 1;
  } finally { store?.close(); }
}
