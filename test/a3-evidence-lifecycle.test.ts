import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AlphaStore} from '../src/alpha-store.js';
import {accessLocalEvidence, summarizeAlphaEvidence} from '../src/evidence-lifecycle.js';
import {Sanitizer} from '../src/evidence.js';
import {Store} from '../src/store.js';
import {FixtureTask} from '../src/task.js';
import {assessEvidenceRetention} from '../src/evidence-retention.js';
import {resolveSetupPolicy} from '../src/a3-policy.js';

const observation = {lastObservedAt: '2026-01-01T00:00:00.000Z', unresolved: false};
const cutoff = '2026-01-02T00:00:00.000Z';
const policy = {days: 1, hold: false};
const organization = {version: 1, modelContext: false, nativeWorker: false, modelFingerprints: []};
const evidence = {
  inspect: true,
  export: true,
  operatorSids: ['S-1-5-21-11-22-33-1001'],
  stateRoots: ['C:\\Approved\\state'],
  exportRoots: ['C:\\Approved\\exports'],
  retentionDays: 30,
  hold: false,
};

test('older machine policy denies evidence access and preferences can only narrow a grant', () => {
  assert.equal(resolveSetupPolicy(organization).evidence.inspect, false);
  const approved = resolveSetupPolicy({...organization, evidence});
  assert.equal(approved.evidence.export, true);
  const projectOnly = resolveSetupPolicy({...organization, evidence}, {evidenceExport: false});
  assert.equal(projectOnly.evidence.inspect, true);
  assert.equal(projectOnly.evidence.export, false);
  const developerDenial = resolveSetupPolicy({...organization, evidence}, {}, {evidenceInspect: false});
  assert.equal(developerDenial.evidence.export, false);
  assert.notEqual(projectOnly.fingerprint, approved.fingerprint);
  assert.throws(() => resolveSetupPolicy(organization, {evidenceInspect: true}), /Invalid project preferences/);
});

test('machine evidence policy rejects unsupported roots and export without inspection', () => {
  for (const rejected of [
    {...evidence, stateRoots: ['C:\\Approved\\..\\state']},
    {...evidence, stateRoots: ['C:\\Approved\\state:alias']},
    {...evidence, operatorSids: []},
    {...evidence, inspect: false},
  ]) {
    assert.throws(() => resolveSetupPolicy({...organization, evidence: rejected}), /evidence access policy is malformed/);
  }
});

test('retention assessment becomes review eligible at the UTC cutoff', () => {
  assert.deepEqual(assessEvidenceRetention(policy, observation, new Date('2026-01-01T23:59:59.999Z')),
    {status: 'preserve', reason: 'within-retention', reviewAt: cutoff});
  assert.deepEqual(assessEvidenceRetention(policy, observation, new Date(cutoff)),
    {status: 'review-eligible', reason: 'retention-elapsed', reviewAt: cutoff});
});

test('default preservation, holds and unresolved records take precedence over age', () => {
  const now = new Date(cutoff);
  assert.equal(assessEvidenceRetention({days: null, hold: false}, observation, now).reason, 'default-preservation');
  assert.equal(assessEvidenceRetention({...policy, hold: true}, observation, now).reason, 'hold');
  for (const item of [
    {...observation, unresolved: true},
    {...observation, lastObservedAt: null},
    {...observation, lastObservedAt: '2026-02-30T00:00:00.000Z'},
    {...observation, lastObservedAt: '2026-01-03T00:00:00.000Z'},
  ]) {
    assert.deepEqual(assessEvidenceRetention(policy, item, now),
      {status: 'preserve', reason: 'unresolved', reviewAt: null});
  }
});

test('invalid retention rules or clocks produce no eligibility decision', () => {
  for (const days of [0, -1, 0.5, Infinity, 36_501]) {
    assert.throws(() => assessEvidenceRetention({days, hold: false}, observation, new Date(cutoff)), /Invalid evidence retention/);
  }
  assert.throws(() => assessEvidenceRetention(policy, observation, new Date(NaN)), /Invalid evidence retention/);
});

