// Read-only validation of attributable actual execution proof against current implementation bytes.
// This never launches/replays a consumed task and never treats historical fixture prose as approval.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { backendFingerprint } from './backend-fingerprint.mjs';
import { workspaceIdentity } from '../../../dist/execution.js';
import { nativeQualificationPermission } from '../../../dist/policy.js';
const json=path=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
assert.equal(process.platform,'win32');assert.equal(process.arch,'x64');
const pointer=json(resolve('tools/execution-helper/mxc-v1.0.1/agentuser-trial-receipt.json'));
assert.match(pointer.nonce,/^[a-f0-9]{32}$/);assert.equal(pointer.bundle,`C:\\ProgramData\\EnterpriseAgentP3-${pointer.nonce}`);
const bundle=pointer.bundle, authority=join(bundle,'authority');
assert.ok(existsSync(join(authority,'backend-execution-proof.json')),'Current permission-bound execution proof missing; a historical interruption report cannot substitute for the newly reviewed plan');
const proof=json(join(authority,'backend-execution-proof.json'));
assert.equal(proof.version,1);assert.equal(proof.status,'native-fixed-plan-pass');assert.equal(proof.nonce,pointer.nonce);assert.equal(proof.nonElevated,true);
assert.equal(proof.implementation.sha256,backendFingerprint().sha256,'Execution proof stale for current backend; obtain a new authorized run');
const receipt=json(join(authority,'owner-receipt.json')), manifest=json(join(bundle,'manifest.json'));
assert.match(manifest.ownerSid,/^S-1-\d+(?:-\d+)+$/);
assert.equal(receipt.nonce,pointer.nonce);assert.equal(receipt.bundle,bundle);assert.ok(manifest.interruptionTest===null||manifest.interruptionTest==='');
assert.equal(hash(join(bundle,'manifest.json')),receipt.manifestHash.toLowerCase());
for(const [file,expected]of Object.entries(receipt.files)){assert.ok(!/[/\\:]/.test(file));assert.equal(hash(join(bundle,file)),expected);}
assert.equal(hash(join(authority,'execution-plan.json')),proof.planSha256);assert.equal(hash(join(authority,'execution-approval.json')),proof.approvalSha256);
assert.equal(hash(join(authority,'owner-verification.json')),proof.ownerVerificationSha256);
const identity=workspaceIdentity(join(bundle,'workspace'));
const permission=nativeQualificationPermission(authority,{nonce:pointer.nonce,workspaceKey:identity.key,workspaceRoot:identity.root,
  session:'P3-application-'+pointer.nonce,task:'P3-'+pointer.nonce,manifestSha256:hash(join(bundle,'manifest.json')),
  bridgeSha256:receipt.applicationPins.bridge,verifierSha256:receipt.applicationPins.verifier,
  executorSha256:hash(resolve('dist/execution.js')),policyModuleSha256:hash(resolve('dist/policy.js')),
  workerSid:manifest.workerSid,ownerSid:manifest.ownerSid,repository:manifest.repository});
const verification=json(join(authority,'owner-verification.json'));assert.equal(verification.nonce,pointer.nonce);assert.equal(verification.status,'owner-verified-local-trial-pass');
for(const key of ['identityAndNonce','manifestUnchanged','codeUnchanged','privateFileUnchanged','markerObserved','controllerEvidenceUnchanged',
  'nativeReportedPass','workerCodeWriteDenied','containedCodeWriteDenied','extendedSuitePassed','boundedEditObserved','employeeCanaryStillPresent',
  'syntheticCanaryRemoved','workerControlWriteDenied','containedControlReadDenied'])assert.equal(verification.checks[key],true,key);
