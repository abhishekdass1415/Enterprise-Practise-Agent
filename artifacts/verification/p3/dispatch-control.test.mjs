import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { observeDispatchControl } from './dispatch-control.mjs';
const nonce='a'.repeat(32);
function setup() {
  const directory=mkdtempSync(join(tmpdir(),'epa-dispatch-control-')), path=join(directory,'lease.json');
  let sequence=0;
  const write=(change={})=>writeFileSync(path,JSON.stringify({nonce,epoch:'controller-instance',sequence:sequence++,active:true,expiresAt:Date.now()+5000,...change}));
  write(); return {directory,path,write};
}
test('control requires current nonce/epoch, increasing renewal and explicit active state',async()=>{
  for(const change of [{active:false},{nonce:'b'.repeat(32)},{epoch:'different-controller'},{sequence:-1}]) {
    const {path,write}=setup(), control=observeDispatchControl(path,nonce,100);
    try { write(change); await delay(150); assert.equal(control.signal.aborted,true); assert.throws(()=>control.assertActive()); }
    finally { control.close(); }
  }
  const {path,write}=setup(), control=observeDispatchControl(path,nonce,150);
  const timer=setInterval(()=>write(),30);
  try { await delay(300); assert.equal(control.signal.aborted,false); clearInterval(timer); await delay(300); assert.equal(control.signal.aborted,true); }
  finally { clearInterval(timer); control.close(); }
});
test('loss of coordinator renewals terminates an actual job tree before natural completion',async()=>{
  const creation=execFileSync(join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile','-NonInteractive','-Command',`(Get-Process -Id ${process.pid}).StartTime.ToFileTimeUtc().ToString()`],{encoding:'utf8',windowsHide:true}).trim();
  const {directory,path,write}=setup(), marker=join(directory,'heartbeat'), ready=join(directory,'ready.json');
  const args=[resolve('artifacts/verification/p3/job-lifetime-fixture.mjs'),'hold',marker,ready].map(value=>{assert.ok(!/["\r\n]/.test(value));return '"'+value+'"';}).join(' ');
  const child=spawn(resolve('tools/execution-helper/mxc-v1.0.1/job-host.exe'),[process.execPath,args,directory,'10000',String(process.pid),creation],{stdio:'ignore',windowsHide:true});
  const closed=new Promise((res,rej)=>{child.once('close',res);child.once('error',rej);});
  let control, renewal, info;
  try {
    for(let i=0;i<100;i++){try{info=JSON.parse(readFileSync(ready,'utf8'));break;}catch{await delay(25);}}
    assert.ok(info,'Fixture must become live before controller loss');
    control=observeDispatchControl(path,nonce,200);
    control.signal.addEventListener('abort',()=>child.kill('SIGKILL'),{once:true});
    renewal=setInterval(()=>write(),40); await delay(250); assert.equal(control.signal.aborted,false);
    clearInterval(renewal); await closed; assert.equal(control.signal.aborted,true);
    const before=readFileSync(marker,'utf8'); await delay(200); assert.equal(readFileSync(marker,'utf8'),before);
    let absent=false;
    for(let i=0;i<100;i++){
      try{process.kill(info.leaf,0);}catch(error){if(error.code!=='ESRCH')throw error; absent=true;break;}
      await delay(25);
    }
    assert.equal(absent,true,'Only absent descendant PID passes; access errors and PID reuse fail');
  } finally { if(renewal)clearInterval(renewal);control?.close();if(child.exitCode===null&&child.signalCode===null){child.kill('SIGKILL');await closed;} }
});
