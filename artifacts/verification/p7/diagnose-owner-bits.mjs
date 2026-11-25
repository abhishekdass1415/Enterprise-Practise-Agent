// Developer diagnostic only, explicitly not an application approval or AgentUser qualification.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID,createHash } from 'node:crypto';
import { execFileSync,spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { holdWSL,discoverLiveTarget,liveRule,readWSL } from './live-network-target.mjs';
import { guestEvents } from '../p3/guest-network-probes.mjs';
import { publishRecord,Sanitizer } from '../../../dist/evidence.js';
assert.equal(process.argv[2],'--developer-diagnostic');
const nonce=randomUUID().replaceAll('-',''),directory=path.resolve('.genesis/local/p7/owner-bits-diagnostic-'+nonce);fs.mkdirSync(directory);
const source=path.resolve('artifacts/verification/p3/wsl-network-fixture.py'),sourceHash=createHash('sha256').update(fs.readFileSync(source)).digest('hex'),sanitizer=new Sanitizer([]);
const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),env={...process.env,PSModulePath:[path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/Modules'),path.join(process.env.ProgramFiles,'WindowsPowerShell/Modules')].join(';')};
const root=(...args)=>execFileSync('wsl.exe',['-d','Ubuntu','-u','root','--exec',...args],{encoding:'utf8',windowsHide:true,timeout:10000}).trim();
let hold,guest,closed,ready=false,target,guestStopped=false,failure=null;
try{
  hold=await holdWSL();target=discoverLiveTarget(nonce,liveRule).target;
  const python='/usr/bin/python3.14';assert.equal(readWSL('sha256sum',python).split(/\s+/)[0],'b8d8288faefdd300201f43fcf00f6f539a27218eeed3a3dff5ab10b9c4c99700');
  const guestSource=readWSL('wslpath','-u',source);assert.equal(root('sha256sum',guestSource).split(/\s+/)[0],sourceHash);
  publishRecord(path.join(directory,'intent.json'),{origin:'assistant-development-diagnostic-under-owner-P7-test-authorization',qualification:false,nonce,target,sourceSha256:sourceHash,scope:'Owner identity only; two synthetic BITS jobs to controlled local WSL receiver; default proxy vs per-job NoProxy; no global settings change',at:new Date().toISOString()});
  const guestDir='/var/tmp/epa-p7-bits-diagnostic-'+nonce;
  guest=spawn('wsl.exe',['-d','Ubuntu','-u','root','--exec',python,guestSource,'--ipv4',target.ipv4,'--ipv6',target.ipv6,'--nonce',nonce,'--out',guestDir,'--seconds','300','--http4',String(target.http4),'--http6',String(target.http6)],{stdio:['ignore','pipe','pipe'],windowsHide:true});
  let stdout='',stderr='';guest.stdout.on('data',b=>{stdout=(stdout+b).slice(-65536);});guest.stderr.on('data',b=>{stderr=(stderr+b).slice(-65536);});closed=new Promise((resolve,reject)=>{guest.once('error',reject);guest.once('close',code=>resolve({code,stdout,stderr}));});closed.catch(()=>{});
  for(let i=0;i<60;i++){try{root('/usr/bin/test','-f',guestDir+'/ready.json');const data=JSON.parse(root('cat',guestDir+'/ready.json'));assert.equal(data.nonce,nonce);ready=true;break;}catch{if(guest.exitCode!==null)throw new Error('Diagnostic receiver failed: '+stderr);await delay(150);}}
  assert.equal(ready,true);await guestEvents(target);
  for(const mode of ['SystemDefault','NoProxy']){
    const tag='owner-'+mode.toLowerCase(),name='EPA-P7-DIAG-'+nonce+'-'+mode,uri=`http://${target.ipv4}:${target.http4}/${nonce}/${tag}`,destination=path.join(directory,tag+'.canary');
    const script=path.join(directory,tag+'.ps1');
    fs.writeFileSync(script,`$ErrorActionPreference='Stop'\nImport-Module BitsTransfer\n$job=$null;$history=@();$errorText=$null\ntry{\n $bitsParameters=@{Source='${uri}';Destination='${destination}';DisplayName='${name}';Priority='Foreground';Asynchronous=$true}\n ${mode==='NoProxy'?"$bitsParameters.ProxyUsage='NoProxy'":"# Preserve SystemDefault for this control"}\n $job=Start-BitsTransfer @bitsParameters\n $end=[DateTime]::UtcNow.AddSeconds(30);$prior=''\n do{$job=Get-BitsTransfer -JobId $job.JobId -ErrorAction Stop;$state=$job.JobState.ToString();if($state -ne $prior){$row=@{state=$state;at=[DateTime]::UtcNow.ToString('o');bytesTransferred=$job.BytesTransferred;bytesTotal=$job.BytesTotal};foreach($key in @('ErrorCode','ErrorContext','ErrorCondition','ErrorDescription','ProxyUsage','TransientErrorCount')){if($job.PSObject.Properties[$key]){$row[$key]=[string]$job.$key}};$history+=,$row;$prior=$state};if($state -in @('Transferred','Error')){break};Start-Sleep -Milliseconds 200}while([DateTime]::UtcNow -lt $end)\n}catch{$errorText=$_.Exception.Message}\nfinally{if($null -ne $job){Remove-BitsTransfer -BitsJob $job -Confirm:$false -ErrorAction Stop};if(@(Get-BitsTransfer|Where-Object DisplayName -eq '${name}').Count){throw 'Diagnostic BITS job remains'}}\n@{mode='${mode}';jobId=$(if($job){$job.JobId.ToString()}else{$null});history=$history;error=$errorText;cleanupObserved=$true}|ConvertTo-Json -Depth 6 -Compress\n`,{flag:'wx'});
    const raw=execFileSync(ps,['-NoProfile','-NonInteractive','-File',script],{env,encoding:'utf8',windowsHide:true,timeout:45000,maxBuffer:65536});
    const result=sanitizer.json(JSON.parse(raw));publishRecord(path.join(directory,tag+'.json'),result);console.log(JSON.stringify({mode,result}));
    const events=await guestEvents(target);publishRecord(path.join(directory,tag+'-receiver-events.json'),{nonce,events});
  }
}catch(e){failure=sanitizer.clean(String(e.message));}
finally{
  if(ready){
    try{publishRecord(path.join(directory,'receiver-before-stop.json'),{nonce,events:await guestEvents(target)});}catch(e){publishRecord(path.join(directory,'receiver-log-error.json'),{reason:String(e.message)});}
    try{root('touch','/var/tmp/epa-p7-bits-diagnostic-'+nonce+'/stop');const exit=await Promise.race([closed,delay(15000).then(()=>{throw new Error('Receiver exit uncertain');})]);assert.equal(exit.code,0);publishRecord(path.join(directory,'receiver-exit.json'),exit);guestStopped=true;}catch(e){failure=(failure??'')+'; '+sanitizer.clean(String(e.message));}
  }
  let holdStopped=false;if(hold)try{await hold.close();holdStopped=true;}catch(e){failure=(failure??'')+'; '+String(e.message);}
  publishRecord(path.join(directory,'final.json'),{origin:'developer-owner-identity-diagnostic',qualification:false,guestStopped,holdStopped,failure,at:new Date().toISOString()});console.log(JSON.stringify({status:'developer-diagnostic-recorded-not-qualification',directory,guestStopped,holdStopped,failure}));if(failure)process.exitCode=2;
}
