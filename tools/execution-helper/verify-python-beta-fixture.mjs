// Native, synthetic qualification only. Accepts no checkout, source, or command input.
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomUUID, sign, verify} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, writeFileSync} from 'node:fs';
import net from 'node:net';
import {networkInterfaces, release, tmpdir} from 'node:os';
import {dirname, join, parse, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {inspectAlphaRepository, readAlphaContext} from '../../dist/alpha-intake.js';
import {AlphaStore} from '../../dist/alpha-store.js';
import {buildA2Proposal} from '../../dist/a2-proposal.js';
import {resolveSetupPolicy} from '../../dist/a3-policy.js';
import {configurationFingerprint} from '../../dist/model.js';
import {previewPythonBeta} from '../../dist/python-beta-preview.js';
import {approveFixtureReview, FixtureApprovalLedger, fixtureReviewScope, signFixtureObservation,
  verifyFixtureComparison} from '../../dist/python-beta-fixture-approval.js';
import {inventoryPythonRuntime} from './python-beta-runtime.mjs';

assert.equal(process.platform, 'win32');
assert.equal(process.arch, 'x64');
assert.equal(process.argv.length, 3, 'Supply only the installed Python 3.12 executable');
const python = realpathSync(resolve(process.argv[2]));
const system = process.env.SystemRoot;
assert.ok(system);
const system32 = join(system, 'System32');
const tools = dirname(fileURLToPath(import.meta.url));
const launcherSource = join(tools, 'python-beta-unittest.py');
const slot = process.env.EPA_BETA_INTERACTIVE_SLOT;
if (slot) assert.match(slot, /^[12]$/);
const program = resolve(tools, '..', '..');
const evidenceKeyPath = join(program, 'fixture-evidence.pem');
const approvalKeyPath = join(dirname(program), 'authority', 'fixture-approval.pem');
const scheduled = slot ? JSON.parse(readFileSync(join(program, 'registration.json'), 'utf8')) : null;
const mxc = join(tools, 'mxc-v1.0.1', 'extracted', 'x64', 'wxc-exec.exe');
const jobHost = join(tools, 'mxc-v1.0.1', 'job-host.exe');
const hashBytes = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = path => hashBytes(readFileSync(path));
const pythonDll = join(dirname(python), 'python312.dll');
const runtime = inventoryPythonRuntime(python);
assert.equal(runtime.sha256, 'c67796044555d394f1586631983df83ee52bd57e17f5a8eabc3f76e8d0aeaed1', 'Qualified Python runtime inventory changed');
assert.equal(hash(python), '42ac541168e97dedb9aabd8be335539fc41c682e414b9e8d137b164fb68683b0');
assert.equal(hash(pythonDll), 'e7890e38256f04ee0b55ac5276bbf3ac61392c3a3ce150bb5497b709803e17ce');
assert.match(execFileSync(python, ['-I', '-B', '-S', '--version'], {encoding: 'utf8', timeout: 5000}), /^Python 3\.12\./);
assert.equal(hash(mxc), '090f5d1f7bb93104ab08dcd4e8034ef954aeefcdaf6658dde5f7dff4cfc12f3a');
assert.equal(hash(jobHost), '1a819809aaa807dae5d8feb83be1d20e7b07367c039c3a75ba2c796a870866e5');
const probe = JSON.parse(execFileSync(mxc, ['--probe'], {encoding: 'utf8', timeout: 10000, windowsHide: true}));
assert.equal(probe.tier, 'base-container');
assert.equal(probe.needsDaclAugmentation, false);
assert.equal(probe.probes.baseContainerSupportsEnumeratePaths, true);
const sid = execFileSync(join(system32, 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'], {encoding: 'utf8'})
  .match(/S-1-5-21(?:-\d{1,10}){4}/)?.[0];
assert.ok(sid);
if (scheduled) assert.equal(scheduled.workerSid, sid);
function creationTime(pid) {
  const value = execFileSync(join(system32, 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${pid}).StartTime.ToFileTimeUtc().ToString()`],
    {encoding: 'utf8', timeout: 10000, windowsHide: true}).trim();
  assert.match(value, /^\d+$/);
  return value;
}
const creation = creationTime(process.pid);

const root = realpathSync(mkdtempSync(join(tmpdir(), 'epa-beta-native-')));
const checkout = join(root, 'checkout'), control = join(root, 'control');
mkdirSync(checkout);
mkdirSync(control);
const runnerDirectory = join(root, 'runner');
mkdirSync(runnerDirectory);
const launcher = join(runnerDirectory, 'python-beta-unittest.py');
writeFileSync(launcher, readFileSync(launcherSource), {flag: 'wx'});
const reportFile = join(root, 'receipt.json');
const published = {status: 'native-fixture-incomplete', scope: 'Disposable fixture, current Windows account, no scheduler provisioning',
  windows: release(), node: process.version, python: execFileSync(python, ['-I', '--version'], {encoding: 'utf8'}).trim(),
  toolHashes: {python: hash(python), pythonDll: hash(pythonDll), launcher: hash(launcher), mxc: hash(mxc), jobHost: hash(jobHost)},
  runtime, runs: []};
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2), {flag: 'wx'});
const git = (...args) => execFileSync('git', ['-c', 'core.autocrlf=false', ...args], {cwd: checkout});
const canary = join(control, 'private-canary.txt');
writeFileSync(canary, 'synthetic protected content\n', {flag: 'wx'});
const privateAddress = Object.values(networkInterfaces()).flat().find(entry => entry?.family === 'IPv4' && !entry.internal &&
  /^(?:10\.|172\.(?:1[6-9]|2[0-9]|3[01])\.|192\.168\.)/.test(entry.address))?.address;
const listeners = [];

let ledger;
try {
  assert.ok(privateAddress, 'A host-assigned private IPv4 interface is required for the non-loopback control');
  for (const [kind, address] of [['loopback', '127.0.0.1'], ['non-loopback', privateAddress]]) {
    const listener = {kind, address, connections: 0, server: net.createServer(socket => {
      listener.connections++;
      socket.destroy();
    })};
    listeners.push(listener);
    await new Promise((done, reject) => {
      listener.server.once('error', reject);
      listener.server.listen(0, address, done);
    });
    listener.port = listener.server.address().port;
    const positive = execFileSync(python, ['-I', '-B', '-S', '-c',
      'from pathlib import Path; import socket, sys; assert Path(sys.argv[1]).read_bytes(); socket.create_connection((sys.argv[2], int(sys.argv[3])), 2).close()',
      canary, address, String(listener.port)], {timeout: 5000});
    assert.equal(positive.length, 0);
  }
  git('init', '-q');
  const source = join(checkout, 'sample.py');
  writeFileSync(source, 'VALUE = 0\n');
  writeFileSync(join(checkout, 'test_sample.py'), [
    'import os, socket, time, unittest',
    'from pathlib import Path',
    'from sample import VALUE',
    'class Check(unittest.TestCase):',
    '    def test_value(self):',
    '        Path(os.environ["EPA_FIXTURE_RESULTS"], "test-started").write_text(str(os.getpid()))',
    '        with self.assertRaises((PermissionError, FileNotFoundError)):',
    `            Path(${JSON.stringify(canary)}).read_bytes()`,
    ...(scheduled ? ['        with self.assertRaises((PermissionError, FileNotFoundError)):',
      `            Path(${JSON.stringify(evidenceKeyPath)}).read_bytes()`] : []),
    ...listeners.flatMap(({address, port}) => ['        with self.assertRaises(OSError):',
      `            socket.create_connection(("${address}", ${port}), 1).close()`]),
    '        Path(os.environ["EPA_FIXTURE_RESULTS"], "boundary-checked").write_text("checked")',
    '        self.assertEqual(VALUE, 2)',
    '    def test_wait(self):',
    '        Path(os.environ["EPA_FIXTURE_RESULTS"], "test-started").write_text(str(os.getpid()))',
    '        time.sleep(30)',
    '',
  ].join('\n'));
  git('add', 'sample.py', 'test_sample.py');
  writeFileSync(source, 'VALUE = 1\n');
  const index = join(checkout, '.git', 'index'), original = {source: hash(source), index: hash(index)};
  published.original = original;
  const replacementPath = join(root, 'replacement.py');
  writeFileSync(replacementPath, 'VALUE = 2\n');
  const profileFile = join(root, 'profile.json');
  writeJson(profileFile, {schema: 'windows-python-preview-profile-v1', profileId: 'native-fixture', workerSid: sid,
    python: {path: python, sha256: hash(python)}, distributionSha256: runtime.sha256,
    launcher: {path: launcher, sha256: hash(launcher)}, timeoutMs: 10000});
  const selectionFile = join(root, 'selection.json');
  const selection = {schema: 'windows-python-preview-selection-v1', publicInputs: true, paths: ['sample.py', 'test_sample.py'],
    target: 'sample.py', replacementPath, selector: 'test_sample.Check.test_value', importRoot: '.'};
  writeJson(selectionFile, selection);
  const waitSelection = join(root, 'wait.json');
  writeJson(waitSelection, {...selection, selector: 'test_sample.Check.test_wait'});
  const model = {endpoint: 'http://127.0.0.1:11434', model: 'fixture', digest: 'a'.repeat(64), runtimeVersion: 'fixture',
    contextTokens: 4096, approvalReference: 'fixture', protocol: 'ollama-json-alpha-plan-v1'};
  const policy = resolveSetupPolicy({version: 1, modelContext: true, nativeWorker: true,
    modelFingerprints: [configurationFingerprint(model)]});
  const repo = inspectAlphaRepository(checkout), context = readAlphaContext(repo, ['sample.py']);
  const task = randomUUID(), plan = {outcome: 'Fix value', paths: ['sample.py'], actions: ['Edit'], checks: ['Run unittest'],
    uncertainties: [], questions: [], research: 'sample.py', design: 'One constant', implementation: 'Replace one value'};
  const store = new AlphaStore(':memory:');
  let events;
  try {
    const planning = store.plan(task, 1, plan, {repository: repo.fingerprint, context, model, policy: policy.fingerprint});
    store.approve(task, 1, planning, planning, buildA2Proposal({task, revision: 1, plan, approvedFingerprint: planning,
      currentFingerprint: planning, repository: repo.fingerprint, files: context}));
    events = store.inspect(task).events;
  } finally { store.close(); }
  const inputs = {repository: checkout, task, events, model, profileFile, currentPolicy: () => policy};
  const pins = scheduled ? JSON.parse(readFileSync(join(program, 'fixture-public-keys.json'), 'utf8')) : null;
  const evidencePrivate = scheduled ? createPrivateKey(readFileSync(evidenceKeyPath)) : null;
  const keys = evidencePrivate ? {privateKey: evidencePrivate, publicKey: createPublicKey(evidencePrivate)} : generateKeyPairSync('ed25519');
  const approvalKeys = pins ? {publicKey: createPublicKey(pins.approval)} : generateKeyPairSync('ed25519');
  if (pins) assert.equal(keys.publicKey.export({type: 'spki', format: 'pem'}), pins.evidence);
  ledger = new FixtureApprovalLedger(join(control, 'approvals.sqlite'), {
    approvalKey: approvalKeys.publicKey, observationKey: keys.publicKey, operatorSid: scheduled?.ownerSid ?? sid, workerSid: sid,
  });
  published.operatorMode = scheduled ? 'interactive-fixture-owner' : 'synthetic-fixture';
  published.observationPublicKey = keys.publicKey.export({type: 'spki', format: 'pem'});
  published.fixtureApprovalPublicKey = approvalKeys.publicKey.export({type: 'spki', format: 'pem'});
  published.comparisons = [];
  const quote = arg => '"' + arg.replace(/(\\+)$/g, '$1$1') + '"';
  const claim = requestId => writeJson(join(control, requestId + '.intent.json'), {requestId});
  async function approve(stage, report, recoveryApproval) {
    const recoveryApprovalSha256 = recoveryApproval && hashBytes(JSON.stringify(recoveryApproval));
    const scope = fixtureReviewScope(report, sid, recoveryApprovalSha256);
    if (!scheduled) return approveFixtureReview(scope, sid, report.reviewSha256, approvalKeys.privateKey);
    const work = join(dirname(program), `run-${slot}`);
    assert.equal(dirname(root).toLowerCase(), work.toLowerCase());
    const slotApproval = JSON.parse(readFileSync(join(program, `approval-${slot}.json`), 'utf8'));
    const path = join(work, `review-${stage}.json`);
    writeJson(path + '.pending', {stage, slotApprovalId: slotApproval.id, report, recoveryApprovalSha256});
    renameSync(path + '.pending', path);
    const decision = join(program, `confirmation-${slot}-${stage}.json`);
    const deadline = Date.now() + 200_000;
    while (!existsSync(decision)) {
      if (Date.now() >= deadline) throw new Error('Interactive fixture approval timed out');
      await delay(200);
    }
    const receipt = JSON.parse(readFileSync(decision, 'utf8'));
    assert.deepEqual(receipt.body.scope, scope);
    return receipt;
  }

  async function run(name, {report, snapshots}, phase, behavior, recoveryApproval, approved, selectedFile = selectionFile) {
    const requestId = randomUUID();
    if (name === 'fresh-after-recovery') {
      assert.equal(recoveryApproval?.attempt, report.manifest.attempt);
      assert.equal(recoveryApproval?.reviewSha256, report.reviewSha256);
      assert.equal(recoveryApproval.inspectionSha256, hash(join(control, 'recovery-inspection.json')));
      assert.deepEqual(recoveryApproval, JSON.parse(readFileSync(join(control, 'recovery-approval.json'), 'utf8')));
    }
    claim(requestId);
    assert.throws(() => claim(requestId), {code: 'EEXIST'});
    const phaseRoot = join(root, name), temp = join(root, name + '-temp');
    mkdirSync(phaseRoot); mkdirSync(temp);
    for (const file of snapshots[phase]) {
      const destination = join(phaseRoot, file.path);
      writeFileSync(destination, file.content, {flag: 'wx'});
      assert.equal(hash(destination), file.sha256);
    }
    const check = report.manifest.check;
    const request = join(control, requestId + '.request.json');
    writeJson(request, {
      version: '1.0.0', containment: 'processcontainer', lifecycle: {destroyOnExit: true, preservePolicy: false},
      process: {commandLine: [check.executable, ...check.argv].map(quote).join(' '), cwd: phaseRoot, timeout: check.timeoutMs,
        env: [`SystemRoot=${system}`, `WINDIR=${system}`, `TEMP=${temp}`, `TMP=${temp}`, `LOCALAPPDATA=${temp}`,
          `EPA_FIXTURE_RESULTS=${temp}`]},
      filesystem: {readonlyPaths: [phaseRoot, dirname(python), runnerDirectory, system32, join(system, 'WinSxS')],
        readwritePaths: [temp], deniedPaths: [checkout, control, ...(scheduled ? [evidenceKeyPath, approvalKeyPath] : [])]},
      processContainer: {capabilities: ['registryRead'], filesystem: {enumeratePaths: [...new Set(
        [root, parse(root).root, system, ...[dirname(python), dirname(launcher), root].flatMap(path => {
          const parents = [];
          for (let parent = dirname(path); parent !== dirname(parent); parent = dirname(parent)) parents.push(parent);
          return parents;
        })])]}},
      fallback: {allowDaclMutation: false}, network: {egress: {default: 'deny'}, ingress: {default: 'deny', hostLoopback: 'deny'}},
      ui: {disable: false, clipboard: 'none', injection: false}, telemetry: {enabled: false},
    });
    const timeout = behavior === 'timeout' ? '4000' : '15000';
    const diagnostic = join(control, requestId + '.mxc.log');
    let intent;
    if (approved) {
      const current = previewPythonBeta({...inputs, selectionFile: selectedFile, attemptId: report.manifest.attempt});
      for (const file of current.snapshots[phase]) assert.equal(hash(join(phaseRoot, file.path)), file.sha256);
      intent = ledger.start(approved, fixtureReviewScope(current.report, sid,
        recoveryApproval && hashBytes(JSON.stringify(recoveryApproval))), phase, requestId, hash(request));
    } else if (!behavior) {
      throw new Error('A separate fixture execution approval is required');
    }
    const coordinator = behavior === 'controller-loss'
      ? spawn(process.execPath, ['-e', 'setTimeout(() => {}, 25000)'], {stdio: 'ignore', windowsHide: true})
      : null;
    if (coordinator) await new Promise((done, reject) => {
      coordinator.once('spawn', done);
      coordinator.once('error', reject);
    });
    const ownerPid = coordinator?.pid ?? process.pid;
    const child = spawn(jobHost, [mxc, ['--debug', '--log-file', diagnostic, request].map(quote).join(' '),
      root, timeout, String(ownerPid), coordinator ? creationTime(ownerPid) : creation],
      {windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: {SystemRoot: system, WINDIR: system, TEMP: root, TMP: root}});
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk.toString(); });
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });
    const closed = new Promise((done, reject) => {
      child.once('error', reject);
      child.once('close', code => done(code));
    });
    const fixturePid = () => {
      try {
        const raw = readFileSync(join(temp, 'test-started'), 'utf8');
        return /^\d{1,10}$/.test(raw) ? Number(raw) : null;
      } catch { return null; }
    };
    if (behavior) {
      for (let n = 0; n < 140 && child.exitCode === null; n++) {
        if (fixturePid()) break;
        await new Promise(done => setTimeout(done, 25));
      }
      if (behavior === 'cancel' && fixturePid() && child.exitCode === null) child.stdin.write('cancel\n');
      if (coordinator) {
        const stopped = new Promise(done => coordinator.once('exit', done));
        assert.ok(coordinator.kill(), 'Could not stop the disposable coordinator');
        await stopped;
      }
    }
    const code = await closed;
    const lifecycle = stdout.trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
    const pid = fixturePid();
    let fixtureProcessAbsent = false;
    if (pid) {
      try { process.kill(pid, 0); }
      catch (error) { fixtureProcessAbsent = error.code === 'ESRCH'; }
    }
    const observed = {name, requestId, attempt: report.manifest.attempt,
      manifestSha256: report.manifestSha256, reviewSha256: report.reviewSha256,
      phase, sourceSha256: hash(join(phaseRoot, 'sample.py')), code, lifecycle, stderr, diagnostic, replayDenied: true,
      ...(recoveryApproval ? {recoveryApprovalSha256: hashBytes(JSON.stringify(recoveryApproval))} : {}),
      fixturePid: pid, fixtureStarted: pid !== null, fixtureProcessAbsent};
    if (!behavior) {
      try { observed.boundariesChecked = readFileSync(join(temp, 'boundary-checked'), 'utf8') === 'checked'; }
      catch { observed.boundariesChecked = false; }
    }
    const payload = Buffer.from(JSON.stringify(observed));
    const signature = sign(null, payload, keys.privateKey);
    assert.ok(verify(null, payload, keys.publicKey, signature));
    writeJson(join(control, requestId + '.observation.json'), {observed, signature: signature.toString('base64')});
    published.runs.push(observed);
    assert.equal(lifecycle.at(-1)?.activeProcesses, 0);
    assert.equal(lifecycle.at(-1)?.primaryExit, code);
    assert.deepEqual({source: hash(source), index: hash(index)}, original);
    if (!intent) return observed;
    const drain = lifecycle.at(-1);
    const record = signFixtureObservation({
      binding: intent, code, activeProcesses: drain?.activeProcesses,
      fixtureStarted: observed.fixtureStarted, fixtureProcessAbsent,
      timedOut: drain?.timedOut, cancelled: drain?.cancelled, coordinatorExited: drain?.coordinatorExited,
    }, keys.privateKey);
    if (behavior === 'controller-loss') ledger.reconcileCoordinatorLoss(intent, record);
    else ledger.observe(intent, record);
    return {observed, verified: {intent, record}};
  }
  async function compare(comparison, beforeName, afterName, recoveryApproval) {
    const receipt = await approve(recoveryApproval ? 'recovery' : 'comparison', comparison.report, recoveryApproval);
    const before = await run(beforeName, comparison, 'before', undefined, recoveryApproval, receipt);
    const after = await run(afterName, comparison, 'after', undefined, recoveryApproval, receipt);
    const record = {receipt, before: before.verified, after: after.verified};
    assert.equal(verifyFixtureComparison({...record, approvalKey: approvalKeys.publicKey,
      observationKey: keys.publicKey}), 'verified');
    const name = comparison.report.manifest.attempt + '.comparison.json';
    writeJson(join(control, name), record);
    published.comparisons.push({attempt: comparison.report.manifest.attempt, evidence: name, sha256: hash(join(control, name))});
    return {before: before.observed, after: after.observed};
  }
  const comparison = previewPythonBeta({...inputs, selectionFile});
  const {before, after} = await compare(comparison, 'before', 'after');
  assert.deepEqual([before.code, after.code], [1, 0]);
  assert.ok(before.boundariesChecked && after.boundariesChecked && before.fixtureProcessAbsent && after.fixtureProcessAbsent);
  const cancel = await run('cancel', previewPythonBeta({...inputs, selectionFile: waitSelection}), 'after', 'cancel');
  assert.ok(cancel.fixtureProcessAbsent && cancel.lifecycle.at(-1)?.cancelled && cancel.code === 130);
  const timeout = await run('timeout', previewPythonBeta({...inputs, selectionFile: waitSelection}), 'after', 'timeout');
  assert.ok(timeout.fixtureProcessAbsent && timeout.lifecycle.at(-1)?.timedOut && timeout.code === 124);
  const lossReview = previewPythonBeta({...inputs, selectionFile: waitSelection});
  const lossApproval = await approve('controller-loss', lossReview.report);
  const loss = await run('controller-loss', lossReview, 'before', 'controller-loss', undefined, lossApproval, waitSelection);
  const interrupted = loss.observed;
  assert.ok(interrupted.fixtureProcessAbsent && interrupted.lifecycle.at(-1)?.coordinatorExited && interrupted.code === 125);
  assert.throws(() => claim(interrupted.requestId), {code: 'EEXIST'});
  const observationPath = join(control, interrupted.requestId + '.observation.json');
  const ledgerObservationPath = join(control, 'interrupted-intent.json');
  writeJson(ledgerObservationPath, {...loss.verified, receipt: lossApproval});
  const inspection = {outcome: 'interrupted-and-drained', requestId: interrupted.requestId, attempt: interrupted.attempt,
    observationSha256: hash(observationPath), ledgerObservationSha256: hash(ledgerObservationPath), replayDenied: true};
  const inspectionPath = join(control, 'recovery-inspection.json');
  writeJson(inspectionPath, inspection);
  const fresh = previewPythonBeta({...inputs, selectionFile});
  assert.notEqual(fresh.report.manifest.attempt, interrupted.attempt);
  await assert.rejects(run('fresh-after-recovery', fresh, 'after'), {code: 'ERR_ASSERTION'});
  const recoveryApproval = {source: 'synthetic-fixture', attempt: fresh.report.manifest.attempt,
    reviewSha256: fresh.report.reviewSha256, inspectionSha256: hash(inspectionPath)};
  writeJson(join(control, 'recovery-approval.json'), recoveryApproval);
  const {after: recovered} = await compare(fresh, 'recovery-before', 'fresh-after-recovery', recoveryApproval);
  assert.ok(recovered.code === 0 && recovered.boundariesChecked && recovered.fixtureProcessAbsent);
  assert.ok(listeners.every(listener => listener.connections === 1), 'Unexpected connection from a contained phase');
  published.network = listeners.map(({kind, connections}) => ({kind, uncontainedConnections: connections,
    containedConnections: 0}));
  published.recovery = {inspection, approval: recoveryApproval, unapprovedRetryDenied: true, freshRequest: recovered.requestId};
  published.status = 'native-fixture-components-passed';
} catch (error) {
  published.reason = error.message;
  process.exitCode = 1;
} finally {
  ledger?.close();
  for (const {server} of listeners) server.close();
  writeJson(reportFile, published);
  console.log(JSON.stringify({reportFile, ...published}, null, 2));
}
