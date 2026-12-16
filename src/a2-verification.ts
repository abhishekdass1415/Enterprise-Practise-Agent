import {createHash, sign, verify, type KeyObject} from 'node:crypto';
import {alphaFingerprint} from './alpha-plan.js';

export type A2VerificationBinding = {
  task: string;
  revision: number;
  proposalFingerprint: string;
  executionScopeFingerprint: string;
  actionId: string;
  checkId: string;
  workerSid: string;
  sourceSha256: string;
};

type WorkerObservation = {
  binding: A2VerificationBinding;
  checker: {sourceSha256: string; exit: number};
  lifecycle: {
    activeProcesses: number;
    primaryExit: number;
    timedOut: boolean;
    cancelled: boolean;
    coordinatorExited: boolean;
  };
};

/** Called by the owner coordinator after it observes the worker and job host. */
export function signA2WorkerObservation(
  expected: A2VerificationBinding,
  observed: WorkerObservation,
  signer: KeyObject,
  requestId?: string,
) {
  if (signer.type !== 'private' || signer.asymmetricKeyType !== 'ed25519') {
    throw new Error('Expected the coordinator evidence signing key');
  }
  if (alphaFingerprint(observed.binding) !== alphaFingerprint(expected) ||
      observed.checker.sourceSha256 !== expected.sourceSha256) {
    throw new Error('Worker result does not match the dispatched check');
  }
  const {activeProcesses, primaryExit, timedOut, cancelled, coordinatorExited} = observed.lifecycle;
  const exit = observed.checker.exit;
  if (activeProcesses !== 0 || timedOut !== false || cancelled !== false ||
      coordinatorExited !== false || primaryExit !== exit || (exit !== 0 && exit !== 1)) {
    throw new Error('Worker result has no matching clean drain');
  }
  const payload = Buffer.from(JSON.stringify({
    kind:'a2-worker-observation-v1',
    bindingFingerprint:alphaFingerprint(expected),
    ...(requestId === undefined ? {} : {requestId}),
    drained:true,
    activeProcesses,
    timedOut,
    cancelled,
    coordinatorExited,
    exit,
  }));
  return {payload, signature:sign(null, payload, signer)};
}

/** Only the trusted coordinator supplies the key and reads the current source. */
export function assessA2Verification(
  binding: A2VerificationBinding,
  source: Buffer,
  evidence: {payload: Buffer; signature: Buffer},
  verifier: KeyObject,
): 'verified' | 'failed' | 'unverified' {
  if (verifier.type !== 'public' || verifier.asymmetricKeyType !== 'ed25519' ||
      evidence.payload.length > 16384 || evidence.signature.length !== 64 ||
      !verify(null, evidence.payload, verifier, evidence.signature)) return 'unverified';
  if (createHash('sha256').update(source).digest('hex') !== binding.sourceSha256) return 'unverified';
  try {
    const result = JSON.parse(evidence.payload.toString('utf8'));
    if (result.kind !== 'a2-worker-observation-v1' ||
        result.bindingFingerprint !== alphaFingerprint(binding) ||
        result.activeProcesses !== 0 || result.drained !== true ||
        result.timedOut !== false || result.cancelled !== false ||
        result.coordinatorExited !== false) return 'unverified';
    if (result.exit === 0) return 'verified';
    if (result.exit === 1) return 'failed';
  } catch {
    return 'unverified';
  }
  return 'unverified';
}
