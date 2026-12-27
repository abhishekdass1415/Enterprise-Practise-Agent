import { createHash, randomUUID, sign, verify, type KeyObject } from 'node:crypto';
import Database from 'better-sqlite3';
import type { previewPythonBeta } from './python-beta-preview.js';

type Preview = ReturnType<typeof previewPythonBeta>['report'];
type Phase = 'before' | 'after';
type Scope = ReturnType<typeof fixtureReviewScope>;
type Approval = {kind: 'python-beta-fixture-approval-v1'; id: string; operatorSid: string; expiresAt: number; scope: Scope};
type Intent = {request: string; approval: string; scope: Scope; phase: Phase; requestSha256: string; claimedAt: number};
type Observation = {
  binding: Intent; code: number; activeProcesses: number;
  fixtureStarted: boolean; fixtureProcessAbsent: boolean;
  timedOut: boolean; cancelled: boolean; coordinatorExited: boolean;
};
type Signed<T> = {body: T; signature: string};

export const fixtureDigest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sha256 = /^[0-9a-f]{64}$/;
const sid = /^S-1-5-21(?:-\d{1,10}){4}$/;
const id = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

export function fixtureReviewScope(preview: Preview, workerSid: string, recoveryApprovalSha256?: string) {
  const {manifest, manifestSha256, reviewSha256} = preview;
  if (preview.executionGranted !== false || !sid.test(workerSid) ||
      (recoveryApprovalSha256 !== undefined && !sha256.test(recoveryApprovalSha256))) {
    throw new Error('Expected a planning-only fixture review');
  }
  return {
    task: manifest.task, attempt: manifest.attempt, revision: manifest.revision, planning: manifest.planning,
    manifestSha256, reviewSha256, policy: manifest.policy, profile: manifest.profile, workerSid,
    commandSha256: fixtureDigest(manifest.check),
    beforeSha256: fixtureDigest(manifest.before), afterSha256: fixtureDigest(manifest.after),
    ...(recoveryApprovalSha256 ? {recoveryApprovalSha256} : {}),
  };
}

function signed<T>(body: T, key: KeyObject): Signed<T> {
  return {body, signature: sign(null, Buffer.from(JSON.stringify(body)), key).toString('base64')};
}

function verified<T>(record: Signed<T>, key: KeyObject): T {
  const signature = Buffer.from(record.signature, 'base64');
  if (signature.length !== 64 || !verify(null, Buffer.from(JSON.stringify(record.body)), key, signature)) {
    throw new Error('Invalid fixture record signature');
  }
  return record.body;
}

export function approveFixtureReview(scope: Scope, operatorSid: string, confirmedReview: string, key: KeyObject, now = Date.now()) {
  if (!sid.test(operatorSid) || confirmedReview !== scope.reviewSha256 || !sha256.test(confirmedReview)) {
    throw new Error('Exact fixture review confirmation required');
  }
  return signed<Approval>({kind: 'python-beta-fixture-approval-v1', id: randomUUID(), operatorSid,
    expiresAt: now + 60_000, scope}, key);
}

export function signFixtureObservation(observation: Observation, key: KeyObject) {
  return signed(observation, key);
}

export function verifyFixtureObservation(record: Signed<Observation>, expected: Intent, key: KeyObject) {
  const observation = verified(record, key);
  if (fixtureDigest(observation.binding) !== fixtureDigest(expected) || observation.fixtureStarted !== true ||
      observation.fixtureProcessAbsent !== true || observation.activeProcesses !== 0 ||
      observation.cancelled !== false || observation.timedOut !== false || observation.coordinatorExited !== false ||
      ![0, 1].includes(observation.code)) {
    throw new Error('Fixture observation did not prove a clean matching test and drain');
  }
  return observation.code;
}

export function verifyFixtureComparison(input: {
  receipt: Signed<Approval>; approvalKey: KeyObject; observationKey: KeyObject;
  before: {intent: Intent; record: Signed<Observation>}; after: {intent: Intent; record: Signed<Observation>};
}) {
  const receipt = verified(input.receipt, input.approvalKey);
  const {before, after} = input;
  if (receipt.kind !== 'python-beta-fixture-approval-v1' || before.intent.phase !== 'before' ||
      after.intent.phase !== 'after' || before.intent.request === after.intent.request ||
      before.intent.claimedAt > after.intent.claimedAt ||
      [before, after].some(({intent}) => intent.approval !== fixtureDigest(input.receipt) ||
        !Number.isSafeInteger(intent.claimedAt) || intent.claimedAt >= receipt.expiresAt ||
        fixtureDigest(intent.scope) !== fixtureDigest(receipt.scope))) {
    throw new Error('Fixture comparison does not match the approval');
  }
  if (verifyFixtureObservation(before.record, before.intent, input.observationKey) !== 1) {
    throw new Error('Fixture baseline did not fail the selected test');
  }
  return verifyFixtureObservation(after.record, after.intent, input.observationKey) === 0 ? 'verified' : 'failed';
}

