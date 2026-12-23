import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');
let live;
try { live = read('.genesis/local/a3-windows-evidence.json'); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  console.error('A3 Windows evidence lifecycle observations are pending.');
  process.exit(1);
}
const receipt = read('.genesis/local/p7-package.json');
assert.equal(live.packageSha256, receipt.sha256);
assert.equal(live.packageSha256, sha(receipt.archive));
assert.equal(live.platform, 'win32');
assert.equal(live.architecture, 'x64');
assert.equal(live.node, 'v22.23.3');
assert.match(live.windowsRelease, /^10\.0\.\d+$/);
assert.deepEqual(live.worker, {operator: 'AgentUser', packageSha256: receipt.sha256,
  inspection: {status: 'denied'}, export: {status: 'denied'}});
for (const denial of ['deniedState', 'deniedDestination', 'duplicate']) {
  assert.deepEqual(live[denial], {status: 'denied'});
}
assert.equal(live.inspection.status, 'evidence-inspected');
assert.equal(live.inspection.retention.status, 'review-eligible');
assert.equal(live.pending.retention.reason, 'unresolved');
assert.equal(live.legacy.retention.status, 'preserve');
for (const [kind, exported, observed] of [
  ['alpha', live.alphaExport, live.inspection],
  ['fixture', live.fixtureExport, live.legacy],
]) {
  assert.equal(exported.report.schema, 'local-task-evidence-v1');
  assert.equal(exported.report.kind, kind);
  assert.equal(exported.report.task, observed.task);
  assert.deepEqual(exported.report.retention, observed.retention);
  assert.equal(exported.sha256, createHash('sha256').update(JSON.stringify(exported.report, null, 2) + '\n').digest('hex'));
}
assert.doesNotMatch(JSON.stringify(live), /A3-QUALIFICATION-SYNTHETIC-SECRET/);
assert.deepEqual(live.after, live.before);
for (const name of ['alpha', 'fixture']) assert.match(live.before[name], /^[a-f0-9]{64}$/);
const artifacts = Object.values(live.before.artifacts);
assert.ok(artifacts.length > 0);
for (const artifact of artifacts) assert.match(artifact, /^[a-f0-9]{64}$/);
console.log('A3 Windows evidence lifecycle observations match the current package and expected outcomes.');
