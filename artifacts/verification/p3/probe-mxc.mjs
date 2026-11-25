// Fixed read-only host discovery only. No workload/config, provisioning, fallback or telemetry opt-in.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Sanitizer } from '../../../dist/evidence.js';

if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('This inspected candidate is Windows x64 only');
const executable = fileURLToPath(new URL('../../../tools/execution-helper/mxc-v1.0.1/extracted/x64/wxc-exec.exe', import.meta.url));
const expected = '090f5d1f7bb93104ab08dcd4e8034ef954aeefcdaf6658dde5f7dff4cfc12f3a';
if (createHash('sha256').update(readFileSync(executable)).digest('hex') !== expected) throw new Error('Candidate bytes changed; inspect before execution');
const environment = {};
for (const name of ['SystemRoot', 'WINDIR', 'LOCALAPPDATA', 'TEMP', 'TMP', 'ComSpec']) {
  if (process.env[name]) environment[name] = process.env[name];
}
environment.PATH = `${process.env['SystemRoot']}\\System32;${process.env['SystemRoot']}`;
const result = spawnSync(executable, ['--probe'], { env: environment, encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024, windowsHide: true });
const sanitizer = new Sanitizer([]);
const report = sanitizer.json({
  observedAt: new Date().toISOString(), release: 'v1.0.1', sourceCommit: 'fda29ac63bc306b7f97f3b86b4b63d44f7f40cf2',
  executableSha256: expected, arguments: ['--probe'], exitCode: result.status,
  signal: result.signal, errorCode: result.error ? result.error.code ?? 'probe-error' : null,
  stdout: result.stdout ?? '', stderr: result.stderr ?? '',
  qualification: 'not-run', limitations: ['Authoring host only; pilot baseline unknown', 'No workload, containment matrix or host preparation executed']
});
writeFileSync(new URL('./02-authoring-host-probe.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
if (result.error || result.status !== 0) process.exitCode = 2;
