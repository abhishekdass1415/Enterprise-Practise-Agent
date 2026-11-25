import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, appendFileSync } from 'node:fs';
const [mode, marker, ready] = process.argv.slice(2);
if (mode === 'leaf') {
  writeFileSync(marker + '.pid', String(process.pid), { flag: 'wx' });
  setInterval(() => appendFileSync(marker, '.'), 50);
  setTimeout(() => process.exit(99), 30000); // Emergency fixture cleanup, never passing termination evidence.
} else {
  const leaf = spawn(process.execPath, [import.meta.filename, 'leaf', marker], { stdio: 'ignore', windowsHide: true });
  const poll = setInterval(() => {
    try { if (!readFileSync(marker).length) return; } catch { return; }
    clearInterval(poll);
    writeFileSync(ready, JSON.stringify({ pid: process.pid, leaf: leaf.pid }), { flag: 'wx' });
    if (mode === 'exit') process.exit(0);
    if (mode === 'crash') process.abort();
  }, 25);
  setInterval(() => {}, 1000);
}
