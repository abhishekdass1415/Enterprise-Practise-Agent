import fs from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const results = [];
for (const slot of ['negative', 'refresh']) {
  const r = json(`.genesis/local/p5-${slot}-runner.json`), b = r.bundle;
  assert.match(b, /^C:\\ProgramData\\EnterpriseAgentP5-[a-f0-9]{32}$/);
  const m = json(join(b, 'manifest.json')), plan = json(join(b, 'authority/plan.json'));
  assert.match(m.nonce, /^[a-f0-9]{32}$/); assert.equal(m.fixtureTransport, undefined);
  assert.equal(hash(join(b, 'manifest.json')), r.manifestSha256); assert.equal(hash(join(b, 'authority/plan.json')), m.planSha256);
  assert.equal(hash(join(b, 'authority/provision-task.ps1')), r.launcherSha256);
  assert.equal(m.qualification, slot === 'negative' ? 'cancel-first-native-action' : 'bounded-edit'); assert.equal(plan.qualification, m.qualification);
  for (const [file, expected] of Object.entries({ ...m.coordinator, ...m.runtimes })) assert.equal(hash(file), expected, file);
  for (const [file, expected] of Object.entries(m.files)) assert.equal(hash(join(b, file)), expected, file);
  for (const [file, expected] of Object.entries(m.gitMetadata)) assert.equal(hash(join(b, 'workspace/.git', file)), expected);
  for (const [file, expected] of Object.entries(m.baseline)) assert.equal(hash(join(b, 'workspace', file)), expected);
  const inventory = json(join(b, m.pythonInventory));
  for (const [file, expected] of Object.entries(inventory)) assert.equal(hash(join(b, file)), expected, file);
  for (const file of m.pythonReadFiles) assert.ok(Object.hasOwn(inventory, file));
  for (const file of m.readonlyFiles) assert.ok(fs.statSync(join(b, file)).isFile());
  for (const file of ['authority/approval.json', 'authority/task.sqlite', 'authority/ownership.sqlite']) assert.equal(fs.existsSync(join(b, file)), false);
  for (const dir of ['requests', 'control', 'reports', 'scratch']) assert.equal(fs.readdirSync(join(b, dir)).length, 0);
  const ps = `$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();try{$null=$s.GetFolder('\\').GetTask('EnterpriseAgentP5-${m.nonce}');throw 'Task exists'}catch{if($_.Exception.HResult -eq -2147024894 -or $_.Exception.InnerException.HResult -eq -2147024894){'absent'}else{throw}}`;
  assert.equal(execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true }).trim(), 'absent');
  results.push({ slot, nonce: m.nonce, qualification: m.qualification, runtimeFiles: Object.keys(inventory).length, runtimeReadGrants: m.pythonReadFiles.length,
    repositoryReadGrants: m.readonlyFiles.length, coordinatorPins: Object.keys(m.coordinator).length, taskAbsent: true, approved: false, started: false });
}
const suite = json('.genesis/local/p5-remaining-suite.json'); assert.equal(hash(suite.provisioner), suite.sha256);
const receipt = { status: 'remaining-native-fixtures-audited-not-approved-or-started', observedAt: new Date().toISOString(), results, provisionerSha256: suite.sha256 };
fs.writeFileSync('.genesis/local/p5-remaining-audit.json', JSON.stringify(receipt, null, 2));
console.log(JSON.stringify(receipt, null, 2));
