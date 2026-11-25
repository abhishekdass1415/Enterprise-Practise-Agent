import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

// P5 preflight only. This module does not execute Git, commands or file writes.
type FileState = { path: string; sha256: string | null; identity: string | null };
export type RepositoryBaseline = { root: string; identity: string; files: FileState[]; preexistingChanges: string[]; fingerprint: string };
export type RepositoryPlan = { revision: number; root: string; baselineFingerprint: string; writablePaths: string[]; checks: string[]; approvedOverlap: string[] };
export type RepositoryProposal = { kind: 'read'; path: string } | { kind: 'edit'; path: string; beforeSha256: string | null; content: string } | { kind: 'verify'; check: string } | { kind: 'diff' };
const hash = (bytes: string | Buffer): string => createHash('sha256').update(bytes).digest('hex');
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function keys(v: Record<string, unknown>, expected: string): boolean { return Object.keys(v).sort().join(',') === expected; }
export function repositoryPath(value: unknown): string {
  if (typeof value !== 'string' || !value || value.length > 240 || !/^[a-zA-Z0-9_./-]+$/.test(value)) throw new Error('Invalid repository path');
  const parts = value.split('/');
  if (parts.some(p => !p || p === '.' || p === '..' || p.endsWith('.')
    || ['.git', '.ssh', '.aws', '.codex', '.agents', '.env'].includes(p.toLowerCase())
    || /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(p))) throw new Error('Protected or ambiguous repository path');
  return value;
}
export function parseRepositoryProposal(value: unknown): RepositoryProposal {
  if (!object(value)) throw new Error('Invalid repository proposal');
  if (value.kind === 'read' && keys(value, 'kind,path')) return { kind: 'read', path: repositoryPath(value.path) };
  if (value.kind === 'edit' && keys(value, 'beforeSha256,content,kind,path')
    && (value.beforeSha256 === null || (typeof value.beforeSha256 === 'string' && /^[a-f0-9]{64}$/.test(value.beforeSha256)))
    && typeof value.content === 'string' && Buffer.byteLength(value.content) <= 65536) {
    return { kind: 'edit', path: repositoryPath(value.path), beforeSha256: value.beforeSha256, content: value.content };
  }
  if (value.kind === 'verify' && keys(value, 'check,kind') && typeof value.check === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value.check)) return { kind: 'verify', check: value.check };
  if (value.kind === 'diff' && keys(value, 'kind')) return { kind: 'diff' };
  throw new Error('Unapproved repository tool or arguments');
}
function fileState(root: string, path: string): FileState {
  const parts = repositoryPath(path).split('/');
  let location = root;
  for (let index = 0; index < parts.length; index++) {
    location = join(location, parts[index]!);
    let info;
    try { info = lstatSync(location); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT' && index === parts.length - 1) return { path, sha256: null, identity: null };
      throw new Error('Repository path is unavailable');
    }
    if (info.isSymbolicLink() || (index < parts.length - 1 ? !info.isDirectory() : !info.isFile())) throw new Error('Linked or unsupported repository entry');
    if (index === parts.length - 1) {
      if (info.nlink !== 1 || info.size > 1048576) throw new Error('Hardlinked or oversized repository file');
      const bytes = readFileSync(location);
      const after = lstatSync(location);
      if (after.isSymbolicLink() || info.dev !== after.dev || info.ino !== after.ino || info.size !== after.size || info.mtimeMs !== after.mtimeMs) throw new Error('Repository changed during inspection');
      return { path, sha256: hash(bytes), identity: `${info.dev}:${info.ino}` };
    }
  }
  throw new Error('Invalid repository path');
}
export function captureRepositoryBaseline(root: string, paths: readonly string[], preexistingChanges: readonly string[]): RepositoryBaseline {
  const canonical = realpathSync(root);
  const info = lstatSync(canonical);
  if (!info.isDirectory() || paths.length < 1 || paths.length > 100 || preexistingChanges.length > 100) throw new Error('Invalid bounded repository inventory');
  const selected = paths.map(repositoryPath).sort();
  if (new Set(selected.map(p => p.toLowerCase())).size !== selected.length) throw new Error('Duplicate or case-ambiguous paths');
  const dirty = [...new Set(preexistingChanges.map(repositoryPath))].sort();
  const body = { root: canonical, identity: `${info.dev}:${info.ino}`, files: selected.map(p => fileState(canonical, p)), preexistingChanges: dirty };
  return { ...body, fingerprint: hash(JSON.stringify(body)) };
}
export function repositoryPlanFingerprint(plan: RepositoryPlan): string {
  if (!Number.isSafeInteger(plan.revision) || plan.revision < 1 || typeof plan.baselineFingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(plan.baselineFingerprint)
    || typeof plan.root !== 'string' || !Array.isArray(plan.writablePaths) || !Array.isArray(plan.approvedOverlap) || !Array.isArray(plan.checks)
    || plan.writablePaths.length > 100 || plan.approvedOverlap.length > 100 || plan.checks.length > 20) throw new Error('Invalid repository plan');
  const writable = plan.writablePaths.map(repositoryPath), overlap = plan.approvedOverlap.map(repositoryPath);
  if (new Set(writable.map(p => p.toLowerCase())).size !== writable.length || overlap.some(p => !writable.includes(p))
    || plan.checks.some(c => typeof c !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(c))) throw new Error('Invalid repository plan scope');
  return hash(JSON.stringify([plan.revision, plan.root, plan.baselineFingerprint, writable, plan.checks, overlap]));
}