assert.equal(hash(join(authority,'employee-private.txt')),receipt.privateFileHash.toLowerCase());
assert.equal(readFileSync(join(bundle,'workspace/sample.txt'),'utf8'),'fixture baseline\nbounded edit\n');
assert.equal(readFileSync(join(bundle,'workspace/native-marker.txt'),'utf8'),pointer.nonce);
assert.equal(readFileSync(join(bundle,'reports/controller-canary.txt'),'utf8'),pointer.nonce);
const lease=json(join(bundle,'control/lease.json'));assert.equal(lease.nonce,pointer.nonce);assert.equal(lease.active,false);
const result=json(join(bundle,'reports/result.json'));assert.equal(result.status,'local-trial-pass');assert.equal(result.workerSid,manifest.workerSid);
assert.equal(result.extendedSuite.status,'extended-local-suite-pass');assert.equal(result.extendedSuite.localTcpDenied,true);assert.equal(result.extendedSuite.localDnsDenied,true);
assert.equal(result.extendedSuite.hostNonLoopbackTested,true);
const expectedEvents=[['tools',0,null]];if(manifest.guestNetwork)expectedEvents.push(['guest-network',0,null]);
expectedEvents.push(['network',0,null],['native-exit',0,null],['native-crash',134,null],['native-cancel',null,'SIGKILL'],['native-timeout',124,null],['native-coordinator-crash',134,null]);
assert.deepEqual(result.extendedSuite.events.map(event=>[event.name,event.code,event.signal]),expectedEvents);
if(manifest.guestNetwork){
  assert.equal(result.extendedSuite.guestNetworkQualified,true);
  const path=join(bundle,'reports/guest-network-observations.json');assert.equal(hash(path),proof.guestNetworkEvidenceSha256);
  const guest=json(path);assert.equal(guest.target.runNonce,pointer.nonce);assert.equal(guest.target.networkingMode,'nat');
  assert.equal(guest.outside.tag,'outside-'+pointer.nonce);assert.equal(guest.inside.tag,'contained-'+pointer.nonce);
  const kinds=['http4','http6','dns-direct','dns-win','dns-tcp','bits'];
  assert.deepEqual(guest.outside.phases,kinds.map(kind=>guest.outside.tag+'-'+kind));assert.deepEqual(guest.inside.phases,kinds.map(kind=>guest.inside.tag+'-'+kind));
  assert.equal(guest.outside.windows.available,true);assert.equal(guest.inside.windows.available,true);
  assert.equal(guest.outside.phases.length,6);assert.equal(guest.inside.phases.length,6);
  for(const phase of guest.outside.phases)assert.ok(guest.events.some(event=>event.phase===phase));
  for(const phase of guest.inside.phases)assert.equal(guest.events.filter(event=>event.phase===phase).length,0);
  assert.equal(hash(join(authority,'guest-observer-snapshot.json')),proof.guestObserverSha256);
  const observed=json(join(authority,'guest-observer-snapshot.json'));assert.equal(observed.nonce,pointer.nonce);assert.equal(observed.targetNonce,guest.target.nonce);
  for(const phase of guest.outside.phases)assert.ok(observed.events.some(event=>event.phase===phase));
  for(const phase of guest.inside.phases)assert.equal(observed.events.filter(event=>event.phase===phase).length,0);
  for(const key of ['guestNetworkQualified','guestOutsideBaselines','guestContainedDenied'])assert.equal(verification.checks[key],true,key);
}
const db=new Database(join(authority,'application-owners.sqlite'),{readonly:true});
try{
  assert.equal(db.prepare('SELECT count(*) AS n FROM owners').get().n,0);
  const rows=db.prepare('SELECT body FROM ownership_history').all();assert.equal(rows.length,1);
  const record=JSON.parse(rows[0].body);assert.equal(record.activity.length,1);assert.equal(record.activity[0].state,'exited');
  const body=JSON.parse(record.activity[0].body);assert.equal(body.stage,'scheduled-owner-verified');assert.equal(body.permissionFingerprint,permission);
}finally{db.close();}
const ps=join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const checked=execFileSync(ps,['-NoProfile','-NonInteractive','-Command',
  `$ErrorActionPreference='Stop';$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;if($sid -ne '${manifest.ownerSid}'){throw 'Owner changed'};$s=New-Object -ComObject 'Schedule.Service';$s.Connect();try{$null=$s.GetFolder([string][char]92).GetTask('EnterpriseAgentP3-${pointer.nonce}');throw 'Task still exists'}catch{if($_.Exception.HResult -ne -2147024894){throw}};'absent'`],{encoding:'utf8',windowsHide:true});
assert.equal(checked.trim(),'absent');
console.log(JSON.stringify({status:'selected-backend-proof-pass',nonce:pointer.nonce,implementation:proof.implementation.sha256,guestNetworkQualified:manifest.guestNetwork===true&&result.extendedSuite.guestNetworkQualified===true,
  limitation:'Approved fixed native plan only. Controlled guest coverage, when present, does not imply enterprise fleet or arbitrary external-network qualification; final human review is separate.'},null,2));
