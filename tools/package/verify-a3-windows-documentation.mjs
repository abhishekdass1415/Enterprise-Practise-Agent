import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
let evidence;
try { evidence = read('.genesis/local/a3-windows-documentation.json'); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  console.error('A3 Windows documentation observations are pending.');
  process.exit(1);
}
const receipt = read('.genesis/local/p7-package.json');
assert.equal(evidence.packageSha256, receipt.sha256);
assert.equal(evidence.packageSha256, createHash('sha256').update(readFileSync(receipt.archive)).digest('hex'));
assert.equal(evidence.platform, 'win32');
assert.equal(evidence.architecture, 'x64');
assert.equal(evidence.node, 'v22.23.3');
assert.match(evidence.windowsRelease, /^10\.0\.\d+$/);
const {provenance, excerptCharacters} = evidence.approved;
assert.equal(provenance.id, 'packaging-readme');
assert.equal(provenance.url, 'https://raw.githubusercontent.com/pypa/packaging/25.0/README.rst');
assert.match(provenance.fingerprint, /^[a-f0-9]{64}$/);
assert.equal(new Date(provenance.retrievedAt).toISOString(), provenance.retrievedAt);
assert.ok(Number.isSafeInteger(excerptCharacters) && excerptCharacters > 0 && excerptCharacters <= 2400);
for (const denial of [evidence.unapproved, evidence.disabled]) {
  assert.equal(denial.status, 'denied');
  assert.match(denial.message, /^Documentation preview blocked\./);
}
console.log('A3 Windows documentation observations match the current package and expected outcomes.');
