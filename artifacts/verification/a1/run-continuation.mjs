import assert from 'node:assert/strict';
import {createHash, createPrivateKey, createPublicKey, sign} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {createOfflineHandoffCheck} from '../../../dist/alpha-handoff.js';
import {alphaFingerprint} from '../../../dist/alpha-plan.js';
import {fixedWorkerDispatcher} from './scheduled-dispatch.mjs';
import {readActionLedger, recordOnce} from './continuation-ledger.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const fixtures = read('.genesis/local/a1-continuation-fixtures.json');
assert.equal(fixtures.length, 2);
for (const fixture of fixtures) assert.equal(fixture.bundle, 'C:\\ProgramData\\EnterpriseAgentA1-Worker-' + fixture.nonce);
const workers = fixtures.map(fixedWorkerDispatcher);
const actions = workers.map(worker => worker.action);
const plan = {task:fixtures[0].nonce,revision:1,planFingerprint:alphaFingerprint(actions),repositoryFingerprint:alphaFingerprint(fixtures.map(f => f.bundle))};
const trust = read('.genesis/local/a1-development-signers.json');
assert.equal(trust.root, 'C:\\ProgramData\\EnterpriseAgentA1-DevelopmentSigners');
const directory = join(trust.root, 'continuation-' + plan.task);
const keys = Object.fromEntries(['policy','approval'].map(role => {
  const key = createPublicKey(readFileSync(join(trust.root, role + '.public.pem')));
  assert.equal(createHash('sha256').update(key.export({format:'der',type:'spki'})).digest('hex'), trust.publicKeyFingerprints[role]);
  return [role,key];
}));
function signed(role, body) {
  const payload = Buffer.from(JSON.stringify(body));
  return {payload, signature:sign(null,payload,createPrivateKey(readFileSync(join(trust.root,role+'.private.pem'))))};
}
const policy = {kind:'a1-policy-v1',allowedActions:actions};
const currentPolicyFingerprint = alphaFingerprint(policy);
const policyRecord = signed('policy', policy);
const approve = (current, allowed) => signed('approval',{kind:'a1-execution-approval-v1',expiresAt:Date.now()+60000,
  scopeFingerprint:alphaFingerprint({...current,policyFingerprint:currentPolicyFingerprint,actions:allowed})});
const makeCheck = (current, approvalRecord) => createOfflineHandoffCheck(keys, () => ({current,currentPolicyFingerprint,policyRecord,approvalRecord}));
const scopeFingerprint = alphaFingerprint({...plan,policyFingerprint:currentPolicyFingerprint,actions});
async function run(index, launch) {
  const fixture = fixtures[index], worker = workers[index];
  const base = join(directory,'action-'+index);
  const started = join(fixture.bundle,'reports','started.json'), stopped = join(fixture.bundle,'reports','stopped.json');
  const lease = join(fixture.bundle,'control','lease.json');
  const first = worker.inspect();
  assert.ok(first.enabled && first.running === 0 && new Date(first.lastRun).getFullYear() <= 2000);
  for (const file of [started,stopped,lease]) assert.ok(!existsSync(file),'Fixture has evidence from a prior run');
  recordOnce(base+'-intent.json',{scopeFingerprint,id:worker.action,first,controllerPid:process.pid});
  function renew() {
    writeFileSync(lease+'.next',JSON.stringify({nonce:fixture.nonce,epoch:fixture.nonce,expiresAt:Date.now()+5000}),{flag:'wx'});
    renameSync(lease+'.next',lease);
  }
  renew();
  launch();
  const deadline = Date.now()+25000;
  while (!existsSync(stopped) && Date.now()<deadline) {
    await delay(750);
    if (!existsSync(stopped)) renew();
  }
  const start = read(started), stop = read(stopped);
  assert.equal(start.state,'started');
  assert.equal(stop.state,'finished');
  for (const report of [start,stop]) {
    assert.equal(report.nonce,fixture.nonce);
    assert.equal(report.sid,fixture.workerSid);
    assert.equal(report.pid,start.pid);
  }
  let after = worker.inspect();
  for (let i=0;after.running && i<10;i++) { await delay(200); after=worker.inspect(); }
  assert.equal(after.running,0);
  assert.notEqual(after.lastRun, first.lastRun);
  recordOnce(base+'-result.json',{scopeFingerprint,id:worker.action,state:'finished',runningInstances:after.running,start,stop,after});
}

const approvalFile = join(directory,'original-approval.json');
if (process.argv[2] === 'start') {
  mkdirSync(directory);
  const initialApproval = approve(plan,actions);
  recordOnce(approvalFile,{payload:initialApproval.payload.toString('base64'),signature:initialApproval.signature.toString('base64')});
  const originalCheck = makeCheck(plan,initialApproval);
  const original = originalCheck({plan,actions});
  recordOnce(join(directory,'original.json'),original);
  await run(0,()=>workers[0].dispatchFirst({plan,actions},originalCheck));
  recordOnce(join(directory,'controller-checkpoint.json'),{scopeFingerprint,pid:process.pid});
  process.kill(process.pid,'SIGKILL');
} else if (process.argv[2] === 'resume') {
  const checkpoint = read(join(directory,'controller-checkpoint.json'));
  assert.equal(checkpoint.scopeFingerprint,scopeFingerprint);
  assert.ok(Number.isSafeInteger(checkpoint.pid) && checkpoint.pid>0);
  const controller = execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
    `if(Get-Process -Id ${checkpoint.pid} -ErrorAction SilentlyContinue){'present'}else{'absent'}`],{encoding:'utf8',timeout:10000}).trim();
  assert.equal(controller,'absent');
  const original = read(join(directory,'original.json'));
  const savedApproval = read(approvalFile);
  const initialApproval = {payload:Buffer.from(savedApproval.payload,'base64'),signature:Buffer.from(savedApproval.signature,'base64')};
  const originalCheck = makeCheck(plan,initialApproval);
  assert.deepEqual(original,originalCheck({plan,actions}));
  const prior = read(join(directory,'action-0-result.json'));
  const before = workers[0].inspect();
  assert.deepEqual(before,prior.after);
  const ledger = readActionLedger(directory,scopeFingerprint,actions);
  assert.deepEqual(ledger.map(a=>a.state),['completed','not-started']);
  const inspection = {plan,scopeFingerprint,controllerStopped:true,workerStopped:before.running===0,actions:ledger};
  const current = {...plan,planFingerprint:alphaFingerprint({purpose:'a1-resume',priorScope:scopeFingerprint,inspection})};
  const next = workers[1].inspect();
  assert.throws(()=>workers[1].dispatchResume(original,inspection,makeCheck(current,initialApproval)),/approval does not match/);
  assert.deepEqual(workers[1].inspect(),next);
  const check = makeCheck(current,approve(current,[actions[1]]));
  await run(1,()=>workers[1].dispatchResume(original,inspection,check));
  assert.deepEqual(workers[0].inspect(),before);
  assert.deepEqual(readActionLedger(directory,scopeFingerprint,actions).map(a=>a.state),['completed','completed']);
  const evidence = {task:plan.task,scopeFingerprint,controllerGone:true,firstActionReplayed:false,oldApprovalDenied:true,completedActions:actions};
  recordOnce(join(directory,'continuation-result.json'),evidence);
  console.log(JSON.stringify(evidence,null,2));
} else {
  throw new Error('Specify start or resume');
}
