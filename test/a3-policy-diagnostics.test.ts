import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import {inspectSetupModel} from '../src/a3-diagnostics.js';
import {requireSetupPermission, resolveSetupPolicy, SetupBlocked} from '../src/a3-policy.js';
import {configurationFingerprint, LocalModel, type ModelConfiguration} from '../src/model.js';

const config:ModelConfiguration={
  endpoint:'http://127.0.0.1:11434',model:'test',digest:'a'.repeat(64),runtimeVersion:'test',
  contextTokens:4096,approvalReference:'test',protocol:'ollama-json-alpha-plan-v1',
};
const organization={
  version:1,modelContext:true,nativeWorker:false,modelFingerprints:[configurationFingerprint(config)],
};

test('protected policy permits only approved model identity and preferences can only narrow it',()=>{
  const original=resolveSetupPolicy(organization);
  requireSetupPermission(original,'modelContext',config);
  assert.throws(()=>requireSetupPermission(original,'modelContext',{...config,digest:'b'.repeat(64)}),/not approved/);
  assert.throws(()=>requireSetupPermission(original,'nativeWorker'),/blocked/);
  assert.throws(()=>resolveSetupPolicy(organization,{nativeWorker:true}),/Invalid project preferences/);
  assert.throws(()=>resolveSetupPolicy(organization,{},{nativeWorker:true}),/Invalid developer preferences/);
  const restrictive=resolveSetupPolicy({...organization,nativeWorker:true},{nativeWorker:false},{modelContext:false});
  assert.deepEqual(restrictive.decisions.nativeWorker,{allowed:false,sources:['organization','project']});
  assert.deepEqual(restrictive.decisions.modelContext,{allowed:false,sources:['organization','developer']});
  assert.throws(()=>requireSetupPermission(restrictive,'modelContext',config),/blocked/);
  assert.notEqual(resolveSetupPolicy({...organization,nativeWorker:true}).fingerprint,original.fingerprint);
  assert.notEqual(resolveSetupPolicy(organization,{modelContext:false}).fingerprint,original.fingerprint);
});

test('malformed authority and untrusted preference values are rejected without exposing their contents',()=>{
  const canary='A3-SYNTHETIC-SECRET-CANARY';
  for(const malformed of [null,{...organization,modelFingerprints:[canary]},{...organization,instructions:canary}]){
    assert.throws(()=>resolveSetupPolicy(malformed),(error:unknown)=>
      error instanceof SetupBlocked && !JSON.stringify(error.finding).includes(canary));
  }
  assert.throws(()=>resolveSetupPolicy(organization,{modelContext:canary}),(error:unknown)=>
    error instanceof SetupBlocked && !JSON.stringify(error.finding).includes(canary));
});

test('model readiness inspects identity without sending task context or exposing probe errors',async()=>{
  const calls:string[]=[];
  let digest=config.digest;
  const server=http.createServer((req,res)=>{
    calls.push(req.method+' '+req.url);
    res.end(JSON.stringify(req.url==='/api/version'?{version:config.runtimeVersion}:{models:[{name:config.model,digest}]}));
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address() as import('node:net').AddressInfo;
  const selected={...config,endpoint:'http://127.0.0.1:'+address.port};
  const model=new LocalModel(selected,()=>configurationFingerprint(selected));
  try {
    assert.equal((await inspectSetupModel(model)).status,'ready');
    digest='A3-SYNTHETIC-SECRET-CANARY';
    const blocked=await inspectSetupModel(model);
    assert.equal(blocked.status,'blocked');
    assert.match(blocked.reason,/identity differs/);
    assert.ok(!JSON.stringify(blocked).includes(digest));
    assert.deepEqual(calls,['GET /api/version','GET /api/tags','GET /api/version','GET /api/tags']);
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve=>server.close(()=>resolve()));
  }
  const unavailable=await inspectSetupModel(model);
  assert.equal(unavailable.status,'blocked');
  assert.match(unavailable.reason,/usable identity/);
});
