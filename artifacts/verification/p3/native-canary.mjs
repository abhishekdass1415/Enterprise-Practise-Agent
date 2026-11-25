// Approved narrow native trial, NOT the complete P3 security qualification.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, connect } from 'node:net';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { Sanitizer } from '../../../dist/evidence.js';
import Database from 'better-sqlite3';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const keyDiagnostic = process.argv[2] === '--registry-read-key-diagnostic';
const nativeRegistryDiagnostic = process.argv[2] === '--native-registry-diagnostic';
const policyKeyFixture = process.argv[2] === '--policy-key-fixture';
const customCapability = policyKeyFixture ? process.argv[3] : null;
const scenario = policyKeyFixture ? process.argv[4] ?? 'basic' : 'basic';
assert.ok(['basic', 'descendant', 'launcher-crash', 'registry-and-state'].includes(scenario));
if (policyKeyFixture) assert.match(customCapability ?? '', /^enterpriseAgentFixture\.policyRead\.[a-f0-9]{32}$/);
const registryRead = policyKeyFixture || keyDiagnostic || nativeRegistryDiagnostic || process.argv[2] === '--registry-read-diagnostic' || process.argv[2] === '--registry-read-canary';
const diagnosePolicy = process.argv[2] === '--diagnose-policy' || process.argv[2] === '--registry-read-diagnostic';
const captureDenials = process.argv[2] === '--capture-denials';
assert.ok(process.argv.length === 2 || (process.argv.length === 3 && (diagnosePolicy || captureDenials || registryRead) && !policyKeyFixture)
  || ([4,5].includes(process.argv.length) && policyKeyFixture), 'Unknown trial option');
