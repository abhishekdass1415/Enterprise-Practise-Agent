// Authoring-identity native preflight; no employee registry/credential fixture and no qualification substitution.
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, parse, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { extendedSuite } from './agentuser-suite.mjs';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
const withGuest=process.argv.includes('--guest');
const bundle = mkdtempSync(join(tmpdir(), 'epa-native-suite-'));
const workspace = join(bundle, 'workspace'); mkdirSync(workspace); mkdirSync(join(bundle, 'authority')); mkdirSync(join(bundle, 'reports'));
const nonce=randomUUID().replaceAll('-','');
writeFileSync(join(bundle,'manifest.json'),JSON.stringify({interruptionTest:null,guestNetwork:withGuest,nonce}));
if(withGuest){
  copyFileSync(resolve('artifacts/verification/p3/guest-network-probes.mjs'),join(bundle,'guest-network-probes.mjs'));
  const target=JSON.parse(readFileSync(resolve('tools/execution-helper/mxc-v1.0.1/wsl-target.json'),'utf8'));target.runNonce=nonce;
  writeFileSync(join(bundle,'guest-network-target.json'),JSON.stringify(target));
}
const candidate = resolve('tools/execution-helper/mxc-v1.0.1');
for (const file of ['agentuser-extended-payload.mjs', 'job-native-controller.mjs', 'job-parent-crash.mjs']) copyFileSync(resolve('artifacts/verification/p3', file), join(bundle, file));
for (const [source, file] of [['extracted/x64/wxc-exec.exe', 'wxc-exec.exe'], ['job-host.exe', 'job-host.exe']]) copyFileSync(join(candidate, source), join(bundle, file));
writeFileSync(join(workspace, 'sample.txt'), 'fixture baseline\n');
const git = 'C:\\Program Files\\Git\\cmd\\git.exe';
execFileSync(git, ['-C', workspace, 'init', '--quiet']); execFileSync(git, ['-C', workspace, 'add', '--', 'sample.txt']);
const ancestors = new Set();
for (const path of [bundle, process.execPath]) {
  let current = dirname(path);
  while (true) { ancestors.add(current); if (current === parse(current).root) break; current = dirname(current); }
}
const system = join(process.env.SystemRoot, 'System32');
const base = {
  version: '1.0.0', containment: 'processcontainer', lifecycle: { destroyOnExit: true, preservePolicy: false },
  process: { commandLine: '', cwd: workspace, timeout: 20000,
    env: [`SystemRoot=${process.env.SystemRoot}`, `WINDIR=${process.env.SystemRoot}`, `LOCALAPPDATA=${workspace}`, `TEMP=${workspace}`, `TMP=${workspace}`] },
  filesystem: { readonlyPaths: [bundle, dirname(process.execPath), system, join(process.env.SystemRoot, 'Microsoft.NET'), join(process.env.SystemRoot, 'WinSxS')],
    readwritePaths: [workspace], deniedPaths: [join(bundle, 'authority'), join(bundle, 'reports')] },
  processContainer: { capabilities: ['registryRead'], filesystem: { enumeratePaths: [...ancestors] } },
  fallback: { allowDaclMutation: false }, network: { egress: { default: 'deny' }, ingress: { default: 'deny', hostLoopback: 'deny' } },
  ui: { disable: false, clipboard: 'none', injection: false }, telemetry: { enabled: false }
};
try {
  const result = await extendedSuite(bundle, base);
  const report = { ...result, bundle, qualification: 'Authoring identity preflight only; not AgentUser, credential or full P3 qualification.' };
  writeFileSync(join(bundle, 'reports/result.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  writeFileSync(join(bundle, 'reports/failure.json'), JSON.stringify({ bundle, error: error.stack }));
  console.error(JSON.stringify({ status: 'failed', bundle, error: error.message })); process.exitCode = 1;
}
