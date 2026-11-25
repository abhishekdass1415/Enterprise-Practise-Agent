import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { qualificationPolicy, productionReadiness, nativeQualificationPermission } from '../../src/policy.js';
import { createHash } from 'node:crypto';
test('fixed-suite policy fails closed on missing, denied, wrong-scope or expanded permissions', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'epa-policy-')), 'policy.json'), nonce = 'a'.repeat(32);
  const valid = { allow: true, nonce, revision: 'owner-fixture-v1', purpose: 'fixed-native-qualification' };
  assert.throws(() => qualificationPolicy(path, nonce));
  for (const value of [{ ...valid, allow: false }, { ...valid, nonce: 'b'.repeat(32) }, { ...valid, production: true }, { ...valid, purpose: 'production' }, []]) {
    writeFileSync(path, JSON.stringify(value)); assert.throws(() => qualificationPolicy(path, nonce));
  }
  writeFileSync(path, JSON.stringify(valid)); const first = qualificationPolicy(path, nonce);
  writeFileSync(path, JSON.stringify({ ...valid, revision: 'changed' })); assert.notEqual(qualificationPolicy(path, nonce), first);
  assert.equal(productionReadiness().status, 'blocked');
});
test('native permission binds operator approval to exact plan, task, workspace, code and current policy',()=>{
  const authority=mkdtempSync(join(tmpdir(),'epa-native-permit-')),nonce='b'.repeat(32);
  const binding={nonce,workspaceKey:'repository-identity',workspaceRoot:join(authority,'workspace'),session:'session',task:'task',
    manifestSha256:'1'.repeat(64),bridgeSha256:'2'.repeat(64),verifierSha256:'3'.repeat(64),executorSha256:'4'.repeat(64),policyModuleSha256:'5'.repeat(64),workerSid:'worker',ownerSid:'owner',repository:'original-repository'};
  const write=(name:string,value:unknown)=>writeFileSync(join(authority,name),JSON.stringify(value));
  write('qualification-policy.json',{allow:true,nonce,revision:'v1',purpose:'fixed-native-qualification'});
  const plan={version:1,purpose:'fixed-native-qualification',nonce,workspaceKey:binding.workspaceKey,workspaceRoot:binding.workspaceRoot,
    session:binding.session,task:binding.task,manifestSha256:binding.manifestSha256,bridgeSha256:binding.bridgeSha256,
    verifierSha256:binding.verifierSha256,workerSid:binding.workerSid,policySha256:qualificationPolicy(join(authority,'qualification-policy.json'),nonce),
    executorSha256:binding.executorSha256,policyModuleSha256:binding.policyModuleSha256,
    nativeWritableRoots:[binding.workspaceRoot],nativeDeniedRoots:[authority,join(authority,'..','control'),join(authority,'..','reports'),binding.repository],network:'deny-all'};
  const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const approval={version:1,source:'interactive-administrator',nonce,planSha256:digest(plan),approverSid:'owner',approvedAt:new Date().toISOString()};
  write('execution-plan.json',plan);assert.throws(()=>nativeQualificationPermission(authority,binding));
  write('execution-approval.json',{...approval,source:'model'});assert.throws(()=>nativeQualificationPermission(authority,binding),/matching human approval/);
  write('execution-approval.json',approval);assert.match(nativeQualificationPermission(authority,binding),/^[a-f0-9]{64}$/);
  for(const change of [{task:'different'},{workspaceKey:'different'},{manifestSha256:'4'.repeat(64)},{network:'allow'},{nativeWritableRoots:['C:\\']}]){
    write('execution-plan.json',{...plan,...change});assert.throws(()=>nativeQualificationPermission(authority,binding),/scope or revision/);
  }
  write('execution-plan.json',plan);
  write('execution-approval.json',{...approval,planSha256:'0'.repeat(64)});assert.throws(()=>nativeQualificationPermission(authority,binding),/matching human approval/);
  write('execution-approval.json',approval);write('qualification-policy.json',{allow:false,nonce,revision:'v2',purpose:'fixed-native-qualification'});
  assert.throws(()=>nativeQualificationPermission(authority,binding),/denies/);
});
