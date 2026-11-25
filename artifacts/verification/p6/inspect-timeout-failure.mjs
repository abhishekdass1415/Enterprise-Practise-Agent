import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import Database from 'better-sqlite3';
const bundle='C:\\ProgramData\\EnterpriseAgentP6-f0b4773b2f684df5a190e750bfba55c3';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const m=json(path.join(bundle,'manifest.json')),stopped=json(path.join(bundle,'reports/stopped.json'));
const db=new Database(path.join(bundle,'authority/task.sqlite'),{readonly:true,fileMustExist:true});let rows,modelCalls,final;
try{rows=db.prepare('SELECT id,intent FROM actions').all();modelCalls=db.prepare('SELECT count(*) AS n FROM model_calls').get().n;final=JSON.parse(db.prepare("SELECT body FROM events WHERE kind='final'").get().body);}finally{db.close();}
assert.equal(rows.length,1);const report=json(path.join(bundle,'reports',rows[0].id+'.json'));assert.equal(report.drained,true);assert.equal(report.code,124);assert.equal(report.nonce,m.nonce);assert.equal(report.sequence,1);assert.equal(report.workerSid,m.workerSid);assert.equal(stopped.sequence,1);assert.equal(stopped.nonce,m.nonce);
const own=new Database(path.join(bundle,'authority/ownership.sqlite'),{readonly:true,fileMustExist:true});let owners,history;try{owners=own.prepare('SELECT count(*) AS n FROM owners').get().n;history=own.prepare('SELECT count(*) AS n FROM ownership_history').get().n;}finally{own.close();}
assert.equal(owners,0);assert.equal(history,1);assert.equal(modelCalls,0);assert.equal(hash(final.evidence.path),final.evidence.sha256);assert.equal(json(final.evidence.path).cleanup,true);
const changedBaseline=Object.entries(m.baseline).filter(([p,h])=>hash(path.join(bundle,'workspace',p))!==h).map(([p])=>p);const changedStagedCode=Object.entries(m.files).filter(([p,h])=>hash(path.join(bundle,p))!==h).map(([p])=>p);assert.deepEqual(changedBaseline,[]);assert.deepEqual(changedStagedCode,[]);
const configFile=path.join(bundle,'scratch',rows[0].id+'.request.json'),config=json(configFile),stat=fs.statSync(configFile);
const result={status:'native-timeout-inspected-no-replay',bundle,observedAt:new Date().toISOString(),actions:1,modelCalls,owners,history,stopped,changedBaseline,changedStagedCode,evidence:final.evidence,report,configBytes:stat.size,readonlyPathCount:config.filesystem.readonlyPaths.length,elapsedFromConfigMs:Date.parse(report.observedAt)-stat.birthtimeMs,limits:'No native tool result. Exit124 and approximately50-second duration match outer JobHost timeout; exact timed-out stage was not retained. Policy initialization cost is a hypothesis, not established by a failed connection or timeout alone.'};
fs.writeFileSync('.genesis/local/p6-timeout-failure-inspection.json',JSON.stringify(result,null,2),{flag:'wx'});console.log(JSON.stringify({status:result.status,actions:1,modelCalls,owners,changedBaseline,configBytes:result.configBytes,readonlyPathCount:result.readonlyPathCount,elapsedFromConfigMs:result.elapsedFromConfigMs}));
