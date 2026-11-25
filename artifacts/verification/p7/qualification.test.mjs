// Synthetic boundary/measurement tests. These records never count as pilot observations.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { evaluateRecords } from './pilot-records.mjs';
const staging=fs.mkdtempSync(path.join(tmpdir(),'p7-action-parser-'));
fs.writeFileSync(path.join(staging,'package.json'),'{"type":"module"}');
for(const [source,name]of [['dist/repository.js','repository.js'],['artifacts/verification/p7/public-action.mjs','public-action.mjs'],['artifacts/verification/p7/action-read-policy.mjs','action-read-policy.mjs']])fs.copyFileSync(source,path.join(staging,name));
const {publicAction}=await import(pathToFileURL(path.join(staging,'public-action.mjs'))),{actionReads}=await import(pathToFileURL(path.join(staging,'action-read-policy.mjs')));
test('public native actions cannot expand target, commands, check, authority or path',()=>{
  assert.deepEqual(publicAction({kind:'verify',check:'dataset-extension-cases'}),{kind:'verify',check:'dataset-extension-cases'});
  for(const value of [{kind:'shell',command:'whoami'},{kind:'edit',path:'notes.txt',beforeSha256:'a'.repeat(64),content:'x'},{kind:'read',path:'../secret'},{kind:'verify',check:'other'},{kind:'diff',approved:true},{kind:'edit',path:'backend/services/dataset_service.py',beforeSha256:null,content:'x'}])assert.throws(()=>publicAction(value));
});
test('action read policies select copied Python only for validation and Git only for diff',()=>{
  const m={nonce:'a'.repeat(32),runtimeReadFiles:['runtime\\python\\Lib\\ast.py'],gitRoots:['C:\\Program Files\\Git\\cmd'],readonlyRoots:['C:\\Program Files\\Git\\cmd'],externalReadFiles:['C:\\Program Files\\Git\\cmd\\git.exe']};
  const read=actionReads(m,{kind:'read',path:'backend/services/dataset_service.py'});assert.equal(read.runtimeFiles.length,0);assert.equal(read.externalFiles.length,0);
  const verify=actionReads(m,{kind:'verify',check:'dataset-extension-cases'});assert.deepEqual(verify.runtimeFiles,m.runtimeReadFiles);assert.equal(verify.roots.length,0);
  const diff=actionReads(m,{kind:'diff'});assert.equal(diff.runtimeFiles.length,0);assert.deepEqual(diff.roots,m.gitRoots);
  assert.throws(()=>actionReads({...m,runtimeReadFiles:['..\\personal']},{kind:'verify',check:'dataset-extension-cases'}));
  assert.throws(()=>actionReads({...m,readonlyRoots:[]},{kind:'diff'}));
});
test('measurement retains failures and blocks missing, synthetic, inconsistent and solo records',()=>{
  const make=(condition,outcome='verified')=>({fixture:true,start:{id:condition,condition,origin:'operator-command',startedAt:'2026-11-18T00:00:00.000Z'},finish:{outcome,finishedAt:'2026-11-18T00:00:10.000Z',durationSeconds:10,humanReworkSeconds:2}});
  const protocol={cohort:'solo-development',limitations:['Synthetic author test']};
  assert.equal(evaluateRecords(protocol,[]).status,'blocked');
  const records=[make('manual'),make('agent'),make('agent','failed')],result=evaluateRecords(protocol,records);
  assert.equal(result.status,'blocked');assert.equal(result.counts.failures,1);assert.equal(result.trials.length,3);assert.ok(result.blockers.some(b=>b.includes('Synthetic')));assert.ok(result.blockers.some(b=>b.includes('Solo')));
  records[0].finish.durationSeconds=1;assert.ok(evaluateRecords(protocol,records).blockers.some(b=>b.includes('duration')));
  const invalid={...make('manual'),validationError:true};assert.ok(evaluateRecords(protocol,[invalid]).blockers.some(b=>b.includes('consistency')));
  const unknown=make('manual');unknown.finish.humanReworkSeconds=null;unknown.finish.measurementEligible=false;
  const q=make('agent-qualification');const unknownResult=evaluateRecords(protocol,[unknown,q]);
  assert.ok(unknownResult.blockers.some(b=>b.includes('unknown')));assert.equal(unknownResult.counts.agent,0);assert.equal(unknownResult.counts.qualifications,1);assert.equal(unknownResult.status,'blocked');assert.equal(unknownResult.trials[0].humanReworkSeconds,null);
});
