// Specific recovery for the observed, pre-provisioning obsolete-loader staging failure.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const intentPath = '.genesis/local/p6-preparation-intent.json', intent = json(intentPath), bundle = intent.bundle;
assert.equal(intent.status, 'preparing-not-approved'); assert.equal(bundle, 'C:\\ProgramData\\EnterpriseAgentP6-' + intent.nonce); assert.match(intent.nonce, /^[a-f0-9]{32}$/);
assert.equal(fs.existsSync('.genesis/local/p6-runner.json'), false);
for (const name of ['authority', 'workspace', 'requests', 'reports', 'control', 'scratch']) assert.equal(fs.readdirSync(path.join(bundle, name)).length, 0);
const inventory = json('.genesis/local/p6-toolchains.json'), rust = json('.genesis/local/p6/rust-manager/result.json');
const pairs = [[path.dirname(inventory.languages.python.runtime.executable), 'runtime/python'], [path.join(path.dirname(path.dirname(rust.rustc)), 'bin'), 'runtime/rust/bin'],
  [path.join(path.dirname(path.dirname(rust.rustc)), 'lib'), 'runtime/rust/lib'], [path.dirname(inventory.languages.typescript.compiler.compilerExecutable), 'runtime/typescript'], [path.resolve('node_modules/better-sqlite3'), 'node_modules/better-sqlite3']];
const copied = {};
function walk(source, target) {
  const expected = fs.readdirSync(source, { withFileTypes: true }).filter(e => !['site-packages', '__pycache__'].includes(e.name) && !/\.(pyc|pyo)$/.test(e.name));
  assert.deepEqual(fs.readdirSync(target).sort(), expected.map(e => e.name).sort());
  for (const e of expected) {
    assert.equal(e.isSymbolicLink(), false); const from = path.join(source, e.name), to = path.join(target, e.name); assert.equal(fs.lstatSync(to).isSymbolicLink(), false);
    if (e.isDirectory()) walk(from, to); else { const digest = hash(from); assert.equal(hash(to), digest); copied[to] = digest; }
  }
}
for (const [source, relative] of pairs) walk(source, path.join(bundle, relative));
assert.deepEqual(fs.readdirSync(path.join(bundle, 'runtime')).sort(), ['python', 'rust', 'typescript']); assert.deepEqual(fs.readdirSync(path.join(bundle, 'node_modules')), ['better-sqlite3']);
const result = { status: 'copied-runtimes-verified-before-any-fixture-or-provisioning', nonce: intent.nonce, bundle, intentSha256: hash(intentPath), originalIntent: intent, copied, observedAt: new Date().toISOString() };
fs.writeFileSync('.genesis/local/p6-runtime-copy-reconciliation.json', JSON.stringify(result, null, 2), { flag: 'wx' });
console.log(JSON.stringify({ status: result.status, files: Object.keys(copied).length, bundle, taskStarted: false }));
