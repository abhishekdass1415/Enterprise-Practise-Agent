import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
const helper = resolve(process.argv[2]);
const directory = mkdtempSync(join(tmpdir(), 'epa-job-'));
const results = [];
const creation = execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
  ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${process.pid}).StartTime.ToFileTimeUtc().ToString()`], { encoding: 'utf8', windowsHide: true }).trim();
for (const mode of ['exit', 'crash', 'cancel', 'timeout']) {
  const marker = join(directory, mode + '.heartbeat'), ready = join(directory, mode + '.ready');
  const quote = value => '"' + value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/g, '$1$1') + '"';
  const args = [resolve('artifacts/verification/p3/job-lifetime-fixture.mjs'), mode, marker, ready].map(quote).join(' ');
  const started = Date.now();
  const child = spawn(helper, [process.execPath, args, directory, mode === 'timeout' ? '2000' : '10000', String(process.pid), creation], {
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { SystemRoot: process.env.SystemRoot, WINDIR: process.env.SystemRoot, TEMP: directory, TMP: directory }
  });
  let stdout = '', stderr = '';
  child.stdout.on('data', data => { stdout += data; }); child.stderr.on('data', data => { stderr += data; });
  const closed = new Promise((res, rej) => { child.once('error', rej); child.once('close', (code, signal) => res({ code, signal })); });
  let info;
  for (let i = 0; i < 150; i++) {
    try { info = JSON.parse(readFileSync(ready, 'utf8')); break; } catch { await delay(25); }
  }
  assert.ok(info, `No fixture readiness: ${stdout} ${stderr}`);
  if (mode === 'cancel') assert.equal(child.kill('SIGKILL'), true);
  const result = await closed;
  assert.ok(Date.now() - started < 12000, 'Must stop before leaf natural completion');
  const before = readFileSync(marker, 'utf8'); await delay(250);
  assert.equal(readFileSync(marker, 'utf8'), before, 'No surviving writes after supervision ends');
  // Access errors remain errors: only an absent fixture PID establishes this check.
  const check = execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; try { $p=[System.Diagnostics.Process]::GetProcessById(${info.leaf}); throw 'Fixture PID still present or reused; inspect' } catch { if ($_.Exception.InnerException -isnot [System.ArgumentException]) { throw }; 'absent' }`],
    { encoding: 'utf8', windowsHide: true });
  assert.equal(check.trim(), 'absent');
  if (mode !== 'cancel') {
    const events = stdout.trim().split(/\r?\n/).map(line => JSON.parse(line));
    assert.equal(events.at(-1).event, 'drained'); assert.equal(events.at(-1).activeProcesses, 0);
    assert.equal(result.code, mode === 'exit' ? 0 : mode === 'timeout' ? 124 : 134);
  }
  results.push({ mode, ...result, descendantAbsent: true, heartbeatStopped: true });
}
const report = { status: 'local-job-lifetime-pass', directory, results,
  qualification: 'Authoring identity only. Not AgentUser, MXC, production reconciliation or network qualification.' };
writeFileSync(join(directory, 'result.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
