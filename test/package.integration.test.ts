import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import Database from 'better-sqlite3';
import { Store } from '../src/store.js';
import { FixtureTask } from '../src/task.js';
import { Sanitizer } from '../src/evidence.js';

function fixtureState() {
  const root=fs.mkdtempSync(path.join(tmpdir(),'enterprise-agent-p7-evidence-')), state=path.join(root,'state');fs.mkdirSync(state);
  const file=path.join(state,'fixture.sqlite'),store=new Store(file);
  const task=new FixtureTask(store,new Sanitizer([]),path.join(state,'reports'),'C:/public-synthetic-repository','fixture',()=>({allowFixtureChecks:true,sanitizationAvailable:true}));
  task.submit('Public fixture');task.cancel();
  return {root,state,file,store,task};
}
test('readonly inspection and sanitized export preserve source records, uncertainty and no authority',()=>{
  const f=fixtureState(),token='ghp_p7SecretCanary123456789';
  const report=path.join(f.state,'reports','public-canary.json');fs.writeFileSync(report,JSON.stringify({nested:{[token]:token},terminal:'\u001b[31m'+token,approved:true}));
  const hash=(file:string)=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  f.store.evidence(f.task.snapshot().id,{path:report,sha256:hash(report)});
  f.store.intent('unresolved',f.task.snapshot().id,{kind:'fixture-check',hypothesis:token,nextStep:'Inspect'});f.store.close();
  const before=hash(f.file),sourceReportHash=hash(report),store=new Store(f.file,{readOnly:true});
  try{
    const inspection=store.inspectRecovery(f.task.snapshot().id,path.join(f.state,'reports'));assert.ok(inspection.issues.some(i=>i.includes('No invocation recorded')));
    const output=path.join(f.root,'export');const ref=store.exportFixture(f.task.snapshot().id,path.join(f.state,'reports'),output,new Sanitizer([]));
    const text=fs.readFileSync(ref.path,'utf8'),data=JSON.parse(text);assert.equal(text.includes(token),false);assert.equal(text.includes('\u001b'),false);
    assert.equal(data.schema,'fixture-evidence-export-v1');assert.match(data.authority,/no execution permission/);assert.ok(data.issues.length>0);assert.equal(data.artifacts.find((a:any)=>a.name==='public-canary.json').sourceSha256,sourceReportHash);
    assert.equal(hash(ref.path),ref.sha256);assert.equal(fs.existsSync(path.join(output,'fixture.sqlite')),false);
    assert.throws(()=>store.exportFixture(f.task.snapshot().id,path.join(f.state,'reports'),output,new Sanitizer([]))); // Never overwrite an export.
    assert.throws(()=>store.exportFixture(f.task.snapshot().id,path.join(f.state,'reports'),path.join(f.state,'export'),new Sanitizer([])));
  }finally{store.close();}
  assert.equal(hash(f.file),before);assert.equal(hash(report),sourceReportHash);
});
test('tampered/linked artifacts and linked state block export without altering source',()=>{
  const f=fixtureState(),id=f.task.snapshot().id,report=f.task.snapshot().report!;f.store.close();
  const store=new Store(f.file,{readOnly:true});
  try{
    fs.writeFileSync(report,'{"tampered":true}');const output=path.join(f.root,'tampered-export');
    assert.throws(()=>store.exportFixture(id,path.join(f.state,'reports'),output,new Sanitizer([])));assert.equal(fs.existsSync(output),false);
  }finally{store.close();}
  const linked=path.join(f.root,'linked.sqlite');fs.linkSync(f.file,linked);assert.throws(()=>new Store(linked,{readOnly:true}));
  const g=fixtureState();g.store.close();fs.linkSync(g.task.snapshot().report!,path.join(g.root,'outside.json'));
  const other=new Store(g.file,{readOnly:true});try{assert.throws(()=>other.exportFixture(g.task.snapshot().id,path.join(g.state,'reports'),path.join(g.root,'export'),new Sanitizer([])));}finally{other.close();}
});
test('inspection never migrates a future schema; fixture resume needs new revision approval',()=>{
  const f=fixtureState(),id=f.task.snapshot().id;f.store.close();
  const resumedStore=new Store(f.file,{existingOnly:true});
  try{
    const {task,inspection}=FixtureTask.recover(resumedStore,new Sanitizer([]),path.join(f.state,'reports'),id,'C:/public-synthetic-repository','fixture',()=>({allowFixtureChecks:true,sanitizationAvailable:true}));
    assert.equal(task.snapshot().phase,'paused');assert.equal(task.snapshot().approvals.length,0);
    task.humanDirection({kind:'resume',inspection:inspection.token});assert.equal(task.snapshot().phase,'awaiting_approval');assert.equal(task.snapshot().plan!.revision,2);assert.equal(task.snapshot().approvals.length,0);
  }finally{resumedStore.close();}
  const db=new Database(f.file);db.pragma('user_version=99');db.close();const before=fs.readFileSync(f.file);
  assert.throws(()=>new Store(f.file,{readOnly:true}),/schema/);assert.deepEqual(fs.readFileSync(f.file),before);
});

