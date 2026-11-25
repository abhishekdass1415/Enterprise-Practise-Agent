// Independent read-only validation; never starts a receiver, scheduled task or native job.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
try{
  const r=json('.genesis/local/p7-os-live-runner.json'),bundle=r.bundle;assert.match(bundle,/^C:\\ProgramData\\EnterpriseAgentP7Check-[a-f0-9]{32}$/);
  const m=json(path.join(bundle,'manifest.json')),final=json(path.join(bundle,'authority/final.json')),approval=json(path.join(bundle,'authority/approval.json')),human=json(path.join(bundle,'authority/execution-approval.json'));
  assert.equal(hash(path.join(bundle,'manifest.json')),r.manifestSha256);assert.equal(hash(path.join(bundle,'authority/plan.json')),m.planSha256);assert.equal(hash(path.join(bundle,'authority/review.md')),r.reviewSha256);assert.equal(m.purpose,'p7-os-requalification');assert.equal(m.nonce,r.nonce);
  assert.equal(approval.source,'interactive-administrator');assert.equal(approval.approverSid,m.ownerSid);assert.equal(approval.planSha256,m.planSha256);assert.equal(approval.manifestSha256,r.manifestSha256);assert.equal(human.source,'human-terminal');assert.equal(human.planSha256,m.planSha256);assert.equal(human.nonce,m.nonce);
  for(const [name,value]of Object.entries(m.files))assert.equal(hash(path.join(bundle,name)),value);for(const [file,value]of Object.entries({...m.runtimes,...m.coordinator}))assert.equal(hash(file),value);
  const policy=json(path.join(bundle,'authority/policy.json'));assert.equal(policy.allow,true);assert.equal(policy.baselineTarget,'26300.9818');assert.equal(hash(path.join(bundle,'authority/policy.json')),m.policySha256);
  assert.equal(final.outcome,'verified');assert.equal(final.nonce,m.nonce);assert.equal(final.planSha256,m.planSha256);assert.equal(final.manifestSha256,r.manifestSha256);assert.equal(final.baseline,'26300.9818');assert.equal(final.workerStopped,true);assert.equal(final.guestStopped,true);assert.equal(final.holdStopped,true);assert.equal(final.taskRemoved,true);assert.equal(final.failure,null);
  const baseline=json(path.join(bundle,'authority/baseline-preflight.json'));assert.equal(baseline.status,'selected-development-target-preflight-pass');assert.equal(baseline.selectedTarget.ubr,9818);assert.ok(Object.values(baseline.checks).every(v=>v===true));assert.equal(baseline.originalBaselineReport.checks.build,false);
  const report=json(path.join(bundle,'reports/result.json')),target=json(path.join(bundle,'guest-network-target.json')),observed=json(path.join(bundle,'authority/guest-observer.json')),guest=json(path.join(bundle,'reports/guest-network-observations.json'));
  assert.equal(report.status,'p7-os-native-suite-pass');assert.equal(report.nonce,m.nonce);assert.equal(report.workerSid,m.workerSid);assert.equal(report.identity.admin,false);assert.equal(report.identity.ubr,9818);assert.equal(report.identity.build,'26300');assert.equal(report.result.status,'extended-local-suite-pass');
  for(const key of ['localTcpDenied','localDnsDenied','hostNonLoopbackTested','guestNetworkQualified'])assert.equal(report.result[key],true,key);
  assert.deepEqual(report.base.network,{egress:{default:'deny'},ingress:{default:'deny',hostLoopback:'deny'}});assert.equal(report.base.fallback.allowDaclMutation,false);
  const expected=[['tools',0,null],['guest-network',0,null],['network',0,null],['native-exit',0,null],['native-crash',134,null],['native-cancel',null,'SIGKILL'],['native-timeout',124,null],['native-coordinator-crash',134,null]];
  assert.deepEqual(report.result.events.map(e=>[e.name,e.code,e.signal]),expected);
  assert.equal(target.nonce,m.nonce);assert.equal(target.runNonce,m.nonce);assert.equal(human.runtimeTargetSha256,hash(path.join(bundle,'guest-network-target.json')));assert.deepEqual(human.networkTarget,target);assert.equal(human.discoverySha256,hash(path.join(bundle,'authority/target-discovery.json')));assert.equal(m.targetRule.mode,'foreground-ubuntu-nat-before-application-approval');assert.deepEqual(observed.target,target);assert.deepEqual(guest.target,target);assert.equal(guest.outside.ipv4,true);assert.equal(guest.outside.ipv6,true);assert.equal(guest.outside.windows.available,true);assert.equal(guest.inside.ipv4,false);assert.equal(guest.inside.ipv6,false);assert.equal(guest.inside.windows.available,true);
  const kinds=['http4','http6','dns-direct','dns-win','dns-tcp','bits'];
  assert.deepEqual(guest.outside.phases,kinds.map(k=>'outside-'+m.nonce+'-'+k));assert.deepEqual(guest.inside.phases,kinds.map(k=>'contained-'+m.nonce+'-'+k));
  assert.equal(observed.after.ipv4,true);assert.equal(observed.after.ipv6,true);assert.equal(observed.after.windows.available,true);
  assert.deepEqual(observed.after.phases,kinds.map(k=>'outside-'+observed.afterTarget.runNonce+'-'+k));
  for(const key of ['nonce','ipv4','ipv6','windowsScope','http4','http6','dns','networkingMode'])assert.equal(observed.afterTarget[key],target[key]);
  for(const phase of [...guest.outside.phases,...observed.after.phases])assert.ok(observed.events.some(e=>e.phase===phase),phase);for(const phase of guest.inside.phases)assert.equal(observed.events.filter(e=>e.phase===phase).length,0,phase);
  assert.equal(json(path.join(bundle,'authority/guest-exit.json')).code,0);assert.equal(json(path.join(bundle,'reports/stopped.json')).nonce,m.nonce);assert.equal(fs.readFileSync(path.join(bundle,'workspace/sample.txt'),'utf8'),'fixture baseline\nbounded edit\n');
  const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
  const absent=execFileSync(ps,['-NoProfile','-NonInteractive','-Command',`$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();try{$null=$s.GetFolder('\\').GetTask('EnterpriseAgentP7Check-${m.nonce}');'present'}catch{if($_.Exception.HResult -ne -2147024894){throw};'absent'}`],{encoding:'utf8',windowsHide:true,timeout:10000}).trim();assert.equal(absent,'absent');
  console.log(JSON.stringify({status:'p7-selected-os-backend-requalification-verified',baseline:'26300.9818',nonce:m.nonce,finalSha256:hash(path.join(bundle,'authority/final.json')),guestEvidenceSha256:hash(path.join(bundle,'authority/guest-observer.json')),humanReview:'pending',limits:'Development target and named probes only; no fleet, exhaustive broker or measured-team readiness claim'}));
}catch(e){console.error(JSON.stringify({status:'p7-os-requalification-blocked',reason:String(e.message).slice(0,900)}));process.exitCode=2;}
