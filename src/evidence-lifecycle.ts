import {execFileSync} from 'node:child_process';
import {existsSync, lstatSync, mkdirSync, realpathSync} from 'node:fs';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {AlphaStore} from './alpha-store.js';
import {readEffectiveSetupPolicy, type EffectiveSetupPolicy} from './a3-policy.js';
import {Sanitizer, writeReport} from './evidence.js';
import {assessEvidenceRetention} from './evidence-retention.js';
import {Store} from './store.js';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const hash = /^[0-9a-f]{64}$/;
const samePath = (a: string, b: string) => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;

function physicalDirectory(input: string): string {
  const path = resolve(input);
  const entry = lstatSync(path);
  if (!entry.isDirectory() || entry.isSymbolicLink() || !samePath(realpathSync(path), path)) {
    throw new Error('Physical evidence directory required');
  }
  return path;
}

function physicalDatabase(directory: string, name: string): string {
  const file = join(directory, name);
  const entry = lstatSync(file);
  if (!entry.isFile() || entry.isSymbolicLink() || entry.nlink !== 1 || entry.size > 16 * 1024 * 1024) {
    throw new Error('Physical evidence database required');
  }
  for (const suffix of ['-wal', '-shm', '-journal']) {
    try { lstatSync(file + suffix); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
      throw error;
    }
    throw new Error('Evidence database has pending sidecar state');
  }
  return file;
}

