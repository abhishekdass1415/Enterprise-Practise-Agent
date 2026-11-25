import Database from 'better-sqlite3';
import { createHash, randomUUID } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, mkdirSync, realpathSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative, basename, sep, isAbsolute } from 'node:path';
import { parseAction, parseResult, parseSnapshot, type Snapshot } from './contracts.js';
import { inspectArtifacts, writeReport, Sanitizer, type ArtifactReference } from './evidence.js';

export type RecoveryInspection = { token: string; fingerprint: string; snapshot: Snapshot; issues: string[] };

export class Store {
  private readonly db: Database.Database;
  private readonly inspections = new Map<string, { task: string; directory: string; fingerprint: string }>();
  constructor(path: string, options: { readOnly?: boolean; existingOnly?: boolean } = {}) {
    if (options.readOnly || options.existingOnly) {
      const info = lstatSync(path);
      if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 16777216) throw new Error('Unsupported existing fixture state');
    }
    this.db = new Database(path, { readonly: options.readOnly === true, fileMustExist: options.readOnly === true || options.existingOnly === true });
    try {
      this.db.pragma('foreign_keys = ON');
      const version = this.db.pragma('user_version', { simple: true }) as number;
      if ((options.readOnly || options.existingOnly) && version !== 2) throw new Error('Current fixture schema required; no implicit migration on inspection/resume');
      if (options.readOnly) return;
      this.db.pragma('synchronous = FULL');
      this.db.pragma('journal_mode = DELETE');
      if (version > 2) throw new Error('Database schema is newer than this application');
      this.db.transaction(() => {
        if (version < 1) this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, repository TEXT NOT NULL, branch TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES sessions(id), snapshot TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS plans(task_id TEXT REFERENCES tasks(id), revision INTEGER NOT NULL CHECK(revision > 0), body TEXT NOT NULL, PRIMARY KEY(task_id,revision));
      CREATE TABLE IF NOT EXISTS approvals(id TEXT PRIMARY KEY, task_id TEXT NOT NULL, revision INTEGER NOT NULL, body TEXT NOT NULL, FOREIGN KEY(task_id,revision) REFERENCES plans(task_id,revision));
      CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES tasks(id), intent TEXT NOT NULL, result TEXT);
      CREATE TABLE IF NOT EXISTS evidence(task_id TEXT REFERENCES tasks(id), path TEXT PRIMARY KEY, sha256 TEXT NOT NULL);
          PRAGMA user_version = 1;
        `);
        if (version < 2) this.db.exec(`
          ALTER TABLE attempts ADD COLUMN stage TEXT NOT NULL DEFAULT 'intent' CHECK(stage IN ('intent','invoked','observed','reconciled'));
          UPDATE attempts SET stage='observed' WHERE result IS NOT NULL;
          CREATE TABLE recovery_reviews(id TEXT PRIMARY KEY, task_id TEXT REFERENCES tasks(id), attempt_id TEXT REFERENCES attempts(id), body TEXT NOT NULL);
          PRAGMA user_version = 2;
        `);
      })();
    } catch (error) { this.db.close(); throw error; }
  }
  save(state: Snapshot): void {
    this.db.transaction(() => {
      this.db.prepare('INSERT OR IGNORE INTO sessions VALUES (?,?,?)').run(state.sessionId, state.repository, state.branch);
      this.db.prepare('INSERT INTO tasks VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET snapshot=excluded.snapshot')
        .run(state.id, state.sessionId, JSON.stringify(state));
      if (state.plan) this.db.prepare('INSERT OR IGNORE INTO plans VALUES (?,?,?)').run(state.id, state.plan.revision, JSON.stringify(state.plan));
      for (const approval of state.approvals) this.db.prepare('INSERT OR IGNORE INTO approvals VALUES (?,?,?,?)')
        .run(approval.id, state.id, approval.revision, JSON.stringify(approval));
    })();
  }
  intent(id: string, task: string, action: unknown): void {
    this.db.prepare('INSERT INTO attempts(id,task_id,intent) VALUES (?,?,?)').run(id, task, JSON.stringify(action));
  }
  invoked(id: string): void {
    if (this.db.prepare("UPDATE attempts SET stage='invoked' WHERE id=? AND stage='intent' AND result IS NULL").run(id).changes !== 1) throw new Error('Invocation has no pending intent');
  }
  result(id: string, result: unknown): void {
    const changed = this.db.prepare("UPDATE attempts SET result=?,stage='observed' WHERE id=? AND result IS NULL").run(JSON.stringify(result), id);
    if (changed.changes !== 1) throw new Error('Missing or already completed intent');
  }
  inspectRecovery(task: string, directory: string): RecoveryInspection {
    if (existsSync(directory)) {
      const info = lstatSync(directory);
      if (!info.isDirectory() || info.isSymbolicLink() || realpathSync(directory).toLowerCase() !== resolve(directory).toLowerCase()) throw new Error('Physical artifact directory required');
    }
    const row = this.db.prepare('SELECT snapshot,session_id FROM tasks WHERE id=?').get(task) as { snapshot: string; session_id: string } | undefined;
    if (!row) throw new Error('Task not found');
    const snapshot = parseSnapshot(JSON.parse(row.snapshot));
    if (snapshot.id !== task || snapshot.sessionId !== row.session_id) throw new Error('Task identity mismatch');
    const session = this.db.prepare('SELECT repository,branch FROM sessions WHERE id=?').get(snapshot.sessionId) as { repository: string; branch: string };
    if (session.repository !== snapshot.repository || session.branch !== snapshot.branch) throw new Error('Session identity mismatch');
    if (snapshot.plan) {
      const plan = this.db.prepare('SELECT body FROM plans WHERE task_id=? AND revision=?').get(task, snapshot.plan.revision) as { body: string } | undefined;
      if (!plan || plan.body !== JSON.stringify(snapshot.plan)) throw new Error('Plan authority mismatch');
    }
    const approvals = this.db.prepare('SELECT body FROM approvals WHERE task_id=? ORDER BY id').all(task) as { body: string }[];
    const expected = [...snapshot.approvals].sort((a, b) => a.id.localeCompare(b.id));
    const actual = approvals.map(a => JSON.parse(a.body) as { id: string }).sort((a, b) => a.id.localeCompare(b.id));
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('Approval authority mismatch');
    const attempts = this.db.prepare('SELECT id,intent,result,stage FROM attempts WHERE task_id=? ORDER BY id').all(task) as { id: string; intent: string; result: string | null; stage: string }[];
    const refs = this.db.prepare('SELECT path,sha256 FROM evidence ORDER BY path').all() as ArtifactReference[];
    const issues = inspectArtifacts(directory, refs);
    for (const attempt of attempts) {
      const intent: unknown = JSON.parse(attempt.intent);
      if (!intent || typeof intent !== 'object') throw new Error('Invalid persisted intent');
      parseAction('action' in intent ? intent.action : intent);
      let uncertain = attempt.result === null;
      if (attempt.result !== null) {
        const result: unknown = JSON.parse(attempt.result);
        if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('Invalid persisted observation');
        if ('status' in result && result.status === 'uncertain') uncertain = true;
        else if ('status' in result && result.status === 'not-invoked') {
          if (!('reason' in result) || typeof result.reason !== 'string') throw new Error('Invalid non-invocation evidence');
        } else if ('status' in result && result.status === 'reconciled' && attempt.stage === 'reconciled') {
          const review = this.db.prepare('SELECT body FROM recovery_reviews WHERE task_id=? AND attempt_id=?').get(task, attempt.id) as { body: string } | undefined;
          if (!review || !('note' in result) || JSON.parse(review.body).note !== result.note) throw new Error('Reconciliation authority mismatch');
        } else parseResult(result);
      }
      if (uncertain) {
        issues.push(`${attempt.stage === 'intent' ? 'No invocation recorded' : 'Effects uncertain'}: ${attempt.id}; inspect before explicit reconciliation`);
      }
    }
    if (snapshot.outcome === 'verified' && (!snapshot.report || !refs.some(r => r.path === snapshot.report))) issues.push('Verified outcome lacks required artifact reference');
    let inventory: unknown;
    try { inventory = readdirSync(directory).sort().map(name => {
      const path = join(directory, name); const info = lstatSync(path);
      if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 1048576) { issues.push(`Unsupported artifact entry: ${path}`); return [name, 'unsupported']; }
      return [name, createHash('sha256').update(readFileSync(path)).digest('hex')];
    }); }
    catch { inventory = 'unavailable'; }
    const fingerprint = createHash('sha256').update(JSON.stringify({ row, approvals, attempts, refs, inventory, issues })).digest('hex');
    const token = randomUUID(); this.inspections.set(token, { task, directory, fingerprint });
    return { token, fingerprint, snapshot, issues };
  }
  acceptResume(task: string, token: string): Snapshot {
    const inspected = this.inspections.get(token); this.inspections.delete(token);
    if (!inspected || inspected.task !== task) throw new Error('Explicit current inspection required');
    const current = this.inspectRecovery(task, inspected.directory); this.inspections.delete(current.token);
    if (current.fingerprint !== inspected.fingerprint || current.issues.length) throw new Error('Recovery is stale or unresolved');
    return current.snapshot;
  }
  reconcileAttempt(task: string, attempt: string, note: string): void {
    if (!note.trim() || note.length > 4000) throw new Error('Inspection evidence required');
    this.db.transaction(() => {
      const prior = this.db.prepare('SELECT intent,result,stage FROM attempts WHERE task_id=? AND id=?').get(task, attempt);
      const changed = this.db.prepare("UPDATE attempts SET stage='reconciled',result=? WHERE task_id=? AND id=? AND (result IS NULL OR json_extract(result,'$.status')='uncertain')")
        .run(JSON.stringify({ status: 'reconciled', source: 'human-ui', note, at: new Date().toISOString() }), task, attempt);
      if (changed.changes !== 1) throw new Error('No uncertain attempt to reconcile');
      this.db.prepare('INSERT INTO recovery_reviews VALUES (?,?,?,?)').run(randomUUID(), task, attempt, JSON.stringify({ source: 'human-ui', note, prior }));
    })();
  }
  evidence(task: string, reference: { path: string; sha256: string }): void {
    this.db.prepare('INSERT INTO evidence VALUES (?,?,?)').run(task, reference.path, reference.sha256);
  }
  // Diagnostic records are untrusted evidence; only inspectRecovery validates restoration inputs.
  inspect(task: string): unknown {
    return {
      task: this.db.prepare('SELECT snapshot FROM tasks WHERE id=?').get(task),
      attempts: this.db.prepare('SELECT intent,result FROM attempts WHERE task_id=?').all(task),
      approvals: this.db.prepare('SELECT body FROM approvals WHERE task_id=?').all(task)
    };
  }
  exportFixture(task: string, reports: string, destination: string, sanitizer: Sanitizer): ArtifactReference {
    const source = realpathSync(dirname(reports)), target = resolve(destination);
    const fromSource = relative(source, target);
    if (!fromSource || (!fromSource.startsWith('..' + sep) && fromSource !== '..' && !isAbsolute(fromSource))
      || realpathSync(dirname(target)).toLowerCase() !== resolve(dirname(target)).toLowerCase()) throw new Error('Export must use a new physical directory outside source state');
    const reportInfo = lstatSync(reports);
    if (!reportInfo.isDirectory() || reportInfo.isSymbolicLink() || realpathSync(reports).toLowerCase() !== resolve(reports).toLowerCase()) throw new Error('Physical fixture report directory required');
    const document = this.db.transaction(() => {
      const inspection = this.inspectRecovery(task, reports);
      this.inspections.delete(inspection.token);
      const raw = this.inspect(task) as { attempts: { intent: string; result: string | null }[]; approvals: { body: string }[] };
      const refs = this.db.prepare('SELECT path,sha256 FROM evidence WHERE task_id=? ORDER BY path').all(task) as ArtifactReference[];
      if (refs.length > 1000 || inspectArtifacts(reports, refs).some(issue => !issue.startsWith('Orphan artifact:') && !issue.startsWith('Unfinalized artifact:'))) throw new Error('Evidence is missing, changed or unsafe');
      if (refs.reduce((sum, ref) => sum + lstatSync(ref.path).size, 0) > 16777216) throw new Error('Fixture export exceeds bounded artifact size');
      const artifacts = refs.map(ref => {
        const bytes = readFileSync(ref.path);
        if (createHash('sha256').update(bytes).digest('hex') !== ref.sha256) throw new Error('Evidence changed during export');
        return { name: basename(ref.path), sourceSha256: ref.sha256, report: JSON.parse(bytes.toString('utf8')) as unknown };
      });
      return { schema: 'fixture-evidence-export-v1', authority: 'Evidence only; grants no execution permission or resume approval', exportedAt: new Date().toISOString(),
        sourceFingerprint: inspection.fingerprint, snapshot: inspection.snapshot, issues: inspection.issues,
        attempts: raw.attempts.map(a => ({ intent: JSON.parse(a.intent) as unknown, result: a.result === null ? null : JSON.parse(a.result) as unknown })),
        approvals: raw.approvals.map(a => JSON.parse(a.body) as unknown), artifacts,
        limitations: ['Public synthetic fixture records only', 'Literal/token canary sanitization is not enterprise DLP', 'Sanitized export hashes differ from original source artifact hashes', 'Source state and uncertain effects are preserved; no replay or rollback'] };
    })();
    mkdirSync(target); // New-only destination; never overwrite or remove existing evidence.
    return writeReport(target, document, sanitizer);
  }
  close(): void { this.db.close(); }
}
