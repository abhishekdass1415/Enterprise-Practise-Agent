import {createHash, type KeyObject} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {dirname, isAbsolute, join, relative, sep} from 'node:path';
import {alphaFingerprint} from './alpha-plan.js';
import {inspectAlphaRepository, readAlphaContext} from './alpha-intake.js';
import {parseRepositoryProposal} from './repository.js';
import type {buildA2Proposal} from './a2-proposal.js';
import type {createOfflineHandoffCheck} from './alpha-handoff.js';
import {assessA2Verification, type A2VerificationBinding} from './a2-verification.js';

type Proposal = ReturnType<typeof buildA2Proposal>;
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

export function applyIsolatedA2Edit(input: {
  repository: string;
  scratch: string;
  proposal: Proposal;
  edit: unknown;
  expectedCheck?: {actionId: string; checkId: string; workerSid: string};
  checkApproval: ReturnType<typeof createOfflineHandoffCheck>;
}) {
  const {proposalFingerprint, ...body} = input.proposal;
  if (alphaFingerprint(body) !== proposalFingerprint || alphaFingerprint(body.baseline) !== body.baselineFingerprint) {
    throw new Error('Proposal evidence changed');
  }
  const edit = parseRepositoryProposal(input.edit);
  if (edit.kind !== 'edit' || !edit.path.endsWith('.py')) throw new Error('Existing Python file edit required');
  const targets = body.baseline.files.map(file => file.path);
  const repository = inspectAlphaRepository(input.repository);
  if (repository.fingerprint !== body.baseline.repository) throw new Error('Repository baseline changed');
  const current = readAlphaContext(repository, targets);
  for (const [index, file] of current.entries()) {
    if (file.sha256 !== body.baseline.files[index]?.sha256) throw new Error('Reviewed source changed');
  }
  const target = current.find(file => file.path === edit.path);
  if (!target || target.sha256 !== edit.beforeSha256) throw new Error('Edit target or precondition is outside the reviewed scope');

  const scratch = realpathSync(input.scratch);
  const location = relative(repository.root, scratch);
  if (!isAbsolute(location) && location !== '..' && !location.startsWith('..' + sep)) {
    throw new Error('Scratch directory must be outside the repository');
  }
  if (lstatSync(input.scratch).isSymbolicLink()) throw new Error('Linked scratch directory');
  const expectedCheck = input.expectedCheck && {...input.expectedCheck};
  const editFingerprint = alphaFingerprint(edit);
  const actions = expectedCheck
    ? [editFingerprint, alphaFingerprint({kind:'a2-check',editFingerprint,...expectedCheck})]
    : [editFingerprint];
  const approval = input.checkApproval({
    plan:{task:body.task,revision:body.revision,planFingerprint:proposalFingerprint,repositoryFingerprint:body.baselineFingerprint},
    actions,
  });

  const baselineBytes = readFileSync(join(repository.root,edit.path));
  if (hash(baselineBytes) !== target.sha256) throw new Error('Reviewed source changed before copy');
  const root = mkdtempSync(join(scratch,'a2-edit-'));
  const before = join(root,'before',edit.path);
  const after = join(root,'after',edit.path);
  mkdirSync(dirname(before),{recursive:true});
  mkdirSync(dirname(after),{recursive:true});
  const changed = Buffer.from(edit.content,'utf8');
  writeFileSync(before,baselineBytes,{flag:'wx'});
  writeFileSync(after,changed,{flag:'wx'});
  const diff = spawnSync('git',['--no-pager','diff','--no-index','--no-ext-diff','--no-textconv','--color=never','--',
    join('before',edit.path),join('after',edit.path)],{cwd:root,encoding:'utf8',timeout:10000,maxBuffer:262144,windowsHide:true});
  if (diff.error || (diff.status !== 0 && diff.status !== 1)) throw new Error('Could not produce review diff');
  return {root,path:edit.path,beforeSha256:target.sha256,afterSha256:hash(changed),diff:diff.stdout,
    task:body.task,revision:body.revision,proposalFingerprint,expectedCheck,
    executionScopeFingerprint:approval.scopeFingerprint,verification:'unverified' as const};
}

export function attachIsolatedA2Verification(
  edit: ReturnType<typeof applyIsolatedA2Edit>,
  binding: A2VerificationBinding,
  evidence: {payload: Buffer; signature: Buffer},
  verifier: KeyObject,
) {
  if (!edit.expectedCheck || edit.expectedCheck.actionId !== binding.actionId ||
      edit.expectedCheck.checkId !== binding.checkId || edit.expectedCheck.workerSid !== binding.workerSid ||
      edit.executionScopeFingerprint !== binding.executionScopeFingerprint ||
      edit.task !== binding.task || edit.revision !== binding.revision ||
      edit.proposalFingerprint !== binding.proposalFingerprint || edit.afterSha256 !== binding.sourceSha256) {
    return edit;
  }
  const source = readFileSync(join(edit.root, 'after', edit.path));
  const verification = assessA2Verification(binding, source, evidence, verifier);
  return {...edit, verification};
}
