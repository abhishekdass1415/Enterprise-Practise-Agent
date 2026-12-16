import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {inspectAlphaRepository,readAlphaContext} from '../src/alpha-intake.js';
import {validateAlphaPlan,alphaPlanningRequest} from '../src/alpha-plan.js';
import {AlphaStore} from '../src/alpha-store.js';
test('restart inspection is read-only and retains cancelled history',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'alpha-inspect-')),file=path.join(root,'state.sqlite');
 try{const writer=new AlphaStore(file);writer.record('task','cancelled',{reason:'operator'});writer.close();const before=fs.readFileSync(file);const reader=new AlphaStore(file,true);try{const result=reader.inspect('task');assert.equal(result.events[0]?.kind,'cancelled');assert.throws(()=>reader.inspect('other'));assert.throws(()=>reader.record('task','human-approval',{}));}finally{reader.close();}assert.deepEqual(fs.readFileSync(file),before);}
 finally{const target=fs.realpathSync(root);assert.equal(path.dirname(target),fs.realpathSync(os.tmpdir()));fs.rmSync(target,{recursive:true,force:true});}
});
test('alpha plan review requires current revision, answered questions and matching context',()=>{
 const p={outcome:'Fix arithmetic',paths:['sample.py'],actions:['Review and edit'],checks:['Existing tests'],uncertainties:[],questions:[],research:'sample.py',design:'Small fix',implementation:'Bounded edit'};
 const revision=alphaPlanningRequest('Fix addition',[],p,'changes Zero is valid; checks mean external tests');assert.deepEqual(revision.previousPlan,p);assert.match(revision.change!,/Zero is valid/);assert.match(revision.requirements,/not runtime input validation/);
 assert.throws(()=>validateAlphaPlan({...p,paths:['../secret']},['sample.py']));
 assert.throws(()=>validateAlphaPlan({...p,approved:true},['sample.py']));
 const store=new AlphaStore(':memory:');try{
  const plan=validateAlphaPlan(p,['sample.py']),fingerprint=store.plan('task',1,plan,{context:'first'});
  assert.throws(()=>store.approve('task',1,fingerprint,'changed'));
  store.approve('task',1,fingerprint,fingerprint);
  assert.throws(()=>store.record('task','cancelled',{}),/final decision/);
  assert.throws(()=>store.plan('task',2,plan,{}),/final decision/);
  const second=store.plan('other',2,{...plan,questions:['Which test?']},{context:'first'});
  assert.throws(()=>store.approve('task',1,fingerprint,fingerprint));
  assert.throws(()=>store.approve('other',2,second,second));
 }finally{store.close();}
});
test('alpha intake observes unborn repository, preserves dirty work and bounds context',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'alpha-intake-'));
 const git=(args:string[])=>execFileSync('git',args,{cwd:root,stdio:'pipe'});
 try{
  git(['init']);fs.writeFileSync(path.join(root,'sample.py'),'original\n');git(['add','sample.py']);
  fs.writeFileSync(path.join(root,'sample.py'),'employee edit\n');fs.writeFileSync(path.join(root,'notes.txt'),'preserve\n');
  const index=fs.readFileSync(path.join(root,'.git/index'));
  const repository=inspectAlphaRepository(root);assert.equal(repository.head,null);assert.ok(repository.changes.includes('sample.py'));
  assert.equal(readAlphaContext(repository,['sample.py'])[0]?.content,'employee edit\n');
  fs.writeFileSync(path.join(root,'sample.py'),"token = 'synthetic-canary-value'\n");assert.throws(()=>readAlphaContext(repository,['sample.py']),/credential/);
  fs.writeFileSync(path.join(root,'sample.py'),Buffer.from([0,1,2]));assert.throws(()=>readAlphaContext(repository,['sample.py']),/boundary/);
  fs.writeFileSync(path.join(root,'sample.py'),'employee edit\n');
  assert.throws(()=>readAlphaContext(repository,['notes.txt']));assert.throws(()=>readAlphaContext(repository,['../sample.py']));
  assert.deepEqual(fs.readFileSync(path.join(root,'.git/index')),index);assert.equal(fs.readFileSync(path.join(root,'notes.txt'),'utf8'),'preserve\n');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
