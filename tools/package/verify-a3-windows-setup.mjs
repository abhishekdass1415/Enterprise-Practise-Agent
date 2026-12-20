import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const evidencePath = '.genesis/local/a3-windows-setup.json';
let evidence;
try {
  evidence = read(evidencePath);
} catch (error) {
  if (error.code === 'ENOENT') {
    console.error('A3 Windows setup observations are pending. See the Windows development setup guide.');
    process.exit(1);
  }
  throw error;
}

const receipt = read('.genesis/local/p7-package.json');
const archiveHash = createHash('sha256').update(readFileSync(receipt.archive)).digest('hex');
assert.equal(evidence.packageSha256, archiveHash, 'Windows observations refer to a different package');
assert.equal(evidence.packageSha256, receipt.sha256, 'Package receipt does not match archive bytes');
assert.equal(evidence.platform, 'win32');
assert.equal(evidence.architecture, 'x64');
assert.equal(evidence.node, 'v22.23.3');
assert.match(evidence.windowsBuild, /^\d+\.\d+$/);
const {ready, policyDenied, modelMismatch, workerSignedOut} = evidence.doctor;
for (const finding of [ready, policyDenied, modelMismatch, workerSignedOut]) {
  assert.equal(finding.generalRepositoryExecution, 'blocked');
}
assert.equal(ready.status, 'ready');
assert.equal(ready.policy.status, 'ready');
assert.equal(ready.model.status, 'ready');
assert.equal(ready.nativeWorker.status, 'ready');
assert.equal(policyDenied.model.status, 'blocked');
assert.equal(policyDenied.policy.decisions.modelContext.allowed, false);
assert.match(policyDenied.model.reason, /effective policy/);
assert.equal(modelMismatch.model.status, 'blocked');
assert.match(modelMismatch.model.reason, /identity differs/);
assert.equal(workerSignedOut.nativeWorker.status, 'blocked');
assert.match(workerSignedOut.nativeWorker.reason, /no signed-in Windows session/);
assert.ok(workerSignedOut.nativeWorker.nextStep.includes('AgentUser'));
assert.equal(evidence.workerBefore.enabled, true);
assert.equal(evidence.workerBefore.running, 0);
assert.ok(new Date(evidence.workerBefore.lastRun).getFullYear() <= 2000, 'Expected an unused worker profile');
assert.deepEqual(evidence.workerAfter, evidence.workerBefore, 'Doctor changed the worker state');
assert.equal(evidence.workerPolicyMutation.status, 'denied');
assert.equal(evidence.workerPolicyMutation.policySha256Before, evidence.workerPolicyMutation.policySha256After);
assert.match(evidence.workerPolicyMutation.policySha256Before, /^[a-f0-9]{64}$/);
console.log('A3 Windows setup observations match the current package and expected outcomes.');
