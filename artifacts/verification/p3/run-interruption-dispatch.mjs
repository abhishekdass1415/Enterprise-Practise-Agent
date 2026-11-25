import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, openSync, closeSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import Database from 'better-sqlite3';
import { WorkspaceRegistry } from '../../../dist/execution.js';
import { qualificationPolicy } from '../../../dist/policy.js';
const json=path=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const pointer=json(resolve('tools/execution-helper/mxc-v1.0.1/agentuser-trial-receipt.json'));
assert.match(pointer.nonce,/^[a-f0-9]{32}$/);assert.equal(pointer.bundle,`C:\\ProgramData\\EnterpriseAgentP3-${pointer.nonce}`);
const bundle=pointer.bundle, authority=join(bundle,'authority'), receipt=json(join(authority,'owner-receipt.json')), manifest=json(join(bundle,'manifest.json'));
assert.equal(receipt.bundle,bundle);assert.equal(receipt.nonce,pointer.nonce);
assert.ok(['controller-loss','policy-revocation'].includes(manifest.interruptionTest));
assert.equal(existsSync(join(authority,'interruption-observation.json')),false,'No replay');
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
for(const [name,pin]of [['scheduled-fixture-bridge.ps1',receipt.applicationPins.bridge],['reconcile-interrupted-trial.ps1',receipt.applicationPins.reconciler]])assert.equal(hash(join(authority,name)),pin);
const ps=join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const bridge=operation=>jsonText(execFileSync(ps,['-NoProfile','-NonInteractive','-File',join(authority,'scheduled-fixture-bridge.ps1'),'-Operation',operation],{encoding:'utf8',windowsHide:true,timeout:10000}));
function jsonText(text){const value=JSON.parse(text.replace(/^\uFEFF/,''));assert.equal(value.nonce,pointer.nonce);return value;}
const log=openSync(join(authority,'interruption-controller.log'),'wx');
const child=spawn(process.execPath,[resolve('artifacts/verification/p3/run-application-dispatch.mjs')],{stdio:['ignore',log,log],windowsHide:true});closeSync(log);
const closed=new Promise((res,rej)=>{child.once('close',(code,signal)=>res({code,signal}));child.once('error',rej);});
try{
  let descendantPid;
  for(let i=0;i<600;i++){
    if(existsSync(join(bundle,'workspace/interruption.heartbeat'))){descendantPid=Number(readFileSync(join(bundle,'workspace/interruption.pid'),'utf8'));break;}
    if(child.exitCode!==null||child.signalCode!==null)throw new Error('Controller exited before descendant readiness; inspect log');
    await delay(50);
  }
  assert.ok(Number.isSafeInteger(descendantPid)&&descendantPid>0,'A live native descendant must precede interruption');
  const before=readFileSync(join(bundle,'workspace/interruption.heartbeat'),'utf8');await delay(150);
  assert.ok(readFileSync(join(bundle,'workspace/interruption.heartbeat'),'utf8').length>before.length,'Descendant must be writing before injection');
  const injectedAt=Date.now();
  if(manifest.interruptionTest==='controller-loss')assert.equal(child.kill('SIGKILL'),true);
  else {const path=join(authority,'qualification-policy.json'), policy=json(path);policy.allow=false;writeFileSync(path,JSON.stringify(policy));}
  const exit=await closed;
  if(manifest.interruptionTest==='controller-loss')assert.equal(exit.signal,'SIGKILL');else assert.equal(exit.code,2);
  let state;
  for(let i=0;i<60;i++){state=bridge('status');if(state.running===0)break;await delay(100);}
  assert.equal(state.running,0,'Worker must stop');assert.ok(Date.now()-injectedAt<15000,'Must stop before 20-second helper/30-second leaf natural limits');
  const absent=execFileSync(ps,['-NoProfile','-NonInteractive','-Command',`$ErrorActionPreference='Stop';try{$p=[Diagnostics.Process]::GetProcessById(${descendantPid});throw 'PID remains or reused'}catch{if($_.Exception.InnerException -isnot [ArgumentException]){throw};'absent'}`],{encoding:'utf8',windowsHide:true});assert.equal(absent.trim(),'absent');
  const marker=join(bundle,'workspace/interruption.heartbeat'), stopped=readFileSync(marker,'utf8');await delay(300);assert.equal(readFileSync(marker,'utf8'),stopped);
  const path=join(authority,'application-owners.sqlite'), db=new Database(path,{readonly:true});
  try{assert.equal(db.prepare('SELECT count(*) AS n FROM owners').get().n,1);assert.equal(db.prepare("SELECT count(*) AS n FROM activity WHERE state='pending'").get().n,1);}finally{db.close();}
  const registry=new WorkspaceRegistry(path);
  try{assert.throws(()=>registry.acquire(join(bundle,'workspace'),'other','other'),/busy/);assert.throws(()=>registry.inspectRecovery(join(bundle,'workspace')),/Unresolved effects/);}finally{registry.close();}
  let policyRemainsDenied;
  if(manifest.interruptionTest==='policy-revocation'){
    const policyPath=join(authority,'qualification-policy.json');assert.equal(json(policyPath).allow,false);
    assert.throws(()=>qualificationPolicy(policyPath,pointer.nonce),/denies qualification/);policyRemainsDenied=true;
  }
  writeFileSync(join(authority,'interruption-observation.json'),JSON.stringify({nonce:pointer.nonce,status:'expected-interruption-observed',scenario:manifest.interruptionTest,descendantPid,workerStopped:true,ownershipRetained:true,policyRemainsDenied,elapsedMs:Date.now()-injectedAt}),{flag:'wx'});
  const verification=jsonText(execFileSync(ps,['-NoProfile','-NonInteractive','-File',join(authority,'reconcile-interrupted-trial.ps1')],{encoding:'utf8',windowsHide:true,timeout:10000}));
  assert.equal(verification.status,'expected-interruption-verified');assert.equal(bridge('cleanup-interrupted').status,'removed');
  console.log(JSON.stringify({nonce:pointer.nonce,status:'interruption-test-pass',scenario:manifest.interruptionTest,ownership:'retained-uncertain',canaryRemoved:true,taskRemoved:true},null,2));
}finally{if(child.exitCode===null&&child.signalCode===null){child.kill('SIGKILL');await closed;}}
