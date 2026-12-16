import test from 'node:test';
import assert from 'node:assert/strict';
import {alphaFingerprint} from '../src/alpha-plan.js';
import {reviewAlphaHandoff, createProtectedHandoffReviewer, createOfflineHandoffCheck} from '../src/alpha-handoff.js';
import {generateKeyPairSync, sign, type KeyObject} from 'node:crypto';
import {checkAlphaResume,planAlphaResume} from '../src/alpha-handoff.js';

test('signed resume requires fresh approval for only the next action', () => {
  const plan = {task:'resume-fixture', revision:1, planFingerprint:'initial', repositoryFingerprint:'repo'};
  const actions = ['completed-action','remaining-action'];
  const policy = {kind:'a1-policy-v1', allowedActions:actions};
  const fingerprint = alphaFingerprint(policy);
  const scopeFingerprint = alphaFingerprint({...plan,policyFingerprint:fingerprint,actions});
  const original = reviewAlphaHandoff({plan,current:plan,actions,
    policy:{fingerprint,allowedActions:actions},approval:{kind:'execution',scopeFingerprint}});
  const inspection = {plan,scopeFingerprint,controllerStopped:true,workerStopped:true,
    actions:[{id:actions[0]!,state:'completed'},{id:actions[1]!,state:'not-started'}] as const};
  const current = {...plan,planFingerprint:alphaFingerprint({purpose:'a1-resume',priorScope:scopeFingerprint,inspection})};
  const policyKeys = generateKeyPairSync('ed25519');
  const approvalKeys = generateKeyPairSync('ed25519');
  const signed = (value: unknown, key: KeyObject) => {
    const payload = Buffer.from(JSON.stringify(value));
    return {payload,signature:sign(null,payload,key)};
  };
  const policyRecord = signed(policy,policyKeys.privateKey);
  const approve = (scope: string) => signed({kind:'a1-execution-approval-v1',scopeFingerprint:scope,expiresAt:Date.now()+60000},approvalKeys.privateKey);
  let approvalRecord = approve(scopeFingerprint);
  const check = createOfflineHandoffCheck({policy:policyKeys.publicKey,approval:approvalKeys.publicKey},
    () => ({current,policyRecord,approvalRecord,currentPolicyFingerprint:fingerprint}));
  assert.throws(() => checkAlphaResume(original,inspection,check),/approval does not match/);
  approvalRecord = approve(alphaFingerprint({...current,policyFingerprint:fingerprint,actions:[actions[1]]}));
  assert.deepEqual(checkAlphaResume(original,inspection,check).scope.actions,[actions[1]]);
  assert.throws(() => check({plan:current,actions}),/approval does not match/);
});

test('resume selects only undispatched actions after matching recovery inspection', () => {
  const plan = {task:'resume',revision:1,planFingerprint:'plan',repositoryFingerprint:'repo'};
  const actions = ['read','check'];
  const policy = {fingerprint:'policy',allowedActions:actions};
  const scopeFingerprint = alphaFingerprint({...plan,policyFingerprint:policy.fingerprint,actions});
  const original = reviewAlphaHandoff({plan,current:plan,actions,policy,approval:{kind:'execution',scopeFingerprint}});
  const inspection = {plan,scopeFingerprint,controllerStopped:true,workerStopped:true,
    actions:[{id:'read',state:'completed'},{id:'check',state:'not-started'}] as const};
  assert.deepEqual(planAlphaResume(original,inspection).remaining,['check']);
  assert.throws(() => planAlphaResume(original,{...inspection,workerStopped:false}),/not confirmed/);
  assert.throws(() => planAlphaResume(original,{...inspection,scopeFingerprint:'other'}),/does not match/);
  assert.throws(() => planAlphaResume(original,{...inspection,actions:[inspection.actions[0]]}),/Incomplete/);
  assert.throws(() => planAlphaResume(original,{...inspection,actions:[inspection.actions[0],{id:'check',state:'uncertain'}]}),/uncertain/);
  assert.throws(() => planAlphaResume(original,{...inspection,actions:[inspection.actions[1],inspection.actions[0]]}),/out of scope or order/);
});

