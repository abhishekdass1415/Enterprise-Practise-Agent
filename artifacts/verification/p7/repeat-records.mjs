// Fresh solo measurement path. Existing pilot-records and old registrations are untouched.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import readline from 'node:readline/promises';
import { evaluateRepeatRecords } from './repeat-evaluation.mjs';
import {snapshotWorkspace,observeFinish} from './repeat-observation.mjs';
import { Sanitizer } from '../../../dist/evidence.js';

const repo = fileURLToPath(new URL('../../..', import.meta.url));
export const root = path.join(repo, '.genesis/local/p7/solo-stats-repeat-v1');
const checker = path.join(repo, 'artifacts/verification/p7/solo-stats-check.py');
const original = path.join(repo, '.genesis/local/p7/measurements/baseline.py');
const target = 'backend/services/dataset_service.py';
const originalHash = 'bc8285f53a42a75b25c375e122714c9f67d2cfeb5b5e719870a958bd828ca1c4';
const sanitizer = new Sanitizer([]);
const names = ['no_dataset','empty_labeled','empty_categories','empty_unlabeled','mixed_labels','all_normal','all_threat','cursor_metadata','preserve_state','scope_integrity'];
export const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
export const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
export const publish = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2), { flag: 'wx' });
export function observeHost() {
  const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
  const env={...process.env,PSModulePath:[path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/Modules'),path.join(process.env.ProgramFiles,'WindowsPowerShell/Modules')].join(';')};
  const windows=JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-Command',"$o=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';@{build=$o.CurrentBuildNumber;ubr=$o.UBR;edition=$o.EditionID;displayVersion=$o.DisplayVersion}|ConvertTo-Json -Compress"],{env,encoding:'utf8',windowsHide:true,timeout:10000}));
  return {build:windows.build,ubr:windows.ubr,edition:windows.edition,displayVersion:windows.displayVersion,platform:process.platform,architecture:process.arch,node:process.version,ramBytes:os.totalmem()};
}
function inventory(directory) {
  const result = {};
  function walk(dir) { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name); assert.equal(entry.isSymbolicLink(), false, 'Linked input refused');
    if (entry.isDirectory()) walk(file); else { assert.ok(entry.isFile() && fs.lstatSync(file).nlink === 1); result[path.relative(directory, file)] = hash(file); }
  } }
  walk(directory); return result;
}
export function checkEnvironment(registration) {
  assert.equal(hash(registration.python), registration.pythonExeSha256);
  assert.deepEqual(inventory(path.dirname(registration.python)), json(path.join(root, 'environment-inventory.json')));
}
export function ready() {
  const r = json(path.join(root, 'registration.json')), p = json(path.join(root, 'protocol.json'));
  assert.equal(r.origin, 'owner-approved-prospective-solo-protocol'); assert.equal(r.approvalDecision, 'DECISION-89a8be24');
  assert.equal(hash(path.join(root, 'protocol.json')), r.protocolSha256); assert.equal(hash(checker), p.checkerSha256);
  assert.equal(p.schema, 'p7-solo-stats-protocol-v1'); assert.equal(p.taskId, 'dl-sec-empty-stats-v1');
  assert.equal(p.originalSha256, originalHash); assert.deepEqual(p.names, names); assert.equal(hash(path.join(root, 'baseline.py')), originalHash);
  assert.equal(hash(path.join(root, 'environment-inventory.json')), r.environmentInventorySha256);
  assert.equal(hash(process.execPath),r.nodeExeSha256,'Measurement Node runtime changed');
  for (const [file, expected] of Object.entries(r.measurementCode)) assert.equal(hash(file), expected, 'Measurement rules changed; preserve records, no silent amendment');
  assert.equal(p.evaluationKind,'exposed-repeat');assert.equal(p.approvalDecision,'DECISION-89a8be24');validateHistory(p);return { registration: r, protocol: p };
}
function pythonCheck(r, file) {
  const result = spawnSync(r.python, ['-I','-S','-B',checker,'--check',path.join(root,'baseline.py'),file], { encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:262144,
    env:{SystemRoot:process.env.SystemRoot,WINDIR:process.env.SystemRoot,TEMP:root,TMP:root} });
  let report; try { report = JSON.parse(result.stdout.trim()); } catch { report = { blocked:true, reason:'Bounded checker result unavailable' }; }
  return { exit:result.status, report };
}
export function validateReport(report, p, sourceHash, passing) {
  assert.match(sourceHash,/^[a-f0-9]{64}$/);assert.match(report.semanticSha256,/^[a-f0-9]{64}$/);assert.notEqual(report.blocked,true);
  assert.equal(report.taskId, p.taskId); assert.equal(report.sourceSha256, sourceHash); assert.equal(report.checkerSha256,p.checkerSha256);
  assert.deepEqual(report.names,p.names); assert.equal(report.checks.length,p.names.length); assert.ok(report.checks.every(v=>typeof v==='boolean'));
  assert.equal(report.passed,report.checks.every(Boolean)); if(passing)assert.equal(report.passed,true);
  assert.equal(report.environment.python,p.pythonVersion); assert.equal(report.environment.pythonExeSha256,p.pythonExeSha256); assert.deepEqual(report.environment.packages,p.packages);
}
export function validateHistory(p) {
 const file=path.join(repo,'artifacts/verification/p7/33-prior-trial-manifest.json');assert.equal(hash(file),'4f46b0d4643155ca75712c89c66030dfdd10e0e901128282b3e8944ef1f8546e');if(p)assert.equal(p.priorEvidence.sha256,hash(file));
 const history=json(file);assert.equal(history.root,path.join(repo,'.genesis/local/p7/solo-stats-v1'));assert.equal(history.trial,'ac9f346a8a774d7bb37dc3c5f10e6c7c');
 for(const [name,expected]of Object.entries(history.files)){const f=path.resolve(history.root,name);assert.ok(f.startsWith(history.root+path.sep));assert.equal(hash(f),expected,'Historical evidence changed');}
 return {validated:true,sha256:hash(file),trial:history.trial,disposition:history.disposition};
}
function prepare() { validateHistory();
  assert.equal(fs.existsSync(root),false,'Preparation already exists; inspect instead of replaying'); assert.equal(hash(original),originalHash);
  const python=path.join(repo,'.genesis/local/p7/dataset-test-environment/python/python.exe');
  assert.equal(hash(python),'42ac541168e97dedb9aabd8be335539fc41c682e414b9e8d137b164fb68683b0');
  const host=observeHost();assert.equal(host.build,'26300');assert.equal(host.ubr,9974);assert.equal(host.edition,'CoreSingleLanguage');assert.equal(host.displayVersion,'26H2');assert.equal(host.platform,'win32');assert.equal(host.architecture,'x64');assert.equal(host.node,'v22.23.3');
  fs.mkdirSync(root); fs.mkdirSync(path.join(root,'trials')); fs.copyFileSync(original,path.join(root,'baseline.py'),fs.constants.COPYFILE_EXCL);
  publish(path.join(root,'preparation-intent.json'),{operation:'Fresh solo setup only',timingStarted:false,at:new Date().toISOString()});
  const before=inventory(path.dirname(python)), result=pythonCheck({python},path.join(root,'baseline.py')); publish(path.join(root,'baseline-preparation.json'),result);
  assert.equal(result.exit,1); assert.deepEqual(result.report.names,names); assert.deepEqual(result.report.checks,[true,false,false,true,true,true,true,true,true,true]);
  assert.deepEqual(inventory(path.dirname(python)),before,'Environment changed during preparation'); publish(path.join(root,'environment-inventory.json'),before);
  const approvedEnvironment=json(path.join(repo,'.genesis/local/p7/dataset-test-environment/result.json'));
  assert.equal(approvedEnvironment.python,python);assert.deepEqual(result.report.environment.packages,approvedEnvironment.versions);
  const approvedModel=json(path.join(repo,'artifacts/verification/p4/approved-configuration.json'));
  assert.equal(approvedModel.model,'qwen3:4b');assert.equal(approvedModel.digest,'359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7');assert.equal(approvedModel.runtimeVersion,'0.40.16');assert.equal(approvedModel.endpoint,'http://127.0.0.1:11434');assert.ok(Number.isSafeInteger(approvedModel.contextTokens)&&approvedModel.contextTokens>0);
  const protocol={schema:'p7-solo-stats-protocol-v1',taskId:'dl-sec-empty-stats-v1',cohort:'solo-development-measured',participantId:'project-owner',evaluationKind:'exposed-repeat',taskExposure:'prior-interrupted-manual-attempt',approvalDecision:'DECISION-89a8be24',priorEvidence:{file:'artifacts/verification/p7/33-prior-trial-manifest.json',sha256:'4f46b0d4643155ca75712c89c66030dfdd10e0e901128282b3e8944ef1f8546e'},
    target,originalSha256:originalHash,checkerSha256:hash(checker),names,host,pythonVersion:result.report.environment.python,pythonExeSha256:hash(python),packages:result.report.environment.packages,
    modelIdentity:{model:approvedModel.model,digest:approvedModel.digest,runtimeVersion:approvedModel.runtimeVersion,endpoint:approvedModel.endpoint,contextTokens:approvedModel.contextTokens,protocol:'ollama-json-bounded-replacement-v1'},
    conditions:'One paired case; manual first, agent second; same original source/checks; no manual patch in model context',
    timing:'After per-condition setup/briefing, explicit operator start through checks/review and explicit immediate stop; raw wall time includes tools/waits; interruptions remain recorded',
    rework:'Participant-declared correction seconds after first implementation/proposal, excluding initial manual implementation and routine approval; unknown is ineligible',
    agentSetup:'Concrete new protected native plan/runtime/application/verifier identity validated before agent timing; no old runner fallback',
    limitations:['EXPOSED REPEAT: owner previously attempted this exact statistics task; no unfamiliar-task or causal productivity claim','Manual-first learning/order effects; no randomized/causal/team/fleet claim','One in-memory Config-stub component case; no full application','Evaluator references must not be used for the manual implementation; disclose exposure'],
    acceptanceSource:'Explicit owner approval of exposed-repeat packet33, DECISION-89a8be24'};
  validateReport(result.report,protocol,originalHash,false); publish(path.join(root,'protocol.json'),protocol);
  const measurementCode={}; for(const file of [import.meta.filename,path.join(repo,'artifacts/verification/p7/repeat-evaluation.mjs'),path.join(repo,'artifacts/verification/p7/solo-evaluation.mjs'),path.join(repo,'artifacts/verification/p7/repeat-observation.mjs'),path.join(repo,'artifacts/verification/p7/33-prior-trial-manifest.json'),checker,path.join(repo,'dist/evidence.js'),path.join(repo,'artifacts/verification/p4/approved-configuration.json'),path.join(repo,'.genesis/local/p7/dataset-test-environment/result.json')])measurementCode[file]=hash(file);
  publish(path.join(root,'registration.json'),{origin:'owner-approved-prospective-solo-protocol',approvalDecision:'DECISION-89a8be24',registeredAt:new Date().toISOString(),
    protocolSha256:hash(path.join(root,'protocol.json')),environmentInventorySha256:hash(path.join(root,'environment-inventory.json')),nodeExeSha256:hash(process.execPath),python,pythonExeSha256:hash(python),measurementCode});
  console.log(JSON.stringify({status:'fresh-solo-prepared-not-started',root,protocolSha256:hash(path.join(root,'protocol.json')),baselineFailures:['empty_labeled','empty_categories'],modelLiveInspection:'required before agent condition; not claimed here'}));
}
export function trialDirectory(id) {
  assert.match(id,/^[a-f0-9]{32}$/); const directory=path.join(root,'trials',id); assert.equal(fs.realpathSync(directory),directory); return directory;
}
function noUnfinished() { for(const id of fs.readdirSync(path.join(root,'trials')))if(/^[a-f0-9]{32}$/.test(id)&&fs.existsSync(path.join(root,'trials',id,'start.json')))assert.ok(fs.existsSync(path.join(root,'trials',id,'finish.json')),'An unfinished trial exists; stop/inspect it first'); }
export function workspacePreserved(directory,start,p) {
  let expected;
  if(start.condition==='manual'){assert.equal(start.workspace,path.join(directory,'workspace'));expected=json(path.join(directory,'workspace-baseline.json'));}
  else {
    assert.match(start.bundle,/^C:\\ProgramData\\EnterpriseAgentP7-[a-f0-9]{32}$/);assert.equal(start.workspace,path.join(start.bundle,'workspace'));
    const manifestFile=path.join(start.bundle,'manifest.json');assert.equal(hash(manifestFile),start.nativeManifestSha256);const m=json(manifestFile);
    assert.equal(m.protocolSha256,hash(path.join(root,'protocol.json')));assert.equal(m.protocol.taskId,p.taskId);assert.equal(m.source.sha256,p.originalSha256);assert.equal(m.source.path,p.target);
    expected={...m.baseline};for(const [name,value]of Object.entries(m.gitMetadata))expected['.git/'+name]=value;
  }
  const actual=inventory(start.workspace);
  expected=Object.fromEntries(Object.entries(expected).map(([name,value])=>[name.replaceAll('/',path.sep),value]));
  assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected).sort()); for(const [name,value]of Object.entries(expected))if(name.replaceAll('\\','/')!==p.target)assert.equal(actual[name],value,'Unrelated file/Git metadata changed');
}
async function nativeProof(start,p,r,finish) {
  const verifier=path.join(repo,'artifacts/verification/p7/verify-repeat-native.mjs');
  assert.equal(hash(verifier),start.nativeVerifierSha256,'Concrete reviewed native verifier required');
  const m=json(path.join(start.bundle,'manifest.json'));assert.equal(m.coordinator[verifier],start.nativeVerifierSha256,'Verifier must be pinned in protected plan');
  const {verifySoloNative}=await import(pathToFileURL(verifier));const proof=verifySoloNative(start.bundle);
  assert.equal(proof.taskId,p.taskId);assert.equal(proof.protocolSha256,r.protocolSha256);validateReport(proof.checks,p,finish.sourceSha256,true);
  for(const [key,value]of Object.entries(p.modelIdentity))assert.equal(proof.model[key],value,'Actual model configuration differs');
  if(finish.nativeEvidence)assert.deepEqual(proof.evidence,finish.nativeEvidence);
  return proof;
}
async function startManual() {
  assert.ok(process.stdin.isTTY&&process.stdout.isTTY,'Actual operator terminal required'); const {registration:r,protocol:p}=ready();checkEnvironment(r);noUnfinished();const prior=await evaluateStoredSolo();assert.ok(prior.blockers.every(b=>['Fresh verified measured manual baseline missing','Fresh verified measured agent trial/native proof missing'].includes(b)),'Resolve prior attempt deviations before starting');assert.equal(prior.primary.manual,null,'Manual primary already exists; no cherry-picking');console.log(JSON.stringify({priorHistoricalFailure:prior.history,priorExcludedAttempts:prior.excludedAttempts}));
  const id=randomUUID().replaceAll('-',''),directory=path.join(root,'trials',id),workspace=path.join(directory,'workspace');fs.mkdirSync(path.join(workspace,'backend/services'),{recursive:true});fs.mkdirSync(path.join(directory,'checks'));
  fs.copyFileSync(path.join(root,'baseline.py'),path.join(workspace,target),fs.constants.COPYFILE_EXCL);fs.writeFileSync(path.join(workspace,'notes.txt'),'Public unrelated notes; preserve exactly\n',{flag:'wx'});
  const git='C:\\Program Files\\Git\\cmd\\git.exe',env={...process.env,GIT_CONFIG_GLOBAL:'NUL',GIT_CONFIG_NOSYSTEM:'1',GIT_ATTR_NOSYSTEM:'1'};
  for(const args of [['-C',workspace,'init','--quiet'],['-c','core.autocrlf=false','-C',workspace,'add','--','.']])execFileSync(git,args,{env,windowsHide:true,timeout:15000});
  publish(path.join(directory,'workspace-baseline.json'),inventory(workspace));
  console.log('EXPOSED REPEAT: prior task attempt is disclosed. Edit only get_dataset_stats without copying prior patches, new AI implementation help or evaluator reference solutions. Start only when ready for an uninterrupted session.');
  console.log('File after START: '+path.join(workspace,target));
  const rl=readline.createInterface({input:process.stdin,output:process.stdout});let answer;try{answer=await rl.question('Type START to confirm those conditions and begin timing; anything else leaves preparation unstarted: ');}finally{rl.close();}
  if(answer!=='START'){console.log('Not started; preparation preserved');return;}
  ready();noUnfinished();const host=observeHost();assert.deepEqual(host,p.host,'Accepted measurement host changed');assert.equal(hash(path.join(workspace,target)),originalHash,'Source edited before timer');
  publish(path.join(directory,'start.json'),{id,condition:'manual',origin:'operator-command',participant:p.participantId,taskId:p.taskId,protocolSha256:r.protocolSha256,
    startedAt:new Date().toISOString(),uptimeSeconds:os.uptime(),host,workspace,initialSha256:originalHash,referenceExposure:false,taskExposure:p.taskExposure});
  console.log(JSON.stringify({status:'manual-timer-started',id,file:path.join(workspace,target),next:'Edit, check and stop immediately; do not wait for chat. Stop records explicit actual rework/notes. Interruptions must be retained.',commands:{check:'& '+JSON.stringify(process.execPath)+' '+JSON.stringify(import.meta.filename)+' check '+id,finish:'& '+JSON.stringify(process.execPath)+' '+JSON.stringify(import.meta.filename)+' finish '+id}}));
}
function checkTrial(id) {
  const {registration:r,protocol:p}=ready(),directory=trialDirectory(id),start=json(path.join(directory,'start.json'));assert.equal(start.condition,'manual');assert.equal(start.protocolSha256,r.protocolSha256);assert.equal(fs.existsSync(path.join(directory,'finish.json')),false);
  checkEnvironment(r);assert.deepEqual(observeHost(),p.host,'Measurement host changed; inspect/stop, no silent drift');workspacePreserved(directory,start,p);const file=path.join(start.workspace,p.target),source=hash(file),operation=randomUUID().replaceAll('-','');
  publish(path.join(directory,'checks',operation+'.intent.json'),{id:operation,trial:id,sourceSha256:source,at:new Date().toISOString()});
  const raw=pythonCheck(r,file),after=hash(file),stable=source===after&&raw.report.sourceSha256===source;
  const result={...raw,exit:stable?raw.exit:2,checkerExit:raw.exit,sourceStable:stable};publish(path.join(directory,'checks',operation+'.result.json'),{...result,id:operation,trial:id,sourceSha256:after,observedAt:new Date().toISOString()});
  console.log(JSON.stringify({trial:id,check:operation,...result}));process.exitCode=result.exit===0?0:result.exit===1?1:2;
}
export function checkedManual(directory,start,p,finish) {
  const intents=fs.readdirSync(path.join(directory,'checks')).filter(n=>n.endsWith('.intent.json'));assert.ok(intents.length,'Actual check required');
  const results=intents.map(name=>{const intent=json(path.join(directory,'checks',name)),r=json(path.join(directory,'checks',name.replace('.intent.','.result.')));assert.equal(intent.trial,start.id);assert.equal(r.trial,start.id);assert.equal(r.id,intent.id);if(r.exit===0){assert.equal(r.sourceStable,true);assert.equal(intent.sourceSha256,r.sourceSha256);}return r;});
  const last=results.sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt)).at(-1);assert.equal(last.exit,0);assert.equal(last.sourceStable,true);assert.equal(last.sourceSha256,finish.sourceSha256);validateReport(last.report,p,finish.sourceSha256,true);
  assert.ok(Date.parse(last.observedAt)>=Date.parse(start.startedAt)&&Date.parse(last.observedAt)<=Date.parse(finish.finishedAt));return last.id;
}
export async function stopTrial(id,outcome,rework,notes,confirmation) {
 assert.ok(process.stdin.isTTY&&process.stdout.isTTY,'Actual operator declaration required');
 const directory=trialDirectory(id),start=json(path.join(directory,'start.json')),r=json(path.join(root,'registration.json')),p=json(path.join(root,'protocol.json'));
 assert.equal(hash(path.join(root,'protocol.json')),r.protocolSha256);assert.equal(start.protocolSha256,r.protocolSha256);assert.equal(fs.existsSync(path.join(directory,'finish.json')),false,'Already closed; no overwrite');
 assert.equal(start.id,id);assert.ok(['manual','agent'].includes(start.condition));
 if(start.condition==='manual')assert.equal(start.workspace,path.join(directory,'workspace'));else {assert.match(start.bundle,/^C:\\ProgramData\\EnterpriseAgentP7-[a-f0-9]{32}$/);assert.equal(start.workspace,path.join(start.bundle,'workspace'));}
 assert.ok(['verified','unverified','blocked','failed','cancelled'].includes(outcome));assert.ok(notes?.trim());assert.ok(['--confirm-clean','--interrupted'].includes(confirmation));assert.ok(rework==='unknown'||/^\d+(?:\.\d+)?$/.test(rework));
 const finishedAt=new Date().toISOString(),uptimeAtFinish=os.uptime(),durationSeconds=(Date.parse(finishedAt)-Date.parse(start.startedAt))/1000,humanReworkSeconds=rework==='unknown'?null:Number(rework);assert.ok(humanReworkSeconds===null||(Number.isFinite(humanReworkSeconds)&&humanReworkSeconds>=0));if(outcome==='verified'){assert.ok(Number.isFinite(durationSeconds)&&durationSeconds>0);assert.ok(humanReworkSeconds===null||humanReworkSeconds<=durationSeconds);}
 const observation=observeFinish(outcome,{rules:()=>{ready();return true;},environment:()=>{checkEnvironment(r);return true;},host:observeHost,preservation:()=>{workspacePreserved(directory,start,p);return true;},workspace:()=>snapshotWorkspace(start.workspace),source:()=>hash(path.join(start.workspace,p.target))});
 if(!Number.isFinite(durationSeconds)||durationSeconds<=0)observation.errors.timing='Clock interval is inconsistent; retained without repair';
 const host=observation.observed.host??null,hostChanged=host===null||JSON.stringify(host)!==JSON.stringify(start.host);
 const interrupted=hostChanged||confirmation==='--interrupted'||fs.existsSync(path.join(directory,'interruption.json'))||Math.abs((uptimeAtFinish-start.uptimeSeconds)-durationSeconds)>3;
 const finish={id,origin:'operator-command',outcome,finishedAt,durationSeconds,humanReworkSeconds,humanReviewNotes:sanitizer.clean(notes),protocolSha256:r.protocolSha256,sourceSha256:observation.observed.source??null,host,hostChanged,interrupted,unassistedAndUninterrupted:confirmation==='--confirm-clean'&&!interrupted,observation:{...observation,errors:sanitizer.json(observation.errors)},ineligible:outcome!=='verified'||interrupted||humanReworkSeconds===null};
 if(outcome==='verified'){assert.equal(hostChanged,false);assert.equal(interrupted,false);assert.ok(humanReworkSeconds!==null);if(start.condition==='manual')finish.lastCheck=checkedManual(directory,start,p,finish);else finish.nativeEvidence=(await nativeProof(start,p,r,finish)).evidence;}
 publish(path.join(directory,'finish.json'),finish);console.log(JSON.stringify({status:'solo-trial-stopped',...finish,measurementEligible:!finish.ineligible}));
}
export async function evaluateStoredSolo() {
  const {registration:r,protocol:p}=ready();checkEnvironment(r);const records=[];
  for(const id of fs.readdirSync(path.join(root,'trials')).filter(n=>/^[a-f0-9]{32}$/.test(n))) {
    const directory=trialDirectory(id);if(!fs.existsSync(path.join(directory,'start.json')))continue;
    const start=json(path.join(directory,'start.json')),finish=fs.existsSync(path.join(directory,'finish.json'))?json(path.join(directory,'finish.json')):null;let validationError=false;
    try {assert.equal(start.id,id);assert.equal(start.protocolSha256,r.protocolSha256);assert.equal(start.initialSha256,originalHash);assert.deepEqual(start.host,p.host);workspacePreserved(directory,start,p);
      if(finish){assert.equal(finish.id,id);assert.equal(finish.protocolSha256,r.protocolSha256);assert.equal(hash(path.join(start.workspace,p.target)),finish.sourceSha256);
        if(finish.outcome==='verified'){if(start.condition==='manual')assert.equal(checkedManual(directory,start,p,finish),finish.lastCheck);else await nativeProof(start,p,r,finish);}
      }
    } catch {validationError=true;}
    records.push({start,finish,validationError,interrupted:fs.existsSync(path.join(directory,'interruption.json'))});
  }
  for(const record of records){record.closureValidated=false;if(record.start.condition!=='manual'||!record.finish||record.finish.outcome==='verified')continue;
  try {const f=record.finish;assert.equal(f.origin,'operator-command');assert.equal(f.protocolSha256,r.protocolSha256);assert.equal(f.ineligible,true);assert.ok(f.humanReviewNotes.trim());assert.deepEqual(snapshotWorkspace(record.start.workspace),f.observation.observed.workspace);assert.equal(f.observation.observed.rules,true);record.closureValidated=true;}catch{}}
 return evaluateRepeatRecords(p,records,validateHistory(p));
}
async function finishInteractive(id){
 assert.ok(process.stdin.isTTY&&process.stdout.isTTY);const rl=readline.createInterface({input:process.stdin,output:process.stdout});let outcome,rework,notes,confirmation;
 try {outcome=await rl.question('Outcome (verified/unverified/blocked/failed/cancelled): ');rework=await rl.question('Actual correction seconds, or unknown (no default): ');notes=await rl.question('Actual review notes/reason: ');confirmation=await rl.question('Type CLEAN only if uninterrupted and no new AI/reference help; otherwise type INTERRUPTED: ');}finally{rl.close();}
 assert.ok(['CLEAN','INTERRUPTED'].includes(confirmation));await stopTrial(id,outcome,rework,notes,confirmation==='CLEAN'?'--confirm-clean':'--interrupted');
}
if(process.argv[1]&&path.resolve(process.argv[1]).toLowerCase()===import.meta.filename.toLowerCase()) {
  try {const [command,...args]=process.argv.slice(2);
    if(command==='prepare'&&!args.length)prepare();else if(command==='start-manual'&&!args.length)await startManual();else if(command==='check'&&args.length===1)checkTrial(args[0]);
    else if(command==='finish'&&args.length===1)await finishInteractive(args[0]);else if(command==='stop'&&args.length===5)await stopTrial(...args);else if(command==='interrupt'&&args.length===2){ready();const directory=trialDirectory(args[0]);assert.ok(args[1].trim());assert.equal(fs.existsSync(path.join(directory,'finish.json')),false);publish(path.join(directory,'interruption.json'),{reason:sanitizer.clean(args[1]),origin:'operator-command',at:new Date().toISOString()});console.log('Interruption retained; stop explicitly, no timing repair');}
    else if(command==='evaluate'&&!args.length){const result=await evaluateStoredSolo();console.log(JSON.stringify(result));process.exitCode=result.status==='blocked'?2:0;}
    else throw new Error('Use prepare | start-manual | check ID | stop ID OUTCOME ACTUAL_REWORK_SECONDS "NOTES" --confirm-clean/--interrupted | interrupt ID "REASON" | evaluate');
  }catch(e){console.error(JSON.stringify({status:'solo-pilot-blocked',reason:sanitizer.clean(String(e.message)).slice(0,600),readinessApproved:false}));process.exitCode=2;}
}
