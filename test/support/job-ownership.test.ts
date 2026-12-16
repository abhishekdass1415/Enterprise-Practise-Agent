import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign } from 'node:crypto';
import { execFileSync, fork, spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import Database from 'better-sqlite3';
import { WorkspaceRegistry, type JobFixture } from '../../src/execution.js';
import { createOfflineHandoffCheck } from '../../src/alpha-handoff.js';
import { alphaFingerprint } from '../../src/alpha-plan.js';

const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const helper = resolve('tools/execution-helper/mxc-v1.0.1/job-host.exe');
function fixture(args: string[], timeoutMs = 5000): JobFixture {
  return { helper, helperSha256: hash(helper), executable: process.execPath, executableSha256: hash(process.execPath), args, timeoutMs };
}
function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'epa-job-ownership-')), root = join(directory, 'repo'); mkdirSync(root);
  execFileSync('git', ['init', '--quiet', root]);
  const path = join(directory, 'owners.sqlite'), registry = new WorkspaceRegistry(path), competitor = new WorkspaceRegistry(path);
  return { root, path, registry, competitor, lease: registry.acquire(root, 'session', 'task') };
}
test('signed records in an ACL-restricted Windows directory gate a fixed fixture launch', async () => {
  const {root, path, registry, competitor, lease} = setup();
  try {
    const authority = join(dirname(path), 'authority');
    mkdirSync(authority);
    const protect = [
      "$ErrorActionPreference='Stop'",
      "$directory=Get-Item -LiteralPath $env:EPA_TEST_AUTHORITY",
      '$owner=[Security.Principal.WindowsIdentity]::GetCurrent().User',
      '$acl=New-Object System.Security.AccessControl.DirectorySecurity',
      '$acl.SetOwner($owner)',
      '$acl.SetAccessRuleProtection($true,$false)',
      "foreach($id in @($owner.Value,'S-1-5-18','S-1-5-32-544')) {",
      '  $sid=[Security.Principal.SecurityIdentifier]::new($id)',
      "  $rule=[Security.AccessControl.FileSystemAccessRule]::new($sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow')",
      '  $acl.AddAccessRule($rule)',
      '}',
      '$directory.SetAccessControl($acl)',
      '$actual=$directory.GetAccessControl()',
      '$rules=$actual.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])',
      "if (!$actual.AreAccessRulesProtected -or $rules.Count -ne 3 -or @($rules | Where-Object { $_.IsInherited -or $_.IdentityReference.Value -notin @($owner.Value,'S-1-5-18','S-1-5-32-544') }).Count) { throw 'Unexpected authority ACL' }",
    ].join('\n');
    execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',protect],{
      env:{...process.env,EPA_TEST_AUTHORITY:authority},stdio:'pipe',timeout:10000,
    });
    const signerRoot = process.env.EPA_A1_DEVELOPMENT_SIGNERS;
    const loadSigner = (role: 'policy' | 'approval') => {
      if (!signerRoot) return generateKeyPairSync('ed25519');
      const privateKey = createPrivateKey(readFileSync(join(signerRoot, role + '.private.pem')));
      const publicKey = createPublicKey(readFileSync(join(signerRoot, role + '.public.pem')));
      assert.deepEqual(createPublicKey(privateKey).export({type:'spki',format:'der'}), publicKey.export({type:'spki',format:'der'}));
      return {privateKey, publicKey};
    };
    const policyKeys = loadSigner('policy');
    const approvalKeys = loadSigner('approval');
    for (const [role, key] of [['policy', policyKeys.publicKey], ['approval', approvalKeys.publicKey]] as const) {
      writeFileSync(join(authority, role + '.pem'), key.export({type:'spki',format:'pem'}), {flag:'wx'});
    }
    const loadTrustedKeys = () => ({
      policy:createPublicKey(readFileSync(join(authority,'policy.pem'))),
      approval:createPublicKey(readFileSync(join(authority,'approval.pem'))),
    });
    const job = fixture(['-e', "require('node:fs').writeFileSync('a1-started','yes')"]);
    const actions = [alphaFingerprint(job)];
    const plan = {task:'task', revision:1, planFingerprint:alphaFingerprint('fixture'), repositoryFingerprint:alphaFingerprint(root)};
    const policy = {kind:'a1-policy-v1', allowedActions:actions};
    const currentPolicyFingerprint = alphaFingerprint(policy);
    const policyBytes = Buffer.from(JSON.stringify(policy));
    const approvalBytes = Buffer.from(JSON.stringify({
      kind:'a1-execution-approval-v1', expiresAt:Date.now()+60000,
      scopeFingerprint:alphaFingerprint({...plan,policyFingerprint:currentPolicyFingerprint,actions}),
    }));
    const file = join(authority,'signed-authority.json');
    const policySignature = sign(null,policyBytes,policyKeys.privateKey);
    const save = (approvalSignature: Buffer) => writeFileSync(file,JSON.stringify({
      policySignature:policySignature.toString('base64'), policy:policyBytes.toString('base64'),
      approvalSignature:approvalSignature.toString('base64'), approval:approvalBytes.toString('base64'),
    }));
    const check = createOfflineHandoffCheck(loadTrustedKeys(), () => {
      const record = JSON.parse(readFileSync(file,'utf8'));
      return {current:plan,currentPolicyFingerprint,
        policyRecord:{payload:Buffer.from(record.policy,'base64'),signature:Buffer.from(record.policySignature,'base64')},
        approvalRecord:{payload:Buffer.from(record.approval,'base64'),signature:Buffer.from(record.approvalSignature,'base64')}};
    });
    const launch = () => {
      check({plan,actions});
      return lease.runJobFixture(job,new AbortController().signal);
    };
    save(sign(null,approvalBytes,policyKeys.privateKey));
    assert.throws(launch,/signature/);
    assert.equal(existsSync(join(root,'a1-started')),false);
    const evidence = new Database(path,{readonly:true});
    try { assert.equal((evidence.prepare('SELECT count(*) AS n FROM activity').get() as {n:number}).n,0); }
    finally { evidence.close(); }
    save(sign(null,approvalBytes,approvalKeys.privateKey));
    const result = await launch();
    assert.equal(result.status,'drained');
    assert.equal(result.primaryExit,0);
    assert.equal(readFileSync(join(root,'a1-started'),'utf8'),'yes');
    lease.release();
  } finally { registry.close(); competitor.close(); }
});
test('application observes actual job drain before releasing workspace; quoting preserves argv', async () => {
  const { root, registry, competitor, lease } = setup();
  try {
    const expected = ['a"b', 'C:\\space dir\\'];
    const run = lease.runJobFixture(fixture(['-e', "require('node:fs').writeFileSync('argv.json',JSON.stringify(process.argv.slice(1)));process.exit(7)", ...expected]), new AbortController().signal);
    assert.throws(() => lease.release(), /uncertain/);
    assert.throws(() => competitor.acquire(root, 'other', 'other'), /busy/);
    const observation = await run;
    assert.equal(observation.status, 'drained'); assert.equal(observation.primaryExit, 7);
    assert.deepEqual(JSON.parse(readFileSync(join(root, 'argv.json'), 'utf8')), expected);
    lease.release(); const next = competitor.acquire(root, 'next', 'next'); next.release();
  } finally { registry.close(); competitor.close(); }
});
test('application cancellation preserves uncertain intent and blocks release and another launch', async () => {
  const { root, path, registry, competitor, lease } = setup(); const controller = new AbortController();
  try {
    const job = fixture(['-e', "require('node:fs').writeFileSync('started','yes');setInterval(()=>{},1000)"]);
    const run = lease.runJobFixture(job, controller.signal);
    for (let i = 0; i < 100 && !existsSync(join(root, 'started')); i++) await delay(25);
    assert.equal(existsSync(join(root, 'started')), true);
    const database = new Database(path, { readonly: true });
    try { assert.equal((database.prepare("SELECT count(*) AS n FROM activity WHERE state='pending'").get() as { n: number }).n, 1); }
    finally { database.close(); }
    controller.abort(); const observation = await run;
    assert.equal(observation.status, 'uncertain'); assert.equal(observation.primaryExit, null);
    assert.throws(() => lease.release(), /uncertain/);
    assert.throws(() => competitor.acquire(root, 'other', 'other'), /busy/);
    await assert.rejects(lease.runJobFixture(job, new AbortController().signal), /reconcile/);
    const leaf = spawn(process.execPath, ['-e', 'process.exit(0)'], { stdio: 'ignore', windowsHide: true });
    const leafClosed = new Promise<void>(resolveExit => leaf.once('close', () => resolveExit()));
    assert.throws(() => lease.observeFixtureChild(observation.activity, leaf), /ownership remains held/);
    await leafClosed;
    lease.reconcileStoppedJob(observation.activity);
    assert.throws(() => lease.reconcileStoppedJob(observation.activity), /No attributable/);
    lease.release(); const next = competitor.acquire(root, 'next', 'next'); next.release();
  } finally { controller.abort(); registry.close(); competitor.close(); }
});
test('unobserved intent cannot be reconciled using an activity id or unrelated leaf result', () => {
  const { registry, competitor, lease } = setup();
  try {
    const activity = lease.beginActivity();
    assert.throws(() => lease.reconcileStoppedJob(activity), /No attributable/);
    assert.throws(() => lease.reconcileStoppedJob('fabricated'), /No attributable/);
    assert.throws(() => lease.release(), /uncertain/);
  } finally { registry.close(); competitor.close(); }
});
test('scheduled fixture binding rejects invalid targets before intent or task invocation', async () => {
  const { registry, competitor, lease } = setup();
  try {
    await assert.rejects(lease.runScheduledFixture({ bundle: 'C:\\unapproved', nonce: '0'.repeat(32),
      bridgeSha256: '0'.repeat(64), verifierSha256: '0'.repeat(64) }, new AbortController().signal), /Invalid protected fixture binding/);
    lease.release();
  } finally { registry.close(); competitor.close(); }
});
test('required helper tampering blocks launch; observed command timeout remains a failed check with known drain', async () => {
  const { registry, competitor, lease } = setup();
  try {
    const job = fixture(['-e', 'setInterval(()=>{},1000)'], 100);
    await assert.rejects(lease.runJobFixture({ ...job, helperSha256: '0'.repeat(64) }, new AbortController().signal), /hash changed/);
    const observation = await lease.runJobFixture(job, new AbortController().signal);
    assert.equal(observation.status, 'drained'); assert.equal(observation.primaryExit, 124);
    lease.release();
  } finally { registry.close(); competitor.close(); }
});
test('explicit new-controller recovery requires dead owner and fresh matching inspection; preserves history', async () => {
  const { root, path, registry, competitor, lease } = setup(); lease.release();
  const child = fork(fileURLToPath(new URL('./job-recovery-worker.js', import.meta.url)), [dirname(path), root, 'known-drain'], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
  const ready = once(child, 'message'); const closed = once(child, 'close');
  try {
    await ready;
    assert.throws(() => registry.inspectRecovery(root), /Owner process|Command failed/);
    child.kill('SIGKILL'); await closed;
    assert.throws(() => registry.acquire(root, 'other', 'other'), /busy/);
    const first = registry.inspectRecovery(root);
    assert.throws(() => registry.resumeRecovered(first.inspectionId, first.session, 'different-task'), /matching recovery/);
    const stale = registry.inspectRecovery(root);
    const db = new Database(path);
    try { db.prepare("UPDATE owners SET instance=instance||'-changed'").run(); } finally { db.close(); }
    assert.throws(() => registry.resumeRecovered(stale.inspectionId, stale.session, stale.task), /evidence changed/);
    const current = registry.inspectRecovery(root);
    const resumed = registry.resumeRecovered(current.inspectionId, current.session, current.task);
    assert.throws(() => registry.resumeRecovered(current.inspectionId, current.session, current.task), /matching recovery/);
    resumed.assertCurrent(); resumed.release();
    const next = competitor.acquire(root, 'new', 'new'); next.release();
    const history = new Database(path, { readonly: true });
    try {
      const records = history.prepare('SELECT body FROM ownership_history').all() as { body: string }[];
      assert.equal(records.map(row => JSON.parse(row.body) as { reconciledKnownDrains?: string[] }).filter(row => row.reconciledKnownDrains?.length === 1).length, 1);
    } finally { history.close(); }
  } finally { if (child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await closed; } registry.close(); competitor.close(); }
});
test('controller death with unknown effects never permits explicit recovery', async () => {
  const { root, path, registry, competitor, lease } = setup(); lease.release();
  const child = fork(fileURLToPath(new URL('./job-recovery-worker.js', import.meta.url)), [dirname(path), root, 'unknown'], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
  const ready = once(child, 'message'), closed = once(child, 'close');
  try {
    await ready; child.kill('SIGKILL'); await closed;
    assert.throws(() => registry.inspectRecovery(root), /Unresolved effects/);
    assert.throws(() => registry.acquire(root, 'other', 'other'), /busy/);
  } finally { if (child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await closed; } registry.close(); competitor.close(); }
});