test('alpha inspection and export enforce policy, preserve source, and omit raw record data', t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'a3-evidence-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const directory = join(root, 'state');
  const exportRoot = join(root, 'exports');
  mkdirSync(directory);
  mkdirSync(exportRoot);
  const task = randomUUID();
  const database = join(directory, 'alpha.sqlite');
  const store = new AlphaStore(database);
  const canary = 'SYNTHETIC TASK SECRET';
  try {
    store.record(task, 'planning-request', {taskText: canary});
    store.record(task, 'cancelled', {reason: canary});
  } finally { store.close(); }
  const before = readFileSync(database);
  const request = {kind: 'alpha' as const, directory, task};
  const base = resolveSetupPolicy(organization);
  const effective = {...base, evidence: {...base.evidence, inspect: true, export: true,
    operatorSids: evidence.operatorSids, stateRoots: [directory], exportRoots: [exportRoot]}};
  const deps = {policy: () => effective, operatorSid: () => evidence.operatorSids[0]!};
  const inspected = accessLocalEvidence(request, deps);
  assert.equal(inspected.status, 'evidence-inspected');
  assert.doesNotMatch(JSON.stringify(inspected), /SYNTHETIC TASK SECRET/);
  assert.throws(() => accessLocalEvidence(request, {...deps, operatorSid: () => 'denied'}), /access denied/);
  const deniedTarget = join(directory, 'prohibited');
  assert.throws(() => accessLocalEvidence({...request, destination: deniedTarget}, deps), /outside the approved/);
  assert.equal(existsSync(deniedTarget), false);
  assert.throws(() => accessLocalEvidence({...request, destination: join(exportRoot, 'result.')}, deps), /Unambiguous/);
  const destination = join(exportRoot, 'result');
  const exported = accessLocalEvidence({...request, destination}, deps);
  assert.ok('evidence' in exported);
  const contents = readFileSync(exported.evidence.path, 'utf8');
  assert.doesNotMatch(contents, /SYNTHETIC TASK SECRET/);
  assert.equal(JSON.parse(contents).retention.reason, 'default-preservation');
  assert.throws(() => accessLocalEvidence({...request, destination}, deps), /EEXIST/);
  assert.deepEqual(readFileSync(database), before);
});

test('an unbound recorded result cannot produce a verified summary', () => {
  const summary = summarizeAlphaEvidence([{
    id: 1, kind: 'a2-coding-result', at: 'raw value that must not leak', body: {verification: 'verified'},
  }]);
  assert.equal(summary.recordedOutcome, null);
  assert.equal(summary.integrity, 'unresolved');
  assert.equal(summary.lastObservedAt, null);
});

test('legacy fixture export omits prompts and preserves records without a retention timestamp', t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'a3-fixture-evidence-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const directory = join(root, 'state');
  const exportRoot = join(root, 'exports');
  mkdirSync(directory);
  mkdirSync(exportRoot);
  const database = join(directory, 'fixture.sqlite');
  const store = new Store(database);
  let taskId: string;
  try {
    const task = new FixtureTask(store, new Sanitizer([]), join(directory, 'reports'), root, 'fixture',
      () => ({allowFixtureChecks: true, sanitizationAvailable: true}));
    task.submit('SYNTHETIC FIXTURE SECRET');
    task.cancel();
    taskId = task.snapshot().id;
  } finally { store.close(); }
  const before = readFileSync(database);
  const base = resolveSetupPolicy(organization);
  const effective = {...base, evidence: {...base.evidence, inspect: true, export: true, retention: {days: 1, hold: false},
    operatorSids: evidence.operatorSids, stateRoots: [directory], exportRoots: [exportRoot]}};
  const exported = accessLocalEvidence({kind: 'fixture', directory, task: taskId, destination: join(exportRoot, 'result')},
    {policy: () => effective, operatorSid: () => evidence.operatorSids[0]!});
  assert.ok('evidence' in exported);
  const output = readFileSync(exported.evidence.path, 'utf8');
  assert.doesNotMatch(output, /SYNTHETIC FIXTURE SECRET/);
  assert.equal(JSON.parse(output).recordedOutcome, 'cancelled');
  assert.equal(JSON.parse(output).retention.status, 'preserve');
  assert.deepEqual(readFileSync(database), before);
});
