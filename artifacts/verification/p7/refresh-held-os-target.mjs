// Address refresh is allowed only before any operator provision/approval; retain the previous draft.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
assert.equal(process.argv[2],'--refresh-unapproved');
const pointer='.genesis/local/p7-os-requalification-runner.json',r=json(pointer),bundle=r.bundle;assert.equal(bundle,'C:\\ProgramData\\EnterpriseAgentP7Check-026b110d638c4bf39b30fe8ae48275d4');
const m=json(path.join(bundle,'manifest.json')),plan=json(path.join(bundle,'authority/plan.json')),d=json('.genesis/local/p7/requalification-target-discovery-held.json');
assert.equal(fs.existsSync(path.join(bundle,'authority/approval.json')),false);assert.equal(fs.existsSync(path.join(bundle,'authority/execution-approval.json')),false);assert.equal(fs.readdirSync(path.join(bundle,'reports')).length,0);assert.equal(fs.readdirSync(path.join(bundle,'control')).length,0);assert.equal(hash(path.join(bundle,'manifest.json')),r.manifestSha256);
assert.equal(d.host.ubr,9818);assert.equal(d.networkingMode,'nat');assert.equal(d.pythonSha256,m.guestPython.sha256);
const changed=Object.keys(m.coordinator).filter(f=>hash(f)!==m.coordinator[f]);assert.deepEqual(changed,[path.resolve('artifacts/verification/p7/run-os-requalification.mjs')]);
const history=path.resolve('.genesis/local/p7/os-held-address-draft-'+m.nonce);fs.mkdirSync(history);
for(const name of ['manifest.json','guest-network-target.json','authority/plan.json','authority/receipt.json','authority/policy.json','authority/review.md']){const output=path.join(history,name);fs.mkdirSync(path.dirname(output),{recursive:true});fs.copyFileSync(path.join(bundle,name),output,fs.constants.COPYFILE_EXCL);}
const write=(file,value)=>fs.writeFileSync(path.join(bundle,file),JSON.stringify(value,null,2));
const old=m.target,target={...old,ipv4:d.ipv4,ipv6:d.ipv6,windowsScope:d.windowsScope};write('guest-network-target.json',target);m.files['guest-network-target.json']=hash(path.join(bundle,'guest-network-target.json'));
const policy=json(path.join(bundle,'authority/policy.json'));policy.networkTarget=target;write('authority/policy.json',policy);
for(const file of changed)m.coordinator[file]=hash(file);
for(const file of ['artifacts/verification/p7/hold-wsl-address.mjs','artifacts/verification/p7/refresh-held-os-target.mjs'])m.coordinator[path.resolve(file)]=hash(file);
plan.target=target;plan.files=m.files;plan.coordinator=m.coordinator;plan.hostGateway=d.host.gateway;plan.policySha256=hash(path.join(bundle,'authority/policy.json'));
plan.preparationHold='One non-root idle WSL shell, at most3600seconds, no listener; stops on receiver readiness or cancellation. Exact addresses are checked before application approval; no post-approval substitutions.';
write('authority/plan.json',plan);Object.assign(m,{target,files:m.files,coordinator:m.coordinator,hostGateway:plan.hostGateway,policySha256:plan.policySha256,planSha256:hash(path.join(bundle,'authority/plan.json'))});write('manifest.json',m);
const review=fs.readFileSync(path.join(bundle,'authority/review.md'),'utf8').replace(old.ipv6,target.ipv6);
fs.writeFileSync(path.join(bundle,'authority/review.md'),review+'\nWSL regenerated its IPv6 address after idle shutdown during preparation. This still-unapproved draft was rebound to the current held VM address; prior draft bytes are retained. One bounded non-root idle shell keeps the VM stable while awaiting approval; it starts no listener, ends when the receiver is ready/cancelled, and expires within one hour. Receiver lifetime still starts only after explicit application APPROVE. No post-approval address substitution is allowed.\n');
r.manifestSha256=hash(path.join(bundle,'manifest.json'));r.reviewSha256=hash(path.join(bundle,'authority/review.md'));write('authority/receipt.json',r);fs.writeFileSync(pointer,JSON.stringify(r,null,2));
fs.writeFileSync(path.join(history,'result.json'),JSON.stringify({status:'unapproved-held-address-plan-ready',receipt:r,target,at:new Date().toISOString()}),{flag:'wx'});
console.log(JSON.stringify({status:'unapproved-held-address-plan-ready',receipt:r,target}));
