// Preserve the consumed third attempt; never replay its interrupted edit.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import Database from 'better-sqlite3';
const bundle='C:\\ProgramData\\EnterpriseAgentP6-737dc35ab05b45f4b11ab4eda4e5c259';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const m=json(path.join(bundle,'manifest.json')), stopped=json(path.join(bundle,'reports/stopped.json'));
const db=new Database(path.join(bundle,'authority/task.sqlite'),{readonly:true,fileMustExist:true});
let actions,modelCalls,final;
try {actions=db.prepare('SELECT id,intent,result FROM actions ORDER BY rowid').all().map(r=>({...r,intent:JSON.parse(r.intent),result:r.result?JSON.parse(r.result):null}));modelCalls=db.prepare('SELECT count(*) AS n FROM model_calls').get().n;final=JSON.parse(db.prepare("SELECT body FROM events WHERE kind='final'").get().body);}finally{db.close();}
const ownership=new Database(path.join(bundle,'authority/ownership.sqlite'),{readonly:true,fileMustExist:true});
let owners,history;try{owners=ownership.prepare('SELECT count(*) AS n FROM owners').get().n;history=ownership.prepare('SELECT count(*) AS n FROM ownership_history').get().n;}finally{ownership.close();}
assert.equal(hash(final.evidence.path),final.evidence.sha256);const evidence=json(final.evidence.path);
assert.equal(evidence.cleanup,true);assert.equal(evidence.outcome,'blocked');assert.match(evidence.failure,/EPERM.*rename/);
const reports=actions.map(a=>json(path.join(bundle,'reports',a.id+'.json')));
reports.forEach((r,i)=>{assert.equal(r.nonce,m.nonce);assert.equal(r.id,actions[i].id);assert.equal(r.sequence,i+1);assert.equal(r.drained,true);assert.equal(r.workerSid,m.workerSid);});
assert.equal(actions.length,3);assert.equal(modelCalls,1);assert.equal(reports[2].code,130);assert.equal(owners,0);assert.equal(history,1);assert.equal(stopped.sequence,3);
const changedBaseline=Object.entries(m.baseline).filter(([p,h])=>hash(path.join(bundle,'workspace',p))!==h).map(([p])=>p);
const changedStagedCode=Object.entries(m.files).filter(([p,h])=>hash(path.join(bundle,p))!==h).map(([p])=>p);
assert.deepEqual(changedBaseline,[]);assert.deepEqual(changedStagedCode,[]);
const result={status:'lease-lock-failure-inspected-no-replay',bundle,observedAt:new Date().toISOString(),actions:actions.length,modelCalls,owners,history,stopped,changedBaseline,changedStagedCode,reports:reports.map(r=>({id:r.id,sequence:r.sequence,code:r.code,drained:r.drained})),evidence:final.evidence,limits:'Python initial verification and read completed; edit was interrupted. No edit effect or language completion inferred.'};
fs.writeFileSync('.genesis/local/p6-lease-failure-inspection.json',JSON.stringify(result,null,2),{flag:'wx'});console.log(JSON.stringify(result));
