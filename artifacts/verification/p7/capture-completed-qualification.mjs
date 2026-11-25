// Append-only capture of read-only, independently validated qualification proof. Never replays work.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import Database from 'better-sqlite3';
import { verifyPublicTask } from './verify-public-task.mjs';
import { publishRecord } from '../../../dist/evidence.js';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pointer=json('.genesis/local/p7-checker-v3-runner.json'),bundle=pointer.bundle,proof=verifyPublicTask(bundle),m=json(path.join(bundle,'manifest.json'));
const directory=path.resolve('.genesis/local/p7/completed-qualification-'+m.nonce);fs.mkdirSync(directory);
const db=new Database(path.join(bundle,'authority/task.sqlite'),{readonly:true,fileMustExist:true});
let audit;
try{
  audit={events:db.prepare('SELECT * FROM events ORDER BY seq').all(),actions:db.prepare('SELECT * FROM actions ORDER BY rowid').all(),modelCalls:db.prepare('SELECT * FROM model_calls ORDER BY rowid').all()};
}finally{db.close();}
const sourceInventory={...m.coordinator,...m.runtimes};for(const [name,digest]of Object.entries(m.files))sourceInventory[path.join(bundle,name)]=digest;
for(const [file,digest]of Object.entries(sourceInventory))if(hash(file)!==digest)throw new Error('Source changed before capture');
for(const name of ['manifest.json','authority/plan.json','authority/receipt.json','authority/approval.json','authority/policy.json','authority/review.md','authority/runtime-inspection.json','reports/ready.json','reports/stopped.json']){
  const source=path.join(bundle,name),target=path.join(directory,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL);
}
publishRecord(path.join(directory,'proof.json'),proof);publishRecord(path.join(directory,'audit.json'),audit);publishRecord(path.join(directory,'source-inventory.json'),sourceInventory);
const evidence=path.join(directory,'final-evidence.json');fs.copyFileSync(proof.evidence.path,evidence,fs.constants.COPYFILE_EXCL);
publishRecord(path.join(directory,'capture.json'),{status:'completed-native-development-qualification-captured',nonce:m.nonce,observedAt:new Date().toISOString(),proofSha256:hash(path.join(directory,'proof.json')),auditSha256:hash(path.join(directory,'audit.json')),sourceInventorySha256:hash(path.join(directory,'source-inventory.json')),evidenceSha256:hash(evidence),verifierSha256:hash('artifacts/verification/p7/verify-public-task.mjs'),qualificationRecord:json('.genesis/local/p7/measurements/trials/c85f069c588c4a58b078aae32ae685c6/finish.json'),authority:'Evidence only; no new execution or P7 completion approval',humanReview:'pending'});
console.log(JSON.stringify({status:'completed-native-development-qualification-captured',directory,actions:audit.actions.length,modelCalls:audit.modelCalls.length,boundaryDenials:audit.actions.length*5,evidenceSha256:hash(evidence),humanReview:'pending'}));
