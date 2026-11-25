export type Phase = 'ready' | 'awaiting_approval' | 'executing' | 'paused' | 'finished' | 'cancelled';
export type Outcome = 'verified' | 'unverified' | 'blocked' | 'failed' | 'cancelled';
export type Plan = {
  revision: number; outcome: string; scope: string[]; actions: string[];
  checks: string[]; uncertainties: string[];
};
export type Approval = { id: string; revision: number; scope: string[]; source: 'human-ui'; at: string };
export type FixtureAction = { kind: 'fixture-check'; hypothesis: string; nextStep: string };
export type FixtureResult = { passed: boolean; evidence: string; nextStep: string };
export type Snapshot = {
  id: string; sessionId: string; repository: string; branch: string; mode: 'fixture';
  task: string; phase: Phase; outcome: Outcome | null; plan: Plan | null;
  approvals: Approval[]; question: string | null; progress: string[];
  attempts: number; report: string | null; configuration: { model: null; runner: 'synthetic-v1' };
};

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object');
  return value as Record<string, unknown>;
}
function text(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 4000) throw new Error('Invalid bounded text');
  return value;
}
export function parseAction(value: unknown): FixtureAction {
  const v = record(value);
  if (v['kind'] !== 'fixture-check' || Object.keys(v).sort().join(',') !== 'hypothesis,kind,nextStep') {
    throw new Error('Only synthetic fixture-check arguments are accepted');
  }
  return { kind: 'fixture-check', hypothesis: text(v['hypothesis']), nextStep: text(v['nextStep']) };
}
export function parseResult(value: unknown): FixtureResult {
  const v = record(value);
  if (typeof v['passed'] !== 'boolean' || Object.keys(v).sort().join(',') !== 'evidence,nextStep,passed') {
    throw new Error('Malformed synthetic observation');
  }
  return { passed: v['passed'], evidence: text(v['evidence']), nextStep: text(v['nextStep']) };
}

// Persisted JSON is evidence until its shape and normalized authority records are checked.
export function parseSnapshot(value: unknown): Snapshot {
  const v = record(value);
  const strings = ['id', 'sessionId', 'repository', 'branch', 'task'];
  if (!strings.every(key => typeof v[key] === 'string' && (v[key] as string).length <= 16000)
    || !['ready', 'awaiting_approval', 'executing', 'paused', 'finished', 'cancelled'].includes(String(v['phase']))
    || ![null, 'verified', 'unverified', 'blocked', 'failed', 'cancelled'].includes(v['outcome'] as null)
    || v['mode'] !== 'fixture' || !Number.isSafeInteger(v['attempts']) || (v['attempts'] as number) < 0
    || !Array.isArray(v['progress']) || !v['progress'].every(x => typeof x === 'string')
    || !Array.isArray(v['approvals']) || ![v['question'], v['report']].every(x => x === null || typeof x === 'string')) throw new Error('Invalid persisted task');
  const config = record(v['configuration']);
  if (config['model'] !== null || config['runner'] !== 'synthetic-v1') throw new Error('Unapproved configuration');
  const stringList = (x: unknown): x is string[] => Array.isArray(x) && x.every(x => typeof x === 'string' && x.length <= 16000);
  if (v['plan'] !== null) {
    const plan = record(v['plan']);
    if (!Number.isSafeInteger(plan['revision']) || (plan['revision'] as number) < 1 || typeof plan['outcome'] !== 'string'
      || !['scope', 'actions', 'checks', 'uncertainties'].every(key => stringList(plan[key]))) throw new Error('Invalid persisted plan');
  }
  for (const item of v['approvals']) {
    const a = record(item);
    if (typeof a['id'] !== 'string' || !Number.isSafeInteger(a['revision']) || a['source'] !== 'human-ui'
      || typeof a['at'] !== 'string' || !Number.isFinite(Date.parse(a['at'])) || !stringList(a['scope'])) throw new Error('Invalid persisted approval');
  }
  return structuredClone(v) as Snapshot;
}
// P6's fixed SQLite check grammar, not a general SQL permission or migration executor.
export function parseLocalSqliteCheck(value: unknown): string {
  if (typeof value !== 'string' || value.length > 4096) throw new Error('Unapproved SQLite check');
  const match = /^SELECT\s+a\s*([+-])\s*b\s+AS\s+actual\s*,\s*expected\s+FROM\s+cases\s+ORDER\s+BY\s+id\s*;?$/i.exec(value.trim());
  if (!match) throw new Error('Unapproved SQLite check');
  return `SELECT a ${match[1]} b AS actual, expected FROM cases ORDER BY id`;
}