function currentOperatorSid(): string {
  if (process.platform !== 'win32' || !process.env.SystemRoot) throw new Error('Windows operator identity required');
  const output = execFileSync(join(process.env.SystemRoot, 'System32', 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'],
    {encoding: 'utf8', timeout: 5000, windowsHide: true, maxBuffer: 4096, stdio: ['ignore', 'pipe', 'pipe']});
  const match = output.trim().match(/,"(S-1-5-21(?:-\d{1,10}){4})"$/);
  if (!match?.[1]) throw new Error('Windows operator identity unavailable');
  return match[1];
}

function inside(parent: string, candidate: string): boolean {
  const child = relative(parent, candidate);
  return !child || (!isAbsolute(child) && child !== '..' && !child.startsWith('..' + sep));
}

function checkDestination(destination: string, policy: EffectiveSetupPolicy): string {
  const target = resolve(destination);
  const name = basename(target);
  if (!/^[a-z0-9][a-z0-9._ -]{0,127}$/i.test(name) || /[. ]$/.test(name)
      || /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(name)) {
    throw new Error('Unambiguous export directory name required');
  }
  const parent = physicalDirectory(dirname(target));
  if (!policy.evidence.exportRoots.some(root => samePath(root, parent))
    || policy.evidence.stateRoots.some(root => inside(root, target) || inside(target, root))) {
    throw new Error('Export destination is outside the approved local boundary');
  }
  for (let ancestor = parent; ; ancestor = dirname(ancestor)) {
    if (existsSync(join(ancestor, '.git'))) throw new Error('Export destination is inside a repository');
    if (ancestor === dirname(ancestor)) break;
  }
  return target;
}

export function summarizeAlphaEvidence(events: ReturnType<AlphaStore['inspect']>['events']) {
  const last = events.at(-1);
  const approval = events.find(event => event.kind === 'human-approval');
  const intent = events.at(-2);
  const revision = approval?.body?.revision;
  const approvalFingerprint = approval?.body?.fingerprint;
  const proposal = approval?.body?.executionProposal?.proposalFingerprint;
  const approved = approval?.body?.source === 'human-ui' && Number.isSafeInteger(revision) && revision > 0
    && typeof approvalFingerprint === 'string' && hash.test(approvalFingerprint);
  const bound = approved && last?.kind === 'a2-coding-result' && intent?.kind === 'a2-execution-intent'
    && typeof proposal === 'string' && hash.test(proposal)
    && intent.body?.revision === revision && last.body?.revision === revision
    && intent.body?.proposalFingerprint === proposal && last.body?.proposalFingerprint === proposal
    && typeof intent.body?.reviewFingerprint === 'string' && hash.test(intent.body.reviewFingerprint)
    && intent.body.reviewFingerprint === last.body?.reviewFingerprint;
  const cancelled = last?.kind === 'cancelled' && !events.some(event => event.kind === 'a2-execution-intent');
  const result = bound && ['verified', 'failed', 'unverified'].includes(last.body?.verification)
    ? last.body.verification as 'verified' | 'failed' | 'unverified' : null;
  const unresolved = !cancelled && (!result || result === 'unverified' || last?.body?.cancelRequested !== false);
  const observed = new Date(last?.at ?? NaN);
  const lastObservedAt = Number.isFinite(observed.getTime()) && observed.toISOString() === last?.at ? last.at : null;
  return {
    approval: approved ? {source: 'human-ui', revision, fingerprint: approvalFingerprint} : null,
    recordedOutcome: cancelled ? 'cancelled' : result,
    integrity: unresolved ? 'unresolved' : cancelled ? 'cancelled' : 'matching-records',
    lastObservedAt,
    unresolved,
  };
}

type EvidenceRequest = {kind: 'alpha' | 'fixture'; directory: string; task: string; destination?: string};

export function readAlphaPreviewEvents(directory: string, task: string, dependencies = {
  policy: readEffectiveSetupPolicy, operatorSid: currentOperatorSid,
}) {
  const state = physicalDirectory(directory);
  const sid = dependencies.operatorSid();
  const organization = dependencies.policy();
  const permitted = ({evidence}: EffectiveSetupPolicy) => evidence.inspect && evidence.operatorSids.includes(sid) &&
    evidence.stateRoots.some(root => samePath(root, state));
  if (!uuid.test(task) || !permitted(organization)) throw new Error('Plan evidence access denied by policy');
  const local = dependencies.policy(state);
  if (!permitted(local)) throw new Error('Plan evidence access denied by policy');
  const store = new AlphaStore(physicalDatabase(state, 'alpha.sqlite'), true);
  try {
    return {
      events: store.inspect(task).events,
      assertCurrent() {
        if (dependencies.policy().fingerprint !== organization.fingerprint ||
            dependencies.policy(state).fingerprint !== local.fingerprint) throw new Error('Evidence access policy changed');
      },
    };
  }
  finally { store.close(); }
}

export function accessLocalEvidence(request: EvidenceRequest, dependencies = {
  policy: readEffectiveSetupPolicy, operatorSid: currentOperatorSid,
}) {
  const directory = physicalDirectory(request.directory);
  const operatorPolicy = dependencies.policy();
  const sid = dependencies.operatorSid();
  const permitted = ({evidence}: EffectiveSetupPolicy) => evidence.inspect
    && (request.destination === undefined || evidence.export)
    && evidence.operatorSids.includes(sid)
    && evidence.stateRoots.some(root => samePath(root, directory));
  if (!uuid.test(request.task) || !permitted(operatorPolicy)) {
    throw new Error('Evidence access denied by policy');
  }
  const policy = dependencies.policy(directory);
  if (!permitted(policy)) {
    throw new Error('Evidence access denied by policy');
  }
  const target = request.destination === undefined ? undefined : checkDestination(request.destination, policy);
  let summary: ReturnType<typeof summarizeAlphaEvidence> | {
    recordedOutcome: 'verified' | 'unverified' | 'blocked' | 'failed' | 'cancelled' | null;
    integrity: string;
    lastObservedAt: null;
    unresolved: boolean;
    approval: {id: string; revision: number; source: 'human-ui'}[];
  };
  if (request.kind === 'alpha') {
    const store = new AlphaStore(physicalDatabase(directory, 'alpha.sqlite'), true);
    try { summary = summarizeAlphaEvidence(store.inspect(request.task).events); }
    finally { store.close(); }
  } else {
    const store = new Store(physicalDatabase(directory, 'fixture.sqlite'), {readOnly: true});
    try {
      const {snapshot, issues} = store.inspectRecovery(request.task, join(directory, 'reports'));
      // Historical fixture snapshots do not store a reliable terminal observation time.
      const unresolved = issues.length > 0 || snapshot.outcome==='unverified' || !['finished', 'cancelled'].includes(snapshot.phase);
      summary = {
        recordedOutcome: unresolved ? null : snapshot.outcome,
        integrity: unresolved ? 'unresolved' : 'matching-records',
        lastObservedAt: null,
        unresolved,
        approval: snapshot.approvals.filter(approval => uuid.test(approval.id)).map(({id, revision, source}) => ({id, revision, source})),
      };
    } finally { store.close(); }
  }
  const document = {
    schema: 'local-task-evidence-v1',
    task: request.task,
    kind: request.kind,
    ...summary,
    retention: assessEvidenceRetention(policy.evidence.retention, summary),
    authority: 'Evidence only. Execution and resume require separate approval.',
  };
  if (dependencies.policy(directory).fingerprint !== policy.fingerprint) throw new Error('Evidence policy changed');
  if (target === undefined) return {status: 'evidence-inspected', ...document};
  if (!samePath(target, checkDestination(request.destination!, policy))) throw new Error('Export destination changed');
  mkdirSync(target);
  return {status: 'evidence-exported', evidence: writeReport(target, document, new Sanitizer([]))};
}
