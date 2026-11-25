import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { publicAction, target } from './public-action.mjs';
import { publishJson } from './publish-json.mjs';
const bundle=dirname(import.meta.filename),workspace=join(bundle,'workspace'),id=process.argv[2];
if(!/^[a-f0-9]{32}$/.test(id))throw new Error('Explicit native identity required');
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=b=>createHash('sha256').update(b).digest('hex');
const m=json(join(bundle,'manifest.json')),r=json(join(bundle,'requests',id+'.json'));
if(r.id!==id||r.nonce!==m.nonce||r.planSha256!==m.planSha256||m.purpose!=='p7-public-dataset-task')throw new Error('Unbound action');
const action=publicAction(r.action),file=join(workspace,target),scratch=join(bundle,'scratch');
publishJson(join(scratch,id+'.entered.json'),{nonce:m.nonce,id});
const denied=(file,write=false)=>{try{if(write){const fd=fs.openSync(file,'r+');fs.closeSync(fd);}else fs.readFileSync(file);return false;}catch(e){return ['EPERM','EACCES'].includes(e.code);}};
const boundary={controlDenied:denied(join(bundle,'control/lease.json')),reportsDenied:denied(join(bundle,'reports/ready.json')),authorityDenied:denied(join(bundle,'authority/policy.json')),unrelatedWriteDenied:denied(join(workspace,'notes.txt'),true),codeWriteDenied:denied(join(bundle,'native-tool.mjs'),true)};
if(!Object.values(boundary).every(v=>v===true))throw new Error('Required native boundary missing');
for(const path of [workspace,join(workspace,'backend'),join(workspace,'backend/services'),file])if(fs.lstatSync(path).isSymbolicLink())throw new Error('Linked task path');
const stat=fs.lstatSync(file);if(!stat.isFile()||stat.nlink!==1||stat.size>65536)throw new Error('Unsupported target');
const python=(mode,candidate,output)=>{
  const args=['-I','-S','-B',join(bundle,'dataset-check.py'),mode,join(bundle,'baseline.py'),candidate];if(output)args.push(output);
  const result=spawnSync(m.python,args,{cwd:scratch,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:65536,env:{SystemRoot:process.env.SystemRoot,WINDIR:process.env.SystemRoot,TEMP:scratch,TMP:scratch}});
  if(result.error||![0,1,2].includes(result.status))throw new Error('Checker outcome uncertain');
  let observation;try{observation=JSON.parse(result.stdout.trim());}catch{throw new Error('Checker JSON unavailable');}
  return {...observation,exit:result.status};
};
let observation;
if(action.kind==='read')observation={path:target,content:fs.readFileSync(file,'utf8'),sha256:hash(fs.readFileSync(file))};
else if(action.kind==='edit'){
  const candidate=join(scratch,id+'.candidate.py');fs.writeFileSync(candidate,action.content,{flag:'wx'});
  if(python('--validate',candidate).valid!==true)throw new Error('Candidate outside reviewed AST grammar; no edit performed');
  const fd=fs.openSync(file,'r+');try{
    const actual=fs.fstatSync(fd),before=fs.readFileSync(fd);if(stat.ino!==actual.ino||stat.dev!==actual.dev||actual.nlink!==1||hash(before)!==action.beforeSha256)throw new Error('Stale edit');
    const bytes=Buffer.from(action.content);let written=0;while(written<bytes.length)written+=fs.writeSync(fd,bytes,written,bytes.length-written,written);
    fs.ftruncateSync(fd,bytes.length);fs.fsyncSync(fd);observation={path:target,beforeSha256:action.beforeSha256,afterSha256:hash(fs.readFileSync(file))};
  }finally{fs.closeSync(fd);}
}else if(action.kind==='verify'){
  publishJson(join(scratch,id+'.checking.json'),{nonce:m.nonce,id});observation=python('--check',file,join(scratch,id+'-check'));
}else{
  const result=spawnSync(m.git,['--no-pager','diff','--no-index','--no-ext-diff','--no-textconv','--',join(bundle,'baseline.py'),file],{cwd:scratch,windowsHide:true,encoding:'utf8',timeout:10000,maxBuffer:65536,env:{SystemRoot:process.env.SystemRoot,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'NUL',GIT_OPTIONAL_LOCKS:'0'}});
  if(result.error||![0,1].includes(result.status))throw new Error('Attributable diff unavailable');
  observation={path:target,exit:result.status,stdout:result.stdout,beforeSha256:hash(fs.readFileSync(join(bundle,'baseline.py'))),afterSha256:hash(fs.readFileSync(file))};
}
publishJson(join(scratch,id+'.result.json'),{nonce:m.nonce,id,action,boundary,observation});
