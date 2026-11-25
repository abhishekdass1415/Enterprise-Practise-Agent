import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const root=process.cwd(), npm=process.env.npm_execpath;
if(!npm||!path.isAbsolute(npm)||path.basename(npm)!=='npm-cli.js')throw new Error('Run through npm.cmd run build:package');
if(process.platform!=='win32'||process.arch!=='x64'||process.version!=='v22.23.3')throw new Error('Accepted Windows x64/Node 22.23.3 package build baseline required');
const output=path.join(root,'.genesis/local/p7','package-'+randomUUID());fs.mkdirSync(output,{recursive:true});
for(const name of ['user.npmrc','global.npmrc'])fs.writeFileSync(path.join(output,name),'',{flag:'wx'});
const env={...process.env,npm_config_userconfig:path.join(output,'user.npmrc'),npm_config_globalconfig:path.join(output,'global.npmrc'),npm_config_cache:path.join(output,'cache'),npm_config_offline:'true',npm_config_ignore_scripts:'true',npm_config_audit:'false',npm_config_fund:'false'};
const write=(file,value)=>fs.writeFileSync(file,JSON.stringify(value,null,2));
write(path.join(output,'intent.json'),{operation:'offline-package-only',root,observedAt:new Date().toISOString(),installs:false,publishes:false});
const text=execFileSync(process.execPath,[npm,'pack','--offline','--ignore-scripts','--json','--pack-destination',output],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:8388608,stdio:['ignore','pipe','pipe']});
fs.writeFileSync(path.join(output,'npm-pack-result.json'),text);
const parsed=JSON.parse(text);
const candidates=Array.isArray(parsed)?parsed:parsed.filename?[parsed]:Object.values(parsed);
if(candidates.length!==1)throw new Error('Expected exactly one package');
const [packed]=candidates;
if(!packed||path.basename(packed.filename)!==packed.filename||!/^enterprise-practise-agent-[0-9.]+\.tgz$/.test(packed.filename))throw new Error('Unexpected package archive name');
const entries=packed.files.map(f=>f.path.replaceAll('\\','/'));
for(const name of entries){
 if(name.split('/').some(p=>['.git','.genesis','.aws','.ssh','.codex','.agents'].includes(p)||p.startsWith('.env'))||name.startsWith('artifacts/')||/ollama|job-host\.exe|wxc-exec\.exe|\.sqlite(?:-|$)/i.test(name))throw new Error('Private state or separately managed runtime found in package');
}
const archive=path.join(output,packed.filename),sha256=createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
const receipt={status:'development-package-built-not-pilot-qualified',observedAt:new Date().toISOString(),archive,sha256,entries,bytes:fs.statSync(archive).size,dependencies:packed.bundled,baseline:{node:process.version,platform:process.platform,architecture:process.arch},limits:['No model/helper/runtime installation','No global install or publish','General repository execution remains blocked','Measured real-team pilot pending']};
write(path.join(output,'receipt.json'),receipt);write(path.join(root,'.genesis/local/p7-package.json'),receipt);
console.log(JSON.stringify({status:receipt.status,archive,sha256,bytes:receipt.bytes,files:entries.length}));
