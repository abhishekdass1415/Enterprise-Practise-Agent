// Read-only reconciliation of the consumed first P6 bundle. Does not release ownership or replay it.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
const bundle = 'C:\\ProgramData\\EnterpriseAgentP6-63e5ddde4bac49edad934755421b8892';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const m = json(path.join(bundle, 'manifest.json'));
const task = 'EnterpriseAgentP6-' + m.nonce;
if (m.nonce !== '63e5ddde4bac49edad934755421b8892') throw new Error('Fixed incident only');
const ps = `$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();$t=$s.GetFolder('\\').GetTask('${task}');$d=$t.Definition;$sid=if($d.Principal.UserId -match '^S-1-5-'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value};$nodes=@(Get-CimInstance Win32_Process -Filter "Name='node.exe'"|Where-Object {$_.CommandLine -like '*${bundle}\\worker.mjs*'}|Select-Object ProcessId,ParentProcessId);@{enabled=$t.Enabled;running=@($t.GetInstances(0)).Count;lastResult=$t.LastTaskResult;workerSid=$sid;logonType=$d.Principal.LogonType;runLevel=$d.Principal.RunLevel;actions=$d.Actions.Count;executable=$d.Actions.Item(1).Path;arguments=$d.Actions.Item(1).Arguments;workingDirectory=$d.Actions.Item(1).WorkingDirectory;matchingWorkerProcesses=$nodes}|ConvertTo-Json -Depth 4 -Compress`;
const observed = JSON.parse(execFileSync(path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true, timeout: 15000 }));
const db = new Database(path.join(bundle, 'authority/task.sqlite'), { readonly: true, fileMustExist: true });
let counts; try { counts = { actions: db.prepare('SELECT count(*) AS n FROM actions').get().n, modelCalls: db.prepare('SELECT count(*) AS n FROM model_calls').get().n, events: db.prepare('SELECT kind,body FROM events ORDER BY seq').all().map(r => ({ kind: r.kind, body: JSON.parse(r.body) })) }; } finally { db.close(); }
const ownership = new Database(path.join(bundle, 'authority/ownership.sqlite'), { readonly: true, fileMustExist: true });
let owners; try { owners = ownership.prepare('SELECT count(*) AS n FROM owners').get().n; } finally { ownership.close(); }
const result = { status: 'consumed-startup-failure-inspected-no-replay', bundle, observedAt: new Date().toISOString(), task: observed, counts,
  requests: fs.readdirSync(path.join(bundle, 'requests')), reports: fs.readdirSync(path.join(bundle, 'reports')), scratch: fs.readdirSync(path.join(bundle, 'scratch')),
  changedBaseline: Object.entries(m.baseline).filter(([name, expected]) => hash(path.join(bundle, 'workspace', name)) !== expected).map(([name]) => name),
  changedStagedCode: Object.entries(m.files).filter(([name, expected]) => hash(path.join(bundle, name)) !== expected).map(([name]) => name), retainedOwners: owners,
  diagnosis: 'Original stderr was not captured. A deterministic control-contract defect is reproduced: P6 emitted an 8000ms lease, but the shared worker rejects more than 6000ms. It prevents readiness if startup reaches control validation.',
  disposition: 'Original bundle, disabled task, evidence and retained ownership are preserved. A different disposable workspace is required for any newly approved run.' };
fs.writeFileSync('.genesis/local/p6-startup-failure-inspection.json', JSON.stringify(result, null, 2), { flag: 'wx' });
console.log(JSON.stringify({ status: result.status, task: observed, actions: counts.actions, modelCalls: counts.modelCalls, requests: result.requests.length, reports: result.reports.length, scratch: result.scratch.length, changedBaseline: result.changedBaseline, changedStagedCode: result.changedStagedCode, retainedOwners: owners }));
