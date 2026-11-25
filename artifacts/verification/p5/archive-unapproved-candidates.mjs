// Preserve the two unapproved preparations made before the final stop-lease correction.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const records = [];
for (const [slot, expected] of [['negative', '4be13c3499bf42c89da55e3945db0034'], ['refresh', '64fb9c2f1e024efca9197745c564db30']]) {
  const pointer = path.resolve(`.genesis/local/p5-${slot}-runner.json`), intent = path.resolve(`.genesis/local/p5-${slot}-preparation-intent.json`);
  const r = json(pointer), bundle = `C:\\ProgramData\\EnterpriseAgentP5-${expected}`;
  if (r.bundle !== bundle || hash(path.join(bundle, 'manifest.json')) !== r.manifestSha256) throw new Error('Unexpected candidate');
  const m = json(path.join(bundle, 'manifest.json'));
  for (const file of ['authority/approval.json', 'authority/task.sqlite', 'authority/ownership.sqlite']) if (fs.existsSync(path.join(bundle, file))) throw new Error('Approval or task records require reconciliation');
  for (const name of ['requests', 'reports', 'control', 'scratch']) if (fs.readdirSync(path.join(bundle, name)).length) throw new Error('Execution evidence requires reconciliation');
  for (const [name, sha] of Object.entries(m.baseline)) if (hash(path.join(bundle, 'workspace', name)) !== sha) throw new Error('Baseline changed');
  const ps = `$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();try{$null=$s.GetFolder('\\').GetTask('EnterpriseAgentP5-${expected}');throw 'Task exists'}catch{if($_.Exception.HResult -eq -2147024894 -or $_.Exception.InnerException.HResult -eq -2147024894){'absent'}else{throw}}`;
  if (execFileSync(path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true }).trim() !== 'absent') throw new Error('Task absence unknown');
  const archive = path.resolve(`.genesis/local/p5-unapproved-${expected}`);
  if (!archive.startsWith(path.resolve('.genesis/local') + path.sep) || fs.existsSync(archive)) throw new Error('Unexpected archive');
  records.push({ pointer, intent, archive, bundle, pointerSha256: hash(pointer), intentSha256: hash(intent) });
}
for (const r of records) {
  fs.mkdirSync(r.archive);
  fs.writeFileSync(path.join(r.archive, 'inspection.json'), JSON.stringify({ ...r, status: 'unapproved-unstarted-candidate-preserved', reason: 'Final stop-lease correction requires current coordinator pins', observedAt: new Date().toISOString() }, null, 2), { flag: 'wx' });
  fs.renameSync(r.pointer, path.join(r.archive, 'runner.json')); fs.renameSync(r.intent, path.join(r.archive, 'preparation-intent.json'));
}
console.log(JSON.stringify({ status: 'unapproved-pointers-preserved', bundlesUnchanged: records.map(r => r.bundle) }));
