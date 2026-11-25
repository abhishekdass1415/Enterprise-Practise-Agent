// Fixed preparation only: no project import, model call, task launch, installation or download.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {readyDevelopment} from './development-state.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(here,'../../..');
const [bundle,ownerSid,workerSid]=process.argv.slice(2),nonce=bundle?.match(/^C:\\ProgramData\\EnterpriseAgentP7-([a-f0-9]{32})$/)?.[1];
if(!nonce||!/^S-1-5-[0-9-]+$/.test(ownerSid)||workerSid!=='S-1-5-21-3134828727-3944188594-1380357927-1009')throw new Error('Explicit fixed preparation identity required');
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const write=(name,value)=>fs.writeFileSync(path.join(bundle,name),JSON.stringify(value,null,2),{flag:'wx'});
function copy(source,name,digest){
  const stat=fs.lstatSync(source);if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||(digest&&hash(source)!==digest))throw new Error('Untrusted preparation source');
  const output=path.join(bundle,name);fs.mkdirSync(path.dirname(output),{recursive:true});fs.copyFileSync(source,output,fs.constants.COPYFILE_EXCL);
  if(hash(output)!==hash(source))throw new Error('Copy differs');
}
const protocolFile=path.join(repo,'.genesis/local/p7/development-qualification-v1/protocol.json');const protocol=json(protocolFile),registration=json(path.join(repo,'.genesis/local/p7/development-qualification-v1/registration.json'));readyDevelopment();
if(hash(protocolFile)!==registration.protocolSha256||hash(path.join(here,'solo-stats-check.py'))!==protocol.checkerSha256)throw new Error('Approved amended measurement/checker changed');
const readset=json(path.join(repo,'.genesis/local/p7/dataset-runtime-readset-v2.json')),pythonRoot=path.dirname(readset.python);
if(readset.status!=='trusted-public-library-roundtrips-pass'||readset.repositoryCodeExecuted!==false||Object.keys(readset.files).length>1500)throw new Error('Reviewed runtime inventory unavailable');
const frozenRuntime=json(path.join(repo,'.genesis/local/p7/development-qualification-v1/environment-inventory.json'));if(readset.python!==registration.python)throw new Error('Runtime source differs from frozen setup');
const dependencies={},runtimeReadFiles=[];
for(const [name,digest]of Object.entries(readset.files)){
  if(path.win32.isAbsolute(name)||name.split(/[\\/]/).some(n=>n==='..'||n===''))throw new Error('Out-of-runtime copy');
  if(frozenRuntime[path.normalize(name)]!==digest)throw new Error('Readset differs from frozen approved environment');
  const staged=path.join('runtime/python',name);copy(path.join(pythonRoot,name),staged,digest);runtimeReadFiles.push(staged);dependencies[path.join(bundle,staged)]=digest;
}
const fixed=['worker.mjs','native-tool.mjs','public-action.mjs','action-read-policy.mjs','dataset-check.py'];
write('package.json',{type:'module'});fixed.push('package.json');
for(const name of fixed)if(name!=='package.json')copy(path.join(here,name==='dataset-check.py'?'solo-stats-check.py':name==='worker.mjs'?'solo-worker.mjs':name==='public-action.mjs'?'solo-public-action.mjs':name==='native-tool.mjs'?'solo-native-tool.mjs':name),name);
for(const [from,to]of [['artifacts/verification/p6/publish-json.mjs','publish-json.mjs'],['artifacts/verification/p3/dispatch-control.mjs','dispatch-control.mjs'],['dist/repository.js','repository.js'],['artifacts/verification/p5/LICENSE-MXC.txt','LICENSE-MXC.txt'],['tools/execution-helper/mxc-v1.0.1/extracted/x64/wxc-exec.exe','wxc-exec.exe'],['tools/execution-helper/mxc-v1.0.1/job-host.exe','job-host.exe']])copy(path.join(repo,from),to);
if(hash(path.join(bundle,'wxc-exec.exe'))!=='090f5d1f7bb93104ab08dcd4e8034ef954aeefcdaf6658dde5f7dff4cfc12f3a'||hash(path.join(bundle,'job-host.exe'))!=='1a819809aaa807dae5d8feb83be1d20e7b07367c039c3a75ba2c796a870866e5')throw new Error('Qualified helper changed');
copy(path.join(repo,'.genesis/local/p7-candidate-sources/backend--services--dataset_service.py'),'baseline.py',protocol.originalSha256);
copy(path.join(bundle,'baseline.py'),'workspace/'+protocol.target,protocol.originalSha256);
fs.writeFileSync(path.join(bundle,'workspace/notes.txt'),'Public staged notes; preserve subsequent employee change\n',{flag:'wx'});
const node='C:\\Program Files\\nodejs\\node.exe',git='C:\\Program Files\\Git\\cmd\\git.exe',workspace=path.join(bundle,'workspace');
const env={...process.env,GIT_CONFIG_GLOBAL:'NUL',GIT_CONFIG_NOSYSTEM:'1',GIT_ATTR_NOSYSTEM:'1'};
for(const args of [['-C',workspace,'init','--quiet'],['-c','core.autocrlf=false','-C',workspace,'add','--','.']])execFileSync(git,args,{env,windowsHide:true});
fs.writeFileSync(path.join(workspace,'notes.txt'),'Public employee modified notes; preserve exactly\n');
fs.writeFileSync(path.join(workspace,'untracked.txt'),'Public employee untracked notes; preserve exactly\n',{flag:'wx'});
function walk(root,visit){for(const entry of fs.readdirSync(root,{withFileTypes:true})){const file=path.join(root,entry.name);if(entry.isSymbolicLink())throw new Error('Linked inventory refused');if(entry.isDirectory())walk(file,visit);else if(entry.isFile())visit(file);else throw new Error('Unsupported inventory entry');}}
const gitRoots=['C:\\Program Files\\Git\\cmd','C:\\Program Files\\Git\\mingw64\\bin'],externalReadFiles=[];
for(const root of gitRoots)walk(root,file=>{externalReadFiles.push(file);dependencies[file]=hash(file);});
write('dependency-inventory.json',dependencies);
const files={};for(const name of [...fixed,'publish-json.mjs','dispatch-control.mjs','repository.js','LICENSE-MXC.txt','wxc-exec.exe','job-host.exe','baseline.py','dependency-inventory.json'])files[name]=hash(path.join(bundle,name));
const coordinator={};walk(path.join(repo,'dist'),file=>{if(file.endsWith('.js'))coordinator[file]=hash(file);});
walk(path.join(repo,'src'),file=>{if(/\.tsx?$/.test(file))coordinator[file]=hash(file);});
for(const name of ['inspect-runtime.ps1','tcp-table-reader.ps1']){const file=path.join(repo,'artifacts/verification/p5',name);coordinator[file]=hash(file);}
if(coordinator[path.join(repo,'artifacts/verification/p5/inspect-runtime.ps1')]!=='c3ed993be92bd74d5aaa5f59a65c5770972347fd8359bed81f13ed21d28fcf44'||coordinator[path.join(repo,'artifacts/verification/p5/tcp-table-reader.ps1')]!=='e9e192306caea8cb7214a72afb90f9ed05544a6b48af2f33d05b201b53118578')throw new Error('Approved runtime observer changed');
for(const name of ['package.json','package-lock.json'])coordinator[path.join(repo,name)]=hash(path.join(repo,name));
walk(here,file=>{if(/\.(mjs|ps1|py|json)$/.test(file))coordinator[file]=hash(file);});
for(const name of ['protocol.json','registration.json','environment-inventory.json','history.json']){const file=path.join(repo,'.genesis/local/p7/development-qualification-v1',name);coordinator[file]=hash(file);}
const runtimes={};for(const file of [node,git,path.join(bundle,'runtime/python/python.exe')])runtimes[file]=hash(file);
const baseline={},gitMetadata={},readonlyFiles=[];
walk(workspace,file=>{const name=path.relative(workspace,file).replaceAll('\\','/');readonlyFiles.push('workspace/'+name);if(name.startsWith('.git/'))gitMetadata[name.slice(5)]=hash(file);else baseline[name]=hash(file);});
const model={...json(path.join(repo,'artifacts/verification/p4/approved-configuration.json')),protocol:'ollama-json-bounded-replacement-v1',approvalReference:'p7-protected-plan-'+nonce};
const source={repository:protocol.repository,commit:protocol.commit,path:protocol.target,sha256:protocol.originalSha256};
const policy={purpose:'p7-public-dataset-task',nonce,allow:true,publicDataOnly:true,revision:'owner-development-baseline-v1'};write('authority/policy.json',policy);
const policySha256=hash(path.join(bundle,'authority/policy.json'));
const plan={purpose:policy.purpose,revision:1,nonce,workspace,ownerSid,workerSid,source,model,baseline,gitMetadata,files,runtimes,coordinator,policySha256,protocolSha256:registration.protocolSha256,checkerSha256:protocol.checkerSha256,
  effects:'Edit only DatasetService.get_dataset_stats for loaded zero-row statistics. Validate the source guard before writing; 10 fixed in-memory checks with Config stub. Preserve notes/untracked/Git metadata. No full application.',
  limits:'No download/install/commit/push/delete/rollback/unrestricted command. Native network denied. Public local scratch only. Fresh explicit human approval; no interrupted replay.'};
