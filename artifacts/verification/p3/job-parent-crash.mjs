// Crash the actual parent of JobHost after a real contained descendant starts.
import { execFileSync, spawn } from 'node:child_process';
import { closeSync, openSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const bundle = dirname(import.meta.filename), [request, name] = process.argv.slice(2);
const creation = execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
  ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${process.pid}).StartTime.ToFileTimeUtc().ToString()`], { encoding: 'utf8', windowsHide: true }).trim();
const quote = value => '"' + value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/g, '$1$1') + '"';
const args = [join(bundle, 'job-native-controller.mjs'), request, name, 'hold'].map(quote).join(' ');
const log = openSync(join(bundle, 'workspace', name + '.host.log'), 'wx');
const host = spawn(join(bundle, 'job-host.exe'), [process.execPath, args, join(bundle, 'workspace'), '12000', String(process.pid), creation],
  // Detach only this trusted fixture helper to exercise its explicit coordinator-handle watch,
  // independently of Node/libuv's automatic cleanup of attached children.
  { stdio: ['ignore', log, log], windowsHide: true, detached: true }); closeSync(log);
host.once('error', () => process.exit(125));
setInterval(() => {
  try { if (readFileSync(join(bundle, 'workspace', name + '.heartbeat')).length) process.abort(); } catch {}
}, 25);
setTimeout(() => process.exit(126), 8000);
