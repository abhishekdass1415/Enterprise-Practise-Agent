import test from 'node:test';
import assert from 'node:assert/strict';
import {buildA2Proposal} from '../src/a2-proposal.js';
import {AlphaStore} from '../src/alpha-store.js';

test('A2 records the reviewed file baseline and rejects stale or expanded proposals', () => {
  const store = new AlphaStore(':memory:');
  try {
    const plan = {outcome:'Fix addition',paths:['add.py'],actions:['Edit add.py'],checks:['Run addition tests'],
      uncertainties:[],questions:[],research:'add.py',design:'Small fix',implementation:'Change arithmetic'};
    const files = [{path:'add.py',sha256:'a'.repeat(64)}];
    const binding = {repository:'repo-baseline',context:files};
    const fingerprint = store.plan('task',1,plan,binding);
    const input = {task:'task',revision:1,plan,files,repository:binding.repository,
      approvedFingerprint:fingerprint,currentFingerprint:fingerprint};
    assert.throws(() => buildA2Proposal({...input,currentFingerprint:'changed'}), /changed/);
    assert.throws(() => buildA2Proposal({...input,plan:{...plan,paths:['other.py']}}), /outside reviewed context/);
    assert.throws(() => buildA2Proposal({...input,plan:{...plan,paths:['../outside.py']}}));
    const proposal = buildA2Proposal(input);
    assert.deepEqual(proposal.baseline.files,files);
    assert.equal(proposal.executionGranted,false);
    store.approve('task',1,fingerprint,fingerprint,proposal);
    const decision = store.inspect('task').events.at(-1);
    assert.equal(decision?.kind,'human-approval');
    assert.deepEqual(decision?.body.executionProposal,proposal);
    const intent={revision:1,proposalFingerprint:proposal.proposalFingerprint,reviewFingerprint:'b'.repeat(64)};
    const result={...intent,verification:'unverified' as const,diff:'review diff'};
    assert.throws(()=>store.saveCodingResult('task',result),/reviewed proposal/);
    store.beginCodingExecution('task',intent);
    assert.equal(store.inspect('task').events.at(-1)?.kind,'a2-execution-intent');
    assert.throws(()=>store.beginCodingExecution('task',intent),/Fresh approval/);
    assert.throws(()=>store.saveCodingResult('task',{...result,revision:2}),/reviewed proposal/);
    assert.throws(()=>store.saveCodingResult('task',{...result,reviewFingerprint:'c'.repeat(64)}),/reviewed proposal/);
    store.saveCodingResult('task',result);
    assert.deepEqual(store.inspect('task').events.at(-1)?.body,result);
    assert.throws(()=>store.saveCodingResult('task',result),/reviewed proposal/);
  } finally {
    store.close();
  }
});

test('A2 dispatch binds the recorded model repair to the exact fresh review', () => {
  const store = new AlphaStore(':memory:');
  try {
    const task = 'repair';
    const plan = {outcome:'Repair an observed failure',paths:['add.py'],actions:['Edit add.py'],checks:['Run addition tests'],
      uncertainties:[],questions:[],research:'add.py',design:'Small fix',implementation:'Change arithmetic'};
    const files = [{path:'add.py',sha256:'a'.repeat(64)}];
    const repository = 'repo-baseline';
    const fingerprint = store.plan(task,1,plan,{repository,context:files});
    const proposal = buildA2Proposal({task,revision:1,plan,files,repository,
      approvedFingerprint:fingerprint,currentFingerprint:fingerprint});
    const intent = {revision:1,proposalFingerprint:proposal.proposalFingerprint,reviewFingerprint:'b'.repeat(64)};
    const repair = {proposalFingerprint:intent.proposalFingerprint,reviewFingerprint:intent.reviewFingerprint,
      edit:{kind:'edit' as const,path:'add.py',beforeSha256:'c'.repeat(64),content:'def add(a, b): return a + b\n'},
      modelFingerprint:'d'.repeat(64)};
    assert.throws(()=>store.saveRepairProposal(task,repair),/approved repair plan/);
    store.approve(task,1,fingerprint,fingerprint,proposal);
    store.saveRepairProposal(task,repair);
    assert.throws(()=>store.saveRepairProposal(task,repair),/approved repair plan/);
    assert.throws(()=>store.beginCodingExecution(task,{...intent,reviewFingerprint:'e'.repeat(64)}),/recorded repair review/);
    assert.deepEqual(store.inspect(task).events.at(-1)?.body,repair);
    store.beginCodingExecution(task,intent);
    assert.throws(()=>store.beginCodingExecution(task,intent),/Fresh approval/);
  } finally {
    store.close();
  }
});
