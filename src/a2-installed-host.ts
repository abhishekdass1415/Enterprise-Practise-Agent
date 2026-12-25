import {createHash, generateKeyPairSync, sign} from 'node:crypto';
import {mkdirSync, mkdtempSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {alphaFingerprint} from './alpha-plan.js';
import {createOfflineHandoffCheck} from './alpha-handoff.js';
import {createA2WorkerClient} from './a2-worker-client.js';
import {respondToA2Check} from './a2-worker-responder.js';
import {inspectA2Worker, observeA2WindowsFixture} from './a2-windows-observer.js';
import type {buildA2Proposal} from './a2-proposal.js';

type Profile = Parameters<typeof observeA2WindowsFixture>[0];
const workerSid = 'S-1-5-21-3134828727-3944188594-1380357927-1009';
const authority = 'C:\\ProgramData\\EnterpriseAgentA1-DevelopmentSigners';
const before = 'e1a894022d1a082987b87adecb623438c9e386d86b2b621cff4a5fe7fdf7edc8';
const content = 'def add(a, b):\n    return a + b\n';
const after = createHash('sha256').update(content).digest('hex');

export function fixedA2InstalledHost(repository:string, profile:Profile) {
  const dataset = profile.version === 'v9';
  const publicFixture = profile.publicFixture;
  const target = publicFixture ? 'src/'+publicFixture.task+'/utils.py' : dataset ? 'backend/services/dataset_service.py' : 'add.py';
  const baseline = publicFixture?.baselineSha256 ?? (dataset ? 'bc8285f53a42a75b25c375e122714c9f67d2cfeb5b5e719870a958bd828ca1c4' : before);
  const workerRoot = 'C:\\ProgramData\\EnterpriseAgentA1-Worker-' + profile.nonce;
  const replacementHash = publicFixture?.candidateSha256 ?? (dataset ? 'dda369fd33abc6c654d267be47d4b89850799737afed3d26f96bfb3f712fade6' : after);
  let cancellationSha256:string|undefined;
  return {
    inspect:()=>inspectA2Worker(profile),
    cancellationEvidence:()=>cancellationSha256,
    async prepare(proposal: ReturnType<typeof buildA2Proposal>, signal: AbortSignal, proposedContent?: string, authorizeDispatch?:()=>void) {
      signal.throwIfAborted();
      const targets = proposal.baseline.files;
      if (targets.length !== 1 || targets[0]?.path !== target || targets[0].sha256 !== baseline) {
        throw new Error('The installed fixture requires the pinned baseline for '+target);
      }
      const replacement = proposedContent ?? (publicFixture ? readFileSync(join(workerRoot,'public-after-'+profile.version+'.py'),'utf8')
        : dataset ? readFileSync(join(workerRoot,'dataset-after-v8.py'),'utf8') : content);
      if (createHash('sha256').update(replacement).digest('hex') !== replacementHash) {
        throw new Error('Candidate differs from the qualified worker input');
      }
      const edit = {kind:'edit' as const,path:target,beforeSha256:baseline,content:replacement};
      const expectedCheck = {actionId:alphaFingerprint(profile),checkId:publicFixture?.task ?? (dataset?'dataset-stats':'arithmetic'),workerSid};
      const editFingerprint = alphaFingerprint(edit);
      const actions = [editFingerprint,alphaFingerprint({kind:'a2-check',editFingerprint,...expectedCheck})];
      const current = {task:proposal.task,revision:proposal.revision,planFingerprint:proposal.proposalFingerprint,
        repositoryFingerprint:proposal.baselineFingerprint};
      const policy = {kind:'a1-policy-v1',allowedActions:actions};
      const currentPolicyFingerprint = alphaFingerprint(policy);
      const policyKeys = generateKeyPairSync('ed25519');
      const approvalKeys = generateKeyPairSync('ed25519');
      const evidenceKeys = generateKeyPairSync('ed25519');
      const signed = (value:unknown,key:typeof policyKeys.privateKey) => {
        const payload=Buffer.from(JSON.stringify(value));
        return {payload,signature:sign(null,payload,key)};
      };
      const policyRecord=signed(policy,policyKeys.privateKey);
      let approved = false;
      // The terminal calls this only from execute, after displaying the exact edit.
      const checkApproval:ReturnType<typeof createOfflineHandoffCheck> = request => {
        authorizeDispatch?.();
        if (approved) throw new Error('Execution confirmation already used');
        const scopeFingerprint=alphaFingerprint({...current,policyFingerprint:currentPolicyFingerprint,actions});
        const approvalRecord=signed({kind:'a1-execution-approval-v1',expiresAt:Date.now()+60000,scopeFingerprint},approvalKeys.privateKey);
        const result=createOfflineHandoffCheck({policy:policyKeys.publicKey,approval:approvalKeys.publicKey},
          () => ({current,currentPolicyFingerprint,policyRecord,approvalRecord}))(request);
        approved=true;
        return result;
      };
      return {
        request:{repository,scratch:authority,proposal,edit,expectedCheck,checkApproval},
        worker:{
          evidenceKey:evidenceKeys.publicKey,
          async verify(binding:Parameters<typeof observeA2WindowsFixture>[1],isolatedRoot:string,stop:AbortSignal) {
            if (!approved || binding.sourceSha256!==replacementHash) throw new Error('Current fixture edit approval required');
            const exchange=mkdtempSync(join(authority,'a2-installed-'));
            const directories={requests:join(exchange,'requests'),responses:join(exchange,'responses')};
            mkdirSync(directories.requests);
            mkdirSync(directories.responses);
            const pending=createA2WorkerClient(directories,evidenceKeys.publicKey).verify(binding,isolatedRoot,stop);
            const requestId=readdirSync(directories.requests)[0]?.replace(/\.json$/,'');
            if (!requestId) return pending;
            const response=respondToA2Check(directories,requestId,{binding,isolatedRoot},
              () => observeA2WindowsFixture(profile,binding,stop,authorizeDispatch,sha256=>{cancellationSha256=sha256;}),evidenceKeys.privateKey);
            // Keep the terminal alive until the observer completes its stop or inspection.
            const [result,observed]=await Promise.allSettled([pending,response]);
            if(observed.status==='rejected')throw observed.reason;
            if(result.status==='rejected')throw result.reason;
            return result.value;
          },
        },
      };
    },
  };
}
