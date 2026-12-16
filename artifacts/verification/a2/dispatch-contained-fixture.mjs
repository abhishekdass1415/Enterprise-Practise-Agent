import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash, generateKeyPairSync} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {createA2WorkerClient} from '../../../dist/a2-worker-client.js';
import {respondToA2Check} from '../../../dist/a2-worker-responder.js';
import {assessA2Verification} from '../../../dist/a2-verification.js';

const nonce = '5a40820cf3924bf58d7009a7c99b9e99';
const root = 'C:\\ProgramData\\EnterpriseAgentA1-Worker-' + nonce;
const owner = 'S-1-5-21-3134828727-3944188594-1380357927-1001';
const worker = 'S-1-5-21-3134828727-3944188594-1380357927-1009';
const report = join(root,'reports','contained-a2-observation-v6.json');
const payload = join(root,'contained-smoke-v6.mjs');
const manifest = join(root,'contained-manifest-v6.json');
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const ps = lines => execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',lines.join('\n')],
  {encoding:'utf8',timeout:10000,windowsHide:true});
function scheduler(operation) {
  return JSON.parse(ps([
    "$ErrorActionPreference='Stop'",
    `if([Security.Principal.WindowsIdentity]::GetCurrent().User.Value -ne '${owner}'){throw 'Expected owner required'}`,
    '$s=New-Object -ComObject Schedule.Service',
    '$s.Connect()',
    `$t=$s.GetFolder([string][char]92).GetTask('EnterpriseAgentA2-${nonce}')`,
    '$d=$t.Definition',
    "$id=$d.Principal.UserId; if($id -notmatch '^S-1-5-'){ $id=([Security.Principal.NTAccount]::new($id)).Translate([Security.Principal.SecurityIdentifier]).Value }",
    `if($id -ne '${worker}' -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Triggers.Count -ne 0){throw 'Worker task definition changed'}`,
    '$a=$d.Actions.Item(1)',
    `if($a.Path -ne 'C:\\Program Files\\nodejs\\node.exe' -or $a.Arguments -ne '"${payload}"' -or $a.WorkingDirectory -ne '${root}'){throw 'Worker task action changed'}`,
    ...(operation === 'start' ? [
      "if(!$t.Enabled -or @($t.GetInstances(0)).Count -or $t.LastRunTime.Year -gt 2000){throw 'Worker task unavailable or spent'}",
      '$null=$t.Run($null)',
    ] : []),
    ...(operation === 'disable' ? ["if(@($t.GetInstances(0)).Count){throw 'Worker still active'}", '$t.Enabled=$false'] : []),
    '@{enabled=$t.Enabled;running=@($t.GetInstances(0)).Count;lastRun=$t.LastRunTime.ToString("o");lastResult=$t.LastTaskResult}|ConvertTo-Json -Compress',
  ]));
}

assert.equal(hash(payload),'1436119e4844b37536fdb2b9b2aeb04bc6aa7ce8772137bffe405a894f15a842');
assert.equal(hash(manifest),'09eaa6d999eee7152f5773c28a8579c7535fcb7abd014f58a73f1ff0b31217ef');
assert.ok(!existsSync(report),'Worker report already exists');
const initial = scheduler('inspect');
assert.ok(initial.enabled && initial.running===0 && new Date(initial.lastRun).getFullYear()<=2000);
const store = mkdtempSync('C:\\ProgramData\\EnterpriseAgentA1-DevelopmentSigners\\a2-dispatch-');
const directories = {requests:join(store,'requests'),responses:join(store,'responses')};
mkdirSync(directories.requests);
mkdirSync(directories.responses);
const keys = generateKeyPairSync('ed25519');
const source = readFileSync(join(root,'after.py'));
const binding = {task:nonce,revision:1,proposalFingerprint:hash(manifest),
  executionScopeFingerprint:hash(join(root,'contained-policy-v6.json')),actionId:'dispatch-fixed-v6',checkId:'arithmetic',workerSid:worker,sourceSha256:hash(join(root,'after.py'))};
const pending = createA2WorkerClient(directories,keys.publicKey).verify(binding,root,new AbortController().signal);
const requestId = readdirSync(directories.requests)[0].replace(/\.json$/,'');
const run = respondToA2Check(directories,requestId,{binding,isolatedRoot:root},async()=>{
  scheduler('start');
  const deadline=Date.now()+40000;
  let state;
  do {
    await delay(500);
    state=scheduler('inspect');
  } while(Date.now()<deadline && (!existsSync(report)||state.running!==0));
  assert.ok(existsSync(report)&&state.running===0&&state.lastRun!==initial.lastRun&&state.lastResult===0,'Worker stop or report unconfirmed');
  const observation=JSON.parse(readFileSync(report,'utf8'));
  assert.equal(observation.sid,worker);
  assert.equal(observation.lifecycle.length,2);
  assert.equal(observation.lifecycle[0].event,'started');
  assert.equal(observation.lifecycle[1].event,'drained');
  const [before,after]=observation.checks;
  assert.deepEqual(before,{phase:'before',sourceSha256:hash(join(root,'before.py')),checks:[false,false,false,true],exit:1});
  assert.deepEqual(after,{phase:'after',sourceSha256:binding.sourceSha256,checks:[true,true,true,true],exit:0});
  return {binding,checker:after,lifecycle:observation.lifecycle[1]};
},keys.privateKey);
const [,signed] = await Promise.all([run,pending]);
assert.equal(assessA2Verification(binding,source,signed,keys.publicKey),'verified');
assert.equal(scheduler('disable').enabled,false);
const result={status:'a2-owner-dispatched-fixture-verified',fixtureOnly:true,requestId,binding,reportSha256:hash(report),taskDisabled:true};
writeFileSync('.genesis/local/a2-owner-dispatch-result.json',JSON.stringify(result,null,2),{flag:'wx'});
console.log(JSON.stringify(result,null,2));
