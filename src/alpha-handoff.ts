import {alphaFingerprint} from './alpha-plan.js';
import {verify, type KeyObject} from 'node:crypto';

type PlanBinding = {
  task: string;
  revision: number;
  planFingerprint: string;
  repositoryFingerprint: string;
};

type ExecutionScope = PlanBinding & {
  policyFingerprint: string;
  actions: readonly string[];
};

// Inputs are synthetic records for the offline contract. A future coordinator
// must obtain approvals and policy from protected storage.
export function reviewAlphaHandoff(input: {
  plan: PlanBinding;
  current: PlanBinding;
  policy: {fingerprint: string; allowedActions: readonly string[]} | null;
  actions: readonly string[];
  approval: {kind: 'execution' | 'planning'; scopeFingerprint: string} | null;
}) {
  const {plan, current, policy, approval, actions} = input;
  if (!plan.task || !Number.isSafeInteger(plan.revision) || plan.revision < 1 ||
      !plan.planFingerprint || !plan.repositoryFingerprint) throw new Error('Invalid plan binding');
  if (plan.task !== current.task || plan.revision !== current.revision ||
      plan.planFingerprint !== current.planFingerprint) throw new Error('Plan revision is stale');
  if (plan.repositoryFingerprint !== current.repositoryFingerprint) throw new Error('Repository evidence changed');
  if (!policy?.fingerprint) throw new Error('Current policy unavailable');
  if (!actions.length || new Set(actions).size !== actions.length ||
      actions.some(action => !action || !policy.allowedActions.includes(action))) throw new Error('Action scope exceeds policy');
  const scope: ExecutionScope = {
    task: plan.task,
    revision: plan.revision,
    planFingerprint: plan.planFingerprint,
    repositoryFingerprint: plan.repositoryFingerprint,
    policyFingerprint: policy.fingerprint,
    actions: [...actions],
  };
  const scopeFingerprint = alphaFingerprint(scope);
  if (approval?.kind !== 'execution') throw new Error('Separate execution approval required');
  if (approval.scopeFingerprint !== scopeFingerprint) throw new Error('Execution approval does not match current scope');
  return {scope, scopeFingerprint, mode: 'offline-review' as const};
}

type SignedRecord = {payload: Buffer; signature: Buffer};

type RecoveryInspection = {
  plan: PlanBinding;
  scopeFingerprint: string;
  controllerStopped: boolean;
  workerStopped: boolean;
  actions: readonly {id: string; state: 'completed' | 'not-started' | 'uncertain'}[];
};

// Call only with freshly inspected, host-owned evidence. This selects the
// remaining work. The coordinator must get separate approval before launch.
export function planAlphaResume(
  original: ReturnType<typeof reviewAlphaHandoff>,
  inspection: RecoveryInspection,
) {
  const {scope} = original;
  const current = inspection.plan;
  if (inspection.scopeFingerprint !== original.scopeFingerprint ||
      current.task !== scope.task || current.revision !== scope.revision ||
      current.planFingerprint !== scope.planFingerprint ||
      current.repositoryFingerprint !== scope.repositoryFingerprint) {
    throw new Error('Recovery inspection does not match the interrupted scope');
  }
  if (!inspection.controllerStopped || !inspection.workerStopped) throw new Error('Process stop is not confirmed');
  if (inspection.actions.length !== scope.actions.length) throw new Error('Incomplete action evidence');
  const remaining: string[] = [];
  for (const [index, action] of inspection.actions.entries()) {
    if (action.id !== scope.actions[index]) throw new Error('Action evidence is out of scope or order');
    if (action.state === 'not-started') remaining.push(action.id);
    else if (action.state !== 'completed') throw new Error('Action effects remain uncertain');
    else if (remaining.length) throw new Error('Action evidence is out of order');
  }
  return {task:scope.task, revision:scope.revision, remaining};
}

