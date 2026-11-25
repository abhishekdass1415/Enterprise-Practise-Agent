// One known pre-approval ACL interruption only. No fixture replay or task/listener execution.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { publishRecord } from '../../../dist/evidence.js';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
assert.equal(process.argv[2],'--reconcile-known-preparation');
const intent=json('.genesis/local/p7-os-requalification-intent.json'),bundle=intent.bundle;
assert.equal(bundle,'C:\\ProgramData\\EnterpriseAgentP7Check-026b110d638c4bf39b30fe8ae48275d4');assert.equal(intent.status,'preparing-not-approved');assert.equal(fs.existsSync('.genesis/local/p7-os-requalification-runner.json'),false);
const m=json(path.join(bundle,'manifest.json')),r=json(path.join(bundle,'authority/receipt.json')),plan=json(path.join(bundle,'authority/plan.json'));
assert.equal(hash(path.join(bundle,'manifest.json')),r.manifestSha256);assert.equal(hash(path.join(bundle,'authority/plan.json')),m.planSha256);
for(const name of ['authority/approval.json','authority/execution-approval.json','reports/ready.json'])assert.equal(fs.existsSync(path.join(bundle,name)),false);
assert.equal(fs.readdirSync(path.join(bundle,'reports')).length,0);assert.equal(fs.readdirSync(path.join(bundle,'control')).length,0);assert.equal(fs.readFileSync(path.join(bundle,'workspace/sample.txt'),'utf8'),'fixture baseline\n');assert.equal(fs.existsSync(path.join(bundle,'workspace/.git/index')),true);
for(const [name,value]of Object.entries(m.files))assert.equal(hash(path.join(bundle,name)),value);
const changed=Object.keys(m.coordinator).filter(file=>hash(file)!==m.coordinator[file]);assert.deepEqual(changed,[path.resolve('artifacts/verification/p7/prepare-os-requalification.ps1')]);
const history=path.resolve('.genesis/local/p7/os-preparation-acl-reconciliation-'+m.nonce);fs.mkdirSync(history);
for(const name of ['manifest.json','authority/plan.json','authority/receipt.json','authority/review.md']){const output=path.join(history,name);fs.mkdirSync(path.dirname(output),{recursive:true});fs.copyFileSync(path.join(bundle,name),output,fs.constants.COPYFILE_EXCL);}
const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),target=path.join(bundle,'workspace/.git');
const command=`$ErrorActionPreference='Stop';$i=[Security.Principal.WindowsIdentity]::GetCurrent();if($i.User.Value -ne '${m.ownerSid}'){throw 'Owner changed'};$p='${target}';if((Get-Item -LiteralPath $p -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked metadata'};$a=[Security.AccessControl.DirectorySecurity]::new();$a.SetAccessRuleProtection($true,$false);foreach($sid in @('${m.ownerSid}','S-1-5-18','S-1-5-32-544')){$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),'FullControl','ContainerInherit,ObjectInherit','None','Allow'))};$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('${m.workerSid}'),'ReadAndExecute','ContainerInherit,ObjectInherit','None','Allow'));(Get-Item -LiteralPath $p -Force).SetAccessControl($a);'metadata-readonly'`;
assert.equal(execFileSync(ps,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,timeout:10000}).trim(),'metadata-readonly');
for(const file of changed)m.coordinator[file]=hash(file);plan.coordinator=m.coordinator;
const write=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2));write(path.join(bundle,'authority/plan.json'),plan);m.planSha256=hash(path.join(bundle,'authority/plan.json'));write(path.join(bundle,'manifest.json'),m);
fs.appendFileSync(path.join(bundle,'authority/review.md'),'\nPreparation stopped before provisioning because the hidden .git directory needed an explicit hidden-item lookup for its ACL. This was reconciled to readonly worker access before approval; prior unapproved draft bytes are retained. No task, native suite or network receiver started.\n');
r.manifestSha256=hash(path.join(bundle,'manifest.json'));r.reviewSha256=hash(path.join(bundle,'authority/review.md'));write(path.join(bundle,'authority/receipt.json'),r);
publishRecord('.genesis/local/p7-os-requalification-runner.json',r);publishRecord('.genesis/local/p7-os-preparation-reconciled.json',{status:'prepared-not-approved-or-executed',bundle,originalIntentSha256:hash('.genesis/local/p7-os-requalification-intent.json'),history,receipt:r});
console.log(JSON.stringify({status:'prepared-not-approved-or-executed',receipt:r}));