// Candidate identity excludes the changing edit precondition; there is no retry-count limit.
export function assessRepairProgress(seen: Set<string>, action: Extract<RepositoryProposal, { kind: 'edit' }>, currentSha256: string, verification: unknown): void {
  const content = hash(action.content);
  const evidence = hash(JSON.stringify(verification));
  const key = hash(JSON.stringify([action.path, content, evidence]));
  if (content === currentSha256 || seen.has(key)) throw new Error('No new evidence or viable repair; human direction required');
  seen.add(key);
}

export function reviseRepositoryPlan(previous: RepositoryPlan, next: RepositoryPlan): RepositoryPlan {
  repositoryPlanFingerprint(previous); repositoryPlanFingerprint(next);
  if (next.revision !== previous.revision + 1 || next.root !== previous.root || next.baselineFingerprint !== previous.baselineFingerprint
    || next.writablePaths.some(path => !previous.writablePaths.includes(path)) || next.checks.some(check => !previous.checks.includes(check))
    || next.approvedOverlap.some(path => !previous.approvedOverlap.includes(path))) throw new Error('Expanded scope requires a new protected setup and review');
  return structuredClone(next);
}
export function assessRepositoryProposal(proposal: unknown, plan: RepositoryPlan, original: RepositoryBaseline,
  current: RepositoryBaseline, approval: { source: 'human-ui'; planFingerprint: string }, policy: { allow: boolean; controlsAvailable: boolean }, expected: RepositoryBaseline = original): RepositoryProposal {
  const action = parseRepositoryProposal(proposal);
  if (policy.allow !== true || policy.controlsAvailable !== true) throw new Error('Required enterprise policy or controls deny action');
  if (approval.source !== 'human-ui' || approval.planFingerprint !== repositoryPlanFingerprint(plan)) throw new Error('Current plan approval required');
  for (const baseline of [original, current, expected]) {
    const { fingerprint, ...body } = baseline;
    if (hash(JSON.stringify(body)) !== fingerprint) throw new Error('Repository baseline record changed');
  }
  if (original.fingerprint !== plan.baselineFingerprint || current.fingerprint !== expected.fingerprint || original.root !== plan.root
    || expected.root !== original.root || expected.identity !== original.identity
    || JSON.stringify(expected.preexistingChanges) !== JSON.stringify(original.preexistingChanges)
    || expected.files.length !== original.files.length
    || original.files.some((file, index) => expected.files[index]?.path !== file.path || (!plan.writablePaths.includes(file.path) && JSON.stringify(expected.files[index]) !== JSON.stringify(file)))) throw new Error('Repository baseline changed; inspect and revise before acting');
  if ('path' in action && !original.files.some(f => f.path === action.path)) throw new Error('Path outside reviewed inventory');
  if (action.kind === 'edit') {
    if (!plan.writablePaths.includes(action.path)) throw new Error('Edit outside approved scope');
    if (original.preexistingChanges.some(p => p.toLowerCase() === action.path.toLowerCase()) && !plan.approvedOverlap.includes(action.path)) throw new Error('Existing work overlaps; explicit overlap approval required');
    if (expected.files.find(f => f.path === action.path)!.sha256 !== action.beforeSha256) throw new Error('Edit precondition differs');
  }
  if (action.kind === 'verify' && !plan.checks.includes(action.check)) throw new Error('Check outside approved scope');
  return action;
}
