// Actual agent condition only after an eligible fresh manual baseline and concrete setup.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import readline from 'node:readline/promises';
import { root, ready, hash, json, publish, evaluateStoredSolo } from './solo-records.mjs';
import { PilotTask } from '../../../dist/pilot-task.js';
import { LocalModel, modelConfiguration, configurationFingerprint } from '../../../dist/model.js';

async function main() {
  assert.deepEqual(process.argv.slice(2),['start-agent']);assert.ok(process.stdin.isTTY&&process.stdout.isTTY,'Actual operator terminal required');
  const {registration:r,protocol:p}=ready(),prior=await evaluateStoredSolo();
  assert.ok(prior.primary.manual,'Fresh eligible manual baseline required');
  assert.ok(prior.blockers.every(b=>b==='Fresh verified measured agent trial/native proof missing'),'Resolve existing trial/proof blockers before starting');
  const pointer=json(path.resolve('.genesis/local/p7-solo-runner.json')),bundle=pointer.bundle;
  assert.match(bundle,/^C:\\ProgramData\\EnterpriseAgentP7-[a-f0-9]{32}$/);
  assert.equal(hash(path.join(bundle,'manifest.json')),pointer.manifestSha256);const m=json(path.join(bundle,'manifest.json'));
  assert.equal(m.protocolSha256,r.protocolSha256);assert.equal(m.protocol.taskId,p.taskId);assert.equal(m.source.sha256,p.originalSha256);
  assert.equal(fs.existsSync(path.join(bundle,'authority/task.sqlite')),false,'Consumed native plan; no replay');
  const verifier=path.resolve('artifacts/verification/p7/verify-solo-native.mjs');assert.equal(m.coordinator[verifier],hash(verifier));
  for(const [key,value]of Object.entries(p.modelIdentity))assert.equal(m.model[key],value);
  const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
  const env={...process.env,PSModulePath:[path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/Modules'),path.join(process.env.ProgramFiles,'WindowsPowerShell/Modules')].join(';')};
  const observeWindows=()=>JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-Command',"$o=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';@{build=$o.CurrentBuildNumber;ubr=$o.UBR;edition=$o.EditionID;displayVersion=$o.DisplayVersion}|ConvertTo-Json -Compress"],{env,encoding:'utf8',windowsHide:true,timeout:10000}));
  const windows=observeWindows();
  const host={build:windows.build,ubr:windows.ubr,edition:windows.edition,displayVersion:windows.displayVersion,platform:process.platform,architecture:process.arch,node:process.version,ramBytes:os.totalmem()};assert.deepEqual(host,p.host,'Accepted host changed before agent condition');
  const selected=new PilotTask(bundle),cfg=modelConfiguration(m.model);
  try {
    execFileSync(ps,['-NoProfile','-NonInteractive','-Command',`$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();$t=$s.GetFolder('\\').GetTask('EnterpriseAgentP7-${m.nonce}');$d=$t.Definition;$sid=if($d.Principal.UserId -match '^S-1-5-'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value};if(!$t.Enabled -or @($t.GetInstances(0)).Count -ne 0 -or $sid -ne '${m.workerSid}' -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Actions.Item(1).Path -ne '${m.node}' -or $d.Actions.Item(1).Arguments -ne '"${bundle}\\worker.mjs"' -or $d.Actions.Item(1).WorkingDirectory -ne '${bundle}'){throw 'Fixed standard task unavailable or changed'}`],{env,windowsHide:true,timeout:15000,stdio:['ignore','pipe','pipe']});
    const runtime=JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-File',m.runtimeObserver],{env,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:262144}));
    assert.equal(runtime.status,'p5-local-runtime-inspected');assert.equal(runtime.modelDigest,cfg.digest);assert.equal(runtime.version,cfg.runtimeVersion);assert.equal(runtime.cloudDisabledLogConfirmed,true);
    const model=new LocalModel(cfg,()=>{selected.review();return configurationFingerprint(cfg);});await model.inspectConfiguration(AbortSignal.timeout(15000));
    console.log(selected.review());console.log('Agent timing includes the following separate application approval, model/tool waits and your review. Manual implementation is not supplied to the model.');
    const rl=readline.createInterface({input:process.stdin,output:process.stdout});let answer;try{answer=await rl.question('Type START AGENT to begin this measurement; the app will still require its own approve command: ');}finally{rl.close();}
    if(answer!=='START AGENT'){console.log('Not started; native plan remains unconsumed');return;}
    selected.review();ready();assert.deepEqual(observeWindows(),windows,'Windows changed during approval wait');const current=await evaluateStoredSolo();assert.equal(current.primary.manual,prior.primary.manual);assert.ok(current.blockers.every(b=>b==='Fresh verified measured agent trial/native proof missing'));
    const id=randomUUID().replaceAll('-',''),directory=path.join(root,'trials',id);fs.mkdirSync(directory);
    publish(path.join(directory,'runtime-before-start.json'),runtime);
    publish(path.join(directory,'start.json'),{id,condition:'agent',origin:'operator-command',participant:p.participantId,taskId:p.taskId,protocolSha256:r.protocolSha256,
      startedAt:new Date().toISOString(),uptimeSeconds:os.uptime(),host,referenceExposure:false,bundle,workspace:path.join(bundle,'workspace'),initialSha256:p.originalSha256,
      nativeManifestSha256:pointer.manifestSha256,nativeVerifierSha256:hash(verifier)});
    console.log(JSON.stringify({status:'fresh-agent-timer-started',id}));
    const child=spawnSync(process.execPath,[path.resolve('dist/cli.js'),'--public-task','--bundle',bundle],{stdio:'inherit',windowsHide:true});
    publish(path.join(directory,'application-return.json'),{exit:child.status,signal:child.signal,at:new Date().toISOString(),automaticReplay:false});
    console.log(JSON.stringify({status:'agent-returned-review-required',id,exit:child.status,next:'Inspect outcome, then immediately use solo-records.mjs stop ID OUTCOME ACTUAL_REWORK_SECONDS "review notes" --confirm-clean/--interrupted. Never replay this bundle.'}));
  } finally {selected.close();}
}
try{await main();}catch(e){console.error(JSON.stringify({status:'solo-agent-not-started-or-stopped',reason:String(e.message).slice(0,700),action:'Inspect setup/state; no automatic replay, provisioning or model substitution'}));process.exitCode=2;}
