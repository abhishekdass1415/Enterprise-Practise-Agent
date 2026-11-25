// Operator-run local measurement records. Never infer a human baseline from model/test timestamps.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { publishRecord, Sanitizer } from '../../../dist/evidence.js';
import { verifyPublicTask } from './verify-public-task.mjs';
const repo=path.resolve(fileURLToPath(new URL('../../..',import.meta.url)));
const json=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const protocolFile=path.join(repo,'artifacts/verification/p7/12-pilot-protocol-v3.json'),root=path.join(repo,'.genesis/local/p7/measurements');
const checkerFile=path.join(repo,'artifacts/verification/p7/dataset-check-v3.py');
const sanitizer=new Sanitizer([]);
export function evaluateRecords(protocol, records) {
  const blockers=[],manual=records.filter(r=>r.start.condition==='manual'),agent=records.filter(r=>r.start.condition==='agent');
  if(!manual.length||!manual.some(r=>r.finish?.outcome==='verified'))blockers.push('Verified measured manual baseline missing');
  if(!agent.length||!agent.some(r=>r.finish?.outcome==='verified'))blockers.push('Verified measured agent trial missing');
  if(records.some(r=>!r.finish))blockers.push('Unfinished trials retained; inspect before concluding evaluation');
  for(const r of records){
    if(r.fixture===true||r.start.origin!=='operator-command')blockers.push('Synthetic records cannot qualify a pilot');
    if(r.validationError)blockers.push('Stored trial consistency/proof validation failed');
    if(r.finish){const elapsed=(Date.parse(r.finish.finishedAt)-Date.parse(r.start.startedAt))/1000;
      if(!Number.isFinite(elapsed)||elapsed<0||r.finish.durationSeconds!==elapsed||(r.finish.humanReworkSeconds!==null&&(!Number.isFinite(r.finish.humanReworkSeconds)||r.finish.humanReworkSeconds<0||r.finish.humanReworkSeconds>elapsed)))blockers.push('Invalid measured duration/rework record');
      if(r.finish.humanReworkSeconds===null)blockers.push('Human rework unknown; trial cannot qualify measured pilot');
      if(r.finish.measurementEligible===false)blockers.push('Development qualification or interrupted trial is not a measured comparison');
    }
  }
  if(protocol.cohort!=='enterprise-team')blockers.push('Solo development records do not satisfy the real-team pilot requirement');
  return {status:blockers.length?'blocked':'records-ready-for-independent-human-review',cohort:protocol.cohort,blockers:[...new Set(blockers)],
    counts:{manual:manual.length,agent:agent.length,qualifications:records.filter(r=>r.start.condition==='agent-qualification').length,failures:records.filter(r=>r.finish&&r.finish.outcome!=='verified').length},
    trials:records.map(r=>({id:r.start.id,condition:r.start.condition,outcome:r.finish?.outcome??'unfinished',durationSeconds:r.finish?.durationSeconds??null,humanReworkSeconds:r.finish?.humanReworkSeconds??null,measurementEligible:r.finish?.measurementEligible??false})),
    limitations:protocol.limitations,readinessApproved:false};
}
function ready() {
  const protocol=json(protocolFile);
  if(protocol.target!=='backend/services/dataset_service.py'||protocol.originalSha256!=='bc8285f53a42a75b25c375e122714c9f67d2cfeb5b5e719870a958bd828ca1c4'||hash(checkerFile)!==protocol.checkerSha256)throw new Error('Accepted protocol/checker changed; review before measurement');
  return protocol;
}
function prepare() {
  const protocol=ready(),source=path.join(repo,'.genesis/local/p7-candidate-sources/backend--services--dataset_service.py');
  if(hash(source)!==protocol.originalSha256)throw new Error('Pinned source snapshot changed');
  if(fs.existsSync(root))throw new Error('Measurement preparation already exists; preserve records and inspect instead of overwriting');
  fs.mkdirSync(root,{recursive:true});fs.mkdirSync(path.join(root,'trials'));fs.copyFileSync(source,path.join(root,'baseline.py'));
  const python=path.join(repo,'.genesis/local/p7/dataset-test-environment/python/python.exe'),receipt=json(path.join(repo,'.genesis/local/p7/dataset-test-environment/result.json'));
  if(receipt.status!=='isolated-dataset-environment-installed-not-native-qualified'||hash(python)!==protocol.pythonExeSha256)throw new Error('Approved test environment missing');
  publishRecord(path.join(root,'registration.json'),{protocolSha256:hash(protocolFile),checkerSha256:protocol.checkerSha256,python,environmentPlanSha256:receipt.planSha256,origin:'owner-selected-protocol-before-measurement',registeredAt:new Date().toISOString()});
  console.log(JSON.stringify({status:'manual-baseline-prepared-not-started',protocolSha256:hash(protocolFile),root}));
}
function registration(){
  const r=json(path.join(root,'registration-v3.json')),prior=path.join(root,'registration-v2.json'),initial=path.join(root,'registration.json');
  if(r.protocolSha256!==hash(protocolFile)||r.priorRegistrationSha256!==hash(prior)||r.previousProtocolSha256!==json(prior).protocolSha256||r.initialRegistrationSha256!==hash(initial)||r.initialProtocolSha256!==json(initial).protocolSha256||r.previousAmendmentSha256!==hash(path.join(root,'trials',r.affectedManualTrial,'protocol-amendment-v2.json'))||r.origin!=='explicit-owner-approved-mid-trial-evaluator-amendment')throw new Error('Protocol amendment/retained registration differs');
  for(const [name,digest]of Object.entries(r.retainedTrialRecords)){if(!/^(start|check-[1-4])\.json$/.test(name)||hash(path.join(root,'trials',r.affectedManualTrial,name))!==digest)throw new Error('Retained trial evidence differs');}
  return r;
}
function bindsStart(start,r){return start.protocolSha256===r.protocolSha256||(start.condition==='manual'&&start.id===r.affectedManualTrial&&start.protocolSha256===r.initialProtocolSha256&&json(path.join(trialDirectory(start.id),'protocol-amendment-v3.json')).registrationSha256===hash(path.join(root,'registration-v3.json')));}
function trialDirectory(id){if(!/^[a-f0-9]{32}$/.test(id))throw new Error('Explicit trial id required');const dir=path.join(root,'trials',id);if(fs.lstatSync(dir).isSymbolicLink())throw new Error('Linked trial refused');return dir;}
function noUnfinished(){for(const id of fs.readdirSync(path.join(root,'trials')))if(/^[a-f0-9]{32}$/.test(id)&&fs.existsSync(path.join(root,'trials',id,'start.json'))&&!fs.existsSync(path.join(root,'trials',id,'finish.json')))throw new Error('An unfinished trial exists; stop or inspect it before another');}
function startManual(){
  const protocol=ready(),r=registration();
  if(hash(path.join(root,'baseline.py'))!==protocol.originalSha256)throw new Error('Prepared baseline changed; preserve records and inspect');
  noUnfinished();
  const id=randomUUID().replaceAll('-',''),directory=path.join(root,'trials',id),workspace=path.join(directory,'workspace');fs.mkdirSync(path.join(workspace,'backend/services'),{recursive:true});
  fs.copyFileSync(path.join(root,'baseline.py'),path.join(workspace,protocol.target));
  fs.writeFileSync(path.join(workspace,'notes.txt'),'Public unrelated notes; preserve exactly\n');
  const git='C:\\Program Files\\Git\\cmd\\git.exe',env={...process.env,GIT_CONFIG_GLOBAL:'NUL',GIT_CONFIG_NOSYSTEM:'1'};
  for(const args of [['-C',workspace,'init','--quiet'],['-c','core.autocrlf=false','-C',workspace,'add','--','.']]){const result=spawnSync(git,args,{env,windowsHide:true,encoding:'utf8'});if(result.status!==0)throw new Error('Disposable public snapshot indexing failed');}
  const startedAt=new Date().toISOString();publishRecord(path.join(directory,'start.json'),{id,condition:'manual',origin:'operator-command',participant:protocol.participantId,taskId:protocol.taskId,protocolSha256:r.protocolSha256,startedAt,workspace,initialSha256:hash(path.join(workspace,protocol.target)),notesSha256:hash(path.join(workspace,'notes.txt')),scope:'selected-file snapshot; no full application setup'});
  console.log(JSON.stringify({status:'manual-timer-started',id,startedAt,file:path.join(workspace,protocol.target),next:'Edit only the selected file without the enterprise agent/other AI, run check ID, then stop ID OUTCOME REWORK_SECONDS NOTES. All failures/checks are retained.'}));
}
function checkTrial(id){
  const protocol=ready(),r=registration(),directory=trialDirectory(id),start=json(path.join(directory,'start.json'));
  if(start.condition!=='manual')throw new Error('Agent verification must use its protected native worker');
  if(fs.existsSync(path.join(directory,'finish.json')))throw new Error('Finished trial cannot be replayed');
  if(!bindsStart(start,r))throw new Error('Trial protocol drift');
  const index=fs.readdirSync(directory).filter(n=>/^check-\d+\.json$/.test(n)).length+1;
  const output=path.join(directory,'check-output-'+index),result=spawnSync(r.python,['-I','-S','-B',checkerFile,'--check',path.join(root,'baseline.py'),path.join(start.workspace,protocol.target),output],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:262144,env:{SystemRoot:process.env.SystemRoot,WINDIR:process.env.SystemRoot,TEMP:directory,TMP:directory}});
  let report;try{report=JSON.parse(result.stdout.trim());}catch{report={blocked:true,reason:'Checker did not return bounded JSON'};}
  const record={origin:'operator-command',trial:id,index,observedAt:new Date().toISOString(),exit:result.status,report,sourceSha256:hash(path.join(start.workspace,protocol.target))};publishRecord(path.join(directory,'check-'+index+'.json'),record);
  console.log(JSON.stringify(record));process.exitCode=result.status===0?0:result.status===1?1:2;
}
function stopTrial(id,outcome,rework,notes){
  const protocol=ready(),r=registration(),directory=trialDirectory(id),start=json(path.join(directory,'start.json'));
  if(!['verified','unverified','blocked','failed','cancelled'].includes(outcome)||rework===undefined||!notes?.trim())throw new Error('Explicit outcome, actual rework seconds and review notes required');
  const finishedAt=new Date().toISOString(),durationSeconds=(Date.parse(finishedAt)-Date.parse(start.startedAt))/1000,humanReworkSeconds=rework==='unknown'?null:Number(rework);
  if(!Number.isFinite(durationSeconds)||durationSeconds<0||(humanReworkSeconds!==null&&(!Number.isFinite(humanReworkSeconds)||humanReworkSeconds<0||humanReworkSeconds>durationSeconds)))throw new Error('Invalid actual timing/rework declaration');
  if(!bindsStart(start,r)||hash(path.join(start.workspace,'notes.txt'))!==start.notesSha256)throw new Error('Protocol or unrelated file changed');
  const checks=fs.readdirSync(directory).filter(n=>/^check-\d+\.json$/.test(n)).sort((a,b)=>parseInt(a.slice(6))-parseInt(b.slice(6)));
  const native=start.condition!=='manual'&&outcome==='verified'?verifyPublicTask(start.bundle):null;
  const last=native?{exit:0,sourceSha256:native.sourceSha256,report:native.checks}:checks.length?json(path.join(directory,checks.at(-1))):null,sourceSha256=hash(path.join(start.workspace,protocol.target));
  if(outcome==='verified'){
    if(!last||last.exit!==0||last.sourceSha256!==sourceSha256||last.report.sourceSha256!==sourceSha256||last.report.checkerSha256!==protocol.checkerSha256||JSON.stringify(last.report.names)!==JSON.stringify(protocol.names)||last.report.checks?.length!==protocol.names.length||last.report.checks.some(v=>v!==true)||last.report.environment?.python!==protocol.pythonVersion||last.report.environment.pythonExeSha256!==protocol.pythonExeSha256)throw new Error('Current complete passing checks are required for verified declaration');
    for(const [name,version]of Object.entries(protocol.packages))if(last.report.environment.packages[name]!==version)throw new Error('Environment version drift');
  }
  const measurementEligible=humanReworkSeconds!==null&&start.protocolSha256===r.protocolSha256&&start.condition!=='agent-qualification';
  publishRecord(path.join(directory,'finish.json'),{id,origin:'operator-command',outcome,finishedAt,durationSeconds,humanReworkSeconds,humanReworkStatus:humanReworkSeconds===null?'unknown':'declared',measurementEligible,humanReviewNotes:sanitizer.clean(notes),sourceSha256,lastCheck:checks.at(-1)??null,allCheckAttempts:checks.length,protocolSha256:r.protocolSha256,nativeEvidence:native?.evidence??null});
  console.log(JSON.stringify({status:'manual-trial-recorded',id,outcome,durationSeconds,humanReworkSeconds,sourceSha256}));
}
function startAgent(qualification=false){
  const protocol=ready(),r=registration();noUnfinished();
  const prior=evaluateStored();if(prior.blockers.some(b=>b==='Stored trial consistency/proof validation failed'||b==='Invalid measured duration/rework record')||!prior.trials.some(t=>t.condition==='manual'&&t.outcome==='verified'))throw new Error('Complete a current validated manual baseline before the agent trial');
  if(!qualification&&!prior.trials.some(t=>t.condition==='manual'&&t.outcome==='verified'&&t.measurementEligible))throw new Error('Reliable measured manual baseline unavailable; use explicit start-qualification for development proof only');
  if(!process.stdin.isTTY||!process.stdout.isTTY)throw new Error('Interactive human plan review required');
  const bundle=json(path.join(repo,'.genesis/local/p7-checker-v3-runner.json')).bundle;
  if(!/^C:\\ProgramData\\EnterpriseAgentP7-[a-f0-9]{32}$/.test(bundle)||fs.existsSync(path.join(bundle,'authority/task.sqlite')))throw new Error('Unused protected native bundle required');
  const manifest=json(path.join(bundle,'manifest.json'));if(manifest.protocolSha256!==r.protocolSha256||hash(path.join(bundle,'workspace',protocol.target))!==protocol.originalSha256)throw new Error('Native baseline/protocol differs');
  const id=randomUUID().replaceAll('-',''),directory=path.join(root,'trials',id);fs.mkdirSync(directory);
  const start={id,condition:qualification?'agent-qualification':'agent',origin:'operator-command',participant:protocol.participantId,taskId:protocol.taskId,protocolSha256:r.protocolSha256,startedAt:new Date().toISOString(),workspace:path.join(bundle,'workspace'),bundle,initialSha256:protocol.originalSha256,notesSha256:hash(path.join(bundle,'workspace/notes.txt')),scope:'selected public-file snapshot; protected native worker',measurementPurpose:qualification?'development native qualification only; not a measured comparison':'measured trial'};
  publishRecord(path.join(directory,'start.json'),start);console.log(JSON.stringify({status:'agent-timer-started',id,startedAt:start.startedAt}));
  const execution=spawnSync(process.execPath,[path.join(repo,'dist/cli.js'),'--public-task','--bundle',bundle],{stdio:'inherit',windowsHide:true});
  console.log(JSON.stringify({status:'agent-returned-review-required',id,exit:execution.status,next:'Inspect outcome/evidence and run stop ID OUTCOME ACTUAL_REWORK_SECONDS "REVIEW NOTES". No automatic replay or assumed rework.'}));
}
export function evaluateStored(){
  const protocol=ready(),registered=registration(),records=[];
  for(const id of fs.readdirSync(path.join(root,'trials')).filter(id=>/^[a-f0-9]{32}$/.test(id))){
    const directory=trialDirectory(id);if(!fs.existsSync(path.join(directory,'start.json')))continue;
    const start=json(path.join(directory,'start.json')),finish=fs.existsSync(path.join(directory,'finish.json'))?json(path.join(directory,'finish.json')):null;let validationError=false;
    try{
      if(start.id!==id||!bindsStart(start,registered)||start.initialSha256!==protocol.originalSha256||!['manual','agent','agent-qualification'].includes(start.condition)||start.participant!==protocol.participantId||start.taskId!==protocol.taskId)throw new Error('Start binding differs');
      const expected=start.condition==='manual'?path.join(directory,'workspace'):path.join(start.bundle,'workspace');
      if(start.workspace!==expected||fs.lstatSync(expected).isSymbolicLink()||hash(path.join(expected,'notes.txt'))!==start.notesSha256)throw new Error('Trial workspace differs');
      if(finish){
        if(finish.id!==id||finish.origin!=='operator-command'||finish.protocolSha256!==registered.protocolSha256||!finish.humanReviewNotes?.trim()||hash(path.join(expected,protocol.target))!==finish.sourceSha256)throw new Error('Finish binding differs');
        if(finish.outcome==='verified'){
          let last;
          if(start.condition!=='manual'){const proof=verifyPublicTask(start.bundle);if(proof.protocolSha256!==registered.protocolSha256||proof.evidence.sha256!==finish.nativeEvidence?.sha256)throw new Error('Native evidence differs');last={exit:0,report:proof.checks,sourceSha256:proof.sourceSha256};}
          else {if(!/^check-[1-9][0-9]*\.json$/.test(finish.lastCheck??''))throw new Error('Explicit check required');last=json(path.join(directory,finish.lastCheck));}
          if(last.exit!==0||last.sourceSha256!==finish.sourceSha256||last.report.sourceSha256!==finish.sourceSha256||last.report.checkerSha256!==protocol.checkerSha256||JSON.stringify(last.report.names)!==JSON.stringify(protocol.names)||last.report.checks?.length!==13||last.report.checks.some(v=>v!==true)||last.report.environment?.python!==protocol.pythonVersion||last.report.environment.pythonExeSha256!==protocol.pythonExeSha256||JSON.stringify(last.report.environment.packages)!==JSON.stringify(protocol.packages))throw new Error('Passing evidence differs');
        }
      }
    }catch{validationError=true;}
    records.push({start,finish,validationError});
  }
  return evaluateRecords(protocol,records);
}
if(process.argv[1]&&fileURLToPath(import.meta.url).toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
  try{
    const [command,...args]=process.argv.slice(2);
    if(command==='prepare'&&!args.length)prepare();else if(command==='start-manual'&&!args.length)startManual();else if(command==='start-agent'&&!args.length)startAgent();else if(command==='start-qualification'&&!args.length)startAgent(true);else if(command==='check'&&args.length===1)checkTrial(args[0]);else if(command==='stop'&&args.length===4)stopTrial(...args);
    else if(command==='evaluate'&&!args.length){const result=evaluateStored();console.log(JSON.stringify(result));process.exitCode=result.status==='blocked'?2:0;}
    else throw new Error('Use prepare | start-manual | start-agent | check ID | stop ID OUTCOME REWORK_SECONDS "NOTES" | evaluate');
  }catch(error){console.error(JSON.stringify({status:'pilot-blocked',reason:String(error.message).slice(0,400),readinessApproved:false}));process.exitCode=2;}
}