// The signed resume scope binds the inspected evidence as well as the exact
// remaining actions. The host must obtain both inputs from its authority store.
export function checkAlphaResume(
  original: ReturnType<typeof reviewAlphaHandoff>,
  inspection: RecoveryInspection,
  check: ReturnType<typeof createOfflineHandoffCheck>,
) {
  const {remaining} = planAlphaResume(original, inspection);
  if (!remaining.length) throw new Error('No remaining actions');
  const resumePlan = {
    ...inspection.plan,
    planFingerprint: alphaFingerprint({
      purpose: 'a1-resume',
      priorScope: original.scopeFingerprint,
      inspection,
    }),
  };
  return check({plan: resumePlan, actions: remaining});
}

type AuthoritySnapshot = {
  current: PlanBinding;
  currentPolicyFingerprint: string;
  policyRecord: SignedRecord;
  approvalRecord: SignedRecord;
};

// The host supplies one consistent snapshot from its authority store.
// Task input cannot supply records, verification keys or current fingerprints.
export function createOfflineHandoffCheck(
  keys: {policy: KeyObject; approval: KeyObject},
  readAuthoritySnapshot: (task: string) => AuthoritySnapshot | null,
) {
  const trustedKeys = {...keys};
  return (request: {plan: PlanBinding; actions: readonly string[]}) => {
    const plan = {...request.plan};
    const actions = [...request.actions];
    const snapshot = readAuthoritySnapshot(plan.task);
    if (!snapshot) throw new Error('Protected authority snapshot unavailable');
    const fingerprint = snapshot.currentPolicyFingerprint;
    const review = createProtectedHandoffReviewer(trustedKeys, () => fingerprint);
    return review({
      plan,
      actions,
      current: snapshot.current,
      policyRecord: snapshot.policyRecord,
      approvalRecord: snapshot.approvalRecord,
    });
  };
}

// Verification keys come from the trusted coordinator, never the task request.
export function createProtectedHandoffReviewer(
  keys: {policy: KeyObject; approval: KeyObject},
  currentPolicyFingerprint: () => string | null,
) {
  const policyKey = keys.policy;
  const approvalKey = keys.approval;
  function decode(record: SignedRecord, key: KeyObject) {
    if (key.type !== 'public' || key.asymmetricKeyType !== 'ed25519' ||
        record.payload.length > 16384 || record.signature.length !== 64 ||
        !verify(null, record.payload, key, record.signature)) throw new Error('Invalid protected record signature');
    const value: unknown = JSON.parse(record.payload.toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid protected record');
    return value as Record<string, unknown>;
  }

  return (input: Pick<Parameters<typeof reviewAlphaHandoff>[0], 'plan' | 'current' | 'actions'> & {
    policyRecord: SignedRecord;
    approvalRecord: SignedRecord;
  }) => {
    const policy = decode(input.policyRecord, policyKey);
    const approval = decode(input.approvalRecord, approvalKey);
    if (policy.kind !== 'a1-policy-v1' || !Array.isArray(policy.allowedActions) ||
        policy.allowedActions.some(action => typeof action !== 'string' || !action)) throw new Error('Invalid protected policy');
    const fingerprint = alphaFingerprint(policy);
    if (currentPolicyFingerprint() !== fingerprint) throw new Error('Signed policy is not current');
    if (approval.kind !== 'a1-execution-approval-v1' || typeof approval.scopeFingerprint !== 'string' ||
        typeof approval.expiresAt !== 'number' || !Number.isSafeInteger(approval.expiresAt)) {
      throw new Error('Invalid protected execution approval');
    }
    if (approval.expiresAt <= Date.now()) throw new Error('Execution approval expired');
    return reviewAlphaHandoff({
      plan: input.plan,
      current: input.current,
      actions: input.actions,
      policy: {fingerprint, allowedActions: policy.allowedActions},
      approval: {kind: 'execution', scopeFingerprint: approval.scopeFingerprint},
    });
  };
}
