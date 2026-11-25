import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { repositoryPlanFingerprint } from '../../../dist-test/src/repository.js';
import { verifyNegativeRun } from './verify-negative-run.mjs';
const json = path => JSON.parse(fs.readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
const hash = path => createHash('sha256').update(fs.readFileSync(path)).digest('hex');
let db;
try {
  assert.ok(fs.existsSync('.genesis/local/p5-refresh-runner.json'), 'Current-source refreshed P5 integration bundle unavailable');
  const pointer = json('.genesis/local/p5-refresh-runner.json'), bundle = pointer.bundle;
  assert.match(bundle, /^C:\\ProgramData\\EnterpriseAgentP5-[a-f0-9]{32}$/);
  const receipt = json(join(bundle, 'authority/receipt.json')), manifest = json(join(bundle, 'manifest.json'));
  assert.equal(manifest.fixtureTransport, undefined); assert.equal(manifest.qualification, 'bounded-edit');
  assert.equal(pointer.manifestSha256, receipt.manifestSha256);
  assert.equal(hash(join(bundle, 'manifest.json')), receipt.manifestSha256);
  assert.equal(hash(join(bundle, 'authority/plan.json')), manifest.planSha256);
  for (const [path, expected] of Object.entries({ ...manifest.coordinator, ...manifest.runtimes })) assert.equal(hash(path), expected, 'Current implementation/runtime changed');
  for (const [path, expected] of Object.entries(manifest.files)) assert.equal(hash(join(bundle, path)), expected);
  for (const [path, expected] of Object.entries(manifest.gitMetadata)) assert.equal(hash(join(bundle, 'workspace/.git', path)), expected);
  const approval = json(join(bundle, 'authority/approval.json'));
  assert.equal(approval.source, 'interactive-administrator'); assert.equal(approval.approverSid, manifest.ownerSid);
  assert.equal(approval.manifestSha256, receipt.manifestSha256); assert.equal(approval.planSha256, manifest.planSha256);
  db = new Database(join(bundle, 'authority/task.sqlite'), { readonly: true, fileMustExist: true });
  const state = JSON.parse(db.prepare('SELECT state FROM task').get().state);
  assert.equal(state.outcome, 'verified', 'Actual task is not verified');
  const plan = db.prepare('SELECT hash,body FROM plan').get();
  assert.equal(repositoryPlanFingerprint(JSON.parse(plan.body)), plan.hash);
  const human = db.prepare('SELECT * FROM approvals').all();
  assert.equal(human.length, 1); assert.equal(human[0].source, 'human-ui'); assert.equal(human[0].plan, plan.hash);
  const evidence = db.prepare('SELECT path,sha256 FROM evidence').all(); assert.equal(evidence.length, 1);
  assert.equal(hash(evidence[0].path), evidence[0].sha256); assert.equal(state.report, evidence[0].path);
  const report = json(evidence[0].path); assert.equal(report.outcome, 'verified'); assert.equal(report.workerCleanup, true);
  for (const file of report.lastKnownBaseline.files) assert.equal(hash(join(bundle, 'workspace', file.path)), file.sha256);
  for (const file of report.originalBaseline.files.filter(f => f.path !== 'calc.py')) assert.equal(hash(join(bundle, 'workspace', file.path)), file.sha256, 'Employee work changed');
  const actions = db.prepare('SELECT id,intent,result FROM actions ORDER BY rowid').all().map(row => ({ ...row, intent: JSON.parse(row.intent), result: JSON.parse(row.result) }));
  assert.ok(actions.length >= 6);
  assert.ok(actions.every(row => row.result?.drained === true && row.result.code === 0 && row.result.workerSid === manifest.workerSid));
  assert.ok(actions.every(row => row.result.result.boundary && Object.values(row.result.result.boundary).length === 5 && Object.values(row.result.result.boundary).every(value => value === true)), 'Protected native access denials missing');
  const checks = actions.filter(row => row.intent.action.kind === 'verify').map(row => row.result.result.observation);
  assert.equal(checks[0].exit, 1, 'Actual initial failure missing');
  assert.equal(checks.at(-1).exit, 0); assert.deepEqual(JSON.parse(checks.at(-1).stdout).checks, [true, true, true, true]);
  const edits = actions.filter(row => row.intent.action.kind === 'edit'); assert.ok(edits.length >= 1);
  for (const edit of edits) {
    assert.equal(edit.intent.action.path, 'calc.py');
    const model = db.prepare('SELECT result FROM model_calls WHERE id=?').get(edit.intent.modelCall);
    assert.ok(model?.result); assert.deepEqual(JSON.parse(model.result).action, edit.intent.action);
    assert.deepEqual(JSON.parse(model.result).configuration, manifest.model);
  }
  assert.ok([0, 1].includes(report.diff.diff.exit)); assert.ok(report.diff.diff.stdout.includes('calc.py'));
  const ownership = new Database(join(bundle, 'authority/ownership.sqlite'), { readonly: true, fileMustExist: true });
  try { assert.equal(ownership.prepare('SELECT count(*) AS n FROM owners').get().n, 0); assert.equal(ownership.prepare('SELECT count(*) AS n FROM ownership_history').get().n, 1); }
  finally { ownership.close(); }
  const tests = spawnSync(process.execPath, ['--test', resolve('dist-test/test/repository.integration.test.js')], { encoding: 'utf8', windowsHide: true, env: { ...process.env, EPA_P5_TEST_PYTHON: manifest.python } });
  process.stdout.write(tests.stdout ?? ''); assert.equal(tests.status, 0, tests.stderr);
  console.log(JSON.stringify(verifyNegativeRun()));
  const negative = spawnSync(process.execPath, [resolve('artifacts/verification/p5/run-negative-tests.mjs')], { encoding: 'utf8', windowsHide: true });
  process.stdout.write(negative.stdout ?? ''); assert.equal(negative.status, 0, negative.stderr);
  console.log(JSON.stringify({ status: 'p5-disposable-native-model-task-verified', nonce: manifest.nonce, evidence: evidence[0], sourceHash: hash('src/repository-task.ts'), humanReview: 'pending' }));
} catch (error) {
  console.error(JSON.stringify({ status: 'blocked-or-unverified', phase: 'P5', reason: String(error.message).slice(0, 500), qualification: 'No end-to-end success inferred from preflight/model-only tests' }));
  process.exitCode = 2;
} finally { db?.close(); }
