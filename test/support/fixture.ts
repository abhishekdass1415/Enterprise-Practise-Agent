import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../../src/store.js';
import { Sanitizer } from '../../src/evidence.js';
import { FixtureTask } from '../../src/task.js';
import type { FixturePolicy } from '../../src/policy.js';

export const secret = 'fixture-secret-DO-NOT-EXPOSE';
export function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'enterprise-agent-p1-'));
  const store = new Store(join(directory, 'state.sqlite'));
  const sanitizer = new Sanitizer([secret]);
  const policy: FixturePolicy = { allowFixtureChecks: true, sanitizationAvailable: true };
  const task = new FixtureTask(store, sanitizer, join(directory, 'reports'), 'C:/synthetic-repository', 'fixture-branch', () => policy);
  return { task, store, sanitizer, directory, policy };
}
export const action = { kind: 'fixture-check', hypothesis: 'Bounded fixture hypothesis', nextStep: 'Inspect synthetic check' };
export const passed = { passed: true, evidence: 'Synthetic check passed', nextStep: 'Human review' };
export function approve(task: FixtureTask): void { task.humanDirection({ kind: 'approve', revision: task.snapshot().plan?.revision }); }
