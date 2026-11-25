// Separate target preflight; preserves the original accepted-baseline validator and its mismatch.
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync,execFileSync } from 'node:child_process';
const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),source=path.resolve('artifacts/verification/p3/verify-development-baseline.ps1');
// A PowerShell7 host can leak its incompatible module path into Node. Select native PS5 modules per child only.
const env={...process.env,PSModulePath:[path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/Modules'),path.join(process.env.ProgramFiles,'WindowsPowerShell/Modules')].join(';')};
try{
  const pending=JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-Command',"@{cbs=(Test-Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending');update=(Test-Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\WindowsUpdate\\Auto Update\\RebootRequired')}|ConvertTo-Json -Compress"],{env,encoding:'utf8',windowsHide:true,timeout:10000}));
  assert.equal(pending.cbs,false,'Windows component servicing requires a restart before OS requalification');assert.equal(pending.update,false,'Windows Update requires a restart before OS requalification');
  const prior=spawnSync(ps,['-NoProfile','-NonInteractive','-File',source],{env,encoding:'utf8',windowsHide:true,timeout:20000});assert.ifError(prior.error);assert.equal(prior.status,2);
  const original=JSON.parse(prior.stdout);assert.equal(original.status,'blocked-baseline-mismatch');assert.equal(Object.keys(original.checks).length,14);assert.equal(original.checks.build,false);
  for(const [name,value]of Object.entries(original.checks))if(name!=='build')assert.equal(value,true,name);
  const os=JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-Command',"$o=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';@{build=$o.CurrentBuildNumber;ubr=$o.UBR;edition=$o.EditionID;displayVersion=$o.DisplayVersion}|ConvertTo-Json -Compress"],{env,encoding:'utf8',windowsHide:true,timeout:10000}));
  assert.equal(os.build,'26300');assert.equal(os.ubr,9974);assert.equal(os.edition,'CoreSingleLanguage');assert.equal(os.displayVersion,'26H2');
  console.log(JSON.stringify({status:'selected-development-target-preflight-pass',selectedTarget:os,previousAcceptedBuild:'26300.9711',originalBaselineReport:original,checks:{...original.checks,build:true},originalValidatorSha256:createHash('sha256').update(fs.readFileSync(source)).digest('hex'),qualification:'Target selected explicitly by security owner; preflight only, affected native requalification and final review remain required'}));
}catch(e){console.error(JSON.stringify({status:'development-requalification-preflight-blocked',reason:String(e.message).slice(0,700)}));process.exitCode=2;}
