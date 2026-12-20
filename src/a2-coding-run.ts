import {applyIsolatedA2Edit, attachIsolatedA2Verification} from './a2-isolated-edit.js';
import type {A2VerificationBinding} from './a2-verification.js';
import type {KeyObject} from 'node:crypto';
import {alphaFingerprint} from './alpha-plan.js';
import {parseRepositoryProposal} from './repository.js';
import {SetupBlocked} from './a3-policy.js';

type EditRequest = Parameters<typeof applyIsolatedA2Edit>[0];
type WorkerEvidence = {payload: Buffer; signature: Buffer};

export function reviewA2Execution(request: EditRequest & {expectedCheck: NonNullable<EditRequest['expectedCheck']>}) {
  const edit = parseRepositoryProposal(request.edit);
  if (edit.kind !== 'edit') throw new Error('Expected a single file edit');
  const target = request.proposal.baseline.files.find(file => file.path === edit.path);
  if (!target || target.sha256 !== edit.beforeSha256) throw new Error('Edit is outside the reviewed proposal');
  const review = {proposalFingerprint:request.proposal.proposalFingerprint,edit,check:{...request.expectedCheck}};
  return {...review,fingerprint:alphaFingerprint(review)};
}

/** The host supplies the worker transport and its trusted evidence key. */
export async function runA2CodingCheck(
  request: EditRequest & {expectedCheck: NonNullable<EditRequest['expectedCheck']>},
  worker: {
    verify: (binding: A2VerificationBinding, isolatedRoot: string, signal: AbortSignal) => Promise<WorkerEvidence>;
    evidenceKey: KeyObject;
  },
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const edit = applyIsolatedA2Edit(request);
  const binding: A2VerificationBinding = {
    task: edit.task,
    revision: edit.revision,
    proposalFingerprint: edit.proposalFingerprint,
    executionScopeFingerprint: edit.executionScopeFingerprint,
    sourceSha256: edit.afterSha256,
    ...edit.expectedCheck!,
  };
  try {
    signal.throwIfAborted();
    const evidence = await worker.verify(binding, edit.root, signal);
    signal.throwIfAborted();
    return attachIsolatedA2Verification(edit, binding, evidence, worker.evidenceKey);
  } catch(error) {
    // Preserve the isolated diff for review if the worker result is unavailable.
    return error instanceof SetupBlocked ? {...edit,setupBlocker:error.finding} : edit;
  }
}
