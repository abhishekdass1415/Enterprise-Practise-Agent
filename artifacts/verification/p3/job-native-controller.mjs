import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
const bundle = dirname(import.meta.filename);
const [request, name, mode] = process.argv.slice(2);
const native = spawn(join(bundle, 'wxc-exec.exe'), [request], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
let stdout = '', stderr = '';
native.stdout.on('data', bytes => { stdout = (stdout + bytes).slice(-65536); });
native.stderr.on('data', bytes => { stderr = (stderr + bytes).slice(-65536); });
native.once('error', () => process.exit(125));
native.once('close', (code, signal) => {
  writeFileSync(join(bundle, 'workspace', name + '.native-exit.json'), JSON.stringify({ code, signal, stdout, stderr }), { flag: 'wx' });
  process.exit(126); // No successful lifetime test inferred from early native exit.
});
const poll = setInterval(() => {
  try { if (!readFileSync(join(bundle, 'workspace', name + '.heartbeat')).length) return; } catch { return; }
  clearInterval(poll);
  if (mode === 'exit') process.exit(0);
  if (mode === 'crash') process.abort();
}, 25);
