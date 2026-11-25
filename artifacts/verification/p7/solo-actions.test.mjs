// Synthetic dispatch-policy tests only; no protected bundle or native task is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
const root=path.resolve('.genesis/local/p7/solo-action-unit-'+randomUUID());fs.mkdirSync(root);
fs.writeFileSync(path.join(root,'package.json'),'{"type":"module"}');
for(const [source,name]of [['dist/repository.js','repository.js'],['artifacts/verification/p7/solo-public-action.mjs','public-action.mjs'],['artifacts/verification/p7/action-read-policy.mjs','action-read-policy.mjs']])fs.copyFileSync(source,path.join(root,name));
const {publicAction}=await import(pathToFileURL(path.join(root,'public-action.mjs'))),{actionReads}=await import(pathToFileURL(path.join(root,'action-read-policy.mjs')));
test('statistics action cannot select legacy/unknown checks, another file, shell or approval authority',()=>{
  assert.deepEqual(publicAction({kind:'verify',check:'dataset-statistics-cases'}),{kind:'verify',check:'dataset-statistics-cases'});
  for(const action of [{kind:'verify',check:'dataset-extension-cases'},{kind:'verify',check:'other'},{kind:'shell',command:'whoami'},{kind:'read',path:'notes.txt'},{kind:'read',path:'../secret'},{kind:'diff',approved:true},{kind:'edit',path:'backend/services/dataset_service.py',beforeSha256:'bad',content:'x'}])assert.throws(()=>publicAction(action));
});
test('statistics validation/edit get reviewed Python only; diff gets reviewed Git only',()=>{
  const m={nonce:'a'.repeat(32),runtimeReadFiles:['runtime\\python\\Lib\\ast.py'],gitRoots:['C:\\Program Files\\Git\\cmd'],readonlyRoots:['C:\\Program Files\\Git\\cmd'],externalReadFiles:['C:\\Program Files\\Git\\cmd\\git.exe']};
  assert.deepEqual(actionReads(m,{kind:'verify',check:'dataset-statistics-cases'}).runtimeFiles,m.runtimeReadFiles);
  assert.equal(actionReads(m,{kind:'read',path:'backend/services/dataset_service.py'}).runtimeFiles.length,0);
  assert.equal(actionReads(m,{kind:'diff'}).runtimeFiles.length,0);
  assert.throws(()=>actionReads({...m,runtimeReadFiles:['..\\outside']},{kind:'verify',check:'dataset-statistics-cases'}));
});
