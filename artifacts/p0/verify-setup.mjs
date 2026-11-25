import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import Database from 'better-sqlite3';
import { Text } from 'ink';
import { createElement, isValidElement } from 'react';

const root = fileURLToPath(new URL('../../', import.meta.url));
const readJson = path => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex');
const manifest = readJson('package.json');
const lock = readJson('package-lock.json');
assert.equal(process.platform, 'win32', 'P0 qualifies native Windows only');
assert.equal(process.arch, 'x64', 'Other architectures require qualification');
assert.equal(process.versions.node.split('.')[0], '22');
assert.equal(manifest.private, true);
assert.equal(lock.name, manifest.name);
assert.equal(lock.version, manifest.version);
for (const group of ['dependencies', 'devDependencies']) {
  assert.deepEqual(lock.packages[''][group], manifest[group]);
  for (const [name, version] of Object.entries(manifest[group])) {
    assert.match(version, /^\d+\.\d+\.\d+$/, 'Direct versions must be exact');
    assert.equal(lock.packages[`node_modules/${name}`].version, version);
    assert.equal(readJson(`node_modules/${name}/package.json`).version, version);
  }
}
assert.ok(isValidElement(createElement(Text, null, 'Setup qualification')));
const local = resolve(root, 'artifacts/p0/local');
mkdirSync(local, { recursive: true });
const databasePath = resolve(local, `setup-${Date.now()}-${process.pid}.sqlite`);
const db = new Database(databasePath);
let sqliteVersion;
try {
  db.pragma('foreign_keys = ON');
  assert.equal(db.pragma('foreign_keys', { simple: true }), 1);
  db.exec('CREATE TABLE parent(id INTEGER PRIMARY KEY); CREATE TABLE child(parent_id INTEGER REFERENCES parent(id))');
  db.transaction(() => db.prepare('INSERT INTO parent VALUES (?)').run(1))();
  assert.equal(db.prepare('SELECT count(*) AS n FROM parent').get().n, 1);
  assert.throws(() => db.transaction(() => {
    db.prepare('INSERT INTO parent VALUES (?)').run(2);
    throw new Error('intentional rollback');
  })(), /intentional rollback/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM parent').get().n, 1);
  assert.throws(() => db.prepare('INSERT INTO child VALUES (?)').run(999), /FOREIGN KEY/);
  sqliteVersion = db.prepare('SELECT sqlite_version() AS version').get().version;
} finally { db.close(); }
const reopened = new Database(databasePath, { readonly: true });
try { assert.equal(reopened.prepare('SELECT count(*) AS n FROM parent').get().n, 1); }
finally { reopened.close(); }
const compilation = spawnSync(process.execPath, [
  resolve(root, 'node_modules/typescript/bin/tsc'), '-p', 'artifacts/p0/tsconfig.setup.json'
], { cwd: root, encoding: 'utf8' });
if (compilation.stdout) process.stdout.write(compilation.stdout);
if (compilation.stderr) process.stderr.write(compilation.stderr);
assert.ifError(compilation.error);
assert.equal(compilation.status, 0, 'Strict dependency type compilation failed');
const report = {
  status: 'pass', observedAt: new Date().toISOString(),
  runtime: { node: process.version, platform: process.platform, arch: process.arch },
  dependencies: manifest.dependencies, devDependencies: manifest.devDependencies,
  lockSha256: hash('package-lock.json'), sqliteVersion,
  checks: ['manifest-lock-installed-version agreement', 'Ink/React element imports',
    'SQLite on-disk commit and reopen', 'SQLite rollback', 'SQLite foreign-key rejection',
    'strict TypeScript dependency compilation'],
  limitations: ['No interactive terminal, product workflow, crash recovery, isolation or model qualification']
};
writeFileSync(resolve(local, 'setup-result.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
