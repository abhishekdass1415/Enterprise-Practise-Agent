// One explicit pre-review refresh. Never applies to approved, provisioned or started bundles.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pointer = process.argv.includes('--policy-retry') ? '.genesis/local/p6-policy-retry-runner.json' : process.argv.includes('--lease-retry') ? '.genesis/local/p6-lease-retry-runner.json' : process.argv.includes('--json-retry') ? '.genesis/local/p6-json-retry-runner.json' : process.argv.includes('--startup-retry') ? '.genesis/local/p6-startup-retry-runner.json' : '.genesis/local/p6-runner.json';
const r = json(pointer), bundle = r.bundle;
assert.match(bundle, /^C:\\ProgramData\\EnterpriseAgentP6-[a-f0-9]{32}$/);
const m = json(path.join(bundle, 'manifest.json')), planPath = path.join(bundle, 'authority/plan.json'), plan = json(planPath);
assert.equal(hash(path.join(bundle, 'manifest.json')), r.manifestSha256); assert.equal(hash(planPath), m.planSha256); assert.equal(m.nonce, r.nonce);
for (const name of ['authority/approval.json', 'authority/task.sqlite', 'reports/ready.json', 'reports/stopped.json']) assert.equal(fs.existsSync(path.join(bundle, name)), false);
for (const name of ['requests', 'reports', 'control', 'scratch']) assert.equal(fs.readdirSync(path.join(bundle, name)).length, 0);
for (const [name, expected] of Object.entries(m.baseline)) assert.equal(hash(path.join(bundle, 'workspace', name)), expected);
const history = path.resolve('.genesis/local/p6', 'unapproved-pin-' + r.nonce); fs.mkdirSync(history);
for (const [from, to] of [[path.join(bundle, 'manifest.json'), 'manifest.json'], [planPath, 'plan.json'], [path.join(bundle, 'authority/receipt.json'), 'receipt.json']]) fs.copyFileSync(from, path.join(history, to), fs.constants.COPYFILE_EXCL);
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));
write(path.join(history, 'intent.json'), { status: 'pinning-current-unapproved-coordinator', bundle, oldManifestSha256: r.manifestSha256, oldPlanSha256: m.planSha256, at: new Date().toISOString() });
// Before any approval, synchronize only these known staged source files and retain their earlier bytes.
for (const name of ['worker.mjs','native-tool.mjs','language-fixtures.mjs','language-checks.mjs','publish-json.mjs','action-read-policy.mjs']) {
  if (!(name in m.files)) continue;
  const staged = path.join(bundle, name), source = path.resolve('artifacts/verification/p6', name);
  assert.equal(hash(staged), m.files[name]);
  if (hash(source) !== m.files[name]) { fs.copyFileSync(staged, path.join(history, name)); fs.copyFileSync(source, staged); m.files[name] = hash(staged); }
}
plan.files = m.files;
for (const file of fs.readdirSync('artifacts/verification/p6').filter(f => /\.(mjs|ps1)$/.test(f))) { const absolute = path.resolve('artifacts/verification/p6', file); m.coordinator[absolute] = hash(absolute); }
for (const file of ['inspect-runtime.ps1', 'tcp-table-reader.ps1', 'python-read-files.py']) { const absolute = path.resolve('artifacts/verification/p5', file); m.coordinator[absolute] = hash(absolute); }
fs.copyFileSync('artifacts/verification/p6/provision-task.ps1', path.join(bundle, 'authority/provision-task.ps1'));
plan.coordinator = m.coordinator; write(planPath, plan); m.planSha256 = hash(planPath); write(path.join(bundle, 'manifest.json'), m);
fs.appendFileSync(path.join(bundle, 'authority/review.md'), '\nA fresh pinned runtime observation runs before task approval; missing runtime leaves this bundle unconsumed. Policy/control loss blocks work, while explicit Ctrl+C reports cancellation. This unapproved draft was repinned before human review; the earlier draft is retained in local preparation history.\n');
r.reviewSha256 = hash(path.join(bundle, 'authority/review.md')); r.manifestSha256 = hash(path.join(bundle, 'manifest.json')); r.launcherSha256 = hash(path.join(bundle, 'authority/provision-task.ps1'));
write(path.join(bundle, 'authority/receipt.json'), r); write(pointer, r);
write(path.join(history, 'result.json'), { status: 'current-unapproved-coordinator-pinned', bundle, manifestSha256: r.manifestSha256, planSha256: m.planSha256, at: new Date().toISOString(), approved: false, started: false });
console.log(JSON.stringify({ status: 'unapproved-plan-ready-for-review', bundle, planSha256: m.planSha256, approved: false, started: false }));

