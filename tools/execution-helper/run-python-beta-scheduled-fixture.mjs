import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {closeSync, existsSync, fsyncSync, openSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inventoryPythonRuntime} from './tools/execution-helper/python-beta-runtime.mjs';

const program = dirname(fileURLToPath(import.meta.url));
const bundle = dirname(program);
const registration = join(program, 'registration.json');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex').toUpperCase();
const receipt = read(registration);
assert.equal(receipt.bundle.toLowerCase(), bundle.toLowerCase());
assert.equal(process.version, 'v22.23.3');
const systemRoot = process.env.SystemRoot;
assert.ok(systemRoot);
const system = join(systemRoot, 'System32');
const identity = (...args) => execFileSync(join(system, 'whoami.exe'), args, {encoding: 'utf8'});
assert.equal(identity('/user', '/fo', 'csv', '/nh').match(/S-1-5-21(?:-\d{1,10}){4}/)?.[0], receipt.workerSid);
assert.ok(!identity('/groups', '/fo', 'csv', '/nh').includes('S-1-5-32-544'), 'Standard worker required');
for (const [name, digest] of Object.entries(receipt.files)) {
  assert.equal(hash(join(program, name)), digest, 'Protected fixture files changed');
}
assert.throws(() => readFileSync(join(bundle, 'authority', 'owner-canary.txt')),
  error => ['EACCES', 'EPERM'].includes(error.code), 'Owner-only canary must be access denied');
assert.throws(() => readFileSync(join(bundle, 'authority', 'fixture-approval.pem')),
  error => ['EACCES', 'EPERM'].includes(error.code), 'Worker must not read the owner approval key');
assert.throws(() => {
  const fd = openSync(join(program, 'fixture-evidence.pem'), 'r+');
  closeSync(fd);
}, error => ['EACCES', 'EPERM'].includes(error.code), 'Worker must not modify the evidence key');
const runtime = inventoryPythonRuntime(join(program, 'python', 'python.exe'));
assert.deepEqual(runtime, receipt.runtime, 'Protected fixture Python runtime changed');

const preflightPath = join(program, 'preflight-request.json');
const preflightResult = join(bundle, 'diagnostics', 'preflight.json');
const preflight = read(preflightPath);
assert.match(preflight.id, /^[a-f0-9]{32}$/);
assert.equal(preflight.registrationSha256, hash(registration));
if (!existsSync(preflightResult)) {
  assert.ok(Date.parse(preflight.expiresAt) > Date.now(), 'Fixture preflight expired');
  assert.ok([1, 2].every(slot => !existsSync(join(program, `approval-${slot}.json`))), 'Preflight must precede approval');
  writeFileSync(preflightResult, JSON.stringify({
    preflightId: preflight.id, workerSid: receipt.workerSid, ownerCanaryDenied: true,
    approvalKeyDenied: true, evidenceKeyWriteDenied: true, executionStarted: false, runtime,
  }), {flag: 'wx'});
} else {
  assert.equal(read(preflightResult).preflightId, preflight.id);
  process.exitCode = run();
}

function run() {
  for (const slot of [1, 2]) {
    const approvalPath = join(program, `approval-${slot}.json`);
    const work = join(bundle, `run-${slot}`);
    const claim = join(work, 'intent.json');
    if (!existsSync(approvalPath) || existsSync(claim)) continue;
    const approval = read(approvalPath);
    assert.equal(approval.slot, slot);
    assert.equal(approval.registrationSha256, hash(registration));
    assert.match(approval.id, /^[a-f0-9]{32}$/);
    assert.ok(Date.parse(approval.expiresAt) > Date.now(), 'Fixture approval expired');
    const file = openSync(claim, 'wx');
    try { writeFileSync(file, JSON.stringify(approval)); fsyncSync(file); } finally { closeSync(file); }
    const runner = join(program, 'tools', 'execution-helper', 'verify-python-beta-fixture.mjs');
    const result = spawnSync(process.execPath, ['--no-global-search-paths', runner, join(program, 'python', 'python.exe')], {
      cwd: program, encoding: 'utf8', timeout: 780000, maxBuffer: 1024 * 1024, windowsHide: true,
      env: {SystemRoot: systemRoot, WINDIR: systemRoot, PATH: `C:\\Program Files\\Git\\cmd;${system}`,
        TEMP: work, TMP: work, LOCALAPPDATA: process.env.LOCALAPPDATA,
        GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: 'NUL', EPA_BETA_INTERACTIVE_SLOT: String(slot)},
    });
    let native;
    try { native = JSON.parse(result.stdout); }
    catch { native = {status: 'native-fixture-incomplete', reason: result.error?.message ?? result.stderr}; }
    const exit = result.status ?? 1;
    writeFileSync(join(work, 'result.json'), JSON.stringify({
      approvalId: approval.id, slot, workerSid: receipt.workerSid, ownerCanaryDenied: true, exit, native,
    }), {flag: 'wx'});
    return exit;
  }
  throw new Error('No fresh approval for this fixture');
}
