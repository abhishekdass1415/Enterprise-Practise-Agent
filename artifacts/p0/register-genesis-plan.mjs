// Planning utility: register the approved phase outline through the Genesis CLI.
// Does not write canonical Genesis state directly or approve/execute tasks.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve, dirname} from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const cli = resolve(root, 'tools/genesis-kit/tools/genesis.mjs');
const tasks = [
  {
    id: 'P0', risk: 'medium', depends: [],
    outcome: 'Reproducible Windows development setup with pinned compatible dependencies and legitimate Genesis approvals; no product behavior enabled',
    scope: ['package.json','package-lock.json','tsconfig.json','tsconfig.test.json','.gitignore','artifacts/p0'],
    requirements: ['NFR-01','NFR-02','NFR-04','FR-09'],
    gates: ['setup:npm.cmd run verify:setup'],
    next: 'Preserve artifacts, promote the qualified dependency candidate to reviewed root setup, create verify:setup for real manifest/lock/native transaction/type checks, and obtain independent review. No model/sandbox installs implied.'
  },
  {
    id: 'P1', risk: 'medium', depends: ['P0'],
    outcome: 'Fixture-backed terminal task -> actual human plan approval -> synthetic observation -> persisted truthful evidence; real repository tools disabled',
    scope: ['src/cli.tsx','src/ui.tsx','src/task.ts','src/contracts.ts','src/policy.ts','src/context.ts','src/store.ts','src/evidence.ts','src/schema.sql','test/task.test.ts','test/authority.test.ts','test/ui.test.tsx','test/context.test.ts','test/support','package.json','package-lock.json','tsconfig.json','tsconfig.test.json','artifacts/verification/p1'],
    requirements: ['FR-02','FR-03','FR-05','FR-06','FR-09','FR-10','NFR-03','AC-01','AC-04','AC-05','AC-07'],
    gates: ['typecheck:npm.cmd run typecheck','build:npm.cmd run build','flow:npm.cmd run test:flow','context:npm.cmd run test:context'],
    next: 'Build the minimal fixture vertical slice. Reject forged/stale approval, validate actions, sanitize before exposure, and demonstrate productive repair beyond three failures plus no-progress pause. No live model or unrestricted runner.'
  },
  {
    id: 'P2', risk: 'high', depends: ['P1'],
    outcome: 'Actual temporary SQLite/artifacts recover safely from interrupted writes and preserve exclusive canonical workspace mutation across two processes',
    scope: ['src/store.ts','src/schema.sql','src/evidence.ts','src/task.ts','src/execution.ts','src/contracts.ts','test/recovery.test.ts','test/execution.test.ts','test/support','package.json','artifacts/verification/p2'],
    requirements: ['FR-03','FR-04','FR-09','NFR-04','AC-02','AC-03','AC-09'],
    gates: ['typecheck:npm.cmd run typecheck','recovery:npm.cmd run test:recovery','flow:npm.cmd run test:flow'],
    next: 'Test distinct intent/no-invocation, effect/no-result, orphan-artifact and surviving-child cases. Reconcile before replay or owner release; no timed lock stealing or silent rollback.'
  },
  {
    id: 'P3', risk: 'high', depends: ['P2'],
    outcome: 'Reviewed native Windows execution boundary proves allowed/denied access, protected app state, controlled network and descendant handling on harmless canaries',
    scope: ['src/execution.ts','src/policy.ts','src/contracts.ts','src/evidence.ts','test/windows.integration.test.ts','test/support','tools/execution-helper','package.json','package-lock.json','artifacts/verification/p3'],
    requirements: ['FR-03','FR-04','FR-07','NFR-01','NFR-02','NFR-03','NFR-04','AC-02','AC-03','AC-06','AC-07'],
    gates: ['typecheck:npm.cmd run typecheck','windows:npm.cmd run verify:windows'],
    next: 'Collect actual Windows build and mandatory policy. Select/review candidate, obtain approval for specific IT provisioning, then prove all tool paths with canaries. Missing controls block; no unsandboxed fallback or enterprise source.'
  },
  {
    id: 'P4', risk: 'medium', depends: ['P2'],
    outcome: 'One actual approved on-device model/runtime configuration demonstrates valid sequential tool proposals and explicit configuration/unavailability behavior with harmless fixtures',
    scope: ['src/model.ts','src/context.ts','src/contracts.ts','src/task.ts','src/ui.tsx','test/model.test.ts','test/model.integration.test.ts','test/context.test.ts','test/support','package.json','package-lock.json','artifacts/verification/p4'],
    requirements: ['FR-05','FR-06','FR-08','NFR-01','NFR-02','NFR-03','AC-04','AC-05','AC-08'],
    gates: ['typecheck:npm.cmd run typecheck','model:npm.cmd run verify:model'],
    next: 'Obtain device hardware and approved model/runtime setup, then test actual protocol/tool parsing, no silent replacement/download, cancellation, recorded identity and internal-only traffic. Missing configuration is blocked, not skipped-pass.'
  },
  {
    id: 'P5', risk: 'high', depends: ['P2','P3','P4'],
    outcome: 'Qualified local model and Windows runner complete one bounded edit/test/diff task in a disposable repository, preserving pre-existing work and truthful evidence',
    scope: ['src','test/repository.integration.test.ts','test/support','package.json','artifacts/verification/p5'],
    requirements: ['FR-01','FR-02','FR-03','FR-04','FR-05','FR-06','FR-07','FR-08','FR-09','FR-10','NFR-02','NFR-03','NFR-04','AC-01','AC-02','AC-03','AC-04','AC-05','AC-06','AC-07','AC-08','AC-09','AC-10'],
    gates: ['typecheck:npm.cmd run typecheck','flow:npm.cmd run test:flow','recovery:npm.cmd run test:recovery','repository:npm.cmd run verify:repository'],
    next: 'Combine only qualified components. Start with disposable Python fixture, preserve dirty/untracked work, gate overlap and material revisions, and report actual diff/checks. This does not finish eight-language qualification.'
  },
  {
    id: 'P6', risk: 'high', depends: ['P5'],
    outcome: 'All eight required languages qualify on named actual Windows toolchains, with SQL restricted to explicitly approved local test fixtures',
    scope: ['src/context.ts','src/execution.ts','src/contracts.ts','src/policy.ts','src/evidence.ts','test/languages.integration.test.ts','test/fixtures','test/support','package.json','artifacts/verification/p6'],
    requirements: ['FR-01','FR-02','FR-07','FR-10','NFR-01','NFR-02','NFR-03','AC-06','AC-07','AC-10'],
    gates: ['typecheck:npm.cmd run typecheck','languages:npm.cmd run verify:languages'],
    next: 'Get actual Python/Rust/TypeScript/C/C++/C#/Java/SQL toolchains and task checks. Demonstrate each; missing cases stay blocked. Do not invent build systems/dialects or use shared/production databases.'
  },
  {
    id: 'P7', risk: 'high', depends: ['P6'],
    outcome: 'Reviewed Windows setup/evidence lifecycle and measured real-team pilot with acceptance checks, actual baseline, correctness/time/rework and retained failures',
    scope: ['src/cli.tsx','src/ui.tsx','src/store.ts','src/evidence.ts','src/policy.ts','test/package.integration.test.ts','test/pilot.integration.test.ts','test/support','package.json','package-lock.json','README.md','docs/deployment','tools/package','artifacts/verification/p7'],
    requirements: ['FR-01','FR-04','FR-08','FR-09','FR-10','NFR-01','NFR-02','NFR-03','NFR-04','NFR-05','AC-03','AC-06','AC-07','AC-08','AC-09','AC-10'],
    gates: ['typecheck:npm.cmd run typecheck','package:npm.cmd run verify:package','pilot:npm.cmd run verify:pilot'],
    next: 'Obtain policy/retention/telemetry/central-collection decisions and representative tasks. Validate install/start/cancel/resume/export/uninstall, security review, all required cases and actual human baseline; no unmeasured readiness claim.'
  }
];

for (const task of tasks) {
  const args = [cli, 'task', 'add', root, '--id', task.id,
    '--risk', task.risk, '--outcome', task.outcome, '--next', task.next];
  for (const dep of task.depends) args.push('--depends', dep);
  for (const path of task.scope) args.push('--scope', path);
  for (const path of ['SPEC.md','package.json','package-lock.json','src','test']) args.push('--input', path);
  for (const requirement of task.requirements) args.push('--requirement', requirement);
  for (const gate of task.gates) args.push('--gate', gate);
  const result = spawnSync(process.execPath, args, {cwd: root, encoding: 'utf8', windowsHide: true});
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error || result.status !== 0) {
    throw result.error ?? new Error(`Registration failed for ${task.id}; inspect existing tasks before resuming.`);
  }
}
