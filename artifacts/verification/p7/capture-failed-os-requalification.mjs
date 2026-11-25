// Retain failure and diagnostic evidence; never retries a job or counts missing logs as zero arrivals.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { publishRecord } from '../../../dist/evidence.js';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const r=json('.genesis/local/p7-os-live-runner.json'),bundle=r.bundle;assert.equal(r.nonce,'16dbc2572d3d42fe93bbca094f170d14');
assert.equal(hash(path.join(bundle,'manifest.json')),r.manifestSha256);const m=json(path.join(bundle,'manifest.json'));
for(const [name,digest]of Object.entries(m.files))assert.equal(hash(path.join(bundle,name)),digest);
const dir=path.resolve('.genesis/local/p7/failed-os-qualification-'+r.nonce);fs.mkdirSync(dir);
const copied={};for(const name of ['manifest.json','authority/plan.json','authority/receipt.json','authority/approval.json','authority/execution-approval.json','authority/baseline-preflight.json','authority/target-discovery.json','authority/final.json','authority/guest-readiness.json','authority/guest-exit.json','authority/retired-stale-task.json','reports/ready.json','reports/failure.json','reports/stopped.json','guest-network-target.json']){
  const source=path.join(bundle,name);if(!fs.existsSync(source))continue;const target=path.join(dir,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL);copied[name]=hash(target);
}
const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const status=JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-Command',`$s=New-Object -ComObject Schedule.Service;$s.Connect();$t=$s.GetFolder('\\').GetTask('EnterpriseAgentP7Check-${r.nonce}');@{enabled=$t.Enabled;running=@($t.GetInstances(0)).Count;lastTaskResult=$t.LastTaskResult}|ConvertTo-Json -Compress`],{encoding:'utf8',windowsHide:true,timeout:10000}));assert.equal(status.running,0);assert.equal(status.enabled,false);
const events=execFileSync(ps,['-NoProfile','-NonInteractive','-Command',`$ErrorActionPreference='Stop';@(Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Bits-Client/Operational';StartTime=[DateTime]::Parse('2026-11-21T06:48:00Z').ToLocalTime()}|Where-Object {$_.ToXml() -like '*ef3b994b-dd5f-4332-ac6d-eec7dd2dd89c*'}|ForEach-Object {@{id=$_.Id;at=$_.TimeCreated.ToUniversalTime().ToString('o');message=$_.Message;xml=$_.ToXml()}})|ConvertTo-Json -Depth 5 -Compress`],{encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:65536});
publishRecord(path.join(dir,'bits-job-events.json'),JSON.parse(events));
publishRecord(path.join(dir,'capture.json'),{status:'failed-qualification-preserved-no-replay',nonce:r.nonce,files:copied,task:status,guestOriginalEvents:null,guestLogIssue:'Original receiver used WSL /tmp, observed tmpfs; nonce log path unavailable after VM shutdown. Missing evidence is not zero traffic.',outsideBitsErrorDetails:'Not retained by the original suite; exact job creation/cancellation events captured separately',ownerDiagnosticDirectory:path.resolve('.genesis/local/p7/owner-bits-diagnostic-058fc27adcd44799a35309235552af83'),qualificationPassed:false,at:new Date().toISOString()});
console.log(JSON.stringify({status:'failed-qualification-preserved-no-replay',directory:dir,task:status}));