test('protected handoff rejects changed policy bytes and approvals from the wrong signer', () => {
  const policyKeys = generateKeyPairSync('ed25519');
  const approvalKeys = generateKeyPairSync('ed25519');
  const signed = (value: unknown, key: KeyObject) => {
    const payload = Buffer.from(JSON.stringify(value));
    return {payload, signature: sign(null, payload, key)};
  };
  const plan = {task: 'demo', revision: 1, planFingerprint: 'plan', repositoryFingerprint: 'repo'};
  const actions = ['read'];
  const policy = {kind: 'a1-policy-v1', allowedActions: actions};
  let currentPolicy: string | null = alphaFingerprint(policy);
  const review = createProtectedHandoffReviewer({policy: policyKeys.publicKey, approval: approvalKeys.publicKey}, () => currentPolicy);
  const approval = {kind: 'a1-execution-approval-v1', expiresAt: Date.now() + 60000, scopeFingerprint: alphaFingerprint({...plan, policyFingerprint: alphaFingerprint(policy), actions})};
  const policyRecord = signed(policy, policyKeys.privateKey);
  const input = {plan, current: plan, actions, policyRecord, approvalRecord: signed(approval, approvalKeys.privateKey)};
  assert.equal(review(input).mode, 'offline-review');
  const changed = {...policy, allowedActions: ['read', 'diff']};
  assert.throws(() => review({...input, policyRecord: {...policyRecord, payload: Buffer.from(JSON.stringify(changed))}}), /signature/);
  assert.throws(() => review({...input, policyRecord: signed(changed, policyKeys.privateKey)}), /not current/);
  assert.throws(() => review({...input, approvalRecord: signed(approval, policyKeys.privateKey)}), /signature/);
  assert.throws(() => review({...input, approvalRecord: signed({...approval, expiresAt: 0}, approvalKeys.privateKey)}), /expired/);
  currentPolicy = alphaFingerprint(changed);
  assert.throws(() => review(input), /not current/);
  const check = createOfflineHandoffCheck(
    {policy: policyKeys.publicKey, approval: approvalKeys.publicKey},
    task => task === plan.task && currentPolicy ? {...input, currentPolicyFingerprint: currentPolicy} : null,
  );
  currentPolicy = null;
  assert.throws(() => check({plan, actions}), /snapshot unavailable/);
  currentPolicy = alphaFingerprint(policy);
  assert.equal(check({plan, actions}).mode, 'offline-review');
  currentPolicy = alphaFingerprint(changed);
  assert.throws(() => check({plan, actions}), /not current/);
  assert.throws(() => review({...input, policyRecord: signed(changed, policyKeys.privateKey)}), /does not match/);
  currentPolicy = null;
  assert.throws(() => review(input), /not current/);
});

test('offline handoff binds execution approval to current evidence and exact actions', () => {
  const plan = {task: 'task-1', revision: 2, planFingerprint: 'plan-2', repositoryFingerprint: 'repo-1'};
  const actions = ['read'];
  const policy = {fingerprint: 'policy-1', allowedActions: ['read', 'diff']};
  const approval = {kind: 'execution' as const, scopeFingerprint: alphaFingerprint({...plan, policyFingerprint: policy.fingerprint, actions})};
  const input = {plan, current: {...plan}, actions, policy, approval};
  const observed = [];
  const review = (candidate: Parameters<typeof reviewAlphaHandoff>[0]) => observed.push(reviewAlphaHandoff(candidate));
  assert.throws(() => review({...input, approval: null}), /Separate execution approval/);
  assert.throws(() => review({...input, approval: {...approval, kind: 'planning'}}), /Separate execution approval/);
  assert.throws(() => review({...input, current: {...plan, revision: 3}}), /stale/);
  assert.throws(() => review({...input, current: {...plan, repositoryFingerprint: 'changed'}}), /Repository evidence/);
  assert.throws(() => review({...input, policy: null}), /policy unavailable/);
  assert.throws(() => review({...input, policy: {...policy, fingerprint: 'policy-2'}}), /does not match/);
  assert.throws(() => review({...input, actions: ['write']}), /exceeds policy/);
  assert.throws(() => review({...input, actions: ['read', 'diff']}), /does not match/);
  assert.equal(observed.length, 0);
  assert.equal(review(input), 1);
  assert.equal(reviewAlphaHandoff(input).mode, 'offline-review');
});
