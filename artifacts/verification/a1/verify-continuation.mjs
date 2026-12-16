import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {readActionLedger} from './continuation-ledger.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const fixture = read('.genesis/local/a1-continuation-fixtures.json');
const evidence = read('.genesis/local/a1-continuation-evidence.json');
assert.equal(fixture.length, 2);
assert.equal(evidence.observations.length, 2);
const task = fixture[0].nonce;
assert.match(task, /^[a-f0-9]{32}$/);
const directory = join('C:\\ProgramData\\EnterpriseAgentA1-DevelopmentSigners', 'continuation-' + task);
const resultFile = join(directory, 'continuation-result.json');
const bytes = readFileSync(resultFile);
assert.equal(createHash('sha256').update(bytes).digest('hex'), evidence.authorityResultSha256.toLowerCase());
const result = read(resultFile);
assert.deepEqual(result, evidence.result);
assert.equal(result.task, task);
assert.equal(result.controllerGone, true);
assert.equal(result.firstActionReplayed, false);
assert.equal(result.oldApprovalDenied, true);
assert.equal(result.completedActions.length, 2);
assert.equal(new Set(result.completedActions).size, 2);
assert.deepEqual(readActionLedger(directory, result.scopeFingerprint, result.completedActions).map(action => action.state), ['completed', 'completed']);
for (const [index, entry] of fixture.entries()) {
  const observation = evidence.observations[index];
  const action = read(join(directory, 'action-' + index + '-result.json'));
  assert.equal(observation.nonce, entry.nonce);
  assert.equal(observation.stopped, true);
  assert.equal(observation.taskDisabled, true);
  assert.equal(action.stop.nonce, entry.nonce);
  assert.equal(action.stop.pid, observation.pid);
  assert.equal(action.start.pid, action.stop.pid);
  assert.equal(action.stop.sid, entry.workerSid);
  assert.equal(action.start.sid, entry.workerSid);
}
console.log(JSON.stringify({status:'a1-retained-continuation-verified',task,completedActions:2,firstActionReplayed:false}));
