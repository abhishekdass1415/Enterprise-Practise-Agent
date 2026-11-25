import { readFileSync, writeFileSync, existsSync, readdirSync, openSync, closeSync } from 'node:fs';
import { dirname, join, parse, isAbsolute as pathIsAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { observeDispatchControl } from './dispatch-control.mjs';
import { publicAction, target } from './public-action.mjs';
import { publishJson } from './publish-json.mjs';
import { actionReads } from './action-read-policy.mjs';
const bundle = dirname(import.meta.filename), manifest = JSON.parse(readFileSync(join(bundle, 'manifest.json'), 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
let startupStage = 'identity';
try {
const sid = execFileSync(join(process.env.SystemRoot, 'System32/whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8', windowsHide: true }).match(/S-1-5-[0-9-]+/)?.[0];
if (sid !== manifest.workerSid || manifest.purpose !== 'p7-public-dataset-task') throw new Error('Wrong worker identity or purpose');
const powershell = join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
startupStage = 'standard-user-check';
const admin = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', '[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)'], { encoding: 'utf8', windowsHide: true }).trim();
if (admin !== 'False') throw new Error('Elevated worker forbidden');
function assertHost(){
 const windows=JSON.parse(execFileSync(powershell,['-NoProfile','-NonInteractive','-Command',"$o=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';@{build=$o.CurrentBuildNumber;ubr=$o.UBR;edition=$o.EditionID;displayVersion=$o.DisplayVersion}|ConvertTo-Json -Compress"],{encoding:'utf8',windowsHide:true,timeout:10000}));
 if(manifest.protocol?.taskId!=='dl-sec-empty-stats-v1')throw new Error('Explicit statistics task required');
 const host={build:windows.build,ubr:windows.ubr,edition:windows.edition,displayVersion:windows.displayVersion,platform:process.platform,architecture:process.arch,node:process.version,ramBytes:os.totalmem()};
 for(const [key,value]of Object.entries(manifest.protocol.host))if(host[key]!==value)throw new Error('Selected statistics host changed');return host;
}
startupStage='selected-host';const host=assertHost();
startupStage = 'native-control-probe';
const probe = JSON.parse(execFileSync(join(bundle, 'wxc-exec.exe'), ['--probe'], { encoding: 'utf8', windowsHide: true }));
if (probe.tier !== 'base-container' || probe.needsDaclAugmentation !== false || probe.probes?.baseContainerSupportsEnumeratePaths !== true) throw new Error('Qualified native controls unavailable');
const creation = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${process.pid}).StartTime.ToFileTimeUtc().ToString()`], { encoding: 'utf8', windowsHide: true }).trim();
const quote = value => '"' + value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/g, '$1$1') + '"';
const pin = () => { for (const [name, digest] of Object.entries(manifest.files)) if (hash(join(bundle, name)) !== digest) throw new Error('Staged code changed');
  for (const [path, digest] of Object.entries(manifest.runtimes)) if (hash(path) !== digest) throw new Error('Runtime changed'); };
startupStage = 'source-runtime-pins';
pin();
startupStage = 'dependency-pins';
const dependencies = JSON.parse(readFileSync(join(bundle, 'dependency-inventory.json'), 'utf8'));
for (const [file, expected] of Object.entries(dependencies)) if (hash(file) !== expected) throw new Error('Toolchain dependency changed');
for (const path of [join(bundle, 'worker.mjs'), join(bundle, 'control/lease.json')]) {
  let denied = false; try { const fd = openSync(path, 'r+'); closeSync(fd); } catch (error) { denied = ['EPERM', 'EACCES'].includes(error.code); }
  if (!denied) throw new Error('Worker can modify protected code/control');
}
startupStage = 'control-lease';
const control = observeDispatchControl(join(bundle, 'control/lease.json'), manifest.nonce);
let sequence = 0;
startupStage = 'ready';
publishJson(join(bundle, 'reports/ready.json'), { nonce: manifest.nonce, workerSid: sid, pid: process.pid, host });
try {
  const deadline = Date.now() + 20 * 60 * 1000;
  while (Date.now() < deadline && !control.signal.aborted) {
    control.assertActive();
    if (existsSync(join(bundle, 'control/stop.json'))) break;
    const pending = readdirSync(join(bundle, 'requests')).filter(n => /^[a-f0-9]{32}\.json$/.test(n))
      .map(n => JSON.parse(readFileSync(join(bundle, 'requests', n), 'utf8'))).filter(r => r.sequence === sequence + 1);
    if (!pending.length) { await delay(100); continue; }
    if (pending.length !== 1) throw new Error('Ambiguous action sequence');
    const request = pending[0];
    if (request.nonce !== manifest.nonce || !/^[a-f0-9]{32}$/.test(request.id) || request.planSha256 !== manifest.planSha256) throw new Error('Unbound action');
    const action = publicAction(request.action); startupStage = 'source-runtime-pins';
pin(); assertHost(); control.assertActive();
    const reads = actionReads(manifest, action);
    
    const scratch = join(bundle, 'scratch'), workspace = join(bundle, 'workspace');
    const config = { version: '1.0.0', containment: 'processcontainer', lifecycle: { destroyOnExit: true, preservePolicy: false },
      process: { commandLine: [manifest.node, join(bundle, 'native-tool.mjs'), request.id].map(quote).join(' '), cwd: workspace, timeout: 45000,
        env: [`SystemRoot=${process.env.SystemRoot}`, `WINDIR=${process.env.SystemRoot}`, `TEMP=${scratch}`, `TMP=${scratch}`, `LOCALAPPDATA=${scratch}`] },
      filesystem: { readonlyPaths: [bundle, manifest.node, dirname(manifest.node),
        join(process.env.SystemRoot, 'System32'), join(process.env.SystemRoot, 'Microsoft.NET'), join(process.env.SystemRoot, 'WinSxS'), ...reads.roots, ...reads.bundledRoots],
        readwritePaths: action.kind === 'edit' ? [scratch, join(workspace, target)] : [scratch],
        deniedPaths: [join(bundle, 'authority'), join(bundle, 'control'), join(bundle, 'reports'), manifest.repository] },
      processContainer: { capabilities: ['registryRead'], filesystem: { enumeratePaths: [...new Set([parse(bundle).root, dirname(bundle), dirname(dirname(manifest.node)), process.env.SystemRoot, 'C:\\Program Files (x86)'])] } },
      fallback: { allowDaclMutation: false }, network: { egress: { default: 'deny' }, ingress: { default: 'deny', hostLoopback: 'deny' } },
      ui: { disable: false, clipboard: 'none', injection: false }, telemetry: { enabled: false } };
    const exactReadFiles = ['manifest.json', ...Object.keys(manifest.files), ...manifest.readonlyFiles, ...reads.runtimeFiles];
    for (const name of exactReadFiles) {
      if (name.includes('..') || pathIsAbsolute(name)) throw new Error('Out-of-bundle read grant');
      if (action.kind === 'edit' && name.replaceAll('\\', '/') === 'workspace/' + target) continue;
      
      config.filesystem.readonlyPaths.push(join(bundle, name));
    }
    config.filesystem.readonlyPaths.push(...reads.externalFiles);
    // Workload cannot alter the policy record used later by the independent verifier.
    const configPath = join(bundle, 'reports', request.id + '.policy.json'); writeFileSync(configPath, JSON.stringify(config), { flag: 'wx' });
    pin(); control.assertActive();
    const startedAt = Date.now();
    const child = spawn(join(bundle, 'job-host.exe'), [join(bundle, 'wxc-exec.exe'), quote(configPath), workspace, '50000', String(process.pid), creation], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: { SystemRoot: process.env.SystemRoot, WINDIR: process.env.SystemRoot, TEMP: scratch, TMP: scratch } });
    child.stdin.on('error', () => { /* A closed control pipe never establishes drain. */ });
    let stdout = '', stderr = ''; let oversized = false;
    const limit = (current, bytes) => { if (current.length + bytes.length > 65536) { oversized = true; child.stdin.end('cancel\n'); return current; } return current + bytes; };
    child.stdout.on('data', b => { stdout = limit(stdout, b); }); child.stderr.on('data', b => { stderr = limit(stderr, b); });
    const cancel = () => child.stdin.end('cancel\n'); control.signal.addEventListener('abort', cancel, { once: true });
    if (control.signal.aborted) cancel();
    const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
    control.signal.removeEventListener('abort', cancel);
    const events = stdout.trim().split(/\r?\n/).map(line => JSON.parse(line));
    const drained = events.length === 2 && events[0].event === 'started' && events[1].event === 'drained' && events[1].activeProcesses === 0 && events[1].primaryExit === code && !oversized;
    const resultPath = join(scratch, request.id + '.result.json');
    const result = drained && code === 0 && existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, 'utf8')) : null;
    const diagnostics = { elapsedMs: Date.now() - startedAt, configBytes: Buffer.byteLength(JSON.stringify(config)), readonlyPathCount: config.filesystem.readonlyPaths.length,
      lifecycle: events, nativeEntered: existsSync(join(scratch, request.id + '.entered.json')), checkStarted: existsSync(join(scratch, request.id + '.checking.json')) };
    publishJson(join(bundle, 'reports', request.id + '.json'), { nonce: manifest.nonce, id: request.id, sequence: request.sequence,
      workerSid: sid, drained, code, result, stderr, diagnostics, observedAt: new Date().toISOString() });
    sequence++;
    if (!drained || control.signal.aborted) break;
  }
} finally {
  control.close();
  publishJson(join(bundle, 'reports/stopped.json'), { nonce: manifest.nonce, sequence, workerSid: sid, observedAt: new Date().toISOString() });
}


} catch (error) {
  if (!existsSync(join(bundle, 'reports/ready.json'))) publishJson(join(bundle, 'reports/startup-failure.json'), { nonce: manifest.nonce, stage: startupStage, errorCode: typeof error.code === 'string' ? error.code : null, reason: String(error.message).slice(0, 500), observedAt: new Date().toISOString() });
  process.exitCode = 1;
}


