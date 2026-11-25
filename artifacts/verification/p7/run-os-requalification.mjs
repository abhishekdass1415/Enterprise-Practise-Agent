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
import { guestEvents,guestProbe,cleanupGuestBits } from '../p3/guest-network-probes.mjs';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pointer=json('.genesis/local/p7-os-requalification-runner.json'),bundle=pointer.bundle;
assert.match(bundle,/^C:\\ProgramData\\EnterpriseAgentP7Check-[a-f0-9]{32}$/);
const m=json(path.join(bundle,'manifest.json')),receipt=json(path.join(bundle,'authority/receipt.json')),target=json(path.join(bundle,'guest-network-target.json'));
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
}
function task(operation){
  assert.ok(['start','inspect','remove'].includes(operation));
  const code=`$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();$f=$s.GetFolder('\\');$t=$f.GetTask('EnterpriseAgentP7Check-${m.nonce}');$d=$t.Definition;$sid=if($d.Principal.UserId -match '^S-1-5-'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value};if($sid -ne '${m.workerSid}' -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Actions.Item(1).Path -ne '${m.node}' -or $d.Actions.Item(1).Arguments -ne '"${bundle}\\worker.mjs"' -or $d.Actions.Item(1).WorkingDirectory -ne '${bundle}'){throw 'Fixed task changed'};`;
  if(operation==='start')return ps(code+`if(!$t.Enabled -or @($t.GetInstances(0)).Count -ne 0){throw 'Task unavailable'};$null=$t.Run($null);$t.Enabled=$false;'started-disabled'`);
  if(operation==='remove')return ps(code+`if($t.Enabled -or @($t.GetInstances(0)).Count -ne 0){throw 'Task not stopped'};$f.DeleteTask('EnterpriseAgentP7Check-${m.nonce}',0);'removed'`);
  return Number(ps(code+'@($t.GetInstances(0)).Count'));
}
guard();assert.ok(process.stdin.isTTY&&process.stdout.isTTY,'Interactive owner approval required');
const baselinePreflight=JSON.parse(execFileSync(process.execPath,[path.resolve('artifacts/verification/p7/verify-requalification-target.mjs')],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:65536}));assert.equal(baselinePreflight.status,'selected-development-target-preflight-pass');
const identity=JSON.parse(ps("$i=[Security.Principal.WindowsIdentity]::GetCurrent();$o=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';@{sid=$i.User.Value;admin=[Security.Principal.WindowsPrincipal]::new($i).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator);build=$o.CurrentBuildNumber;ubr=$o.UBR}|ConvertTo-Json -Compress"));
assert.equal(identity.sid,m.ownerSid);assert.equal(identity.admin,false);assert.equal(identity.build,'26300');assert.equal(identity.ubr,9818);
assert.equal(fs.existsSync(path.join(bundle,'authority/execution-approval.json')),false,'Consumed plan; inspect, never replay');
assert.equal(wsl('/usr/bin/wslinfo','--networking-mode'),'nat');assert.equal(wsl('sha256sum',m.guestPython.path).split(/\s+/)[0],m.guestPython.sha256);
const addresses=JSON.parse(wsl('ip','-j','addr','show','dev','eth0'))[0].addr_info;assert.ok(addresses.some(a=>a.local===target.ipv4));assert.ok(addresses.some(a=>a.local===target.ipv6));
const scope=Number(ps(`$ErrorActionPreference='Stop';$i=@(Get-NetIPAddress -IPAddress '${m.hostGateway}' -AddressFamily IPv4);if($i.Count -ne 1){throw 'Interface changed'};$i[0].InterfaceIndex`));assert.equal(scope,target.windowsScope);
console.log(fs.readFileSync(path.join(bundle,'authority/review.md'),'utf8'));
const rl=readline.createInterface({input:process.stdin,output:process.stdout});const answer=await rl.question('Type APPROVE to run this exact one-use qualification, otherwise cancel: ');rl.close();if(answer!=='APPROVE'){console.log('Not approved; nothing started');process.exit(0);}
guard();publishRecord(path.join(bundle,'authority/execution-approval.json'),{source:'human-terminal',nonce:m.nonce,planSha256:m.planSha256,manifestSha256:receipt.manifestSha256,at:new Date().toISOString()});
publishRecord(path.join(bundle,'authority/baseline-preflight.json'),baselinePreflight);
const epoch=randomUUID(),guestDirectory='/tmp/epa-p7-requalification-'+m.nonce,guestScript='/mnt/c/ProgramData/EnterpriseAgentP7Check-'+m.nonce+'/wsl-network-fixture.py';
assert.equal(wsl('sha256sum',guestScript).split(/\s+/)[0],m.files['wsl-network-fixture.py']);
let guest,guestClosed,guestReady=false,heartbeat,sequence=0,launched=false,cleanup=false,success=false,failure=null,events=null;
const abort=new AbortController(),cancel=()=>{abort.abort();console.log('Cancellation requested; no replay; preserving effects/evidence.');};process.on('SIGINT',cancel);
const renew=active=>renewControl(path.join(bundle,'control/lease.json'),controlRecord(m.nonce,epoch,++sequence,active));
try{
  guest=spawn('wsl.exe',['-d','Ubuntu','-u','root','--exec',m.guestPython.path,guestScript,'--ipv4',target.ipv4,'--ipv6',target.ipv6,'--nonce',m.nonce,'--out',guestDirectory,'--seconds','1800','--http4',String(target.http4),'--http6',String(target.http6)],{stdio:['ignore','pipe','pipe'],windowsHide:true});
  let guestOutput='',guestError='';guest.stdout.on('data',b=>{guestOutput=(guestOutput+b).slice(-65536);});guest.stderr.on('data',b=>{guestError=(guestError+b).slice(-65536);});
  guestClosed=new Promise((resolve,reject)=>{guest.once('error',reject);guest.once('close',code=>resolve({code,stdout:guestOutput,stderr:guestError}));});
  for(let i=0;i<50;i++){abort.signal.throwIfAborted();try{const ready=JSON.parse(wsl('cat',guestDirectory+'/ready.json'));assert.equal(ready.nonce,m.nonce);assert.equal(ready.ipv4,target.ipv4);assert.equal(ready.ipv6,target.ipv6);assert.equal(ready.http4,target.http4);assert.equal(ready.http6,target.http6);guestReady=true;publishRecord(path.join(bundle,'authority/guest-readiness.json'),ready);break;}catch{if(guest.exitCode!==null)throw new Error('Guest did not start: '+guestError.slice(-500));await delay(200);}}
  assert.equal(guestReady,true);publishRecord(path.join(bundle,'control/wsl-hold-stop'),{nonce:m.nonce,purpose:'Receiver now keeps VM alive'});await guestEvents(target);guard();abort.signal.throwIfAborted();renew(true);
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
  if(!fs.existsSync(path.join(bundle,'control/wsl-hold-stop')))try{publishRecord(path.join(bundle,'control/wsl-hold-stop'),{nonce:m.nonce,purpose:'Stop preparation idle hold'});}catch{}
  if(heartbeat)clearInterval(heartbeat);try{renew(false);}catch{}
  let workerStopped=!launched,guestStopped=false;
  if(launched){for(let i=0;i<80;i++){try{if(fs.existsSync(path.join(bundle,'reports/stopped.json'))&&task('inspect')===0){workerStopped=true;break;}}catch{}await delay(200);}}
  if(success&&workerStopped&&launched){try{cleanup=task('remove')==='removed';}catch{}}
  if(guestReady){try{wsl('touch',guestDirectory+'/stop');const stopped=await Promise.race([guestClosed,delay(15000).then(()=>{throw new Error('Guest exit uncertain');})]);assert.equal(stopped.code,0);assert.equal(JSON.parse(wsl('cat',guestDirectory+'/stopped.json')).nonce,m.nonce);guestStopped=true;publishRecord(path.join(bundle,'authority/guest-exit.json'),stopped);}catch(e){failure=(failure??'')+'; '+String(e.message);}}
  process.removeListener('SIGINT',cancel);
  const outcome=success&&workerStopped&&guestStopped&&cleanup&&!abort.signal.aborted?'verified':'unverified';
  publishRecord(path.join(bundle,'authority/final.json'),{outcome,purpose:'development backend requalification only',nonce:m.nonce,baseline:'26300.9818',planSha256:m.planSha256,manifestSha256:receipt.manifestSha256,workerStopped,guestStopped,taskRemoved:cleanup,failure,at:new Date().toISOString(),limitations:['No fleet or measured-team readiness inference','Independent human review remains required']});
  console.log(JSON.stringify({outcome,evidence:path.join(bundle,'authority/final.json'),workerStopped,guestStopped,taskRemoved:cleanup,failure}));if(outcome!=='verified')process.exitCode=2;
}
