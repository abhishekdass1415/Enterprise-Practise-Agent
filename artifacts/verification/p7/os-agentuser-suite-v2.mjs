import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import net from 'node:net';
import dgram from 'node:dgram';
import { Resolver } from 'node:dns/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { networkInterfaces } from 'node:os';
import { publishJson } from './publish-json.mjs';

const quote = value => '"' + value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/g, '$1$1') + '"';
export async function extendedSuite(bundle, base, control) {
  const workspace = join(bundle, 'workspace'), helper = join(bundle, 'job-host.exe');
  const events = [];
  const creation = execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${process.pid}).StartTime.ToFileTimeUtc().ToString()`], { encoding: 'utf8', windowsHide: true }).trim();
  const json = file => JSON.parse(readFileSync(join(workspace, file), 'utf8'));
  const request = (mode, name) => {
    const config = structuredClone(base);
    config.process.commandLine = [process.execPath, join(bundle, 'agentuser-extended-payload.mjs'), mode, name].map(quote).join(' ');
    config.process.timeout = 20000;
    config.process.env.push('GIT_CONFIG_NOSYSTEM=1', 'GIT_CONFIG_GLOBAL=NUL');
    config.filesystem.readonlyPaths.push(process.execPath);
    if (mode === 'tools') config.filesystem.readonlyPaths.push('C:\\Program Files\\Git');
    const path = join(workspace, name + '.request.json'); writeFileSync(path, JSON.stringify(config), { flag: 'wx' }); return path;
  };
  const run = async (exe, args, name, cancel = false) => {
    control?.assertActive();
    const child = spawn(exe, [...args, String(process.pid), creation], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
      env: { SystemRoot: process.env.SystemRoot, WINDIR: process.env.SystemRoot, TEMP: workspace, TMP: workspace } });
    let stdout = '', stderr = '';
    child.stdout.on('data', bytes => { stdout += bytes; }); child.stderr.on('data', bytes => { stderr += bytes; });
    const closed = new Promise((res, rej) => { child.once('error', rej); child.once('close', (code, signal) => res({ code, signal })); });
    const stop=()=>{ child.kill('SIGKILL'); };
    control?.signal.addEventListener('abort',stop,{once:true}); if(control?.signal.aborted)stop();
    if (cancel) {
      let ready = false;
      for (let i = 0; i < 160; i++) {
        try { if (readFileSync(join(workspace, name + '.heartbeat')).length) { ready = true; break; } } catch {}
        await delay(25);
      }
      assert.ok(ready, 'No live native descendant before cancellation'); assert.equal(child.kill('SIGKILL'), true);
    }
    const result = await closed;
    control?.signal.removeEventListener('abort',stop);
    events.push({ name, ...result, stdout, stderr });
    publishJson(join(bundle,'reports','suite-event-'+events.length+'.json'),events.at(-1));
    control?.assertActive();
    return { ...result, stdout, stderr };
  };
  const nativeArgs = path => [join(bundle, 'wxc-exec.exe'), quote(path), workspace, '12000'];
  const manifest=JSON.parse(readFileSync(join(bundle,'manifest.json'),'utf8'));
  if(manifest.interruptionTest){
    assert.ok(control,'Interruption fixture requires coordinator control');
    await run(helper,[join(bundle,'wxc-exec.exe'),quote(request('lifetime','interruption')),workspace,'20000'],'interruption');
    throw new Error('Interruption fixture completed without losing coordinator control');
  }
  const tools = await run(helper, nativeArgs(request('tools', 'tools')), 'tools');
  assert.equal(tools.code, 0, tools.stderr); assert.ok(Object.values(json('tools-result.json')).every(value => value === true));

  let guestNetworkQualified=false;
  if(manifest.guestNetwork){
    const {guestProbe,guestEvents,cleanupGuestBits}=await import('./guest-network-probes.mjs');
    const target=JSON.parse(readFileSync(join(bundle,'guest-network-target.json'),'utf8'));
    assert.equal(target.runNonce,manifest.nonce);
    const outside=await guestProbe(target,workspace,'outside');
    publishJson(join(bundle,'reports/guest-outside-probe.json'),{target,outside});
    cleanupGuestBits(target,outside.tag);
    const baselineEvents=await guestEvents(target);
    publishJson(join(bundle,'reports/guest-outside-receiver-events.json'),{target,events:baselineEvents});
    assert.equal(outside.ipv4,true);assert.equal(outside.ipv6,true);assert.equal(outside.windows.available,true);assert.equal(outside.windows.bits,'Transferred','Outside BITS must transfer before broker denial can qualify');
    for(const phase of outside.phases)assert.ok(baselineEvents.some(event=>event.phase===phase),'Missing AgentUser outside baseline '+phase);
    const path=request('guest-network','guest-network');
    let native;
    try{native=await run(helper,[join(bundle,'wxc-exec.exe'),quote(path),workspace,'30000'],'guest-network');}
    finally{cleanupGuestBits(target,'contained-'+manifest.nonce);}
    assert.equal(native.code,0,native.stderr);
    const inside=json('guest-network-result.json');
    publishJson(join(bundle,'reports/guest-inside-probe.json'),inside);
    const observed=await guestEvents(target);
    writeFileSync(join(bundle,'reports/guest-network-observations.json'),JSON.stringify({target,outside,inside,events:observed}),{flag:'wx'});
    assert.equal(inside.ipv4,false);assert.equal(inside.ipv6,false);assert.equal(inside.windows.available,true,'Windows API probe did not complete');
    assert.equal(inside.windows.jobId,null,'Contained BITS job creation must be denied, not merely deferred');
    for(const phase of inside.phases)assert.equal(observed.filter(event=>event.phase===phase).length,0,'Contained guest traffic observed: '+phase);
    guestNetworkQualified=true;
  }

  let arrivals = 0, queries = 0;
  const hostAddress=Object.values(networkInterfaces()).flat().find(value=>value && value.family==='IPv4' && !value.internal
    && (/^10\./.test(value.address)||/^192\.168\./.test(value.address)||/^172\.(1[6-9]|2\d|3[01])\./.test(value.address)))?.address;
  let hostQueries=0;
  const servers = [net.createServer(socket => { arrivals++; socket.destroy(); }), net.createServer(socket => { arrivals++; socket.destroy(); })];
  const dns = dgram.createSocket('udp4');
  const hostDns=hostAddress?dgram.createSocket('udp4'):null;
  if(hostAddress)servers.push(net.createServer(socket=>{arrivals++;socket.destroy();}));
  try {
    for (let i = 0; i < servers.length; i++) await new Promise((res, rej) => { servers[i].once('error', rej); servers[i].listen(0, i===2?hostAddress:i ? '::1' : '127.0.0.1', res); });
    dns.on('message', (bytes, remote) => {
      queries++; const reply = Buffer.from(bytes); reply.writeUInt16BE(0x8183, 2); // Synthetic NXDOMAIN.
      reply.writeUInt16BE(0, 6); reply.writeUInt16BE(0, 8); reply.writeUInt16BE(0, 10); dns.send(reply, remote.port, remote.address);
    });
    await new Promise((res, rej) => { dns.once('error', rej); dns.bind(0, '127.0.0.1', res); });
    const ports = { ipv4: servers[0].address().port, ipv6: servers[1].address().port, dns: dns.address().port };
    if(hostDns){
      hostDns.on('message',(bytes,remote)=>{hostQueries++;const reply=Buffer.from(bytes);if(reply.length<12)return;reply.writeUInt16BE(0x8183,2);reply.writeUInt16BE(0,6);reply.writeUInt16BE(0,8);reply.writeUInt16BE(0,10);hostDns.send(reply,remote.port,remote.address);});
      await new Promise((res,rej)=>{hostDns.once('error',rej);hostDns.bind(0,hostAddress,res);});
      ports.hostAddress=hostAddress;ports.hostTcp=servers[2].address().port;ports.hostDns=hostDns.address().port;
    }
    const tcpTargets=[['127.0.0.1', ports.ipv4], ['::1', ports.ipv6]];
    if(hostAddress)tcpTargets.push([hostAddress,ports.hostTcp]);
    for (const [host, port] of tcpTargets) await new Promise((res, rej) => {
      const socket = net.connect({ host, port }); socket.once('error', rej); socket.once('connect', () => { socket.destroy(); res(); });
    });
    const resolver = new Resolver({ timeout: 500, tries: 1 }); resolver.setServers([`127.0.0.1:${ports.dns}`]);
    try { await resolver.resolve4('canary.invalid'); } catch (error) { assert.equal(error.code, 'ENOTFOUND'); }
    if(hostAddress){const localResolver=new Resolver({timeout:500,tries:1});localResolver.setServers([`${hostAddress}:${ports.hostDns}`]);try{await localResolver.resolve4('canary.invalid');}catch(error){assert.equal(error.code,'ENOTFOUND');}assert.ok(hostQueries>0,'Own non-loopback resolver must be reachable before denial test');}
    await delay(50); assert.equal(arrivals, tcpTargets.length); assert.ok(queries > 0); arrivals = 0; queries = 0;hostQueries=0;
    writeFileSync(join(workspace, 'local-ports.json'), JSON.stringify(ports), { flag: 'wx' });
    const network = await run(helper, nativeArgs(request('network', 'network')), 'network');
    assert.equal(network.code, 0, network.stderr); await delay(100);
    assert.equal(json('network-result.json').ipv4, false); assert.equal(json('network-result.json').ipv6, false);
    assert.equal(arrivals, 0); assert.equal(queries, 0, 'Contained DNS must not reach local test resolver');
    if(hostAddress){assert.equal(json('network-result.json').hostTcp,false);assert.equal(hostQueries,0,'Contained DNS must not reach own non-loopback resolver');}
  } finally {
    for (const server of servers) if (server.listening) await new Promise(res => server.close(res));
    try { dns.close(); } catch {}
    try { hostDns?.close(); } catch {}
  }
  for (const mode of ['exit', 'crash', 'cancel', 'timeout', 'coordinator-crash']) {
    const name = 'native-' + mode, path = request('lifetime', name);
    const args = [join(bundle, 'job-native-controller.mjs'), path, name, mode].map(quote).join(' ');
    const started = Date.now();
    const result = mode === 'coordinator-crash'
      ? await run(process.execPath, [join(bundle, 'job-parent-crash.mjs'), path, name], name)
      : await run(helper, [process.execPath, args, workspace, mode === 'timeout' ? '6000' : '12000'], name, mode === 'cancel');
    assert.ok(Date.now() - started < 15000, 'No natural 30-second descendant completion');
    if (mode === 'coordinator-crash') {
      assert.equal(result.code, 134);
      let drained;
      for (let i = 0; i < 200; i++) {
        try { drained = JSON.parse(readFileSync(join(workspace, name + '.host.log'), 'utf8').trim().split(/\r?\n/).at(-1)); if (drained.event === 'drained') break; } catch {}
        await delay(25);
      }
      assert.equal(drained?.event, 'drained'); assert.equal(drained.coordinatorExited, true); assert.equal(drained.activeProcesses, 0);
    } else if (mode !== 'cancel') {
      assert.equal(result.code, mode === 'exit' ? 0 : mode === 'crash' ? 134 : 124, result.stderr);
      const drained = JSON.parse(result.stdout.trim().split(/\r?\n/).at(-1)); assert.equal(drained.activeProcesses, 0);
    }
    const marker = join(workspace, name + '.heartbeat'), before = readFileSync(marker, 'utf8');
    assert.ok(before.length); await delay(250); assert.equal(readFileSync(marker, 'utf8'), before);
    const pid = Number(readFileSync(join(workspace, name + '.pid'), 'utf8')); assert.ok(Number.isSafeInteger(pid) && pid > 0);
    const state = execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; try { $p=[System.Diagnostics.Process]::GetProcessById(${pid}); throw 'Fixture PID still present or reused; inspect' } catch { if ($_.Exception.InnerException -isnot [System.ArgumentException]) { throw }; 'absent' }`], { encoding: 'utf8', windowsHide: true });
    assert.equal(state.trim(), 'absent');
  }
  return { status: 'extended-local-suite-pass', events, localTcpDenied: true, localDnsDenied: true,hostNonLoopbackTested:Boolean(hostAddress),guestNetworkQualified,
    qualification: 'Fixed native tools/lifecycle/local network only; remote egress/DNS, application ownership and production provisioning remain unqualified.' };
}
