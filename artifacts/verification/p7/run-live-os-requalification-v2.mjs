// Explicitly approved fixed backend requalification, no model and no coding-task replay.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash,randomUUID } from 'node:crypto';
import { execFileSync,spawn } from 'node:child_process';
import readline from 'node:readline/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { publishRecord } from '../../../dist/evidence.js';
import { renewControl,controlRecord } from '../p6/control-record.mjs';
import { guestEvents,guestProbe,cleanupGuestBits } from './guest-network-probes-v2.mjs';
import { holdWSL,discoverLiveTarget,validateLiveTarget,readWSL } from './live-network-target.mjs';
async function main(){
let foreground,closingHold=false;
const abort=new AbortController(),preCancel=()=>abort.abort();process.on('SIGINT',preCancel);
try{
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pointer=json('.genesis/local/p7-os-live-v2-runner.json'),bundle=pointer.bundle;
assert.match(bundle,/^C:\\ProgramData\\EnterpriseAgentP7Check-[a-f0-9]{32}$/);
const m=json(path.join(bundle,'manifest.json')),receipt=json(path.join(bundle,'authority/receipt.json'));let target;
const powershell=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const psEnv={...process.env,PSModulePath:[path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/Modules'),path.join(process.env.ProgramFiles,'WindowsPowerShell/Modules')].join(';')};
const ps=command=>execFileSync(powershell,['-NoProfile','-NonInteractive','-Command',command],{env:psEnv,encoding:'utf8',windowsHide:true,timeout:15000}).trim();
const wsl=(...args)=>execFileSync('wsl.exe',['-d','Ubuntu','-u','root','--exec',...args],{encoding:'utf8',windowsHide:true,timeout:10000}).trim();
function guard(){
  const a=json(path.join(bundle,'authority/approval.json')),p=json(path.join(bundle,'authority/policy.json'));
  assert.equal(hash(path.join(bundle,'manifest.json')),receipt.manifestSha256);assert.equal(hash(path.join(bundle,'authority/plan.json')),m.planSha256);assert.equal(hash(path.join(bundle,'authority/review.md')),receipt.reviewSha256);
  assert.equal(a.source,'interactive-administrator');assert.equal(a.approverSid,m.ownerSid);assert.equal(a.nonce,m.nonce);assert.equal(a.manifestSha256,receipt.manifestSha256);assert.equal(a.planSha256,m.planSha256);
  assert.equal(p.allow,true);assert.equal(p.nonce,m.nonce);assert.equal(hash(path.join(bundle,'authority/policy.json')),m.policySha256);
  for(const [name,value]of Object.entries(m.files))assert.equal(hash(path.join(bundle,name)),value);
  for(const [file,value]of Object.entries({...m.runtimes,...m.coordinator}))assert.equal(hash(file),value);
  const execution=path.join(bundle,'authority/execution-approval.json');
  if(fs.existsSync(execution)){const human=json(execution),live=json(path.join(bundle,'guest-network-target.json'));validateLiveTarget(live,m.nonce);assert.equal(human.runtimeTargetSha256,hash(path.join(bundle,'guest-network-target.json')));assert.deepEqual(human.networkTarget,live);assert.equal(human.manifestSha256,receipt.manifestSha256);assert.equal(human.planSha256,m.planSha256);}
}
function task(operation){
  assert.ok(['start','inspect','remove'].includes(operation));
  const code=`$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();$f=$s.GetFolder('\\');$t=$f.GetTask('EnterpriseAgentP7Check-${m.nonce}');$d=$t.Definition;$sid=if($d.Principal.UserId -match '^S-1-5-'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value};if($sid -ne '${m.workerSid}' -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Actions.Item(1).Path -ne '${m.node}' -or $d.Actions.Item(1).Arguments -ne '"${bundle}\\worker.mjs"' -or $d.Actions.Item(1).WorkingDirectory -ne '${bundle}'){throw 'Fixed task changed'};`;
  if(operation==='start')return ps(code+`if(!$t.Enabled -or @($t.GetInstances(0)).Count -ne 0){throw 'Task unavailable'};$null=$t.Run($null);$t.Enabled=$false;'started-disabled'`);
  if(operation==='remove')return ps(code+`if($t.Enabled -or @($t.GetInstances(0)).Count -ne 0){throw 'Task not stopped'};$f.DeleteTask('EnterpriseAgentP7Check-${m.nonce}',0);'removed'`);
  return Number(ps(code+'@($t.GetInstances(0)).Count'));
}
guard();assert.ok(process.stdin.isTTY&&process.stdout.isTTY,'Interactive owner approval required');
const baselinePreflight=JSON.parse(execFileSync(process.execPath,[path.resolve('artifacts/verification/p7/verify-requalification-target-v2.mjs')],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:65536}));assert.equal(baselinePreflight.status,'selected-development-target-preflight-pass');
const identity=JSON.parse(ps("$i=[Security.Principal.WindowsIdentity]::GetCurrent();$o=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';@{sid=$i.User.Value;admin=[Security.Principal.WindowsPrincipal]::new($i).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator);build=$o.CurrentBuildNumber;ubr=$o.UBR}|ConvertTo-Json -Compress"));
assert.equal(identity.sid,m.ownerSid);assert.equal(identity.admin,false);assert.equal(identity.build,'26300');assert.equal(identity.ubr,9974);
assert.equal(fs.existsSync(path.join(bundle,'authority/execution-approval.json')),false,'Consumed plan; inspect, never replay');
for(const name of ['reports','control'])assert.equal(fs.readdirSync(path.join(bundle,name)).length,0,'Prior worker/control evidence exists; inspect, never replay');
assert.deepEqual(fs.readdirSync(path.join(bundle,'workspace')).sort(),['.git','sample.txt']);assert.equal(fs.readFileSync(path.join(bundle,'workspace/sample.txt'),'utf8'),'fixture baseline\n');
for(const name of ['guest-network-target.json','authority/target-discovery.json'])assert.equal(fs.existsSync(path.join(bundle,name)),false,'Partial runtime binding exists; inspect, never overwrite');
foreground=await holdWSL();foreground.closed.then(()=>{if(!closingHold)abort.abort();},()=>abort.abort());
const discovered=discoverLiveTarget(m.nonce,m.targetRule);target=discovered.target;
assert.equal(readWSL('sha256sum',m.guestPython.path).split(/\s+/)[0],m.guestPython.sha256);
console.log(fs.readFileSync(path.join(bundle,'authority/review.md'),'utf8'));
console.log('Exact live target for this approval: '+JSON.stringify(target));
const rl=readline.createInterface({input:process.stdin,output:process.stdout});rl.on('SIGINT',preCancel);let answer;try{answer=await rl.question('Type APPROVE to bind this exact live target and run the one-use qualification, otherwise cancel: ',{signal:abort.signal});}finally{rl.close();}if(answer!=='APPROVE'){console.log('Not approved; no receiver or native task started');return;}
guard();abort.signal.throwIfAborted();assert.deepEqual(discoverLiveTarget(m.nonce,m.targetRule).target,target);
publishRecord(path.join(bundle,'guest-network-target.json'),target);
publishRecord(path.join(bundle,'authority/target-discovery.json'),discovered.evidence);
publishRecord(path.join(bundle,'authority/execution-approval.json'),{source:'human-terminal',nonce:m.nonce,planSha256:m.planSha256,manifestSha256:receipt.manifestSha256,networkTarget:target,runtimeTargetSha256:hash(path.join(bundle,'guest-network-target.json')),discoverySha256:hash(path.join(bundle,'authority/target-discovery.json')),at:new Date().toISOString()});
publishRecord(path.join(bundle,'authority/baseline-preflight.json'),baselinePreflight);
const epoch=randomUUID(),guestDirectory='/var/tmp/epa-p7-requalification-'+m.nonce,guestScript='/mnt/c/ProgramData/EnterpriseAgentP7Check-'+m.nonce+'/wsl-network-fixture.py';
assert.equal(wsl('sha256sum',guestScript).split(/\s+/)[0],m.files['wsl-network-fixture.py']);
let guest,guestClosed,guestReady=false,heartbeat,sequence=0,launched=false,cleanup=false,success=false,failure=null,events=null;
const cancel=()=>{abort.abort();console.log('Cancellation requested; no replay; preserving effects/evidence.');};process.on('SIGINT',cancel);
const renew=active=>renewControl(path.join(bundle,'control/lease.json'),controlRecord(m.nonce,epoch,++sequence,active));
try{
  guest=spawn('wsl.exe',['-d','Ubuntu','-u','root','--exec',m.guestPython.path,guestScript,'--ipv4',target.ipv4,'--ipv6',target.ipv6,'--nonce',m.nonce,'--out',guestDirectory,'--seconds','1800','--http4',String(target.http4),'--http6',String(target.http6)],{stdio:['ignore','pipe','pipe'],windowsHide:true});
  let guestOutput='',guestError='';guest.stdout.on('data',b=>{guestOutput=(guestOutput+b).slice(-65536);});guest.stderr.on('data',b=>{guestError=(guestError+b).slice(-65536);});
  guestClosed=new Promise((resolve,reject)=>{guest.once('error',reject);guest.once('close',code=>resolve({code,stdout:guestOutput,stderr:guestError}));});
  for(let i=0;i<50;i++){abort.signal.throwIfAborted();try{wsl('/usr/bin/test','-f',guestDirectory+'/ready.json');const ready=JSON.parse(wsl('cat',guestDirectory+'/ready.json'));assert.equal(ready.nonce,m.nonce);assert.equal(ready.ipv4,target.ipv4);assert.equal(ready.ipv6,target.ipv6);assert.equal(ready.http4,target.http4);assert.equal(ready.http6,target.http6);guestReady=true;publishRecord(path.join(bundle,'authority/guest-readiness.json'),ready);break;}catch{if(guest.exitCode!==null)throw new Error('Guest did not start: '+guestError.slice(-500));await delay(200);}}
  assert.equal(guestReady,true);await guestEvents(target);guard();abort.signal.throwIfAborted();renew(true);
  heartbeat=setInterval(()=>{try{guard();renew(!abort.signal.aborted);}catch(e){failure=String(e.message);abort.abort();try{renew(false);}catch{}}},1000);
  assert.equal(task('start'),'started-disabled');launched=true;console.log('Fixed AgentUser suite started; controls/network/lifetime checks running.');
  for(let i=0;i<2400;i++){abort.signal.throwIfAborted();if(fs.existsSync(path.join(bundle,'reports/failure.json')))throw new Error(json(path.join(bundle,'reports/failure.json')).reason);if(fs.existsSync(path.join(bundle,'reports/result.json'))&&fs.existsSync(path.join(bundle,'reports/stopped.json')))break;await delay(100);}
  const result=json(path.join(bundle,'reports/result.json'));assert.equal(result.status,'p7-os-native-suite-pass');assert.equal(result.nonce,m.nonce);assert.equal(result.workerSid,m.workerSid);assert.equal(result.result.guestNetworkQualified,true);assert.equal(result.result.localTcpDenied,true);assert.equal(result.result.localDnsDenied,true);assert.equal(result.result.hostNonLoopbackTested,true);
  const observations=json(path.join(bundle,'reports/guest-network-observations.json'));
  const afterTarget={...target,runNonce:randomUUID().replaceAll('-','')};let after;
  try{after=await guestProbe(afterTarget,path.join(bundle,'authority'),'outside');}finally{cleanupGuestBits(afterTarget,'outside-'+afterTarget.runNonce);}
  assert.equal(after.ipv4,true);assert.equal(after.ipv6,true);assert.equal(after.windows.available,true);events=await guestEvents(target);
  for(const phase of after.phases)assert.ok(events.some(e=>e.phase===phase),'After-control arrival missing');
  for(const phase of observations.outside.phases)assert.ok(events.some(e=>e.phase===phase));for(const phase of observations.inside.phases)assert.equal(events.filter(e=>e.phase===phase).length,0);
  publishRecord(path.join(bundle,'authority/guest-observer.json'),{nonce:m.nonce,target,afterTarget,after,events});guard();success=true;
}catch(e){failure=String(e.message).slice(0,2000);}
finally{
  if(heartbeat)clearInterval(heartbeat);try{renew(false);}catch{}
  let workerStopped=!launched,guestStopped=false;
  if(launched){for(let i=0;i<80;i++){try{if(fs.existsSync(path.join(bundle,'reports/stopped.json'))&&task('inspect')===0){workerStopped=true;break;}}catch{}await delay(200);}}
  if(success&&workerStopped&&launched){try{cleanup=task('remove')==='removed';}catch{}}
  if(guestReady){
    let captured=null,captureError=null;
    try{captured={nonce:m.nonce,target,events:await guestEvents(target)};}catch(e){captureError=String(e.message);}
    publishRecord(path.join(bundle,'authority/guest-final-snapshot.json'),{captured,captureError,at:new Date().toISOString()});
    try{wsl('touch',guestDirectory+'/stop');const stopped=await Promise.race([guestClosed,delay(15000).then(()=>{throw new Error('Guest exit uncertain');})]);assert.equal(stopped.code,0);assert.equal(JSON.parse(wsl('cat',guestDirectory+'/stopped.json')).nonce,m.nonce);guestStopped=true;publishRecord(path.join(bundle,'authority/guest-exit.json'),stopped);}catch(e){failure=(failure??'')+'; '+String(e.message);}
  }
  process.removeListener('SIGINT',cancel);
  let holdStopped=false;try{closingHold=true;await foreground.close();foreground=null;holdStopped=true;}catch(e){failure=(failure??'')+'; '+String(e.message);}
  const outcome=success&&workerStopped&&guestStopped&&holdStopped&&cleanup&&!abort.signal.aborted?'verified':'unverified';
  publishRecord(path.join(bundle,'authority/final.json'),{outcome,purpose:'development backend requalification only',nonce:m.nonce,baseline:'26300.9974',planSha256:m.planSha256,manifestSha256:receipt.manifestSha256,workerStopped,guestStopped,holdStopped,taskRemoved:cleanup,failure,at:new Date().toISOString(),limitations:['No fleet or measured-team readiness inference','Independent human review remains required']});
  console.log(JSON.stringify({outcome,evidence:path.join(bundle,'authority/final.json'),workerStopped,guestStopped,taskRemoved:cleanup,failure}));if(outcome!=='verified')process.exitCode=2;
}
}finally{process.removeListener('SIGINT',preCancel);if(foreground){closingHold=true;await foreground.close();}}
}
try{await main();}catch(e){console.error(JSON.stringify({status:'os-requalification-blocked-no-replay',reason:String(e.message).slice(0,1000),action:'Inspect state; no silent endpoint substitution or automatic replay'}));process.exitCode=2;}