export function verifyFixtureCoordinatorLoss(record: Signed<Observation>, intent: Intent, key: KeyObject) {
  const observation = verified(record, key);
  if (fixtureDigest(observation.binding) !== fixtureDigest(intent) || observation.code !== 125 ||
      observation.coordinatorExited !== true || observation.cancelled !== false || observation.timedOut !== false ||
      observation.activeProcesses !== 0 || observation.fixtureStarted !== true || observation.fixtureProcessAbsent !== true) {
    throw new Error('Fixture worker stop remains unconfirmed');
  }
}

/** The native fixture supplies the trusted directory, clock and worker identity. */
export class FixtureApprovalLedger {
  private readonly db: Database.Database;

  constructor(file: string, private readonly authority: {
    approvalKey: KeyObject; observationKey: KeyObject; operatorSid: string; workerSid: string;
  }) {
    this.db = new Database(file);
    this.db.pragma('synchronous = FULL');
    this.db.exec(`CREATE TABLE IF NOT EXISTS reservation (
      slot INTEGER PRIMARY KEY CHECK(slot = 1), attempt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      attempt TEXT PRIMARY KEY, approval TEXT NOT NULL UNIQUE, receipt TEXT NOT NULL,
      phase TEXT NOT NULL, intent TEXT NOT NULL, result TEXT
    );
    CREATE TABLE IF NOT EXISTS requests (
      request TEXT PRIMARY KEY, intent TEXT NOT NULL, observation TEXT
    );`);
  }

  start(receipt: Signed<Approval>, current: Scope, phase: Phase, request: string, requestSha256: string, now = Date.now()): Intent {
    const approval = verified(receipt, this.authority.approvalKey);
    if (approval.kind !== 'python-beta-fixture-approval-v1' || approval.operatorSid !== this.authority.operatorSid ||
        !Number.isSafeInteger(approval.expiresAt) || approval.expiresAt <= now ||
        current.workerSid !== this.authority.workerSid || !id.test(request) || !sha256.test(requestSha256) ||
        fixtureDigest(approval.scope) !== fixtureDigest(current)) {
      throw new Error('Fixture approval expired or does not match the current scope');
    }
    const intent = {request, approval: fixtureDigest(receipt), scope: current, phase, requestSha256, claimedAt: now};
    return this.db.transaction(() => {
      if (phase === 'before') {
        if (this.db.prepare('SELECT 1 FROM attempts WHERE attempt = ?').get(current.attempt)) throw new Error('Fixture attempt already claimed');
        if (this.db.prepare('SELECT 1 FROM reservation').get()) throw new Error('Fixture worker busy or unresolved');
        this.db.prepare('INSERT INTO reservation VALUES (1, ?)').run(current.attempt);
        this.db.prepare("INSERT INTO attempts VALUES (?, ?, ?, 'before', ?, NULL)")
          .run(current.attempt, intent.approval, JSON.stringify(receipt), JSON.stringify(intent));
      } else {
        const changed = this.db.prepare(`UPDATE attempts SET phase = 'after', intent = ?, result = NULL
          WHERE attempt = ? AND approval = ? AND phase = 'before' AND result = 'failed-test'
            AND EXISTS (SELECT 1 FROM reservation WHERE attempt = ?)`)
          .run(JSON.stringify(intent), current.attempt, intent.approval, current.attempt);
        if (changed.changes !== 1) throw new Error('Fixture candidate requires an observed baseline failure');
      }
      this.db.prepare('INSERT INTO requests VALUES (?, ?, NULL)').run(request, JSON.stringify(intent));
      return intent;
    }).immediate();
  }

  observe(intent: Intent, record: Signed<Observation>) {
    const code = verifyFixtureObservation(record, intent, this.authority.observationKey);
    this.finish(intent, record, code === 1 ? 'failed-test' : 'passed-test', intent.phase === 'after' || code !== 1);
    return code;
  }

  reconcileCoordinatorLoss(intent: Intent, record: Signed<Observation>) {
    verifyFixtureCoordinatorLoss(record, intent, this.authority.observationKey);
    this.finish(intent, record, 'interrupted-and-drained', true);
  }

  private finish(intent: Intent, record: Signed<Observation>, result: string, release: boolean) {
    this.db.transaction(() => {
      const changed = this.db.prepare('UPDATE attempts SET result = ? WHERE attempt = ? AND intent = ? AND result IS NULL')
        .run(result, intent.scope.attempt, JSON.stringify(intent));
      if (changed.changes !== 1) throw new Error('No matching unresolved fixture intent');
      this.db.prepare('UPDATE requests SET observation = ? WHERE request = ?').run(JSON.stringify(record), intent.request);
      if (release) this.db.prepare('DELETE FROM reservation WHERE attempt = ?').run(intent.scope.attempt);
    }).immediate();
  }

  close() { this.db.close(); }
}
