// Owner-side helper, staged in the protected program directory of a disposable fixture.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash, createPrivateKey, createPublicKey, generateKeyPairSync} from 'node:crypto';
import {closeSync, existsSync, fstatSync, fsyncSync, lstatSync, openSync, readSync, realpathSync, renameSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {createInterface} from 'node:readline/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {approveFixtureReview, fixtureReviewScope} from './dist/python-beta-fixture-approval.js';
import {verifyPythonBetaReview} from './dist/python-beta-preview.js';

const program = dirname(fileURLToPath(import.meta.url));
const bundle = dirname(program);
const authority = join(bundle, 'authority');
const approvalKeyPath = join(authority, 'fixture-approval.pem');
const evidenceKeyPath = join(program, 'fixture-evidence.pem');
const publicKeysPath = join(program, 'fixture-public-keys.json');
const publicPem = key => key.export({type: 'spki', format: 'pem'});
const sha256 = value => createHash('sha256').update(value).digest('hex');
const sid = () => {
  assert.ok(process.env.SystemRoot);
  return execFileSync(join(process.env.SystemRoot, 'System32', 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'],
    {encoding: 'utf8'}).match(/S-1-5-21(?:-\d{1,10}){4}/)?.[0];
};
function readPhysical(path, limit = 128 * 1024) {
  assert.equal(realpathSync(path).toLowerCase(), path.toLowerCase(), 'Linked fixture file refused');
  const entry = lstatSync(path);
  assert.ok(entry.isFile() && !entry.isSymbolicLink() && entry.nlink === 1 && entry.size <= limit);
  const fd = openSync(path, 'r');
  try {
    const stat = fstatSync(fd);
    assert.ok(stat.ino === entry.ino && stat.dev === entry.dev && stat.nlink === 1 && stat.size === entry.size);
    const bytes = Buffer.alloc(stat.size);
    let count = 0;
    while (count < bytes.length) {
      const read = readSync(fd, bytes, count, bytes.length - count, count);
      if (!read) break;
      count += read;
    }
    assert.equal(count, stat.size);
    assert.equal(fstatSync(fd).mtimeMs, stat.mtimeMs);
    return bytes;
  } finally { closeSync(fd); }
}
const read = path => JSON.parse(readPhysical(path).toString('utf8'));
function publish(path, value) {
  assert.ok(!existsSync(path), 'A fixture decision already exists');
  const draft = path + '.pending';
  const fd = openSync(draft, 'wx');
  try { writeFileSync(fd, JSON.stringify(value)); fsyncSync(fd); } finally { closeSync(fd); }
  renameSync(draft, path);
}
const registrationPath = join(program, 'registration.json');
const [mode, value] = process.argv.slice(2);
if (mode === 'provision') {
  assert.equal(sid(), value, 'Expected fixture owner');
  const approval = generateKeyPairSync('ed25519'), evidence = generateKeyPairSync('ed25519');
  for (const [path, key] of [[approvalKeyPath, approval.privateKey], [evidenceKeyPath, evidence.privateKey]]) {
    writeFileSync(path, key.export({type: 'pkcs8', format: 'pem'}), {flag: 'wx', mode: 0o600});
  }
  publish(publicKeysPath, {approval: publicPem(approval.publicKey), evidence: publicPem(evidence.publicKey)});
} else {
  assert.equal(mode, 'confirm');
  assert.match(value ?? '', /^[12]$/);
  assert.ok(process.stdin.isTTY && process.stdout.isTTY, 'Interactive operator console required');
  // A real registration includes the full staged runtime inventory.
  const registrationBytes = readPhysical(registrationPath, 1024 * 1024);
  const registration = JSON.parse(registrationBytes.toString('utf8'));
  const operator = sid();
  assert.ok(operator && operator === registration.ownerSid, 'Expected registered fixture owner');
  assert.equal(registration.bundle.toLowerCase(), bundle.toLowerCase());
  const key = createPrivateKey(readPhysical(approvalKeyPath, 4096));
  const pins = read(publicKeysPath);
  assert.equal(publicPem(createPublicKey(key)), pins.approval);
  const slot = Number(value);
  const approvedSlot = read(join(program, `approval-${slot}.json`));
  const registrationSha256 = sha256(registrationBytes).toUpperCase();
  assert.equal(approvedSlot.registrationSha256, registrationSha256);
  const console = createInterface({input: process.stdin, output: process.stdout});
  try {
    const attempts = new Set();
    for (const stage of ['comparison', 'controller-loss', 'recovery']) {
      const work = join(bundle, `run-${slot}`);
      const path = join(work, `review-${stage}.json`);
      const waitOn = Date.now() + 90_000;
      while (!existsSync(path)) {
        if (existsSync(join(work, 'result.json')) || Date.now() >= waitOn) throw new Error('Fixture did not publish the next exact review');
        await delay(200);
      }
      const request = read(path);
      assert.equal(request.slotApprovalId, approvedSlot.id);
      assert.equal(request.stage, stage);
      assert.ok(verifyPythonBetaReview(request.report) && request.report.executionGranted === false, 'Fixture review bytes changed');
      const {manifest} = request.report;
      const checkout = manifest.repository.root;
      const fixture = dirname(checkout);
      assert.equal(dirname(fixture).toLowerCase(), work.toLowerCase());
      assert.match(fixture.slice(work.length + 1), /^epa-beta-native-[a-z0-9]+$/i);
      assert.equal(checkout, join(fixture, 'checkout'));
      assert.equal(manifest.edit.path, 'sample.py');
      assert.deepEqual(manifest.before.map(entry => entry.path), ['sample.py', 'test_sample.py']);
      assert.deepEqual(manifest.after.map(entry => entry.path), ['sample.py', 'test_sample.py']);
      assert.equal(manifest.check.executable.toLowerCase(), join(program, 'python', 'python.exe').toLowerCase());
      assert.equal(manifest.check.distributionSha256, registration.runtime.sha256);
      assert.deepEqual(manifest.check.argv, ['-I', '-B', '-S', join(fixture, 'runner', 'python-beta-unittest.py'), '.',
        stage === 'controller-loss' ? 'test_sample.Check.test_wait' : 'test_sample.Check.test_value']);
      const scope = fixtureReviewScope(request.report, registration.workerSid, request.recoveryApprovalSha256);
      assert.ok(!attempts.has(scope.attempt), 'Fixture review attempt already presented');
      attempts.add(scope.attempt);
      if (stage === 'recovery') assert.match(request.recoveryApprovalSha256 ?? '', /^[a-f0-9]{64}$/);
      else assert.equal(request.recoveryApprovalSha256, undefined);
      // Quote data so control characters from a review cannot manipulate the console.
      process.stdout.write('\nFixture slot ' + slot + ', ' + stage + '\n' + JSON.stringify({
        attempt: scope.attempt, target: request.report.manifest.edit.path,
        inputs: request.report.manifest.before, check: request.report.manifest.check,
        reviewSha256: scope.reviewSha256, recovery: request.recoveryApprovalSha256 ?? null,
      }, null, 2).replace(/[\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '?') + '\n');
      for (const line of request.report.diff.split('\n')) process.stdout.write(line.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, '?') + '\n');
      const challenge = 'approve ' + scope.reviewSha256.slice(-8);
      const deadline = AbortSignal.timeout(180_000);
      let confirmation;
      try {
        for (;;) {
          const answer = (await console.question(
            `Type "${challenge}" or the full review SHA-256 to approve, or "decline" to stop (3 minutes total): `,
            {signal: deadline},
          )).trim();
          if (answer === 'decline') throw new Error('Operator declined. No approval was issued.');
          if (answer === challenge || answer === scope.reviewSha256) {
            confirmation = scope.reviewSha256;
            break;
          }
          process.stdout.write('Confirmation did not match. No approval was issued. Try again or type "decline".\n');
        }
      } catch (error) {
        if (deadline.aborted) throw new Error('Operator review timed out after 3 minutes. No approval was issued.');
        throw error;
      }
      const receipt = approveFixtureReview(scope, operator, confirmation, key);
      publish(join(program, `confirmation-${slot}-${stage}.json`), receipt);
    }
  } finally { console.close(); }
}
