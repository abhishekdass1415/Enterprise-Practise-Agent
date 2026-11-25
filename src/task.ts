import { randomUUID } from 'node:crypto';
import type { FixtureAction, Snapshot } from './contracts.js';
import { parseAction, parseResult } from './contracts.js';
import { Sanitizer, writeReport } from './evidence.js';
import { requirePermit, type FixturePolicy } from './policy.js';
import { Store, type RecoveryInspection } from './store.js';
import { buildContext, type Context } from './context.js';
import type { WorkspaceLease } from './execution.js';

export class FixtureTask {
  private state: Snapshot;
  private busy = false;
  private activeAbort: AbortController | null = null;
  private workspaceLease: WorkspaceLease | null = null;
  private readonly seenFailures = new Set<string>();
  private readonly listeners = new Set<() => void>();
  constructor(private readonly store: Store, private readonly sanitizer: Sanitizer,
    private readonly artifactDirectory: string, repository: string, branch: string,
    private readonly currentPolicy: () => FixturePolicy, restored?: Snapshot) {
    this.state = restored ? { ...structuredClone(restored), phase: 'paused', outcome: 'unverified',
      question: 'Recovered records are paused. Inspect effects and artifacts, then explicitly resume; no action was replayed.' } : {
      id: randomUUID(), sessionId: randomUUID(), repository: sanitizer.clean(repository), branch: sanitizer.clean(branch),
      mode: 'fixture', task: '', phase: 'ready', outcome: null, plan: null, approvals: [], question: null,
      progress: [], attempts: 0, report: null, configuration: { model: null, runner: 'synthetic-v1' }
    };
    if (!currentPolicy().sanitizationAvailable) throw new Error('Required sanitization control unavailable');
    if (!restored) this.save();
  }
  static recover(store: Store, sanitizer: Sanitizer, directory: string, taskId: string,
    repository: string, branch: string, policy: () => FixturePolicy): { task: FixtureTask; inspection: RecoveryInspection } {
    const original = store.inspectRecovery(taskId, directory);
    if (original.snapshot.repository !== sanitizer.clean(repository) || original.snapshot.branch !== sanitizer.clean(branch)) throw new Error('Repository or branch changed; revalidation required');
    const task = new FixtureTask(store, sanitizer, directory, repository, branch, policy, original.snapshot);
    return { task, inspection: sanitizer.json(original) };
  }
  snapshot(): Snapshot { return structuredClone(this.state); }
  attachWorkspace(lease: WorkspaceLease): void {
    if (this.busy || lease.identity.root !== this.state.repository || lease.sessionId !== this.state.sessionId || lease.taskId !== this.state.id) throw new Error('Workspace lease does not match this task');
    lease.assertCurrent(); this.workspaceLease = lease;
  }
  cleanDisplay(text: string): string { return this.sanitizer.clean(text); }
  subscribe(listener: () => void): () => void { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  private save(): void {
    this.state = this.sanitizer.json(this.state);
    try {
      if (this.state.outcome) {
        const reference = writeReport(this.artifactDirectory, {
          task: this.state, outcome: this.state.outcome, verifiedScope: this.state.outcome === 'verified' ? 'synthetic check only' : 'none',
          diff: 'No repository changes', limitations: ['Fixture evidence only; human review required', 'Native execution containment and production recovery are not qualified']
        }, this.sanitizer);
        this.store.evidence(this.state.id, reference);
        this.state.report = reference.path;
      }
      // Publish the final snapshot only after its artifact and reference exist.
      this.store.save(this.state);
    }
    catch {
      this.state.phase = 'paused'; this.state.outcome = 'blocked';
      this.state.question = 'Persistence failed. Inspect records before recovery; no further action is approved.';
      for (const listener of this.listeners) listener();
      throw new Error('State persistence failed');
    }
    for (const listener of this.listeners) listener();
  }
  submit(text: string): void {
    if (this.state.phase !== 'ready') throw new Error('Current task must finish before another task starts');
    if (!text.trim() || text.length > 4000) throw new Error('Enter a task of 1–4000 characters');
    this.state.task = this.sanitizer.clean(text);
    this.revise('Initial fixture plan');
  }
  private revise(reason: string): void {
    this.state.plan = {
      revision: (this.state.plan?.revision ?? 0) + 1,
      outcome: `Synthetic demonstration for: ${this.state.task}`,
      scope: ['synthetic fixture only', 'selected fixture SQLite state and report directory'],
      actions: ['Run one synthetic fixture check; record sanitized observation'],
      checks: ['Synthetic check reports passed'], uncertainties: ['No repository edit, real test, model or isolation is qualified', reason]
    };
    this.state.phase = 'awaiting_approval'; this.state.outcome = null;
    this.state.question = 'Review this revision: Approve / Request changes / Cancel';
    this.save();
  }
  // Only the CLI's actual input callback calls this route. Model/evidence handlers never dispatch directions.
  humanDirection(input: unknown): void {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid human direction');
    const d = input as Record<string, unknown>;
    if (d['kind'] === 'reconcile' && Object.keys(d).sort().join(',') === 'attempt,kind,note'
      && typeof d['attempt'] === 'string' && typeof d['note'] === 'string' && this.state.phase === 'paused' && !this.busy) {
      this.store.reconcileAttempt(this.state.id, d['attempt'], this.sanitizer.clean(d['note'])); return;
    }
    if (d['kind'] === 'resume' && Object.keys(d).sort().join(',') === 'inspection,kind' && typeof d['inspection'] === 'string') {
      if (this.busy || this.state.phase !== 'paused') throw new Error('Inspect paused state before resume');
      this.store.acceptResume(this.state.id, d['inspection']);
      this.revise('Explicit inspected resume; review the new revision before any new synthetic action'); return;
    }
    if (d['kind'] === 'cancel' && Object.keys(d).length === 1) { this.cancel(); return; }
    if (d['kind'] === 'changes' && Object.keys(d).sort().join(',') === 'kind,text' && typeof d['text'] === 'string') {
      if (!d['text'].trim() || d['text'].length > 4000 || ['ready', 'finished', 'cancelled'].includes(this.state.phase)) throw new Error('No revisable plan or invalid changes');
      // Even during an observation, steering invalidates authority before another action can start.
      this.revise(this.sanitizer.clean(d['text'])); return;
    }
    if (d['kind'] !== 'approve' || Object.keys(d).sort().join(',') !== 'kind,revision'
      || this.state.phase !== 'awaiting_approval' || !this.state.plan || d['revision'] !== this.state.plan.revision || this.busy) {
      throw new Error('Stale, forged or inapplicable approval');
    }
    this.state.approvals.push({ id: randomUUID(), revision: this.state.plan.revision,
      scope: [...this.state.plan.scope], source: 'human-ui', at: new Date().toISOString() });
    this.state.phase = 'executing'; this.state.question = null; this.save();
  }
  cancel(): void {
    if (this.state.phase === 'finished' || this.state.phase === 'cancelled') return;
    this.state.phase = 'cancelled'; this.state.outcome = 'cancelled';
    this.activeAbort?.abort();
    this.state.question = null;
    this.state.progress.push(this.busy ? 'Cancelled; synthetic observation pending. No further actions will start.' : 'Cancelled; records preserved. No changes reverted.');
    this.save();
  }
  async step(proposal: unknown, observe: (action: FixtureAction, context: Context, signal: AbortSignal) => Promise<unknown>): Promise<void> {
    if (this.busy) throw new Error('One observation at a time');
    let action: FixtureAction;
    try {
      action = this.sanitizer.json(parseAction(proposal));
      requirePermit(this.state, action, this.currentPolicy());
      this.workspaceLease?.assertCurrent();
    } catch {
      // Never echo raw malformed proposals or third-party exception messages.
      if (!['cancelled', 'finished'].includes(this.state.phase)) {
        this.state.phase = 'paused'; this.state.outcome = 'blocked';
        this.state.question = 'Action blocked: check arguments, current approval and enterprise controls.'; this.save();
      }
      return;
    }
    const id = randomUUID();
    const revision = this.state.plan!.revision;
    this.busy = true;
    this.activeAbort = new AbortController();
    try {
      this.store.intent(id, this.state.id, this.sanitizer.json({ action, planRevision: revision,
        approvalId: this.state.approvals.find(a => a.revision === revision)?.id, configuration: this.state.configuration }));
      this.state.attempts++; this.state.progress.push(`Synthetic fixture-check ${this.state.attempts} started; no shell command`); this.save();
      if (this.state.phase !== 'executing' || this.state.plan?.revision !== revision) {
        this.store.result(id, { status: 'not-invoked', reason: 'Direction changed before invocation' });
        this.save(); return;
      }
      try { requirePermit(this.state, action, this.currentPolicy()); this.workspaceLease?.assertCurrent(); }
      catch {
        this.store.result(id, { status: 'not-invoked', reason: 'Current policy or controls deny invocation' });
        this.state.phase = 'paused'; this.state.outcome = 'blocked';
        this.state.question = 'Policy or controls changed before invocation. Request direction.';
        this.save(); return;
      }
      this.store.invoked(id);
      let result;
      try {
        const context = buildContext(this.state, [], new Map(), '', this.sanitizer);
        result = this.sanitizer.json(parseResult(await observe(action, context, this.activeAbort.signal)));
      }
      catch {
        this.store.result(id, { status: 'uncertain', limitation: 'Synthetic observation failed or was malformed; raw error withheld' });
        if (this.snapshot().phase !== 'cancelled') {
          this.state.phase = 'paused'; this.state.outcome = 'failed';
          this.state.question = 'Observation unavailable. Inspect evidence and give direction; do not blindly replay.';
        }
        this.save(); return;
      }
      this.store.result(id, result);
      this.state.progress.push(result.evidence);
      if (this.state.phase !== 'executing' || this.state.plan?.revision !== revision) { this.save(); return; }
      if (result.passed) {
        this.state.phase = 'finished'; this.state.outcome = 'verified'; this.state.question = null;
      } else {
        const fingerprint = JSON.stringify([result.evidence, result.nextStep]);
        // ponytail: exact evidence/step repetition only; semantic stagnation needs human judgment.
        if (this.seenFailures.has(fingerprint) || result.nextStep === 'none') {
          this.state.phase = 'paused'; this.state.outcome = 'unverified';
          this.state.question = 'No new evidence or viable next step. What should change? Review a revised plan to continue.';
        }
        this.seenFailures.add(fingerprint);
      }
      this.save();
    } catch {
      // A failed persistence/artifact write must never produce a verified outcome.
      this.state.phase = 'paused'; this.state.outcome = 'blocked';
      this.state.question = 'Evidence persistence failed. Stop and inspect state before explicit recovery.';
      for (const listener of this.listeners) listener();
      throw new Error('Evidence persistence failed; execution stopped');
    } finally { this.busy = false; this.activeAbort = null; }
  }
}
