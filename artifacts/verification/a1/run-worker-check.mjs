import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash, createPrivateKey, createPublicKey, sign} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {createOfflineHandoffCheck} from '../../../dist/alpha-handoff.js';
import {alphaFingerprint} from '../../../dist/alpha-plan.js';

const nonce = 'a21b68ac4cf24eb8a8d5fc6600a11539';
const bundle = 'C:\\ProgramData\\EnterpriseAgentA1-Worker-' + nonce;
const sid = 'S-1-5-21-3134828727-3944188594-1380357927-1009';
const payload = join(bundle, 'agentuser-worker.mjs');
const hash = () => createHash('sha256').update(readFileSync(payload)).digest('hex');
const expected = '0cf2256ff2a0f26ea436884c2dd092c48a5a7491e2babf46a029ff41ab415e7d';
const started = join(bundle, 'reports', 'started.json');
const stopped = join(bundle, 'reports', 'stopped.json');
const cancel = join(bundle, 'control', 'cancel');
const receipt = JSON.parse(readFileSync('.genesis/local/a1-development-signers.json', 'utf8'));
assert.equal(receipt.root, 'C:\\ProgramData\\EnterpriseAgentA1-DevelopmentSigners');
const keys = Object.fromEntries(['policy','approval'].map(role => {
  const key = createPublicKey(readFileSync(join(receipt.root, role + '.public.pem')));
  assert.equal(createHash('sha256').update(key.export({type:'spki',format:'der'})).digest('hex'), receipt.publicKeyFingerprints[role]);
  return [role,key];
}));
function signed(value, role) {
  const payload = Buffer.from(JSON.stringify(value));
  const key = createPrivateKey(readFileSync(join(receipt.root, role + '.private.pem')));
  return {payload, signature:sign(null,payload,key)};
}
function scheduler(start = false) {
  assert.equal(hash(),expected);
  const lines = [
    "$ErrorActionPreference='Stop'",
    "$s=New-Object -ComObject Schedule.Service",
    '$s.Connect()',
    `$t=$s.GetFolder([string][char]92).GetTask('EnterpriseAgentA1-${nonce}')`,
    '$d=$t.Definition',
    "$id=$d.Principal.UserId; if($id -notmatch '^S-1-5-'){ $id=([Security.Principal.NTAccount]::new($id)).Translate([Security.Principal.SecurityIdentifier]).Value }",
    `if($id -ne '${sid}' -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Triggers.Count -ne 0){throw 'Unexpected fixture definition'}`,
    '$a=$d.Actions.Item(1)',
    `if($a.Path -ne 'C:\\Program Files\\nodejs\\node.exe' -or $a.Arguments -ne '"${payload}"' -or $a.WorkingDirectory -ne '${bundle}'){throw 'Unexpected worker action'}`,
    ...(start ? ["if(!$t.Enabled -or @($t.GetInstances(0)).Count){throw 'Task not idle'}", '$null=$t.Run($null)'] : []),
    '@{running=@($t.GetInstances(0)).Count;lastRun=$t.LastRunTime.ToString("o")} | ConvertTo-Json -Compress',
  ];
  return JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',lines.join('\n')],{encoding:'utf8',timeout:10000,windowsHide:true}));
}
for (const file of [started,stopped,cancel]) assert.equal(existsSync(file),false,'Fixture already used');
const baseline = scheduler();
assert.equal(baseline.running,0);
const plan = {task:nonce,revision:1,planFingerprint:expected,repositoryFingerprint:alphaFingerprint(bundle)};
const actions = ['fixed-agentuser-cancellation-fixture'];
const policy = {kind:'a1-policy-v1',allowedActions:actions};
const currentPolicyFingerprint = alphaFingerprint(policy);
const approval = {kind:'a1-execution-approval-v1',expiresAt:Date.now()+60000,
  scopeFingerprint:alphaFingerprint({...plan,policyFingerprint:currentPolicyFingerprint,actions})};
let approvalRecord=signed(approval,'policy');
const policyRecord=signed(policy,'policy');
const check=createOfflineHandoffCheck(keys,()=>({current:plan,currentPolicyFingerprint,policyRecord,approvalRecord}));
const launch=()=>{check({plan,actions});return scheduler(true);};
assert.throws(launch,/signature/);
assert.deepEqual(scheduler(),baseline);
assert.equal(existsSync(started),false);
approvalRecord=signed(approval,'approval');
const intent=join(receipt.root,`worker-intent-${nonce}.json`);
writeFileSync(intent,JSON.stringify({nonce,plan,actions,at:new Date().toISOString()}),{flag:'wx'});
async function waitFor(file) {
  for(let i=0;i<80;i++) {
    if(existsSync(file)) {
      try{return JSON.parse(readFileSync(file,'utf8'));}catch{}
    }
    await delay(100);
  }
  throw new Error('Worker report unavailable. Preserve the intent and inspect before any retry.');
}
let startReport;
try {
  launch();
  startReport=await waitFor(started);
  assert.equal(startReport.sid,sid);
} finally {
  writeFileSync(cancel,'cancel',{flag:'wx'});
}
const stopReport=await waitFor(stopped);
assert.equal(stopReport.sid,sid);
assert.equal(stopReport.pid,startReport.pid);
assert.equal(stopReport.state,'cancelled');
let final=scheduler();
for(let i=0;final.running && i<10;i++){await delay(200);final=scheduler();}
assert.equal(final.running,0);
assert.notEqual(final.lastRun,baseline.lastRun);
const result={nonce,workerSid:sid,invalidApprovalPreventedLaunch:true,approvedDispatch:true,cancelled:true,workerStopped:true,startReport,stopReport};
writeFileSync(join(receipt.root,`worker-result-${nonce}.json`),JSON.stringify(result,null,2),{flag:'wx'});
console.log(JSON.stringify(result,null,2));
