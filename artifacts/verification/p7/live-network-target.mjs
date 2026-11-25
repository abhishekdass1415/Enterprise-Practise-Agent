import net from 'node:net';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn,execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
export const liveRule={mode:'foreground-ubuntu-nat-before-application-approval',distribution:'Ubuntu',interface:'eth0',networkingMode:'nat',http4:46229,http6:37589,dns:53};
export const readWSL=(...args)=>execFileSync('wsl.exe',['-d','Ubuntu','--exec',...args],{encoding:'utf8',windowsHide:true,timeout:20000}).trim();
export function validateLiveTarget(target,nonce){
  assert.match(nonce,/^[a-f0-9]{32}$/);assert.equal(target.nonce,nonce);assert.equal(target.runNonce,nonce);assert.equal(net.isIP(target.ipv4),4);
  const o=target.ipv4.split('.').map(Number);assert.ok(o[0]===10||(o[0]===192&&o[1]===168)||(o[0]===172&&o[1]>=16&&o[1]<=31));
  assert.equal(net.isIP(target.ipv6),6);assert.match(target.ipv6,/^fe80:/i);assert.ok(Number.isSafeInteger(target.windowsScope)&&target.windowsScope>0);
  for(const name of ['http4','http6','dns','networkingMode'])assert.equal(target[name],liveRule[name]);assert.equal(target.lifecycle,'start-after-approval');return target;
}
export async function holdWSL(){
  // Foreground-owned stdin, not a detached preparation process. EOF releases it; timeout bounds an abandoned session.
  const child=spawn('wsl.exe',['-d','Ubuntu','--exec','/usr/bin/timeout','--kill-after=2','1800','/bin/sh','-c','echo HOLD_READY; read ignored'],{stdio:['pipe','pipe','pipe'],windowsHide:true});
  let output='',errors='';child.stdout.on('data',b=>{output=(output+b).slice(-4096);});child.stderr.on('data',b=>{errors=(errors+b).slice(-4096);});child.stdin.on('error',()=>{});
  const closed=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>resolve({code,errors}));});closed.catch(()=>{});
  try{for(let i=0;i<300&&!output.includes('HOLD_READY');i++){if(child.exitCode!==null)throw new Error('Foreground WSL hold exited: '+errors);await delay(100);}assert.ok(output.includes('HOLD_READY'),'Foreground WSL hold did not become ready');}
  catch(e){child.stdin.end();await Promise.race([closed,delay(3000)]);throw e;}
  return {pid:child.pid,closed,async close(){child.stdin.end('stop\n');const result=await Promise.race([closed,delay(5000).then(()=>{throw new Error('Foreground WSL hold exit uncertain');})]);assert.equal(result.code,0);return result;}};
}
export function discoverLiveTarget(nonce,rule){
  assert.deepEqual(rule,liveRule);assert.equal(readWSL('/usr/bin/wslinfo','--networking-mode'),'nat');
  const interfaces=JSON.parse(readWSL('ip','-j','addr','show','dev','eth0'));assert.equal(interfaces.length,1);
  const ipv4=interfaces[0].addr_info.filter(a=>a.family==='inet'),ipv6=interfaces[0].addr_info.filter(a=>a.family==='inet6'&&a.scope==='link');assert.equal(ipv4.length,1);assert.equal(ipv6.length,1);
  const routes=JSON.parse(readWSL('ip','-j','route','show','default'));assert.equal(routes.length,1);const gateway=routes[0].gateway;assert.match(gateway,/^[0-9.]+$/);
  const env={...process.env,PSModulePath:[path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/Modules'),path.join(process.env.ProgramFiles,'WindowsPowerShell/Modules')].join(';')};
  const host=JSON.parse(execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',`$ErrorActionPreference='Stop';$i=@(Get-NetIPAddress -IPAddress '${gateway}' -AddressFamily IPv4);if($i.Count -ne 1 -or $i[0].InterfaceAlias -notlike 'vEthernet (WSL*'){throw 'WSL host interface changed'};@{scope=$i[0].InterfaceIndex;alias=$i[0].InterfaceAlias;gateway=$i[0].IPAddress}|ConvertTo-Json -Compress`],{env,encoding:'utf8',windowsHide:true,timeout:15000}));
  const target=validateLiveTarget({nonce,runNonce:nonce,ipv4:ipv4[0].local,ipv6:ipv6[0].local,windowsScope:host.scope,http4:rule.http4,http6:rule.http6,dns:rule.dns,networkingMode:'nat',lifecycle:'start-after-approval'},nonce);
  return {target,evidence:{distribution:'Ubuntu',mode:'nat',interface:'eth0',interfaces,routes,host,observedAt:new Date().toISOString()}};
}
