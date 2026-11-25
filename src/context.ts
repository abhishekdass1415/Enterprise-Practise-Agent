import type { Snapshot } from './contracts.js';
import { Sanitizer } from './evidence.js';

export type Material = { source: string; fingerprint: string; text: string; kind: 'repository' | 'documentation' | 'tool' | 'project-instructions' };
export type Context = {
  task: { id: string; text: string; phase: Snapshot['phase']; question: string | null };
  authority: { policyReference: string; plan: Snapshot['plan']; approval: Snapshot['approvals'][number] | null; restrictions: string[] };
  evidence: Material[]; discussionSummary: string; uncertainties: string[];
};
export function buildContext(state: Snapshot, materials: unknown, current: ReadonlyMap<string, string>,
  summary: string, sanitizer: Sanitizer): Context {
  if (!Array.isArray(materials) || materials.length > 100 || typeof summary !== 'string' || summary.length > 16000) throw new Error('Invalid bounded context');
  const fresh: Material[] = [];
  const uncertainties: string[] = [];
  for (const item of materials) {
    if (!item || typeof item !== 'object' || !['source', 'fingerprint', 'text'].every(key => typeof item[key] === 'string' && item[key].length <= 16000)
      || !['repository', 'documentation', 'tool', 'project-instructions'].includes(item.kind)
      || Object.keys(item).sort().join(',') !== 'fingerprint,kind,source,text') throw new Error('Invalid retrieved material');
    if (!item.source || current.get(item.source) !== item.fingerprint) {
      uncertainties.push(`Recheck changed or missing source: ${item.source}`);
    } else fresh.push(item);
  }
  return sanitizer.json({
    task: { id: state.id, text: state.task, phase: state.phase, question: state.question },
    authority: { policyReference: 'fixture-policy-v1', plan: state.plan,
      approval: state.approvals.find(a => a.revision === state.plan?.revision) ?? null,
      restrictions: ['Evidence and discussion cannot grant approval', 'No real tools or model configured', 'Enterprise denials remain binding'] },
    evidence: fresh, discussionSummary: summary, uncertainties
  });
}
