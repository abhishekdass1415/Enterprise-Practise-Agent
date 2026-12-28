import assert from 'node:assert/strict';
import {createHash, createPublicKey, verify} from 'node:crypto';
import {lstatSync, readFileSync, realpathSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fixtureDigest, verifyFixtureComparison, verifyFixtureCoordinatorLoss} from './dist/python-beta-fixture-approval.js';

const bundle = dirname(dirname(fileURLToPath(import.meta.url)));
const slot = process.argv[2];
assert.match(slot ?? '', /^[12]$/);
const work = join(bundle, 'run-' + slot);
function read(path, limit = 128 * 1024) {
  assert.equal(realpathSync(path).toLowerCase(), path.toLowerCase());
  const entry = lstatSync(path);
  assert.ok(entry.isFile() && entry.nlink === 1 && entry.size <= limit);
  return JSON.parse(readFileSync(path, 'utf8'));
}
const result = read(join(work, 'result.json'));
const {native} = result;
const program = dirname(fileURLToPath(import.meta.url));
const registrationPath = join(program, 'registration.json');
const registration = native.operatorMode === 'interactive-fixture-owner' ? read(registrationPath, 1024 * 1024) : null;
const pins = registration && read(join(program, 'fixture-public-keys.json'));
if (registration) {
  const slotApproval = read(join(program, `approval-${slot}.json`));
  assert.equal(slotApproval.id, result.approvalId);
  assert.equal(registration.preflightVersion, 3);
  assert.equal(result.workerSid, registration.workerSid);
  assert.equal(native.observationPublicKey, pins.evidence);
  assert.equal(native.fixtureApprovalPublicKey, pins.approval);
}
const fixture = dirname(native.reportFile);
assert.equal(dirname(fixture).toLowerCase(), work.toLowerCase());
assert.match(fixture.slice(work.length + 1), /^epa-beta-native-[a-z0-9]+$/i);
assert.equal(native.reportFile, join(fixture, 'receipt.json'));
const {reportFile, ...summary} = native;
assert.deepEqual(read(reportFile), summary);
const key = createPublicKey(native.observationPublicKey);
assert.equal(key.asymmetricKeyType, 'ed25519');
const observations = native.runs.map(run => {
  assert.match(run.requestId, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
  const record = read(join(fixture, 'control', run.requestId + '.observation.json'));
  assert.deepEqual(record.observed, run);
  const signature = Buffer.from(record.signature, 'base64');
  assert.equal(signature.length, 64);
  assert.ok(verify(null, Buffer.from(JSON.stringify(record.observed)), key, signature));
  return record;
});
const control = join(fixture, 'control');
const inspectionPath = join(control, 'recovery-inspection.json');
const inspection = read(inspectionPath);
const approval = read(join(control, 'recovery-approval.json'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
assert.deepEqual(native.recovery.inspection, inspection);
assert.deepEqual(native.recovery.approval, approval);
assert.equal(native.recovery.unapprovedRetryDenied, true);
const interrupted = observations.find(({observed}) => observed.name === 'controller-loss')?.observed;
const resumed = observations.find(({observed}) => observed.name === 'fresh-after-recovery')?.observed;
assert.ok(interrupted?.fixtureProcessAbsent && interrupted.lifecycle.at(-1)?.coordinatorExited && interrupted.code === 125);
assert.ok(resumed?.fixtureProcessAbsent && resumed.code === 0);
assert.equal(inspection.requestId, interrupted.requestId);
assert.equal(inspection.attempt, interrupted.attempt);
assert.equal(inspection.observationSha256, sha256(readFileSync(join(control, interrupted.requestId + '.observation.json'))));
assert.notEqual(resumed.attempt, interrupted.attempt);
assert.notEqual(resumed.requestId, interrupted.requestId);
assert.equal(native.recovery.freshRequest, resumed.requestId);
assert.equal(approval.attempt, resumed.attempt);
assert.equal(approval.reviewSha256, resumed.reviewSha256);
assert.equal(approval.inspectionSha256, sha256(readFileSync(inspectionPath)));
assert.equal(resumed.recoveryApprovalSha256, sha256(JSON.stringify(approval)));
assert.deepEqual(native.network, ['loopback', 'non-loopback'].map(kind =>
  ({kind, uncontainedConnections: 1, containedConnections: 0})));
const approvalKey = createPublicKey(native.fixtureApprovalPublicKey);
assert.equal(approvalKey.asymmetricKeyType, 'ed25519');
function checkOperator(stage, receipt) {
  if (!registration) return;
  assert.equal(receipt.body.operatorSid, registration.ownerSid);
  assert.deepEqual(receipt, read(join(program, `confirmation-${slot}-${stage}.json`)));
}
const interruptedPath = join(control, 'interrupted-intent.json');
const interruptedLedger = read(interruptedPath);
assert.equal(sha256(readFileSync(interruptedPath)), inspection.ledgerObservationSha256);
assert.equal(interruptedLedger.intent.request, interrupted.requestId);
assert.equal(interruptedLedger.intent.scope.attempt, interrupted.attempt);
assert.equal(interruptedLedger.intent.approval, fixtureDigest(interruptedLedger.receipt));
assert.deepEqual(interruptedLedger.intent.scope, interruptedLedger.receipt.body.scope);
checkOperator('controller-loss', interruptedLedger.receipt);
assert.ok(verify(null, Buffer.from(JSON.stringify(interruptedLedger.receipt.body)), approvalKey,
  Buffer.from(interruptedLedger.receipt.signature, 'base64')));
verifyFixtureCoordinatorLoss(interruptedLedger.record, interruptedLedger.intent, key);
assert.equal(native.comparisons.length, 2);
const comparisons = native.comparisons.map(({attempt, evidence, sha256: expected}, index) => {
  assert.match(attempt, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
  assert.equal(evidence, attempt + '.comparison.json');
  const file = join(control, evidence);
  const record = read(file);
  assert.equal(sha256(readFileSync(file)), expected);
  assert.equal(record.receipt.body.scope.attempt, attempt);
  checkOperator(index === 1 ? 'recovery' : 'comparison', record.receipt);
  assert.equal(verifyFixtureComparison({...record, approvalKey, observationKey: key}), 'verified');
  for (const {intent, record: phase} of [record.before, record.after]) {
    const raw = observations.find(({observed}) => observed.requestId === intent.request)?.observed;
    assert.ok(raw && raw.attempt === attempt && raw.phase === intent.phase);
    assert.equal(raw.code, phase.body.code);
    assert.equal(raw.manifestSha256, intent.scope.manifestSha256);
    assert.equal(raw.reviewSha256, intent.scope.reviewSha256);
    const requestPath = join(control, intent.request + '.request.json');
    read(requestPath);
    assert.equal(sha256(readFileSync(requestPath)), intent.requestSha256);
  }
  const binding = record.receipt.body.scope.recoveryApprovalSha256;
  assert.equal(binding, index === 1 ? fixtureDigest(approval) : undefined);
  if (index === 1) assert.equal(record.after.intent.request, resumed.requestId);
  return record;
});
assert.notEqual(comparisons[0].receipt.body.scope.attempt, comparisons[1].receipt.body.scope.attempt);
console.log(JSON.stringify({result, observations, comparisons, recovery: {inspection, approval, interruptedLedger}}));