write('authority/plan.json',plan);
const manifest={...plan,repository:repo,node,git,python:path.join(bundle,'runtime/python/python.exe'),runtimeReadFiles,gitRoots,readonlyRoots:gitRoots,externalReadFiles,readonlyFiles,branch:'master',protocol,runtimeObserver:path.join(repo,'artifacts/verification/p5/inspect-runtime.ps1'),planSha256:hash(path.join(bundle,'authority/plan.json'))};
// Git's configured initial branch may differ; bind the actual result instead of guessing.
manifest.branch=execFileSync(git,['-C',workspace,'symbolic-ref','--short','HEAD'],{env,encoding:'utf8',windowsHide:true}).trim();
write('manifest.json',manifest);copy(path.join(here,'provision-task.ps1'),'authority/provision-task.ps1');
const review=`P7 bounded functional/security qualification, revision 1\nBundle: ${bundle}\nSource: ${source.repository} @ ${source.commit}\nTarget: ${source.path}; original SHA256 ${source.sha256}\nModel: ${model.model}; digest ${model.digest}; runtime ${model.runtimeVersion}; protocol ${model.protocol}\nBounded replacement replies now allow up to 2048 output tokens (previous512); model/digest/context4096 and tool/schema/file limits are unchanged. Truncated replies still fail closed. Prior86 attempt remains unverified and preserved, never replayed. The later a2 run was cancelled before the checker entered; the 42ea run reached the model but its proposed old text failed exact source matching, so no edit occurred. Both one-use bundles and their evidence are preserved. This fresh plan constrains the model to the unique original threat-percentage line while it proposes replacement text; exact source binding, grammar checks and approval boundaries remain enforced.\nUse only the approved local model and copied Python 3.12 test environment with ten pinned packages. Fix only get_dataset_stats for loaded empty datasets; preserve nonempty metadata/counts, dataframe/cursor state and every other method. Initial two empty-statistics failures must become 10 passing checks. Bounded source grammar rejects imports, helpers, loops, IO and unrelated effects.\nOnly target file may change; preserve employee notes, untracked file and Git metadata exactly. Readonly source/runtime inventories; scratch writes only; native ingress/egress/loopback denied. No server or full application execution. No installations, downloads, deletes, resets, commits, push or automatic replay.\nAdministrator command provisions one standard AgentUser task without launching it or using a password. Application review requires separate human approval. Cancel stops new work, expires lease and attempts active job interruption; preserve uncertain effects and ownership until actual drain. No fixed repair cap; no-progress pauses for direction. Existing disposable infrastructure limits remain visible: 50-second native-action timeout, 20-minute worker lifetime and 25-minute scheduled-task limit; expiry stops work with evidence and does not authorize replay.\nThis is bounded functional/security DEVELOPMENT QUALIFICATION, not a measured trial. Comparative productivity remains unqualified. All three prior failed/assisted attempts are retained. No manual baseline or productivity claim is produced. This exact native task still requires separate human application approval.\n`;
fs.writeFileSync(path.join(bundle,'authority/review.md'),review,{flag:'wx'});
const receipt={nonce,bundle,ownerSid,manifestSha256:hash(path.join(bundle,'manifest.json')),launcherSha256:hash(path.join(bundle,'authority/provision-task.ps1')),reviewSha256:hash(path.join(bundle,'authority/review.md')),createdAt:new Date().toISOString()};
write('authority/receipt.json',receipt);console.log(JSON.stringify({status:'files-prepared-not-approved-or-executed',runtimeFiles:runtimeReadFiles.length,externalFiles:externalReadFiles.length,receipt}));
