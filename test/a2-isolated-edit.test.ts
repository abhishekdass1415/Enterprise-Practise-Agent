import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, generateKeyPairSync, sign} from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectAlphaRepository} from '../src/alpha-intake.js';
import {alphaFingerprint} from '../src/alpha-plan.js';
import {buildA2Proposal} from '../src/a2-proposal.js';
import {createOfflineHandoffCheck} from '../src/alpha-handoff.js';
import {applyIsolatedA2Edit,attachIsolatedA2Verification} from '../src/a2-isolated-edit.js';
import {reviewA2Execution,runA2CodingCheck} from '../src/a2-coding-run.js';

test('signed edit changes only an isolated copy and produces a review diff', async () => {
  const root = mkdtempSync(join(tmpdir(),'a2-edit-test-'));
  const repository = join(root,'repo');
  const scratch = join(root,'scratch');
  mkdirSync(repository);
  mkdirSync(scratch);
  const source = 'def add(a, b):\n    return a - b\n';
  const file = join(repository,'add.py');
  writeFileSync(file,source);
  execFileSync('git',['init','--quiet'],{cwd:repository});
  execFileSync('git',['add','add.py'],{cwd:repository});
  const index = readFileSync(join(repository,'.git','index'));
  const sha256 = createHash('sha256').update(source).digest('hex');
  const plan = {outcome:'Fix addition',paths:['add.py'],actions:['Edit'],checks:['Verify sum'],
    uncertainties:[],questions:[],research:'add.py',design:'Single edit',implementation:'Change operator'};
  const proposal = buildA2Proposal({task:'demo',revision:1,approvedFingerprint:'review',currentFingerprint:'review',
    repository:inspectAlphaRepository(repository).fingerprint,files:[{path:'add.py',sha256}],plan});
  const edit = {kind:'edit',path:'add.py',beforeSha256:sha256,content:source.replace('a - b','a + b')};
  const current = {task:'demo',revision:1,planFingerprint:proposal.proposalFingerprint,repositoryFingerprint:proposal.baselineFingerprint};
  const expectedCheck = {actionId:'fixed-check',checkId:'addition',workerSid:'fixture'};
  const actions = [alphaFingerprint(edit),alphaFingerprint({kind:'a2-check',editFingerprint:alphaFingerprint(edit),...expectedCheck})];
  const policy = {kind:'a1-policy-v1',allowedActions:actions};
  const currentPolicyFingerprint = alphaFingerprint(policy);
  const policyKeys = generateKeyPairSync('ed25519');
  const approvalKeys = generateKeyPairSync('ed25519');
  const policyPayload = Buffer.from(JSON.stringify(policy));
  const approvalPayload = Buffer.from(JSON.stringify({kind:'a1-execution-approval-v1',expiresAt:Date.now()+60000,
    scopeFingerprint:alphaFingerprint({...current,policyFingerprint:currentPolicyFingerprint,actions})}));
  let approvalSignature = sign(null,approvalPayload,policyKeys.privateKey);
  const checkApproval = createOfflineHandoffCheck({policy:policyKeys.publicKey,approval:approvalKeys.publicKey}, () => ({
    current,currentPolicyFingerprint,
    policyRecord:{payload:policyPayload,signature:sign(null,policyPayload,policyKeys.privateKey)},
    approvalRecord:{payload:approvalPayload,signature:approvalSignature},
  }));
  const input = {repository,scratch,proposal,edit,checkApproval,expectedCheck};
  const reviewed = reviewA2Execution(input);
  assert.deepEqual(reviewed.edit,edit);
  assert.notEqual(reviewA2Execution({...input,expectedCheck:{...expectedCheck,checkId:'changed'}}).fingerprint,reviewed.fingerprint);
  assert.throws(()=>applyIsolatedA2Edit(input),/signature/);
  assert.deepEqual(readdirSync(scratch),[]);
  approvalSignature = sign(null,approvalPayload,approvalKeys.privateKey);
  assert.throws(()=>applyIsolatedA2Edit({...input,edit:{...edit,content:'different'}}),/scope exceeds policy/);
  const result = applyIsolatedA2Edit(input);
  assert.match(result.diff,/\+    return a \+ b/);
  assert.equal(result.verification,'unverified');
  const verifier = generateKeyPairSync('ed25519');
  const binding = {task:result.task,revision:result.revision,proposalFingerprint:result.proposalFingerprint,
    sourceSha256:result.afterSha256,executionScopeFingerprint:result.executionScopeFingerprint,...expectedCheck};
  const payload = Buffer.from(JSON.stringify({kind:'a2-worker-observation-v1',bindingFingerprint:alphaFingerprint(binding),
    activeProcesses:0,drained:true,timedOut:false,cancelled:false,coordinatorExited:false,exit:0}));
  const evidence = {payload,signature:sign(null,payload,verifier.privateKey)};
  assert.equal(attachIsolatedA2Verification(result,binding,evidence,verifier.publicKey).verification,'verified');
  assert.equal(attachIsolatedA2Verification(result,{...binding,revision:2},evidence,verifier.publicKey).verification,'unverified');
  assert.equal(attachIsolatedA2Verification(result,{...binding,actionId:'stale-check'},evidence,verifier.publicKey).verification,'unverified');
  const wrongCheck = {...binding,checkId:'other-check'};
  const wrongPayload = Buffer.from(JSON.stringify({...JSON.parse(payload.toString()),bindingFingerprint:alphaFingerprint(wrongCheck)}));
  assert.equal(attachIsolatedA2Verification(result,wrongCheck,{payload:wrongPayload,signature:sign(null,wrongPayload,verifier.privateKey)},verifier.publicKey).verification,'unverified');
  const combined = await runA2CodingCheck(input,{
    evidenceKey:verifier.publicKey,
    verify:async (observed, root) => {
      assert.deepEqual(observed,binding);
      assert.equal(readFileSync(join(root,'after','add.py'),'utf8'),edit.content);
      const workerPayload = Buffer.from(JSON.stringify({...JSON.parse(payload.toString()),bindingFingerprint:alphaFingerprint(observed)}));
      return {payload:workerPayload,signature:sign(null,workerPayload,verifier.privateKey)};
    },
  },new AbortController().signal);
  assert.equal(combined.verification,'verified');
  assert.equal(combined.diff,result.diff);
  const cancelled = new AbortController();
  const interrupted = await runA2CodingCheck(input,{
    evidenceKey:verifier.publicKey,
    verify:async () => { cancelled.abort(); return evidence; },
  },cancelled.signal);
  assert.equal(interrupted.verification,'unverified');
  assert.match(interrupted.diff,/return a \+ b/);
  assert.equal(readFileSync(file,'utf8'),source);
  assert.deepEqual(readFileSync(join(repository,'.git','index')),index);

  const python = process.env.EPA_A2_FIXTURE_PYTHON;
  if (python) {
    const digest = (bytes:Buffer) => createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest(readFileSync(python)), '42ac541168e97dedb9aabd8be335539fc41c682e414b9e8d137b164fb68683b0');
    const results = (['before','after'] as const).map(phase => {
      const fixtureFile = join(result.root,phase,'add.py');
      const expectedText = phase === 'before' ? source : edit.content;
      const expectedHash = phase === 'before' ? result.beforeSha256 : result.afterSha256;
      const bytes = readFileSync(fixtureFile);
      assert.deepEqual(bytes,Buffer.from(expectedText));
      assert.equal(digest(bytes),expectedHash);
      // Pass only the fixture bytes already checked above, never load repository code.
      const check = spawnSync(python,['-I','-S','-B','-c',
        'import sys; env={}; exec(sys.stdin.read(),env); add=env["add"]; sys.exit(0 if (add(3,4),add(-2,-3),add(0,5),add(0,0)) == (7,-5,5,0) else 1)'],
      {input:bytes,encoding:'utf8',timeout:10000,windowsHide:true});
      assert.ifError(check.error);
      assert.equal(check.signal,null);
      assert.equal(check.stderr,'');
      assert.equal(digest(readFileSync(fixtureFile)),expectedHash);
      return {phase,sourceSha256:expectedHash,exit:check.status};
    });
    assert.deepEqual(results.map(result=>result.exit),[1,0]);
    assert.equal(readFileSync(file,'utf8'),source);
    assert.deepEqual(readFileSync(join(repository,'.git','index')),index);
    console.log(JSON.stringify({fixture:'A2 synthetic Python addition',results}));
  }
});
