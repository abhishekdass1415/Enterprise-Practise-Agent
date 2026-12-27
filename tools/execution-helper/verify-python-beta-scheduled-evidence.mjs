import assert from 'node:assert/strict';
import {createPublicKey, verify} from 'node:crypto';
import {lstatSync, readFileSync, realpathSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const bundle = dirname(dirname(fileURLToPath(import.meta.url)));
const slot = process.argv[2];
assert.match(slot ?? '', /^[12]$/);
const work = join(bundle, 'run-' + slot);
function read(path) {
  assert.equal(realpathSync(path).toLowerCase(), path.toLowerCase());
  const entry = lstatSync(path);
  assert.ok(entry.isFile() && entry.nlink === 1 && entry.size < 128 * 1024);
  return JSON.parse(readFileSync(path, 'utf8'));
}
const result = read(join(work, 'result.json'));
const {native} = result;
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
console.log(JSON.stringify({result, observations}));
