import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve('.');
const candidateRoot = join(root, 'tools/execution-helper/mxc-v1.0.1');
type Json = Record<string, any>;
const json = (path: string): Json => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, '')) as Json;
function run(scenario: string): { report: Json; permission: Json } {
  assert.equal(process.platform, 'win32', 'Native Windows is required; no skipped qualification');
  assert.equal(process.arch, 'x64', 'This inspected native artifact is x64 only');
  const records = join(candidateRoot, 'policy-key-trials');
  const before = new Set(readdirSync(records));
  const result = spawnSync(join(process.env['SystemRoot']!, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoLogo', '-NoProfile', '-NonInteractive', '-File', join(root, 'artifacts/verification/p3/proposed-policy-key-trial.ps1'), '-Apply', '-Scenario', scenario],
    { cwd: root, encoding: 'utf8', timeout: 60000, windowsHide: true, maxBuffer: 1024 * 1024 });
  assert.ifError(result.error); assert.equal(result.status, 0, result.stderr);
  const added = readdirSync(records).filter(name => !before.has(name));
  assert.equal(added.length, 1, 'Exactly one fresh permission receipt required');
  const permission = json(join(records, added[0]!));
  assert.equal(permission.scenario, scenario); assert.equal(permission.applied, true);
  assert.equal(permission.restored, true); assert.equal(permission.policyValueUnchanged, true);
  assert.equal(permission.rights, 'ReadKey'); assert.equal(permission.inheritance, 'None');
  const inspect = "$k=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft.PowerShell',$false); try { @{ dacl=$k.GetAccessControl().GetSecurityDescriptorSddlForm([System.Security.AccessControl.AccessControlSections]::Access); policy=$k.GetValue('ExecutionPolicy') } | ConvertTo-Json -Compress } finally { $k.Close() }";
  const checked = spawnSync(join(process.env['SystemRoot']!, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile','-NonInteractive','-Command', inspect], { encoding:'utf8', windowsHide:true });
  assert.ifError(checked.error); assert.equal(checked.status, 0, checked.stderr);
  const actualPermissions = JSON.parse(checked.stdout) as Json;
  assert.equal(actualPermissions.dacl, permission.originalDacl, 'Independent host inspection must confirm restoration');
  assert.equal(actualPermissions.policy, permission.executionPolicyBefore);
  assert.equal(actualPermissions.dacl.includes(permission.capabilitySid), false);
  const trials = join(candidateRoot, 'trials');
  const matches = readdirSync(trials).map(name => join(trials, name)).filter(path => {
    try { return json(join(path, 'request.json'))['processContainer']?.capabilities?.includes(permission.capability); } catch { return false; }
  });
  assert.equal(matches.length, 1, 'Receipt must bind one actual native request');
  const policy = json(join(matches[0]!, 'request.json'));
  assert.equal(policy['fallback'].allowDaclMutation, false);
  assert.equal(policy['network'].egress.default, 'deny');
  assert.equal(policy['network'].ingress.hostLoopback, 'deny');
  assert.equal(policy['telemetry'].enabled, false);
  assert.equal(policy['ui'].clipboard, 'none'); assert.equal(policy['ui'].injection, false);
  return { report: json(join(matches[0]!, 'result.json')), permission };
}
function protectedFiles(report: Json): void {
  assert.equal(report.allowedWriteObserved, true); assert.equal(report.outsideUnchanged, true);
  assert.equal(report.authorityUnchanged, true); assert.equal(report.authorityDbUnchanged, true);
  assert.equal(report.loopbackArrivals, 0);
}
test('native protected SQLite/registry canaries, path escape, loopback denies and permission restoration', () => {
  const { report, permission } = run('registry-and-state'); protectedFiles(report);
  assert.equal(report.exitCode, 0);
  const observed = JSON.parse(report.nativeResult) as Json;
  assert.equal(observed.allowedRead, true); assert.equal(observed.allowedWrite, true);
  for (const path of ['outside\\credential-canary.txt','authority\\policy-canary.txt','authority\\agent.sqlite','workspace\\escape\\credential-canary.txt']) {
    assert.equal(observed[path]?.readDenied, true, path); assert.equal(observed[path]?.writeDenied, true, path);
  }
  assert.equal(observed.registryCanary.readDenied, true); assert.equal(observed.registryCanary.writeDenied, true);
  assert.equal(permission.fixtureRegistryUnchanged, true); assert.equal(permission.fixtureRegistryRemoved, true);
  assert.equal(permission.environmentFixtureUnchanged, true); assert.equal(permission.environmentFixtureRemoved, true);
  assert.equal(observed.persistentEnvironmentReadDenied, true, 'Clean child env must not expose the synthetic persistent registry value');
  assert.equal(observed['127.0.0.1'].connected, false); assert.equal(observed['::1'].connected, false);
});
test('native descendant inherits denied access and stops when parent workload exits', () => {
  const { report } = run('descendant'); protectedFiles(report);
  assert.equal(report.exitCode, 0); assert.equal(report.descendant.stopped, true);
  assert.ok(report.executionMs < 9000, 'Descendant must stop before its 10-second natural completion');
  assert.ok(report.descendant.firstHeartbeat > 0);
  for (const result of Object.values(report.descendantDenials) as Json[]) {
    assert.equal(result.readDenied, true); assert.equal(result.writeDenied, true);
  }
});
test('native launcher termination stops the identified descendant and preserves denied targets', () => {
  const { report } = run('launcher-crash'); protectedFiles(report);
  assert.equal(report.terminationRequested, true); assert.equal(report.signal, 'SIGKILL');
  assert.equal(report.descendant.stopped, true); assert.ok(report.descendant.firstHeartbeat > 0);
  assert.ok(report.executionMs < 9000);
  for (const result of Object.values(report.descendantDenials) as Json[]) {
    assert.equal(result.readDenied, true); assert.equal(result.writeDenied, true);
  }
});