test('offline package installs, diagnoses, blocks native demos and uninstalls only app files', () => {
  const root=path.resolve('.genesis/local/p7','install-test-'+randomUUID());fs.mkdirSync(root,{recursive:true});
  const install=path.join(root,'app'),state=path.join(root,'preserved-state');fs.mkdirSync(install);fs.mkdirSync(state);
  const evidence=path.join(state,'evidence.json');fs.writeFileSync(evidence,'{"publicFixture":"retain"}\n',{flag:'wx'});
  const hash=(p:string):string=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');const before=hash(evidence);
  const receipt=JSON.parse(fs.readFileSync('.genesis/local/p7-package.json','utf8'));assert.equal(hash(receipt.archive),receipt.sha256);
  assert.ok(receipt.entries.includes('tools/package/launch.mjs'));assert.ok(receipt.entries.some((p:string)=>p.startsWith('node_modules/better-sqlite3/')));
  assert.ok(!receipt.entries.some((p:string)=>p.startsWith('artifacts/')||p.includes('.genesis/')));
  fs.writeFileSync(path.join(install,'package.json'),'{"name":"p7-disposable-install","private":true}');
  for(const name of ['user.npmrc','global.npmrc'])fs.writeFileSync(path.join(root,name),'');
  const env={...process.env,npm_config_userconfig:path.join(root,'user.npmrc'),npm_config_globalconfig:path.join(root,'global.npmrc'),npm_config_cache:path.join(root,'cache'),npm_config_offline:'true',npm_config_ignore_scripts:'true',npm_config_audit:'false',npm_config_fund:'false'};
  const npm=process.env['npm_execpath'];assert.ok(npm&&path.isAbsolute(npm));
  const run=(args:string[])=>spawnSync(process.execPath,args,{cwd:install,env,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:262144});
  const installed=run([npm,'install','--prefix',install,receipt.archive,'--offline','--ignore-scripts','--no-audit','--no-fund']);assert.equal(installed.status,0,installed.stderr);
  const launcher=path.join(install,'node_modules/enterprise-practise-agent/tools/package/launch.mjs');
  const version=run([launcher,'--version']);assert.equal(version.status,0,version.stderr);assert.match(version.stdout,/enterprise-practise-agent 0\.1\.0/);
  const doctor=run([launcher,'--doctor']);assert.equal(doctor.status,0,doctor.stderr);
  const diagnostics=JSON.parse(doctor.stdout);
  assert.equal(diagnostics.generalRepositoryExecution,'blocked');
  assert.ok(['blocked','incomplete'].includes(diagnostics.status));
  assert.equal(typeof diagnostics.policy.reason,'string');
  assert.equal(typeof diagnostics.policy.nextStep,'string');
  const invalidDoctor=run([launcher,'--doctor','--worker-profile','A3-SYNTHETIC-SECRET-CANARY']);
  assert.equal(invalidDoctor.status,1);
  assert.equal(JSON.parse(invalidDoctor.stdout).status,'blocked');
  assert.doesNotMatch(invalidDoctor.stdout,/A3-SYNTHETIC-SECRET-CANARY/);
  const docsRepository=path.join(root,'docs-preview-repository');
  assert.equal(spawnSync('git',['init','--quiet',docsRepository],{windowsHide:true,encoding:'utf8'}).status,0);
  const deniedDocs=run([launcher,'--inspect-documentation','--repository',docsRepository,'--source','https://example.org/reference']);
  assert.equal(deniedDocs.status,1);
  assert.equal(deniedDocs.stdout,'');
  assert.match(deniedDocs.stderr,/Documentation preview blocked/);
  const a2Evidence=path.join(state,'a2-fixture.json');
  fs.writeFileSync(a2Evidence,JSON.stringify({
    fixtureOnly:true,
    observedLifecycle:{activeProcesses:0,primaryExit:0},
    checks:[
      {phase:'before',sourceSha256:'a'.repeat(64),checks:[false,false,false,true],exit:1},
      {phase:'after',sourceSha256:'b'.repeat(64),checks:[true,true,true,true],exit:0},
    ],
  }),{flag:'wx'});
  const a2Hash=hash(a2Evidence);
  const a2Args=[launcher,'--inspect-a2-fixture',a2Evidence,'--sha256',a2Hash];
  const a2=run(a2Args);
  assert.equal(a2.status,0,a2.stderr);
  const summary=JSON.parse(a2.stdout);
  assert.equal(summary.currentTaskVerification,'unverified');
  assert.deepEqual(summary.checks.map((check:{passed:number})=>check.passed),[1,4]);
  const tampered=path.join(state,'a2-tampered.json');
  fs.writeFileSync(tampered,fs.readFileSync(a2Evidence,'utf8')+'\n',{flag:'wx'});
  const denied=run([launcher,'--inspect-a2-fixture',tampered,'--sha256',a2Hash]);
  assert.equal(denied.status,1);
  assert.match(denied.stderr,/hash differs/);
  assert.equal(hash(a2Evidence),a2Hash);
  const normal=run([launcher]);assert.equal(normal.status,1);assert.match(normal.stderr,/General repository execution is not enabled/);
  const native=run([launcher,'--repository-demo']);assert.equal(native.status,1);assert.match(native.stderr,/development-only/);
  const fixtureDir=path.join(state,'fixture');fs.mkdirSync(fixtureDir);
  const fixtureDb=path.join(fixtureDir,'fixture.sqlite'),fixtureStore=new Store(fixtureDb);
  const fixtureTask=new FixtureTask(fixtureStore,new Sanitizer([]),path.join(fixtureDir,'reports'),'C:/public-synthetic-repository','fixture',()=>({allowFixtureChecks:true,sanitizationAvailable:true}));
  fixtureTask.submit('Installed package public fixture');fixtureTask.cancel();fixtureStore.close();const fixtureHash=hash(fixtureDb);
  const inspection=run([launcher,'--inspect-fixture','--state-dir',fixtureDir,'--task',fixtureTask.snapshot().id]);
  assert.equal(inspection.status,1);assert.match(inspection.stderr,/Evidence access blocked/);assert.equal(inspection.stdout,'');
  const output=path.join(state,'export'),exported=run([launcher,'--export-fixture','--state-dir',fixtureDir,'--task',fixtureTask.snapshot().id,'--output-dir',output]);
  assert.equal(exported.status,1);assert.match(exported.stderr,/Evidence access blocked/);assert.equal(fs.existsSync(output),false);
  const implicitResume=run([launcher,'--resume-fixture','--state-dir',fixtureDir,'--task',fixtureTask.snapshot().id]);assert.equal(implicitResume.status,1);assert.match(implicitResume.stderr,/Explicit interactive direction/);assert.equal(hash(fixtureDb),fixtureHash);
  const prefix=fs.realpathSync(install),safeRoot=fs.realpathSync(root);assert.ok(prefix.startsWith(safeRoot+path.sep));assert.equal(fs.lstatSync(install).isSymbolicLink(),false);
  fs.writeFileSync(path.join(root,'uninstall-intent.json'),JSON.stringify({prefix,evidence,operation:'remove only disposable installed app; preserve sibling state'}));
  const removed=run([npm,'uninstall','--prefix',prefix,'enterprise-practise-agent','--offline','--ignore-scripts','--no-audit','--no-fund']);assert.equal(removed.status,0,removed.stderr);
  assert.equal(fs.existsSync(launcher),false);assert.equal(hash(evidence),before);assert.equal(hash(fixtureDb),fixtureHash);
  fs.writeFileSync('.genesis/local/p7-package-verification.json',JSON.stringify({status:'offline-app-package-lifecycle-verified',observedAt:new Date().toISOString(),root,archive:receipt.archive,archiveSha256:receipt.sha256,statePreserved:true,limitations:['Development install/version/doctor/default-denial/app-only-uninstall only','Interactive cancel/resume/export and enterprise pilot qualification pending']},null,2));
});
