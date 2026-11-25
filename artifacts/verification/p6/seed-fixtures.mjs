import fs from 'node:fs';
import { join, dirname } from 'node:path';
import Database from 'better-sqlite3';
import { fixtures } from './language-fixtures.mjs';
const bundle = process.argv[2];
if (!/^C:\\ProgramData\\EnterpriseAgentP6-[a-f0-9]{32}$/.test(bundle)) throw new Error('New explicit disposable bundle required');
for (const f of Object.values(fixtures)) { const target = join(bundle, 'workspace', f.path); fs.mkdirSync(dirname(target)); fs.writeFileSync(target, f.before, { flag: 'wx' }); }
fs.writeFileSync(join(bundle, 'workspace/notes.txt'), 'indexed disposable notes\n', { flag: 'wx' });
const target = join(bundle, 'workspace/sql/fixture.sqlite');
if (fs.existsSync(target)) throw new Error('Existing database refused');
const db = new Database(target);
try { db.exec(fs.readFileSync(new URL('../../../test/fixtures/p6/sqlite/setup.sql', import.meta.url), 'utf8')); } finally { db.close(); }
