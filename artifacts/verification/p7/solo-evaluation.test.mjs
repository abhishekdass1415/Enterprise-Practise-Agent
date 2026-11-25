// Simulated unit records only. These are never registered as pilot observations.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSoloRecords } from './solo-evaluation.mjs';
import { validateReport, checkedManual } from './solo-records.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
const protocol={schema:'p7-solo-stats-protocol-v1',cohort:'solo-development-measured',taskId:'dl-sec-empty-stats-v1',participantId:'project-owner',limitations:['Unit-test simulation only']};
function record(condition,startSecond,duration=10){return {validationError:false,start:{id:condition+'-'+startSecond,condition,origin:'operator-command',taskId:protocol.taskId,participant:protocol.participantId,startedAt:new Date(Date.UTC(2026,10,22,0,0,startSecond)).toISOString(),referenceExposure:false},
  finish:{origin:'operator-command',outcome:'verified',finishedAt:new Date(Date.UTC(2026,10,22,0,0,startSecond+duration)).toISOString(),durationSeconds:duration,humanReworkSeconds:1,humanReviewNotes:'Simulated review',interrupted:false,unassistedAndUninterrupted:true}};}
test('complete loader-validated ordered observations are ready only for human review',()=>{
  const result=evaluateSoloRecords(protocol,[record('manual',0),record('agent',20)]);
  assert.equal(result.status,'solo-records-ready-for-independent-human-review');assert.equal(result.readinessApproved,false);assert.equal(result.comparison.manualWallSeconds,10);
});
test('cohort relabel, old qualification, synthetic origin and absent proof cannot qualify',()=>{
  assert.equal(evaluateSoloRecords({...protocol,schema:'old'},[]).status,'blocked');
  for(const edit of [r=>r.start.condition='agent-qualification',r=>r.start.origin='model',r=>r.fixture=true,r=>r.start.synthetic=true,r=>r.start.taskId='old-extension-task',r=>delete r.validationError,r=>r.validationError=true]){
    const r=record('agent',20);edit(r);assert.equal(evaluateSoloRecords(protocol,[record('manual',0),r]).status,'blocked');
  }
});
test('unknown rework, inconsistent clocks, interrupted/assisted and unfinished records block',()=>{
  for(const edit of [r=>r.finish.humanReworkSeconds=null,r=>r.finish.humanReworkSeconds=-1,r=>r.finish.humanReworkSeconds=99,r=>r.finish.durationSeconds=9,r=>r.finish.interrupted=true,r=>r.start.referenceExposure=true,r=>r.finish.unassistedAndUninterrupted=false,r=>delete r.finish]){
    const r=record('manual',0);edit(r);assert.equal(evaluateSoloRecords(protocol,[r,record('agent',20)]).status,'blocked');
  }
});
test('failures are retained, first eligible completion is primary and intervals cannot overlap',()=>{
  const failed=record('manual',0);failed.finish.outcome='failed';
  const result=evaluateSoloRecords(protocol,[failed,record('manual',20,20),record('agent',50),record('agent',70,2)]);
  assert.equal(result.status,'solo-records-ready-for-independent-human-review');assert.equal(result.counts.failures,1);assert.equal(result.primary.agent,'agent-50');
  assert.equal(evaluateSoloRecords(protocol,[record('manual',0),record('agent',5)]).status,'blocked');
});
test('checker evidence must bind current source, exact case order, booleans and actual environment',()=>{
  const p={taskId:'dl-sec-empty-stats-v1',checkerSha256:'a'.repeat(64),names:['case1','case2'],pythonVersion:'3.12.0',pythonExeSha256:'b'.repeat(64),packages:{pandas:'2.3.3'}};
  const report={taskId:p.taskId,sourceSha256:'c'.repeat(64),semanticSha256:'d'.repeat(64),checkerSha256:p.checkerSha256,names:p.names,checks:[true,true],passed:true,environment:{python:p.pythonVersion,pythonExeSha256:p.pythonExeSha256,packages:p.packages}};
  assert.doesNotThrow(()=>validateReport(report,p,'c'.repeat(64),true));
  for(const edit of [r=>r.sourceSha256='e'.repeat(64),r=>r.names.reverse(),r=>r.checks[0]='true',r=>r.environment.packages.pandas='other',r=>r.blocked=true,r=>r.semanticSha256='missing']){
    const changed=structuredClone(report);edit(changed);assert.throws(()=>validateReport(changed,p,'c'.repeat(64),true));
  }
});
test('manual stop requires the latest completed passing check; pending, stale and mismatched intents block',()=>{
  const root=path.resolve('.genesis/local/p7/solo-helper-unit-'+randomUUID());fs.mkdirSync(path.join(root,'checks'),{recursive:true});
  const start={id:'unit-only',origin:'unit-test',startedAt:'2026-01-01T00:00:00.000Z'},finish={sourceSha256:'c'.repeat(64),finishedAt:'2026-01-01T00:00:10.000Z'};
  const p={taskId:'unit-only',checkerSha256:'a'.repeat(64),names:['case'],pythonVersion:'3.12.0',pythonExeSha256:'b'.repeat(64),packages:{pandas:'2.3.3'}};
  const report={taskId:p.taskId,sourceSha256:finish.sourceSha256,semanticSha256:'d'.repeat(64),checkerSha256:p.checkerSha256,names:p.names,checks:[true],passed:true,environment:{python:p.pythonVersion,pythonExeSha256:p.pythonExeSha256,packages:p.packages}};
  const write=(name,data)=>fs.writeFileSync(path.join(root,'checks',name),JSON.stringify(data),{flag:'wx'});
  write('first.intent.json',{id:'first',trial:start.id,sourceSha256:finish.sourceSha256});
  const first={id:'first',trial:start.id,sourceSha256:finish.sourceSha256,sourceStable:true,exit:0,report,observedAt:'2026-01-01T00:00:03.000Z'};write('first.result.json',first);
  assert.equal(checkedManual(root,start,p,finish),'first');
  write('second.intent.json',{id:'second',trial:start.id,sourceSha256:finish.sourceSha256});
  assert.throws(()=>checkedManual(root,start,p,finish));
  write('second.result.json',{...first,id:'second',exit:1,observedAt:'2026-01-01T00:00:05.000Z'});
  assert.throws(()=>checkedManual(root,start,p,finish));
  write('third.intent.json',{id:'third',trial:start.id,sourceSha256:'e'.repeat(64)});
  write('third.result.json',{...first,id:'third',observedAt:'2026-01-01T00:00:07.000Z'});
  assert.throws(()=>checkedManual(root,start,p,finish));
});
