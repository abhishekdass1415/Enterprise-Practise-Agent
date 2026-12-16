import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {mkdirSync,mkdtempSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createA2WorkerClient} from '../src/a2-worker-client.js';
import {alphaFingerprint} from '../src/alpha-plan.js';
import {respondToA2Check} from '../src/a2-worker-responder.js';
import {assessA2Verification} from '../src/a2-verification.js';

test('responder signs only the expected check and rejects replay',async()=>{
  const root=mkdtempSync(join(tmpdir(),'a2-responder-'));
  const requests=join(root,'requests'),responses=join(root,'responses');
  mkdirSync(requests);mkdirSync(responses);
  const directories={requests,responses};
  const keys=generateKeyPairSync('ed25519');
  const client=createA2WorkerClient(directories,keys.publicKey);
  const source=Buffer.from('def add(a,b): return a+b\n');
  const sourceSha256=createHash('sha256').update(source).digest('hex');
  const binding={task:'fixture',revision:1,proposalFingerprint:'proposal',executionScopeFingerprint:'scope',
    actionId:'action',checkId:'check',workerSid:'worker',sourceSha256};
  const pending=client.verify(binding,root,new AbortController().signal);
  const requestId=readdirSync(requests)[0]!.replace(/\.json$/,'');
  let calls=0;
  const observe=async()=>{
    calls++;
    return {binding,checker:{sourceSha256,exit:0},
      lifecycle:{activeProcesses:0,primaryExit:0,timedOut:false,cancelled:false,coordinatorExited:false}};
  };
  await assert.rejects(respondToA2Check(directories,requestId,{binding,isolatedRoot:root+'-other'},observe,keys.privateKey),/approved check/);
  assert.equal(calls,0);
  await respondToA2Check(directories,requestId,{binding,isolatedRoot:root},observe,keys.privateKey);
  assert.equal(assessA2Verification(binding,source,await pending,keys.publicKey),'verified');
  await assert.rejects(respondToA2Check(directories,requestId,{binding,isolatedRoot:root},observe,keys.privateKey),{code:'EEXIST'});
  assert.equal(calls,1);
});

test('worker transport rejects unmatched responses and records cancellation',async()=>{
  const root=mkdtempSync(join(tmpdir(),'a2-client-'));
  const requests=join(root,'requests'),responses=join(root,'responses');
  mkdirSync(requests);mkdirSync(responses);
  const keys=generateKeyPairSync('ed25519');
  const client=createA2WorkerClient({requests,responses},keys.publicKey);
  const binding={task:'fixture',revision:1,proposalFingerprint:'proposal',executionScopeFingerprint:'scope',
    actionId:'action',checkId:'check',workerSid:'worker',sourceSha256:'hash'};
  for(const variant of ['matching','mismatched','replayed','cancelled']){
    const known=new Set(readdirSync(requests));
    const controller=new AbortController();
    const pending=client.verify(binding,root,controller.signal);
    const file=readdirSync(requests).find(name=>!known.has(name))!;
    const request=JSON.parse(readFileSync(join(requests,file),'utf8'));
    if(variant==='cancelled'){
      controller.abort();
      await assert.rejects(pending,{name:'AbortError'});
      assert.ok(readdirSync(requests).includes(request.requestId+'.stop.json'));
      continue;
    }
    const fingerprint=alphaFingerprint(binding);
    const payload=Buffer.from(JSON.stringify({requestId:variant==='replayed'?'old-request':request.requestId,bindingFingerprint:fingerprint}));
    writeFileSync(join(responses,file),JSON.stringify({kind:'a2-check-response-v1',requestId:request.requestId,
      bindingFingerprint:variant==='mismatched'?'other':fingerprint,
      payload:payload.toString('base64'),signature:sign(null,payload,keys.privateKey).toString('base64')}));
    if(variant==='matching')assert.deepEqual((await pending).payload,payload);
    else await assert.rejects(pending,variant==='replayed'?/different request/:/does not match/);
  }
});
