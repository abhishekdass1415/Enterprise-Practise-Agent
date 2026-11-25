// Qualification-only recovery of a cancelled, never-approved, never-invoked P5 plan.
// Default is inspection. --resume is the operator's explicit direction to archive/reopen.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--resume')) throw new Error('Only explicit --resume or read-only inspection supported');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const r = json('.genesis/local/p5-runner.json'), bundle = r.bundle;
if (!/^C:\\ProgramData\\EnterpriseAgentP5-[a-f0-9]{32}$/.test(bundle)) throw new Error('Unexpected protected bundle');
const authority = path.join(bundle, 'authority'), m = json(path.join(bundle, 'manifest.json'));
if (hash(path.join(bundle, 'manifest.json')) !== r.manifestSha256) throw new Error('Setup changed');
const a = json(path.join(authority, 'approval.json'));
if (a.source !== 'interactive-administrator' || a.approverSid !== m.ownerSid || a.manifestSha256 !== r.manifestSha256 || a.planSha256 !== m.planSha256) throw new Error('Current setup approval missing');
for (const [file, expected] of Object.entries(m.coordinator)) if (hash(file) !== expected) throw new Error('Coordinator changed');
for (const [name, expected] of Object.entries(m.baseline)) if (hash(path.join(bundle, 'workspace', name)) !== expected) throw new Error('Repository effect needs reconciliation');
for (const [name, expected] of Object.entries(m.gitMetadata)) if (hash(path.join(bundle, 'workspace/.git', name)) !== expected) throw new Error('Git state changed');
if (fs.readdirSync(path.join(bundle, 'requests')).length || fs.readdirSync(path.join(bundle, 'reports')).length) throw new Error('Worker/action evidence exists; not an unstarted recovery');
const taskPath = path.join(authority, 'task.sqlite'), ownershipPath = path.join(authority, 'ownership.sqlite');
for (const file of [taskPath, ownershipPath]) {
  if (fs.lstatSync(file).isSymbolicLink() || ['-journal','-wal','-shm'].some(s => fs.existsSync(file+s))) throw new Error('Database is linked, open or needs reconciliation');
}
const db = new Database(taskPath, { readonly: true, fileMustExist: true });
let state;
try {
  state = JSON.parse(db.prepare('SELECT state FROM task').get().state);
  if (!['cancelled','awaiting_approval'].includes(state.phase)) throw new Error('Task is not safely unstarted');
  for (const table of ['approvals','actions','model_calls','evidence']) if (db.prepare('SELECT count(*) AS n FROM '+table).get().n !== 0) throw new Error('Prior approval/action/evidence requires explicit effect recovery');
} finally { db.close(); }
const owners = new Database(ownershipPath, { readonly: true, fileMustExist: true });
try { for (const table of ['owners','activity','ownership_history']) if (owners.prepare('SELECT count(*) AS n FROM '+table).get().n !== 0) throw new Error('Prior ownership/activity requires reconciliation'); }
finally { owners.close(); }
if (!/^[a-f0-9]{32}$/.test(m.nonce) || !/^S-1-5-[0-9-]+$/.test(m.workerSid) || !/^S-1-5-[0-9-]+$/.test(m.ownerSid)) throw new Error('Identity binding differs');
const powershell = path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
const inspected = execFileSync(powershell, ['-NoProfile','-NonInteractive','-Command', `$ErrorActionPreference='Stop'; $i=[Security.Principal.WindowsIdentity]::GetCurrent(); if($i.User.Value -ne '${m.ownerSid}' -or ([Security.Principal.WindowsPrincipal]::new($i)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Original non-elevated owner required'}; $s=New-Object -ComObject Schedule.Service;$s.Connect();$t=$s.GetFolder('\\').GetTask('EnterpriseAgentP5-${m.nonce}');$d=$t.Definition;$sid=if($d.Principal.UserId -match '^S-1-5-[0-9-]+$'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value};if($sid -ne '${m.workerSid}' -or !$t.Enabled -or @($t.GetInstances(0)).Count -ne 0 -or $d.Triggers.Count -ne 0){throw 'Worker no longer idle'};'unstarted-owner-and-task-verified'`], { encoding:'utf8', windowsHide:true, timeout:10000 }).trim();
if (inspected !== 'unstarted-owner-and-task-verified') throw new Error('Task state uncertain');
const proof = { nonce:m.nonce, status:'unstarted-records-inspected', observedAt:new Date().toISOString(), phase:state.phase,
  taskSha256:hash(taskPath), ownershipSha256:hash(ownershipPath), approvals:0, actions:0, modelCalls:0, workerStarted:false };
if (args[0] !== '--resume') { console.log(JSON.stringify(proof, null, 2)); process.exit(0); }
const archive = path.resolve(authority, 'history', 'unstarted-'+randomUUID());
if (!archive.startsWith(path.resolve(authority, 'history')+path.sep)) throw new Error('Invalid archive target');
fs.mkdirSync(archive); fs.writeFileSync(path.join(archive,'inspection.json'),JSON.stringify(proof,null,2),{flag:'wx'});
// Preserve originals intact; no repository edit, approval replay, reset or task execution.
fs.renameSync(taskPath,path.join(archive,'task.sqlite'));
fs.renameSync(ownershipPath,path.join(archive,'ownership.sqlite'));
console.log(JSON.stringify({status:'unstarted-records-preserved-ready-for-new-plan-review',archive,workerStarted:false,approvalReused:false},null,2));
