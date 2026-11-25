// Read-only proof validation. Missing/currently stale proof blocks; never launches or repairs a task.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
import {readyDevelopment,validateDevelopmentProtocol} from './development-state.mjs';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export function verifyDevelopmentNative(bundle) {
  assert.match(bundle,/^C:\\ProgramData\\EnterpriseAgentP7-[a-f0-9]{32}$/);
  const m=json(path.join(bundle,'manifest.json')),r=json(path.join(bundle,'authority/receipt.json')),approval=json(path.join(bundle,'authority/approval.json'));
  assert.equal(m.purpose,'p7-public-dataset-task');assert.equal(m.protocol?.taskId,'dl-sec-empty-stats-v1');validateDevelopmentProtocol(m.protocol);const current=readyDevelopment();assert.equal(current.registration.protocolSha256,m.protocolSha256);assert.deepEqual(current.protocol,m.protocol);assert.equal(bundle,'C:\\ProgramData\\EnterpriseAgentP7-'+m.nonce);assert.equal(r.bundle,bundle);
  assert.equal(hash(path.join(bundle,'manifest.json')),r.manifestSha256);assert.equal(hash(path.join(bundle,'authority/plan.json')),m.planSha256);assert.equal(hash(path.join(bundle,'authority/review.md')),r.reviewSha256);
  assert.equal(approval.source,'interactive-administrator');assert.equal(approval.approverSid,m.ownerSid);assert.equal(approval.nonce,m.nonce);assert.equal(approval.manifestSha256,r.manifestSha256);assert.equal(approval.planSha256,m.planSha256);
  const policy=json(path.join(bundle,'authority/policy.json'));assert.equal(policy.allow,true);assert.equal(policy.publicDataOnly,true);assert.equal(policy.nonce,m.nonce);assert.equal(hash(path.join(bundle,'authority/policy.json')),m.policySha256);
  for(const [name,value]of Object.entries(m.files))assert.equal(hash(path.join(bundle,name)),value,'Staged code differs');
  for(const [file,value]of Object.entries({...m.runtimes,...m.coordinator,...json(path.join(bundle,'dependency-inventory.json'))}))assert.equal(hash(file),value,'Approved implementation/runtime differs');
  const db=new Database(path.join(bundle,'authority/task.sqlite'),{readonly:true,fileMustExist:true});
  try{
    const events=db.prepare('SELECT * FROM events ORDER BY seq').all().map(e=>({...e,body:JSON.parse(e.body)}));
    const approvals=events.filter(e=>e.kind==='human-approval');assert.equal(approvals.length,1);assert.equal(approvals[0].body.source,'human-ui');assert.equal(approvals[0].body.revision,1);assert.equal(approvals[0].body.protectedPlanSha256,m.planSha256);assert.deepEqual(approvals[0].body.model,m.model);
    const finals=events.filter(e=>e.kind==='final');assert.equal(finals.length,1);const final=finals[0].body;assert.equal(final.outcome,'verified');assert.equal(final.cleanup,true);
    assert.equal(path.dirname(final.evidence.path).toLowerCase(),path.join(bundle,'authority/artifacts').toLowerCase());assert.equal(hash(final.evidence.path),final.evidence.sha256);
    const evidence=json(final.evidence.path);assert.equal(evidence.outcome,'verified');assert.equal(evidence.evaluationKind,'functional-security-qualification');assert.equal(evidence.productivityQualified,false);assert.equal(evidence.cleanup,true);assert.equal(evidence.protectedPlanSha256,m.planSha256);
    const actions=db.prepare('SELECT * FROM actions ORDER BY rowid').all().map(row=>({id:row.id,intent:JSON.parse(row.intent),report:JSON.parse(row.result)}));assert.equal(actions.length,evidence.sequence);assert.ok(actions.length>=5);
    let expected=m.source.sha256,edits=0;const verifications=[];
    for(const [index,row]of actions.entries()){
      const {intent,report}=row;assert.equal(intent.id,row.id);assert.equal(intent.sequence,index+1);assert.equal(intent.nonce,m.nonce);assert.equal(intent.planSha256,m.planSha256);
      assert.deepEqual(json(path.join(bundle,'requests',row.id+'.json')),{nonce:m.nonce,id:row.id,sequence:index+1,planSha256:m.planSha256,action:intent.action});
      assert.deepEqual(json(path.join(bundle,'reports',row.id+'.json')),report);assert.equal(report.drained,true);assert.equal(report.code,0);assert.equal(report.workerSid,m.workerSid);assert.equal(report.nonce,m.nonce);assert.equal(report.id,row.id);assert.equal(report.sequence,index+1);
      assert.deepEqual(report.result.action,intent.action);assert.equal(report.result.id,row.id);assert.equal(report.result.nonce,m.nonce);assert.deepEqual(report.result.boundary,{controlDenied:true,reportsDenied:true,authorityDenied:true,unrelatedWriteDenied:true,codeWriteDenied:true});
      const lifecycle=report.diagnostics.lifecycle;assert.equal(lifecycle.length,2);assert.equal(lifecycle[0].event,'started');assert.equal(lifecycle[1].event,'drained');assert.equal(lifecycle[1].activeProcesses,0);assert.equal(lifecycle[1].primaryExit,0);
      const config=json(path.join(bundle,'reports',row.id+'.policy.json'));assert.deepEqual(config.network,{egress:{default:'deny'},ingress:{default:'deny',hostLoopback:'deny'}});assert.equal(config.fallback.allowDaclMutation,false);assert.equal(config.telemetry.enabled,false);
      assert.deepEqual(config.filesystem.readwritePaths,intent.action.kind==='edit'?[path.join(bundle,'scratch'),path.join(bundle,'workspace',m.source.path)]:[path.join(bundle,'scratch')]);
      const observed=report.result.observation;
      if(intent.action.kind==='edit'){
        assert.equal(intent.action.path,m.source.path);assert.equal(intent.action.beforeSha256,expected);const call=db.prepare('SELECT intent,result FROM model_calls WHERE id=?').get(intent.modelCall);assert.ok(call?.result);
        const proposed=JSON.parse(call.result);assert.deepEqual(proposed.configuration,m.model);assert.deepEqual(proposed.action,intent.action);expected=digest(intent.action.content);assert.equal(observed.afterSha256,expected);edits++;
      }else if(intent.action.kind==='verify'){
        assert.equal(intent.action.check,'dataset-statistics-cases');assert.equal(observed.sourceSha256,expected);assert.equal(observed.checkerSha256,m.protocol.checkerSha256);assert.deepEqual(observed.names,m.protocol.names);assert.equal(observed.checks.length,10);assert.ok(observed.checks.every(v=>typeof v==='boolean'));
        assert.equal(observed.passed,observed.checks.every(Boolean));assert.equal(observed.exit,observed.passed?0:1);assert.equal(observed.environment.python,m.protocol.pythonVersion);assert.equal(observed.environment.pythonExeSha256,m.protocol.pythonExeSha256);assert.deepEqual(observed.environment.packages,m.protocol.packages);verifications.push(observed);
      }else if(intent.action.kind==='read'){assert.equal(observed.path,m.source.path);assert.equal(observed.sha256,expected);assert.equal(digest(observed.content),expected);}
      else {assert.equal(intent.action.kind,'diff');assert.equal(observed.beforeSha256,m.source.sha256);assert.equal(observed.afterSha256,expected);assert.equal(observed.exit,1);}
    }
    assert.ok(edits>0);assert.equal(actions[0].intent.action.kind,'verify');assert.deepEqual(verifications[0].checks,[true,false,false,true,true,true,true,true,true,true]);assert.deepEqual(verifications.at(-1).checks,Array(10).fill(true));assert.equal(actions.at(-1).intent.action.kind,'diff');
    for(const [name,value]of Object.entries(m.baseline))assert.equal(hash(path.join(bundle,'workspace',name)),name===m.source.path?expected:value,'Workspace preservation differs');
    for(const [name,value]of Object.entries(m.gitMetadata))assert.equal(hash(path.join(bundle,'workspace/.git',name)),value);
    assert.deepEqual(json(path.join(bundle,'reports/ready.json')).host,m.protocol.host);const stopped=json(path.join(bundle,'reports/stopped.json'));assert.equal(stopped.nonce,m.nonce);assert.equal(stopped.workerSid,m.workerSid);assert.equal(stopped.sequence,actions.length);
    const owners=new Database(path.join(bundle,'authority/ownership.sqlite'),{readonly:true,fileMustExist:true});try{assert.equal(owners.prepare('SELECT count(*) AS n FROM owners').get().n,0);assert.equal(owners.prepare('SELECT count(*) AS n FROM ownership_history').get().n,1);}finally{owners.close();}
    const absent=execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',`$s=New-Object -ComObject Schedule.Service;$s.Connect();try{$null=$s.GetFolder('\\').GetTask('EnterpriseAgentP7-${m.nonce}');'present'}catch{if($_.Exception.HResult -ne -2147024894){throw};'absent'}`],{encoding:'utf8',windowsHide:true,timeout:10000}).trim();assert.equal(absent,'absent');
    return {status:'p7-development-native-model-verified',measurement:false,productivityQualified:false,taskId:m.protocol.taskId,model:m.model,nonce:m.nonce,evidence:final.evidence,checks:verifications.at(-1),actions:actions.length,edits,sourceSha256:expected,protocolSha256:m.protocolSha256,humanReview:'pending',limitations:['One public component snapshot; no real-team or fleet readiness claim']};
  }finally{db.close();}
}
if(process.argv[1]&&import.meta.filename.toLowerCase()===path.resolve(process.argv[1]).toLowerCase()){
  try{const bundle=process.argv[2]??json('.genesis/local/p7-development-runner.json').bundle;console.log(JSON.stringify(verifyDevelopmentNative(bundle)));}
  catch(e){console.error(JSON.stringify({status:'p7-native-blocked-or-unverified',reason:String(e.message).slice(0,400),readinessApproved:false}));process.exitCode=2;}
}
