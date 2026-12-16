import {alphaFingerprint, type AlphaPlan} from './alpha-plan.js';
import {repositoryPath} from './repository.js';

type ContextFile = {path: string; sha256: string};

export function buildA2Proposal(input: {
  task: string;
  revision: number;
  approvedFingerprint: string;
  currentFingerprint: string;
  repository: string;
  files: readonly ContextFile[];
  plan: AlphaPlan;
}) {
  if (!input.approvedFingerprint || input.approvedFingerprint !== input.currentFingerprint) {
    throw new Error('Plan or repository context changed; request new review');
  }
  if (input.plan.questions.length) throw new Error('Resolve blocking questions first');
  const files = input.plan.paths.map(raw => {
    const path = repositoryPath(raw);
    const file = input.files.find(entry => entry.path === path);
    if (!file || !/^[a-f0-9]{64}$/.test(file.sha256)) throw new Error('Plan target is outside reviewed context: ' + path);
    return {path, sha256:file.sha256};
  });
  if (!files.length || new Set(files.map(file => file.path.toLowerCase())).size !== files.length) {
    throw new Error('Select distinct reviewed file targets');
  }
  const baseline = {repository:input.repository, files};
  const proposal = {
    task:input.task,
    revision:input.revision,
    planningFingerprint:input.approvedFingerprint,
    baseline,
    baselineFingerprint:alphaFingerprint(baseline),
    proposedChecks:[...input.plan.checks],
    executionGranted:false as const,
  };
  return {...proposal, proposalFingerprint:alphaFingerprint(proposal)};
}
