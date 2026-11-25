import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { workspaceIdentity } from '../../../dist/execution.js';
const json=path=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const receipt=json(resolve('tools/execution-helper/mxc-v1.0.1/agentuser-trial-receipt.json'));
assert.match(receipt.nonce,/^[a-f0-9]{32}$/);assert.equal(receipt.bundle,`C:\\ProgramData\\EnterpriseAgentP3-${receipt.nonce}`);
const authority=join(receipt.bundle,'authority'), manifest=json(join(receipt.bundle,'manifest.json'));
const identity=workspaceIdentity(join(receipt.bundle,'workspace'));
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const plan={version:1,purpose:'fixed-native-qualification',nonce:receipt.nonce,workspaceKey:identity.key,
  workspaceRoot:identity.root,session:'P3-application-'+receipt.nonce,task:'P3-'+receipt.nonce,
  manifestSha256:hash(join(receipt.bundle,'manifest.json')),bridgeSha256:receipt.applicationPins.bridge,
  verifierSha256:receipt.applicationPins.verifier,workerSid:receipt.workerSid,
  executorSha256:hash(resolve('dist/execution.js')),policyModuleSha256:hash(resolve('dist/policy.js')),
  policySha256:hash(join(authority,'qualification-policy.json')),nativeWritableRoots:[identity.root],
  nativeDeniedRoots:[authority,join(receipt.bundle,'control'),join(receipt.bundle,'reports'),manifest.repository],network:'deny-all'};
writeFileSync(join(authority,'execution-plan.json'),JSON.stringify(plan,null,2),{flag:'wx'});
console.log(JSON.stringify({status:'plan-prepared-not-approved',path:join(authority,'execution-plan.json'),sha256:hash(join(authority,'execution-plan.json'))},null,2));
