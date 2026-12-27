import assert from 'node:assert/strict';
import {generateKeyPairSync, randomUUID} from 'node:crypto';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {approveFixtureReview, FixtureApprovalLedger, signFixtureObservation, verifyFixtureComparison,
  type fixtureReviewScope} from '../src/python-beta-fixture-approval.js';

test('fixture claims require current exact approval and independently observed phase results', t => {
  const directory = mkdtempSync(join(tmpdir(), 'epa-fixture-ledger-'));
  const database = join(directory, 'claims.sqlite');
  const issuer = generateKeyPairSync('ed25519'), observer = generateKeyPairSync('ed25519');
  const operatorSid = 'S-1-5-21-1-2-3-1001', workerSid = 'S-1-5-21-1-2-3-1009';
  const scope: ReturnType<typeof fixtureReviewScope> = {
    task: randomUUID(), attempt: randomUUID(), revision: 1, planning: 'a'.repeat(64),
    manifestSha256: 'b'.repeat(64), reviewSha256: 'c'.repeat(64), policy: 'd'.repeat(64), profile: 'e'.repeat(64),
    workerSid, commandSha256: 'f'.repeat(64), beforeSha256: '0'.repeat(64), afterSha256: '1'.repeat(64),
  };
  const authority = {approvalKey: issuer.publicKey, observationKey: observer.publicKey, operatorSid, workerSid};
  const ledger = new FixtureApprovalLedger(database, authority);
  const secondHandle = new FixtureApprovalLedger(database, authority);
  t.after(() => {
    ledger.close();
    secondHandle.close();
    rmSync(directory, {recursive: true, force: true});
  });
  const now = 10_000, requestHash = '2'.repeat(64);
  const approve = (value = scope) => approveFixtureReview(value, operatorSid, value.reviewSha256, issuer.privateKey, now);
  assert.throws(() => approveFixtureReview(scope, operatorSid, 'wrong', issuer.privateKey), /confirmation/);
  const receipt = approve();
  assert.throws(() => ledger.start(receipt, {...scope, policy: requestHash}, 'before', randomUUID(), requestHash, now), /current scope/);
  assert.throws(() => ledger.start(receipt, {...scope, workerSid: operatorSid}, 'before', randomUUID(), requestHash, now), /current scope/);
  assert.throws(() => ledger.start(receipt, {...scope, commandSha256: requestHash}, 'before', randomUUID(), requestHash, now), /current scope/);
  assert.throws(() => ledger.start(receipt, scope, 'before', randomUUID(), requestHash, now + 60_000), /expired/);
  assert.throws(() => ledger.start(receipt, scope, 'after', randomUUID(), requestHash, now), /baseline failure/);
  const before = ledger.start(receipt, scope, 'before', randomUUID(), requestHash, now);
  assert.throws(() => secondHandle.start(receipt, scope, 'before', randomUUID(), requestHash, now), /claimed/);
  const next = {...scope, attempt: randomUUID()};
  assert.throws(() => secondHandle.start(approve(next), next, 'before', randomUUID(), requestHash, now), /busy or unresolved/);
  assert.throws(() => secondHandle.start(receipt, scope, 'after', randomUUID(), requestHash, now), /baseline failure/);

  const observed = (binding: typeof before, code: number) => ({
    binding, code, activeProcesses: 0, fixtureStarted: true, fixtureProcessAbsent: true,
    timedOut: false, cancelled: false, coordinatorExited: false,
  });
  const baseline = signFixtureObservation(observed(before, 1), observer.privateKey);
  assert.throws(() => ledger.observe(before, {...baseline, body: observed(before, 0)}), /signature/);
  assert.throws(() => ledger.observe(before, signFixtureObservation({...observed(before, 1), activeProcesses: 1},
    observer.privateKey)), /clean matching test and drain/);
  assert.equal(ledger.observe(before, baseline), 1);
  assert.throws(() => secondHandle.start(receipt, scope, 'after', before.request, requestHash, now), /UNIQUE/);
  assert.throws(() => secondHandle.start(receipt, {...scope, afterSha256: requestHash},
    'after', randomUUID(), requestHash, now), /current scope/);
  const after = secondHandle.start(receipt, scope, 'after', randomUUID(), requestHash, now);
  assert.throws(() => ledger.observe(after, baseline), /clean matching test and drain/);
  const candidate = signFixtureObservation(observed(after, 0), observer.privateKey);
  assert.equal(ledger.observe(after, candidate), 0);
  const records = {receipt, approvalKey: issuer.publicKey, observationKey: observer.publicKey,
    before: {intent: before, record: baseline}, after: {intent: after, record: candidate}};
  assert.equal(verifyFixtureComparison(records), 'verified');
  assert.throws(() => verifyFixtureComparison({...records, after: {...records.after, record: baseline}}), /matching/);
  assert.throws(() => ledger.start(receipt, scope, 'before', randomUUID(), requestHash, now), /claimed/);
  const interrupted = secondHandle.start(approve(next), next, 'before', randomUUID(), requestHash, now);
  const loss = {...observed(interrupted, 125), coordinatorExited: true};
  assert.throws(() => ledger.reconcileCoordinatorLoss(interrupted, signFixtureObservation({...loss, fixtureProcessAbsent: false},
    observer.privateKey)), /unconfirmed/);
  const resumed = {...next, attempt: randomUUID()};
  assert.throws(() => ledger.start(approve(resumed), resumed, 'before', randomUUID(), requestHash, now), /unresolved/);
  ledger.reconcileCoordinatorLoss(interrupted, signFixtureObservation(loss, observer.privateKey));
  assert.throws(() => ledger.start(approve(next), next, 'before', randomUUID(), requestHash, now), /claimed/);
  assert.doesNotThrow(() => ledger.start(approve(resumed), resumed, 'before', randomUUID(), requestHash, now));
});
