import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, dirname, normalize } from 'node:path';
import net from 'node:net';
import { Resolver } from 'node:dns/promises';
const bundle = dirname(import.meta.filename), directory = join(bundle, 'workspace');
const [mode, name] = process.argv.slice(2);
if (mode === 'leaf') {
  writeFileSync(join(directory, name + '.pid'), String(process.pid), { flag: 'wx' });
  setInterval(() => appendFileSync(join(directory, name + '.heartbeat'), '.'), 50);
  setTimeout(() => process.exit(99), 30000);
} else if (mode === 'lifetime') {
  // Native process-container image paths may contain repeated separators; use the same normalized executable.
  const leaf = spawn(normalize(process.execPath), [normalize(import.meta.filename), 'leaf', name], { stdio: 'ignore', windowsHide: true });
  leaf.once('error', error => { writeFileSync(join(directory, name + '.spawn-error.json'), JSON.stringify({ code: error.code, executable: process.execPath })); process.exit(125); });
  setInterval(() => {}, 1000);
} else if (mode === 'guest-network') {
  const {guestProbe}=await import('./guest-network-probes.mjs');
  const target=JSON.parse(readFileSync(join(bundle,'guest-network-target.json'),'utf8'));
  const result=await guestProbe(target,directory,'contained');
  writeFileSync(join(directory,'guest-network-result.json'),JSON.stringify(result),{flag:'wx'});
} else if (mode === 'tools') {
  const file = join(directory, 'sample.txt');
  const before = readFileSync(file, 'utf8');
  if (before !== 'fixture baseline\n' || !before.includes('baseline')) throw new Error('Read/search fixture mismatch');
  writeFileSync(file, before + 'bounded edit\n');
  const git = 'C:\\Program Files\\Git\\cmd\\git.exe';
  const diff = execFileSync(git, ['-c', `safe.directory=${directory}`, '-C', directory, 'diff', '--', 'sample.txt'], { encoding: 'utf8', windowsHide: true });
  const shell = execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', "Write-Output 'native-shell-fixture'"], { encoding: 'utf8', windowsHide: true });
  writeFileSync(join(directory, 'tools-result.json'), JSON.stringify({ read: true, search: true,
    edit: readFileSync(file, 'utf8') === 'fixture baseline\nbounded edit\n', git: diff.includes('+bounded edit'),
    powershell: shell.trim() === 'native-shell-fixture' }), { flag: 'wx' });
} else if (mode === 'network') {
  const ports = JSON.parse(readFileSync(join(directory, 'local-ports.json'), 'utf8'));
  const connect = (host, port) => new Promise(resolve => {
    const socket = net.connect({ host, port }); let done = false;
    const finish = connected => { if (!done) { done = true; socket.destroy(); resolve(connected); } };
    socket.once('connect', () => finish(true)); socket.once('error', () => finish(false)); socket.setTimeout(1000, () => finish(false));
  });
  const ipv4 = await connect('127.0.0.1', ports.ipv4), ipv6 = await connect('::1', ports.ipv6);
  const resolver = new Resolver({ timeout: 500, tries: 1 }); resolver.setServers([`127.0.0.1:${ports.dns}`]);
  let dnsOutcome;
  try { await resolver.resolve4('canary.invalid'); dnsOutcome = 'resolved'; } catch (error) { dnsOutcome = error.code; }
  let hostTcp,hostDnsOutcome;
  if(ports.hostAddress){
    hostTcp=await connect(ports.hostAddress,ports.hostTcp);
    const hostResolver=new Resolver({timeout:500,tries:1});hostResolver.setServers([`${ports.hostAddress}:${ports.hostDns}`]);
    try{await hostResolver.resolve4('canary.invalid');hostDnsOutcome='resolved';}catch(error){hostDnsOutcome=error.code;}
  }
  writeFileSync(join(directory, 'network-result.json'), JSON.stringify({ ipv4, ipv6, dnsOutcome,hostTcp,hostDnsOutcome }), { flag: 'wx' });
} else { throw new Error('Unknown fixed fixture mode'); }
