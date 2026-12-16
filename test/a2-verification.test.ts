import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {alphaFingerprint} from '../src/alpha-plan.js';
import {assessA2Verification, signA2WorkerObservation} from '../src/a2-verification.js';

test('current edit verification requires a matching signed and drained worker result', () => {
  const keys = generateKeyPairSync('ed25519');
  const source = Buffer.from('def add(a,b): return a+b\n');
  const binding = {task:'t',revision:2,proposalFingerprint:'proposal',executionScopeFingerprint:'scope',
    actionId:'action-2',checkId:'addition',workerSid:'worker',sourceSha256:createHash('sha256').update(source).digest('hex')};
  const result = {kind:'a2-worker-observation-v1',bindingFingerprint:alphaFingerprint(binding),
    activeProcesses:0,drained:true,timedOut:false,cancelled:false,coordinatorExited:false,exit:0};
  const signed = (value:unknown) => {
    const payload = Buffer.from(JSON.stringify(value));
    return {payload,signature:sign(null,payload,keys.privateKey)};
  };
  const evidence = signed(result);
  const assess = (value:typeof evidence) => assessA2Verification(binding,source,value,keys.publicKey);
  assert.equal(assess(evidence),'verified');
  assert.equal(assess(signed({...result,exit:1})),'failed');
  assert.equal(assess(signed({...result,activeProcesses:1})),'unverified');
  assert.equal(assess(signed({...result,cancelled:true})),'unverified');
  assert.equal(assess({...evidence,payload:Buffer.from('{}')}),'unverified');
  assert.equal(assessA2Verification({...binding,actionId:'old-action'},source,evidence,keys.publicKey),'unverified');
  assert.equal(assessA2Verification(binding,Buffer.from('changed'),evidence,keys.publicKey),'unverified');
  const observed = {binding,checker:{sourceSha256:binding.sourceSha256,exit:0},
    lifecycle:{activeProcesses:0,primaryExit:0,timedOut:false,cancelled:false,coordinatorExited:false}};
  assert.equal(assess(signA2WorkerObservation(binding,observed,keys.privateKey)),'verified');
  assert.throws(() => signA2WorkerObservation(binding,{...observed,checker:{...observed.checker,sourceSha256:'a'.repeat(64)}},keys.privateKey),/dispatched check/);
  assert.throws(() => signA2WorkerObservation(binding,{...observed,lifecycle:{...observed.lifecycle,primaryExit:1}},keys.privateKey),/clean drain/);
});
