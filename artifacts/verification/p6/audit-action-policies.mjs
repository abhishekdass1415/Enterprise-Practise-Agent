// Static policy-size/subset audit only; never counts as native isolation or language qualification.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fixtures, languages } from './language-fixtures.mjs';
import { actionReads } from './action-read-policy.mjs';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const bundle=json('.genesis/local/p6-policy-retry-runner.json').bundle;
assert.match(bundle,/^C:\\ProgramData\\EnterpriseAgentP6-[a-f0-9]{32}$/);
const m=json(path.join(bundle,'manifest.json')), results=[];
for(const language of languages)for(const kind of ['read','edit','verify','diff']){
 const action=kind==='edit'?{kind,language,beforeSha256:'a'.repeat(64),content:fixtures[language].after}:{kind,language};
 const reads=actionReads(m,action);
 const readonlyPathCount=6+reads.roots.length+reads.bundledRoots.length+1+Object.keys(m.files).length+m.readonlyFiles.length+reads.runtimeFiles.length+reads.externalFiles.length-(kind==='edit'?1:0);
 assert.ok(readonlyPathCount<2000,language+' '+kind+' has an unexpectedly broad policy');
 if(['read','edit'].includes(kind))assert.equal(reads.externalFiles.length,0);
 if(language==='python'&&kind==='verify'){assert.equal(reads.externalFiles.length,0);assert.ok(readonlyPathCount<500);}
 results.push({language,kind,readonlyPathCount,bundledFiles:reads.runtimeFiles.length,externalFiles:reads.externalFiles.length});
}
const result={status:'per-action-policy-subsets-and-size-checked',bundle,observedAt:new Date().toISOString(),nativeQualification:false,oldReadonlyPathCount:13457,results};
fs.writeFileSync('.genesis/local/p6-action-policy-audit.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,results:results.filter(r=>r.kind==='verify'||r.language==='python')}));
