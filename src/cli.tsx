import { execFileSync } from 'node:child_process';
import { mkdirSync, realpathSync, lstatSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { render } from 'ink';
import { Sanitizer } from './evidence.js';
import { productionReadiness } from './policy.js';
import { Store } from './store.js';
import { FixtureTask } from './task.js';
import { Conversation, PublicTaskConversation } from './ui.js';
import { PilotTask } from './pilot-task.js';
import { a2PublicFixtures } from './a2-public-fixtures.js';

const args = process.argv.slice(2);
const fixedClickReview = args[0] === '--a2-click-fixture-review';
const fixedPackagingReview = args[0] === '--a2-packaging-fixture-review';
const liveClickRepair = args[0] === '--a2-click-live-repair';
const clickRestart = args[0] === '--a2-click-restart-review';
function workerProfile(flag:string) {
  const selected=flag==='--a2-click-fixture-review'?'--a2-click-review'
    :flag==='--a2-packaging-fixture-review'?'--a2-packaging-review':flag;
  return a2PublicFixtures.get(selected) ?? (selected==='--a2-dataset-review'?{
    nonce:'5a40820cf3924bf58d7009a7c99b9e99',version:'v9',
    payloadSha256:'9209de225fb93ec426d08fd539344d02565b737c6724a1415f4c8199e64b8896',
    manifestSha256:'51de8d69a8465e4d47983e37c48df3c6f90e6a818f1d7a12a18ce1c1f4515a8b',
  }:selected==='--a2-live-review'?{
    nonce:'5a40820cf3924bf58d7009a7c99b9e99',version:'v7',
    payloadSha256:'d3a4d7f3dfd16beff7c813a0a868900fbcdfaf5c68856fe5e52d5554d7960bd7',
    manifestSha256:'0dc16bdeee7f9f999993ba4bd881fd3d0160735d9fb91b464740f8226b13e32d',
  }:undefined);
}
function fixtureDirectory(value: string): string {
  const directory = resolve(value), info = lstatSync(directory);
  if (!info.isDirectory() || info.isSymbolicLink() || realpathSync(directory).toLowerCase() !== directory.toLowerCase()) throw new Error('Physical fixture directory required');
  return directory;
}
if (args[0] === '--python-beta-preview') {
  try {
    if (args.length !== 13 || ['--repository', '--state-dir', '--task', '--model-config', '--profile', '--selection']
      .some((flag, index) => args[index * 2 + 1] !== flag || !args[index * 2 + 2])) {
      throw new Error('Use --python-beta-preview --repository PATH --state-dir PATH --task ID --model-config FILE --profile FILE --selection FILE');
    }
    const {previewPythonBeta} = await import('./python-beta-preview.js');
    const {readAlphaPreviewEvents} = await import('./evidence-lifecycle.js');
    const {readEffectiveSetupPolicy} = await import('./a3-policy.js');
    const {readSetupModel} = await import('./a3-diagnostics.js');
    const {configurationFingerprint} = await import('./model.js');
    const repository = fixtureDirectory(args[2]!);
    const {events, assertCurrent} = readAlphaPreviewEvents(args[4]!, args[6]!);
    const model = readSetupModel(args[8]!);
    const {report} = previewPythonBeta({repository, events, task: args[6]!, model,
      profileFile: args[10]!, selectionFile: args[12]!, currentPolicy: () => readEffectiveSetupPolicy(repository)});
    assertCurrent();
    if (configurationFingerprint(readSetupModel(args[8]!)) !== report.manifest.model) throw new Error('Model configuration changed');
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(new Sanitizer([]).clean(error instanceof Error ? error.message : 'Python beta preview blocked'));
    process.exitCode = 1;
  }
} else if(args.length===1&&args[0]==='--run-a2-live-fixture'){
  try {
    const {runInstalledA2Fixture}=await import('./a2-live-fixture.js');
    console.log(JSON.stringify(runInstalledA2Fixture(),null,2));
  } catch(e) { console.error(String(e)); process.exitCode=1; }
} else if(args.length===4&&args[0]==='--inspect-a2-fixture'&&args[2]==='--sha256'){
  try {
    const info=lstatSync(args[1]!);
    if(!info.isFile()||info.isSymbolicLink()||info.size>16384)throw new Error('Invalid fixture evidence file');
    const bytes=readFileSync(args[1]!);
    if(createHash('sha256').update(bytes).digest('hex')!==args[3]!.toLowerCase())throw new Error('Fixture evidence hash differs');
    const evidence=JSON.parse(bytes.toString('utf8'));
    if(evidence.fixtureOnly!==true||evidence.observedLifecycle?.activeProcesses!==0||
        evidence.observedLifecycle?.primaryExit!==0||!Array.isArray(evidence.checks)||evidence.checks.length!==2||
        evidence.checks.some((item:{checks?:unknown;sourceSha256?:unknown;exit?:unknown;phase?:unknown},index:number)=>
          !item||item.phase!==['before','after'][index]||item.exit!==[1,0][index]||
          typeof item.sourceSha256!=='string'||!/^[a-f0-9]{64}$/.test(item.sourceSha256)||
          !Array.isArray(item.checks)||item.checks.length!==4||item.checks.some(value=>typeof value!=='boolean')||
          item.checks.every(Boolean)!==(index===1)))throw new Error('Invalid fixed fixture observations');
    console.log(JSON.stringify({status:'retained-a2-fixture-evidence',currentTaskVerification:'unverified',
      checks:evidence.checks.map((item:{phase:string;checks:boolean[];sourceSha256:string;exit:number})=>
        ({phase:item.phase,passed:item.checks.filter(Boolean).length,total:item.checks.length,sourceSha256:item.sourceSha256,exit:item.exit}))},null,2));
  } catch(e) { console.error(String(e)); process.exitCode=1; }
} else if (args[0] === '--inspect-documentation') {
  try {
    if (args.length!==5 || args[1]!=='--repository' || !args[2] || args[3]!=='--source' || !args[4]) {
      throw new Error('Select an approved documentation source ID and repository');
    }
    const {readEffectiveSetupPolicy}=await import('./a3-policy.js');
    const {currentSetupPolicy}=await import('./a3-diagnostics.js');
    const {inspectAlphaRepository}=await import('./alpha-intake.js');
    const {retrieveDocumentation}=await import('./documentation-retrieval.js');
    const repository=inspectAlphaRepository(args[2]);
    const policy=readEffectiveSetupPolicy(repository.root);
    const document=await retrieveDocumentation(policy.documentationSources,args[4],new AbortController().signal);
    currentSetupPolicy(repository.root,policy);
    console.log(JSON.stringify({status:'documentation-preview',...document}));
  } catch {
    console.error('Documentation preview blocked. Check the repository, approved source ID, and documentation connectivity.');
    process.exitCode=1;
  }
} else if (['--inspect-alpha', '--inspect-fixture', '--export-alpha', '--export-fixture'].includes(args[0] ?? '')) {
  try {
    const exporting=args[0]!.startsWith('--export');
    if (args[1]!=='--state-dir' || !args[2] || args[3]!=='--task' || !args[4] ||
        (exporting ? args.length!==7 || args[5]!=='--output-dir' || !args[6] : args.length!==5)) {
      throw new Error('Invalid evidence command');
    }
    const {accessLocalEvidence}=await import('./evidence-lifecycle.js');
    console.log(JSON.stringify(accessLocalEvidence({
      kind:args[0]!.endsWith('alpha')?'alpha':'fixture',directory:args[2],task:args[4],
      ...(exporting ? {destination:args[6]!} : {}),
    })));
  } catch {
    console.error('Evidence access blocked. Check operator authorization, approved physical paths, and task integrity.');
    process.exitCode=1;
  }
} else if((clickRestart
  ? args.length===9&&args[7]==='--previous-task'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(args[8]!)
  : args.length===7)&&(['--alpha-plan','--a2-live-review','--a2-dataset-review'].includes(args[0]!)||fixedClickReview||fixedPackagingReview||a2PublicFixtures.has(args[0]!))&&args[1]==='--repository'&&args[3]==='--state-dir'&&args[5]==='--model-config'){
 try{
   const profile=workerProfile(args[0]!);
   const host=profile?(await import('./a2-installed-host.js')).fixedA2InstalledHost(args[2]!,profile):undefined;
   const fixturePlan=liveClickRepair?{
     outcome:'Repair Click filename shortening using the verified failed check.',
     paths:['src/click/utils.py'],
     actions:['Request one local model replacement in the shortening branch.'],
     checks:['Shorten a Windows path to its basename.','Preserve full-path display and bytes handling.'],
     research:'The incomplete candidate failed the basename check.',
     design:'Preserve the full-path branch and decoding.',
     implementation:'Review the exact replacement before approving dispatch.',
     uncertainties:[],questions:[],
   }:args[0]==='--a2-click-failure-review'?{
     outcome:'Observe the expected failed shortening check for a deliberately incomplete Click candidate.',
     paths:['src/click/utils.py'],
     actions:['Apply the pinned normpath candidate in the shorten=True branch to an isolated copy.'],
     checks:['Expect the Windows basename check to fail.','Expect full-path display and bytes handling to pass.'],
     research:'The seeded shortening branch preserves the full path.',
     design:'Use a controlled incomplete candidate to obtain live failure feedback.',
     implementation:'Review the exact normpath candidate before dispatching the pinned checks.',
     uncertainties:[],questions:[],
   }:fixedClickReview||args[0]==='--a2-click-cancel-review'||args[0]==='--a2-click-repair-review'?{
     outcome:'Restore basename display when shorten=True for the pinned Click excerpt.',
     paths:['src/click/utils.py'],
     actions:['Replace os.fspath(filename) in the shorten=True branch with os.path.basename(os.fspath(filename)).'],
     checks:['Windows path-like input shortens to its basename.','Default display preserves the full path.','Bytes handling preserves existing behavior.'],
     research:'The seeded regression uses os.fspath(filename) in both branches.',
     design:'Restore basename extraction in the shortening branch and preserve the default branch and decoding.',
     implementation:'Review the pinned model-generated edit before approving the worker dispatch.',
     uncertainties:[],questions:[],
   }:fixedPackagingReview?{
     outcome:'Restore lowercase distribution-name normalization for the pinned Packaging excerpt.',
     paths:['src/packaging/utils.py'],
     actions:['Lowercase the name passed to the existing separator substitution.'],
     checks:['Normalize mixed case and separators.','Preserve already-normalized names.','Reject invalid names when validate=True.'],
     research:'The seeded regression removes lowercasing from canonicalize_name.',
     design:'Keep separator handling and opt-in strict name validation.',
     implementation:'Review the pinned model-generated edit before approving the worker dispatch.',
     uncertainties:[],questions:[],
   }:undefined;
   const {startAlpha}=await import('./alpha-ui.js');
   let continuation:Parameters<typeof startAlpha>[5];
   if(clickRestart){
     const {readA2CancellationEvidence}=await import('./a2-windows-observer.js');
     const evidenceSha256=readA2CancellationEvidence(a2PublicFixtures.get('--a2-click-cancel-review')!);
     continuation={task:args[8]!,mode:'restart',evidenceSha256};
   }
   if(liveClickRepair||args[0]==='--a2-click-repair-review'){
     const root='C:\\ProgramData\\EnterpriseAgentA1-Worker-5a40820cf3924bf58d7009a7c99b9e99';
     const evidenceSha256='88e537ad47a7a302835a949f728b145c9c033ebe7f058d54f7e6548fa039e266';
     const reportSha256='ee88ca2c26f3911c8db4676131dbf47d47b47941d98b519787d373a7366af1aa';
     const readPinned=(file:string,hash:string)=>{
       const info=lstatSync(file);
       if(!info.isFile()||info.isSymbolicLink()||info.nlink!==1||info.size>32768)throw new Error('Expected physical repair evidence');
       const bytes=readFileSync(file);
       if(createHash('sha256').update(bytes).digest('hex')!==hash)throw new Error('Repair evidence hash differs');
       return bytes;
     };
     const report=readPinned(join(root,'reports','contained-a2-observation-v16.json'),reportSha256);
     const task='2738393e-aa38-4d10-a082-adb57d93f746';
     if(liveClickRepair){
       const failed=JSON.parse(report.toString('utf8')).checks[1];
       const checks=['For folder/sample.txt with shorten=True, display sample.txt.',
         'With shorten=False, preserve the full path.','Preserve bytes handling.'];
       continuation={task,mode:'repair',evidenceSha256:reportSha256,liveRepair:{
         path:'src/click/utils.py',
         baselineAnchor:'if shorten:\n        filename = os.fspath(filename)',
         failedAssignment:'filename = os.path.normpath(os.fspath(filename))',
         failedReview:'73ecdaa9ee132689ae6776e6b1eba90acbcc4bd24b6e3c31562e289cbe1ef78c',
         failedSourceSha256:failed.sourceSha256,
         checks:checks.map((description,index)=>({description,passed:failed.checks[index]})),
       }};
     } else {
       readPinned(join(root,'click-live-repair-proposal-v16.json'),evidenceSha256);
       continuation={task,mode:'repair',evidenceSha256};
     }
   }
   await startAlpha(args[2]!,args[4]!,args[6]!,host,fixturePlan,continuation);
 }catch(e){console.error(String(e));process.exitCode=1;}
} else if (args.length === 3 && args[0] === '--public-task' && args[1] === '--bundle' && args[2]) {
  let task: PilotTask|undefined; let running: Promise<void>|null = null;
  try {
    if (!process.stdin.isTTY) throw new Error('Interactive task review required');
    task = new PilotTask(args[2]); const selected = task;
    const app = render(<PublicTaskConversation task={selected} start={() => {
      if (running) return Promise.reject(new Error('Task already started; inspect before recovery'));
      running = selected.approve(); return running;
    }} quit={() => app.unmount()} />, { exitOnCtrlC: false });
    await app.waitUntilExit(); if (running) await running;
  } catch { console.error('Public task unavailable or stopped. Inspect protected setup/state and evidence; no fallback, automatic provisioning or replay.'); process.exitCode=1; }
  finally { task?.close(); }
} else if (args.length === 1 && args[0] === '--version') {
  console.log('enterprise-practise-agent 0.1.0');
} else if (args[0] === '--doctor') {
  try {
    const profile=args.length===7 && args[5]==='--worker-profile'
      ? args[6]==='a3-v19'?{
        nonce:'5a40820cf3924bf58d7009a7c99b9e99',version:'v19',
        payloadSha256:'bfab4f498bbc7d52ea5c1d3616f6ebe982522fd209a52cebd1071ad695783c95',
        manifestSha256:'d9b0f84480a50cd334dfae5fa978236def893677260a69cac531726fb42fd4be',
      }:workerProfile(args[6]!) : undefined;
    if (args.length!==1 && !((args.length===5 || profile) && args[1]==='--repository' && args[3]==='--model-config')) {
      throw new Error('Invalid doctor arguments');
    }
    const {diagnoseSetup}=await import('./a3-diagnostics.js');
    const {inspectA2Worker}=await import('./a2-windows-observer.js');
    const repository=args[2]===undefined?undefined:fixtureDirectory(args[2]);
    console.log(JSON.stringify(await diagnoseSetup(repository,args[4],profile?()=>inspectA2Worker(profile):undefined)));
  } catch {
    console.log(JSON.stringify({status:'blocked',generalRepositoryExecution:'blocked',
      reason:'Setup diagnostics could not inspect the selected repository or options.',
      nextStep:'Use --doctor or --doctor --repository PATH --model-config FILE with an optional --worker-profile FLAG.'}));
    process.exitCode=1;
  }
} else if (args.length === 5 && args[0] === '--resume-fixture' && args[1] === '--state-dir' && args[2] && args[3] === '--task' && args[4]) {
  let store: Store | undefined;
  try {
    if (!process.stdin.isTTY) throw new Error('Interactive resume direction required');
    const directory = fixtureDirectory(args[2]);
    const repository = realpathSync(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    const branch = execFileSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    store = new Store(join(directory, 'fixture.sqlite'), { existingOnly: true });
    const { task, inspection } = FixtureTask.recover(store, new Sanitizer([]), join(directory, 'reports'), args[4], repository, branch, () => ({ allowFixtureChecks: true, sanitizationAvailable: true }));
    if (inspection.snapshot.phase === 'finished') throw new Error('Finished task requires a separate new task');
    const selectedStore = store, taskId = args[4];
    const app = render(<Conversation task={task} recoveryIssues={inspection.issues} resume={() => {
      const current = selectedStore.inspectRecovery(taskId, join(directory, 'reports'));
      task.humanDirection({ kind: 'resume', inspection: current.token });
    }} quit={() => app.unmount()} />, { exitOnCtrlC: false });
    await app.waitUntilExit();
  } catch { console.error('Fixture resume blocked. Explicit interactive direction, same repository/branch and current inspected state are required. No replay or rollback.'); process.exitCode = 1; }
  finally { store?.close(); }
} else if (args.length === 1 && ['--repository-demo', '--repository-negative-demo', '--repository-refresh-demo'].includes(args[0]!)) {
  try { await (await import('./repository-ui.js')).startRepositoryDemo(args[0] === '--repository-negative-demo' ? 'negative' : args[0] === '--repository-refresh-demo' ? 'refresh' : 'original'); }
  catch { console.error('P5 disposable integration unavailable. Check protected setup approval and an unused bundle. No automatic provisioning, replay or fallback.'); process.exitCode = 1; }
} else if (args.length !== 3 || args[0] !== '--fixture' || args[1] !== '--state-dir' || !args[2]) {
  console.error(productionReadiness().reason);
  console.error('Explicit harmless demo: npm.cmd start -- --fixture --state-dir <approved-empty-fixture-state-directory>');
  process.exitCode = 1;
} else if (!process.stdin.isTTY) {
  console.error('Fixture conversation requires an interactive terminal.'); process.exitCode = 1;
} else {
  let store: Store | undefined;
  try {
    const repository = realpathSync(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    const branch = execFileSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    // P1 cannot recover/reuse an existing state directory safely; P2 owns that qualification.
    const directory = resolve(args[2]); mkdirSync(directory);
    store = new Store(join(directory, 'fixture.sqlite'));
    const task = new FixtureTask(store, new Sanitizer([]), join(directory, 'reports'), repository, branch,
      () => ({ allowFixtureChecks: true, sanitizationAvailable: true }));
    const app = render(<Conversation task={task} quit={() => app.unmount()} />, { exitOnCtrlC: false });
    await app.waitUntilExit();
  } catch {
    console.error('Fixture startup/session failed. Launch inside an existing repository on a branch and check the explicit state directory. No repository was created.');
    process.exitCode = 1;
  } finally { store?.close(); }
}
