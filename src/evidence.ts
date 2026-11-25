import { createHash, randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

// Fixture handling only: literal-secret policy plus common token canaries, not enterprise DLP.
export class Sanitizer {
  constructor(private readonly secrets: readonly string[]) {
    if (secrets.some(secret => !secret)) throw new Error('Empty secret rule');
  }
  clean(value: string): string {
    let clean = stripVTControlCharacters(value).replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '')
      .replace(/[\u202a-\u202e\u2066-\u2069]/g, '');
    for (const secret of [...this.secrets].sort((a, b) => b.length - a.length)) clean = clean.split(secret).join('[REDACTED]');
    clean = clean.replace(/\b(?:sk-|ghp_)[A-Za-z0-9_-]{8,}\b/g, '[REDACTED]');
    return clean;
  }
  // No partial output is exposed: join before matching so chunk boundaries cannot split secrets/escapes.
  chunks(values: readonly string[]): string { return this.clean(values.join('')); }
  json<T>(value: T): T {
    const visit = (v: unknown): unknown => {
      if (typeof v === 'string') return this.clean(v);
      if (Array.isArray(v)) return v.map(visit);
      if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [this.clean(k), visit(x)]));
      return v;
    };
    return visit(value) as T;
  }
}

export function writeReport(directory: string, report: unknown, sanitizer: Sanitizer): { path: string; sha256: string } {
  mkdirSync(directory, { recursive: true });
  const clean = sanitizer.json(report);
  const bytes = JSON.stringify(clean, null, 2) + '\n';
  const path = join(directory, `${randomUUID()}.json`);
  publishRecord(path, clean);
  return { path, sha256: createHash('sha256').update(bytes).digest('hex') };
}

export function publishRecord(path: string, record: unknown): void {
  // Unique message names, single trusted publisher; readers never see a partly written final name.
  const staging = path + '.pending';
  const fd = openSync(staging, 'wx');
  try { writeFileSync(fd, JSON.stringify(record, null, 2) + '\n'); fsyncSync(fd); } finally { closeSync(fd); }
  try { lstatSync(path); throw new Error('Existing record cannot be overwritten'); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  renameSync(staging, path);
}

export type ArtifactReference = { path: string; sha256: string };
export function inspectArtifacts(directory: string, references: readonly ArtifactReference[]): string[] {
  const issues: string[] = [];
  const root = resolve(directory);
  const referenced = new Set<string>();
  for (const reference of references) {
    const path = resolve(reference.path); referenced.add(path);
    try {
      const info = lstatSync(path);
      if (relative(root, path).startsWith('..') || dirname(path) !== root || !info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 1048576
        || dirname(realpathSync(path)) !== realpathSync(root)) throw new Error('outside approved artifact directory');
      if (createHash('sha256').update(readFileSync(path)).digest('hex') !== reference.sha256) issues.push(`Mismatched artifact: ${path}`);
    } catch { issues.push(`Missing or inaccessible artifact: ${path}`); }
  }
  try {
    for (const name of readdirSync(root)) {
      const path = join(root, name);
      if (name.endsWith('.pending')) issues.push(`Unfinalized artifact: ${path}`);
      else if (name.endsWith('.json') && !referenced.has(path)) issues.push(`Orphan artifact: ${path}`);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT' || references.length) issues.push('Artifact directory unavailable');
  }
  return issues;
}
