import { readFileSync, writeFileSync, existsSync, readdirSync, openSync, closeSync } from 'node:fs';
import { dirname, join, parse, isAbsolute as pathIsAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { observeDispatchControl } from './dispatch-control.mjs';
import { parseRepositoryProposal } from './repository.js';
const bundle = dirname(import.meta.filename), manifest = JSON.parse(readFileSync(join(bundle, 'manifest.json'), 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const sid = execFileSync(join(process.env.SystemRoot, 'System32/whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8', windowsHide: true }).match(/S-1-5-[0-9-]+/)?.[0];
if (sid !== manifest.workerSid || manifest.purpose !== 'p5-disposable-python') throw new Error('Wrong worker identity or purpose');
const powershell = join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
const admin = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', '[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)'], { encoding: 'utf8', windowsHide: true }).trim();
if (admin !== 'False') throw new Error('Elevated worker forbidden');
const probe = JSON.parse(execFileSync(join(bundle, 'wxc-exec.exe'), ['--probe'], { encoding: 'utf8', windowsHide: true }));
if (probe.tier !== 'base-container' || probe.needsDaclAugmentation !== false || probe.probes?.baseContainerSupportsEnumeratePaths !== true) throw new Error('Qualified native controls unavailable');
const creation = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${process.pid}).StartTime.ToFileTimeUtc().ToString()`], { encoding: 'utf8', windowsHide: true }).trim();
const quote = value => '"' + value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/g, '$1$1') + '"';
const pin = () => { for (const [name, digest] of Object.entries(manifest.files)) if (hash(join(bundle, name)) !== digest) throw new Error('Staged code changed');
  for (const [path, digest] of Object.entries(manifest.runtimes)) if (hash(path) !== digest) throw new Error('Runtime changed'); };
pin();
if (manifest.pythonInventory) {
  const inventory = JSON.parse(readFileSync(join(bundle, manifest.pythonInventory), 'utf8'));
  for (const [name, expected] of Object.entries(inventory)) if (!/^python[\\/]/.test(name) || name.includes('..') || hash(join(bundle, name)) !== expected) throw new Error('Isolated Python runtime changed');
}
for (const path of [join(bundle, 'worker.mjs'), join(bundle, 'control/lease.json')]) {
  let denied = false; try { const fd = openSync(path, 'r+'); closeSync(fd); } catch (error) { denied = ['EPERM', 'EACCES'].includes(error.code); }
  if (!denied) throw new Error('Worker can modify protected code/control');
}
const control = observeDispatchControl(join(bundle, 'control/lease.json'), manifest.nonce);
let sequence = 0;
writeFileSync(join(bundle, 'reports/ready.json'), JSON.stringify({ nonce: manifest.nonce, workerSid: sid, pid: process.pid }), { flag: 'wx' });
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
    const action = parseRepositoryProposal(request.action); pin(); control.assertActive();
    if ('path' in action && !['calc.py', 'notes.txt', 'untracked.txt'].includes(action.path)) throw new Error('Out-of-scope task path');
    if (action.kind === 'edit' && action.path !== 'calc.py') throw new Error('Out-of-scope edit');
    const scratch = join(bundle, 'scratch'), workspace = join(bundle, 'workspace');
    const config = { version: '1.0.0', containment: 'processcontainer', lifecycle: { destroyOnExit: true, preservePolicy: false },
      process: { commandLine: [manifest.node, join(bundle, 'native-tool.mjs'), request.id].map(quote).join(' '), cwd: workspace, timeout: 15000,
        env: [`SystemRoot=${process.env.SystemRoot}`, `WINDIR=${process.env.SystemRoot}`, `TEMP=${scratch}`, `TMP=${scratch}`, `LOCALAPPDATA=${scratch}`] },
      filesystem: { readonlyPaths: [bundle, manifest.node, dirname(manifest.node), dirname(manifest.python), dirname(dirname(manifest.git)),
        join(process.env.SystemRoot, 'System32'), join(process.env.SystemRoot, 'Microsoft.NET'), join(process.env.SystemRoot, 'WinSxS')],
        readwritePaths: action.kind === 'edit' ? [scratch, join(workspace, 'calc.py')] : [scratch],
        deniedPaths: [join(bundle, 'authority'), join(bundle, 'control'), join(bundle, 'reports'), manifest.repository] },
      processContainer: { capabilities: ['registryRead'], filesystem: { enumeratePaths: [...new Set([parse(bundle).root, dirname(bundle), dirname(dirname(manifest.node)), process.env.SystemRoot])] } },
      fallback: { allowDaclMutation: false }, network: { egress: { default: 'deny' }, ingress: { default: 'deny', hostLoopback: 'deny' } },
      ui: { disable: false, clipboard: 'none', injection: false }, telemetry: { enabled: false } };
    const exactReadFiles = ['manifest.json', ...Object.keys(manifest.files), ...manifest.readonlyFiles, ...manifest.pythonReadFiles];
    for (const name of exactReadFiles) {
      if (name.includes('..') || pathIsAbsolute(name)) throw new Error('Out-of-bundle read grant');
      if (action.kind === 'edit' && name === 'workspace\\calc.py') continue;
      if (action.kind === 'edit' && name === 'workspace/calc.py') continue;
      config.filesystem.readonlyPaths.push(join(bundle, name));
    }
    const configPath = join(scratch, request.id + '.request.json'); writeFileSync(configPath, JSON.stringify(config), { flag: 'wx' });
    const child = spawn(join(bundle, 'job-host.exe'), [join(bundle, 'wxc-exec.exe'), quote(configPath), workspace, '20000', String(process.pid), creation], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: { SystemRoot: process.env.SystemRoot, WINDIR: process.env.SystemRoot, TEMP: scratch, TMP: scratch } });
    child.stdin.on('error', () => { /* A closed control pipe never establishes drain. */ });
    let stdout = '', stderr = ''; let oversized = false;
    const limit = (current, bytes) => { if (current.length + bytes.length > 65536) { oversized = true; child.stdin.end('cancel\n'); return current; } return current + bytes; };
    child.stdout.on('data', b => { stdout = limit(stdout, b); }); child.stderr.on('data', b => { stderr = limit(stderr, b); });
    const cancel = () => child.stdin.end('cancel\n'); control.signal.addEventListener('abort', cancel, { once: true });
    const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
    control.signal.removeEventListener('abort', cancel);
    const events = stdout.trim().split(/\r?\n/).map(line => JSON.parse(line));
    const drained = events.length === 2 && events[0].event === 'started' && events[1].event === 'drained' && events[1].activeProcesses === 0 && events[1].primaryExit === code && !oversized;
    const resultPath = join(scratch, request.id + '.result.json');
    const result = drained && code === 0 && existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, 'utf8')) : null;
    writeFileSync(join(bundle, 'reports', request.id + '.json'), JSON.stringify({ nonce: manifest.nonce, id: request.id, sequence: request.sequence,
      workerSid: sid, drained, code, result, stderr, observedAt: new Date().toISOString() }), { flag: 'wx' });
    sequence++;
    if (!drained || control.signal.aborted) break;
  }
} finally {
  control.close();
  writeFileSync(join(bundle, 'reports/stopped.json'), JSON.stringify({ nonce: manifest.nonce, sequence, workerSid: sid, observedAt: new Date().toISOString() }), { flag: 'wx' });
}
