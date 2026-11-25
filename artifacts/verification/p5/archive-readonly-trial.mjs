import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';import Database from 'better-sqlite3';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pointer='.genesis/local/p5-runner.json',intent='.genesis/local/p5-preparation-intent.json',r=json(pointer),b=r.bundle;
if(!['C:\\ProgramData\\EnterpriseAgentP5-8c874371e3e54421973b4d0bc37d3abc','C:\\ProgramData\\EnterpriseAgentP5-ba1b1ee228a445febc3e8af81bec7bd3'].includes(b))throw Error('Only inspected read-only trials supported');
const m=json(path.join(b,'manifest.json'));
for(const [n,h]of Object.entries(m.baseline))if(hash(path.join(b,'workspace',n))!==h)throw Error('Repository changes require reconciliation');
for(const [n,h]of Object.entries(m.gitMetadata))if(hash(path.join(b,'workspace/.git',n))!==h)throw Error('Git changes require reconciliation');
const db=new Database(path.join(b,'authority/task.sqlite'),{readonly:true,fileMustExist:true});
try{const actions=db.prepare('SELECT intent,result FROM actions').all();if(actions.length!==1||JSON.parse(actions[0].intent).action.kind!=='diff'||!actions[0].result)throw Error('Not the inspected read-only attempt');const result=JSON.parse(actions[0].result);if(result.drained!==true||result.code!==0||Object.values(result.result.boundary).some(v=>v!==true))throw Error('Unknown native boundary/lifetime');if(db.prepare('SELECT count(*) AS n FROM model_calls').get().n!==0)throw Error('Model activity requires broader review');}finally{db.close();}
const owners=new Database(path.join(b,'authority/ownership.sqlite'),{readonly:true,fileMustExist:true});try{if(owners.prepare('SELECT count(*) AS n FROM owners').get().n!==0||owners.prepare('SELECT count(*) AS n FROM activity').get().n!==0||owners.prepare('SELECT count(*) AS n FROM ownership_history').get().n!==1)throw Error('Ownership not reconciled');}finally{owners.close();}
const stopped=json(path.join(b,'reports/stopped.json'));if(stopped.sequence!==1||stopped.nonce!==m.nonce||stopped.workerSid!==m.workerSid)throw Error('Stop mismatch');
const ps=`$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();try{$null=$s.GetFolder('\\').GetTask('EnterpriseAgentP5-${m.nonce}');throw 'Task still exists'}catch{if($_.Exception.HResult -eq -2147024894 -or $_.Exception.InnerException.HResult -eq -2147024894){'absent'}else{throw}}`;
if(execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',ps],{encoding:'utf8',windowsHide:true}).trim()!=='absent')throw Error('Task absence unknown');
const archive='.genesis/local/p5-trial-'+m.nonce;if(fs.existsSync(archive))throw Error('Already archived; inspect');fs.mkdirSync(archive);
fs.writeFileSync(path.join(archive,'inspection.json'),JSON.stringify({nonce:m.nonce,status:'read-only-trial-reconciled',observedAt:new Date().toISOString(),workerDrained:true,taskAbsent:true,baselineUnchanged:true,oldBundlePreserved:b},null,2));
fs.renameSync(pointer,path.join(archive,'runner.json'));fs.renameSync(intent,path.join(archive,'preparation-intent.json'));
console.log(JSON.stringify({status:'readonly-trial-history-preserved-ready-for-fresh-preparation',archive,bundlePreserved:b}));
