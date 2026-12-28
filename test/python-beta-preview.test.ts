import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { inspectAlphaRepository, readAlphaContext } from '../src/alpha-intake.js';
import { AlphaStore } from '../src/alpha-store.js';
import { buildA2Proposal } from '../src/a2-proposal.js';
import { resolveSetupPolicy } from '../src/a3-policy.js';
import { readAlphaPreviewEvents } from '../src/evidence-lifecycle.js';
import { configurationFingerprint, type ModelConfiguration } from '../src/model.js';
import { previewPythonBeta, verifyPythonBetaReview } from '../src/python-beta-preview.js';

test('beta previews an exact approved edit against a bounded dirty snapshot without starting a worker', t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'python-beta-test-')));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const repository = join(root, 'repo');
  mkdirSync(repository);
  const git = (...args: string[]) => execFileSync('git', ['-c', 'core.autocrlf=false', ...args], {cwd: repository});
  const source = join(repository, 'sample.py');
  git('init', '-q');
  writeFileSync(source, 'value = 0\n');
  writeFileSync(join(repository, 'test_sample.py'), 'import unittest\n');
  git('add', 'sample.py', 'test_sample.py');
  writeFileSync(source, 'value = 1\n');
  writeFileSync(join(repository, 'notes.txt'), 'not copied');
  const index = readFileSync(join(repository, '.git', 'index'));
  const snapshot = inspectAlphaRepository(repository);
  const context = readAlphaContext(snapshot, ['sample.py']);
  const model: ModelConfiguration = {endpoint: 'http://127.0.0.1:11434', model: 'fixture', digest: 'a'.repeat(64),
    runtimeVersion: 'test', contextTokens: 4096, approvalReference: 'test', protocol: 'ollama-json-alpha-plan-v1'};
  const organization = {version: 1, modelContext: true, nativeWorker: true, modelFingerprints: [configurationFingerprint(model)]};
  const policy = resolveSetupPolicy(organization);
  const plan = {outcome: 'Fix a test value', paths: ['sample.py'], actions: ['Edit'], checks: ['Run unittest'],
    uncertainties: [], questions: [], research: 'sample.py', design: 'One constant', implementation: 'Replace value'};
  const task = '00000000-0000-4000-8000-000000000001';
  const attemptId = '00000000-0000-4000-8000-000000000002';
  const state = join(root, 'state');
  mkdirSync(state);
  const store = new AlphaStore(join(state, 'alpha.sqlite'));
  const approved = store.plan(task, 1, plan, {repository: snapshot.fingerprint, context, model, policy: policy.fingerprint});
  store.approve(task, 1, approved, approved, buildA2Proposal({task, revision: 1, plan, approvedFingerprint: approved,
    currentFingerprint: approved, repository: snapshot.fingerprint, files: context}));
  const json = (path: string, value: unknown) => writeFileSync(path, JSON.stringify(value));
  const tool = (name: string) => {
    const path = join(root, name);
    writeFileSync(path, 'preview never runs this');
    return {path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex')};
  };
  const profileFile = join(root, 'profile.json'), selectionFile = join(root, 'selection.json');
  const replacementPath = join(root, 'replacement.py');
  writeFileSync(replacementPath, 'value = 2\n');
  const profile = {schema: 'windows-python-preview-profile-v1', profileId: 'fixture', workerSid: 'S-1-5-21-1-2-3-1009',
    python: tool('python.exe'), distributionSha256: 'b'.repeat(64), launcher: tool('runner.py'), timeoutMs: 5000};
  json(profileFile, profile);
  const selection = {schema: 'windows-python-preview-selection-v1', publicInputs: true, paths: ['test_sample.py', 'sample.py'],
    target: 'sample.py', replacementPath, selector: 'test_sample.Check.test_value', importRoot: '.'};
  json(selectionFile, selection);
  const events = store.inspect(task).events;
  store.close();
  const sid = profile.workerSid;
  const permitted = {...policy, evidence: {...policy.evidence, inspect: true, operatorSids: [sid], stateRoots: [state]}};
  const denied = {...policy, fingerprint: 'denied'};
  let machinePolicy = denied, statePolicy: typeof policy = permitted, stateReads = 0;
  const inspection = {operatorSid: () => sid, policy: (path?: string) => {
    if (!path) return machinePolicy;
    stateReads++;
    return statePolicy;
  }};
  assert.throws(() => readAlphaPreviewEvents(state, task, inspection), /evidence access denied/);
  assert.equal(stateReads, 0);
  machinePolicy = permitted;
  const inspected = readAlphaPreviewEvents(state, task, inspection);
  assert.deepEqual(inspected.events, events);
  statePolicy = denied;
  assert.throws(() => inspected.assertCurrent(), /policy changed/);
  const input = {repository, profileFile, selectionFile, task, attemptId, events,
    model, currentPolicy: () => policy};
  const preview = previewPythonBeta(input);
  const {report, snapshots} = preview;
  assert.equal(verifyPythonBetaReview(report), true);
  assert.equal(verifyPythonBetaReview({...report, diff: report.diff + 'changed'}), false);
  assert.equal(verifyPythonBetaReview({...report, manifest: {...report.manifest, policy: 'f'.repeat(64)}}), false);
  assert.equal(report.executionGranted, false);
  assert.equal(report.profileQualification, 'unverified');
  assert.deepEqual(report.manifest.check.argv, ['-I', '-B', '-S', profile.launcher.path, '.', selection.selector]);
  assert.deepEqual(report.manifest.before.map(file => file.path), ['sample.py', 'test_sample.py']);
  assert.equal(snapshots.before[0]?.content.toString(), 'value = 1\n');
  assert.equal(snapshots.after[0]?.content.toString(), 'value = 2\n');
  assert.deepEqual(report.manifest.before[1], report.manifest.after[1]);
  assert.match(report.diff, /-value = 1\n\+value = 2/);
  json(selectionFile, {...selection, paths: [...selection.paths].reverse()});
  assert.equal(previewPythonBeta(input).report.manifestSha256, report.manifestSha256);
  json(selectionFile, {...selection, selector: 'test_sample.Check.test_other'});
  assert.notEqual(previewPythonBeta(input).report.reviewSha256, report.reviewSha256);
  json(selectionFile, {...selection, selector: '-m pytest'});
  assert.throws(() => previewPythonBeta(input), /Invalid beta selection/);
  json(selectionFile, {...selection, paths: [...selection.paths, 'notes.txt']});
  assert.throws(() => previewPythonBeta(input), /tracked regular file/);
  json(selectionFile, selection);
  assert.throws(() => previewPythonBeta({...input, currentPolicy: () =>
    resolveSetupPolicy({...organization, nativeWorker: false})}), /dispatch is blocked/);
  let reads = 0;
  assert.throws(() => previewPythonBeta({...input, currentPolicy: () => ++reads === 1 ? policy :
    resolveSetupPolicy({...organization, nativeWorker: false})}), /inputs changed/);
  assert.throws(() => previewPythonBeta({...input, events: input.events.slice(0, -1)}), /planning-only approval/);
  writeFileSync(replacementPath, 'token = "private-fixture-secret"\n');
  assert.throws(() => previewPythonBeta(input), /Protected or unsupported/);
  writeFileSync(replacementPath, 'value = 2\n');
  const linked = join(root, 'linked.py');
  linkSync(source, linked);
  assert.throws(() => previewPythonBeta(input), /bounded physical beta input/);
  rmSync(linked);
  writeFileSync(profile.python.path, 'changed tool');
  assert.throws(() => previewPythonBeta(input), /tool bytes differ/);
  writeFileSync(profile.python.path, 'preview never runs this');
  git('config', 'filter.preview.clean', 'denial-canary');
  assert.throws(() => previewPythonBeta(input), /without Git filters/);
  git('config', '--unset', 'filter.preview.clean');
  assert.deepEqual(readFileSync(join(repository, '.git', 'index')), index);
  assert.equal(readFileSync(source, 'utf8'), 'value = 1\n');
  writeFileSync(source, 'value = 3\n');
  assert.throws(() => previewPythonBeta(input), /request new review/);
});