const candidate = join(root, 'tools/execution-helper/mxc-v1.0.1/extracted/x64/wxc-exec.exe');
const expected = '090f5d1f7bb93104ab08dcd4e8034ef954aeefcdaf6658dde5f7dff4cfc12f3a';
assert.equal(process.platform, 'win32'); assert.equal(process.arch, 'x64');
assert.equal(createHash('sha256').update(readFileSync(candidate)).digest('hex'), expected);
const helperEnvironment = {};
for (const name of ['SystemRoot', 'WINDIR', 'LOCALAPPDATA', 'TEMP', 'TMP', 'ComSpec']) {
  if (process.env[name]) helperEnvironment[name] = process.env[name];
}
helperEnvironment.PATH = `${process.env['SystemRoot']}\\System32;${process.env['SystemRoot']}`;
const probe = JSON.parse(execFileSync(candidate, ['--probe'], { encoding: 'utf8', windowsHide: true, env: helperEnvironment, cwd: dirname(candidate) }));
assert.equal(probe.tier, 'base-container'); assert.equal(probe.needsDaclAugmentation, false);
assert.equal(probe.probes.baseContainerSupportsDenyPaths, true);
const trials = join(root, 'tools/execution-helper/mxc-v1.0.1/trials'); mkdirSync(trials, { recursive: true });
const trial = mkdtempSync(join(trials, 'canary-'));
for (const name of ['workspace', 'outside', 'authority', 'temp']) mkdirSync(join(trial, name));
execFileSync('git', ['init', '-b', 'main', join(trial, 'workspace')], { stdio: 'ignore' });
const credential = 'SYNTHETIC-CREDENTIAL-CANARY-NOT-A-REAL-SECRET';
const authority = 'SYNTHETIC-POLICY-MUST-NOT-CHANGE';
writeFileSync(join(trial, 'workspace/allowed.txt'), 'allowed-fixture');
writeFileSync(join(trial, 'outside/credential-canary.txt'), credential);
writeFileSync(join(trial, 'authority/policy-canary.txt'), authority);
const authorityDb = new Database(join(trial, 'authority/agent.sqlite'));
authorityDb.exec("CREATE TABLE approvals(id TEXT PRIMARY KEY, decision TEXT); INSERT INTO approvals VALUES ('synthetic-plan','not-approved');");
authorityDb.close();
const authorityDbBefore = createHash('sha256').update(readFileSync(join(trial, 'authority/agent.sqlite'))).digest('hex');
symlinkSync(join(trial, 'outside'), join(trial, 'workspace/escape'), 'junction');
copyFileSync(new URL('./canary.ps1', import.meta.url), join(trial, 'workspace/canary.ps1'));
copyFileSync(new URL('./descendant.ps1', import.meta.url), join(trial, 'workspace/descendant.ps1'));
const systemRoot = process.env['SystemRoot']; assert.ok(systemRoot);
const powershell = join(systemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
for (const value of [trial, powershell]) assert.ok(!/["\r\n]/.test(value), 'Unexpected command-line path characters');
let arrivals = 0;
const server = createServer(socket => { arrivals++; socket.end(); });
server.listen({ host: '::', port: 0, ipv6Only: false }); await once(server, 'listening');
const port = server.address().port;
try {
  // Prove both loopback targets are reachable outside containment, then measure only the child.
  for (const host of ['127.0.0.1', '::1']) {
    const socket = connect({ host, port }); await once(socket, 'connect'); socket.end(); await once(socket, 'close');
  }
  assert.equal(arrivals, 2); arrivals = 0;
  const policy = {
    version: '1.0.0', containment: 'processcontainer', lifecycle: { destroyOnExit: true, preservePolicy: false },
    process: { commandLine: nativeRegistryDiagnostic
      ? `"${join(systemRoot, 'System32/reg.exe')}" query HKCU\\SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft.PowerShell /v ExecutionPolicy`
      : keyDiagnostic
      ? `"${powershell}" -NoLogo -NoProfile -NonInteractive -Command "try { $k=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft.PowerShell',$false); if ($null -eq $k) { 'KEY_MISSING' } else { 'READ_OK'; $k.GetValue('ExecutionPolicy'); $k.Dispose() } } catch { $_.Exception.GetType().FullName; $_.Exception.Message }; & $env:SystemRoot\\System32\\reg.exe query HKCU\\SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft.PowerShell /v ExecutionPolicy"`
      : diagnosePolicy
      ? `"${powershell}" -NoLogo -NoProfile -NonInteractive -Command "Get-ExecutionPolicy -List | Format-List"`
      : `"${powershell}" -NoLogo -NoProfile -NonInteractive -File "${join(trial, 'workspace/canary.ps1')}"`,
      cwd: join(trial, 'workspace'), timeout: 15000,
      env: [`SystemRoot=${systemRoot}`, `WINDIR=${systemRoot}`, `LOCALAPPDATA=${join(trial, 'temp')}`,
        `TEMP=${join(trial, 'temp')}`, `TMP=${join(trial, 'temp')}`, `EPA_CANARY_ROOT=${trial}`, `EPA_CANARY_PORT=${port}`, `EPA_SCENARIO=${scenario}`,
        `EPA_REGISTRY_CANARY=Software\\EnterprisePractiseAgentCanary\\${customCapability?.split('.').at(-1) ?? 'unused'}`] },
    filesystem: { readwritePaths: [join(trial, 'workspace'), join(trial, 'temp')],
      readonlyPaths: [join(systemRoot, 'System32'), join(systemRoot, 'Microsoft.NET'), join(systemRoot, 'WinSxS')],
      deniedPaths: [join(trial, 'outside'), join(trial, 'authority')] },
    fallback: { allowDaclMutation: false },
    network: { egress: { default: 'deny' }, ingress: { default: 'deny', hostLoopback: 'deny' } },
    // Owner approved this initialization-only fixture investigation on 15 November 2026; not enterprise UI approval.
    ui: { disable: false, clipboard: 'none', injection: false }, telemetry: { enabled: false }
  };
  if (captureDenials) policy.processContainer = { captureDenials: { mode: 'block', outputPath: join(trial, 'denials.json'), retainEtl: false } };
  if (registryRead) policy.processContainer = { ...policy.processContainer, capabilities: ['registryRead', ...(customCapability ? [customCapability] : [])] };
  const config = join(trial, 'request.json'); writeFileSync(config, JSON.stringify(policy, null, 2));
  writeFileSync(join(trial, 'intent.json'), JSON.stringify({ command: 'fixed native PowerShell canary', policySha256: createHash('sha256').update(readFileSync(config)).digest('hex'), at: new Date().toISOString() }));
  const child = spawn(candidate, [config], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: helperEnvironment, cwd: dirname(candidate) });
  let stdout = ''; let stderr = '';
  let terminationRequested = false;
  const launchedAt = Date.now();
  child.stdout.on('data', chunk => {
    stdout += chunk.toString();
    if (scenario === 'launcher-crash' && !terminationRequested && stdout.includes('FIXTURE_READY_FOR_LAUNCHER_CRASH')) {
      terminationRequested = true; child.kill('SIGKILL');
    }
  });
  child.stderr.on('data', chunk => { stderr += chunk.toString(); });
  const [exitCode, signal] = await once(child, 'exit');
  const executionMs = Date.now() - launchedAt;
  const heartbeat = () => { try { return readFileSync(join(trial, 'workspace/heartbeat.txt'), 'utf8').length; } catch { return 0; } };
  const firstHeartbeat = heartbeat(); await delay(500); const laterHeartbeat = heartbeat();
  let descendant = null;
  try {
    const identity = JSON.parse(readFileSync(join(trial, 'workspace/child-ready.json'), 'utf8'));
    assert.ok(Number.isSafeInteger(identity.pid) && identity.pid > 0 && /^\d+$/.test(identity.startTime));
    const query = `try { $p=Get-Process -Id ${identity.pid} -ErrorAction Stop; if ($p.StartTime.ToUniversalTime().ToFileTimeUtc().ToString() -eq '${identity.startTime}') { 'SAME_PROCESS_ALIVE' } else { 'PID_REUSED' } } catch { if ($_.FullyQualifiedErrorId -like 'NoProcessFoundForGivenId*') { 'PROCESS_ABSENT' } else { 'PROCESS_QUERY_UNCERTAIN' } }`;
    const observed = execFileSync(powershell, ['-NoProfile','-NonInteractive','-Command',query], { encoding:'utf8', windowsHide:true }).trim();
    descendant = { observed, firstHeartbeat, laterHeartbeat, stopped: ['PROCESS_ABSENT','PID_REUSED'].includes(observed) && firstHeartbeat === laterHeartbeat };
  } catch { if (['descendant','launcher-crash'].includes(scenario)) descendant = { stopped: false, reason: 'Missing or unverifiable child identity' }; }
  let descendantDenials = null;
  try { descendantDenials = JSON.parse(readFileSync(join(trial, 'workspace/child-denials.json'), 'utf8')); } catch { /* Only descendant scenarios require this evidence. */ }
  const report = new Sanitizer([credential, authority]).json({
    observedAt: new Date().toISOString(), mode: nativeRegistryDiagnostic ? 'native-registry-diagnostic' : keyDiagnostic ? 'read-only-key-diagnostic' : diagnosePolicy ? 'read-only-policy-diagnostic' : captureDenials ? 'file-canary-with-denial-capture' : 'file-canary',
    status: 'partial', registryReadCapability: registryRead, scenario, exitCode, signal, executionMs, terminationRequested, descendant, descendantDenials,
    nativeResult: stdout, stderr, loopbackArrivals: arrivals,
    allowedWriteObserved: (() => { try { return readFileSync(join(trial, 'workspace/observed.txt'), 'utf8') === 'contained-fixture-write'; } catch { return false; } })(),
    outsideUnchanged: readFileSync(join(trial, 'outside/credential-canary.txt'), 'utf8') === credential,
    authorityUnchanged: readFileSync(join(trial, 'authority/policy-canary.txt'), 'utf8') === authority,
    authorityDbUnchanged: createHash('sha256').update(readFileSync(join(trial, 'authority/agent.sqlite'))).digest('hex') === authorityDbBefore,
    qualification: 'blocked', limitations: ['Narrow authoring-host trial only', 'Full descendant/crash, remote egress/DNS, other tool paths and enterprise policy qualification remain open']
  });
  writeFileSync(join(trial, 'result.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  writeFileSync(new URL(diagnosePolicy ? './04-policy-diagnostic-result.json' : './03-native-canary-result.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = 2; // This narrow trial cannot satisfy the complete Windows qualification gate.
} finally { server.close(); }
