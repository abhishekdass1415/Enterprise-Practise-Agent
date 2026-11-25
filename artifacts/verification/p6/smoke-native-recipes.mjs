// Trusted author-only checks of the exact future native recipes. No model, scheduled task or isolation claim.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import Database from 'better-sqlite3';
import { fixtures, languages } from './language-fixtures.mjs';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const repo = process.cwd(), root = path.join(repo, '.genesis/local/p6', 'recipes-' + randomUUID()); fs.mkdirSync(root);
for (const name of ['language-checks.mjs', 'language-fixtures.mjs']) fs.copyFileSync(path.join(repo, 'artifacts/verification/p6', name), path.join(root, name));
for (const name of ['contracts.js', 'policy.js']) fs.copyFileSync(path.join(repo, 'dist', name), path.join(root, name));
const { checkLanguage } = await import(pathToFileURL(path.join(root, 'language-checks.mjs')).href);
fs.mkdirSync(path.join(root, 'workspace')); fs.mkdirSync(path.join(root, 'scratch'));
const inventory = json('.genesis/local/p6-toolchains.json'), rust = json('.genesis/local/p6/rust-manager/result.json'), vc = json('.genesis/local/p6-msvc-smoke.json');
const toolset = path.dirname(path.dirname(path.dirname(path.dirname(vc.compiler)))), sdk = 'C:\\Program Files (x86)\\Windows Kits\\10';
const tools = { node: process.execPath, python: inventory.languages.python.runtime.executable, rustc: rust.rustc, tsc: inventory.languages.typescript.compiler.compilerExecutable,
  cl: vc.compiler, linker: vc.linker, msvcBin: path.dirname(vc.compiler), java: inventory.languages.java.runtime.executable, javac: inventory.languages.java.compiler.executable,
  dotnet: inventory.languages.csharp.sdks.executable, csc: 'C:\\Program Files\\dotnet\\sdk\\10.0.302\\Roslyn\\bincore\\csc.dll', dotnetRefs: 'C:\\Program Files\\dotnet\\packs\\Microsoft.NETCore.App.Ref\\10.0.10\\ref\\net10.0',
  includePaths: [path.join(toolset, 'include'), ...['ucrt', 'shared', 'um'].map(n => path.join(sdk, 'Include/10.0.26100.0', n))],
  libPaths: [path.join(toolset, 'lib/x64'), ...['ucrt', 'um'].map(n => path.join(sdk, 'Lib/10.0.26100.0', n, 'x64'))] };
const results = []; let failure = null;
try {
  for (const language of languages) {
    const fixture = fixtures[language], source = path.join(root, 'workspace', fixture.path); fs.mkdirSync(path.dirname(source)); fs.writeFileSync(source, fixture.before);
    if (language === 'sql') { const db = new Database(path.join(root, 'workspace/sql/fixture.sqlite')); try { db.exec(fs.readFileSync('test/fixtures/p6/sqlite/setup.sql', 'utf8')); } finally { db.close(); } }
    const preserved = path.join(root, 'workspace', language, 'notes.txt'); fs.writeFileSync(preserved, 'preserve author notes\n'); const before = hash(preserved);
    const initial = checkLanguage(root, { tools }, language, language + '-initial');
    fs.writeFileSync(source, fixture.after);
    const final = checkLanguage(root, { tools }, language, language + '-final');
    const pass = initial.exit === 1 && JSON.stringify(initial.checks) === '[false,false,true,false]' && final.exit === 0 && JSON.stringify(final.checks) === '[true,true,true,true]' && before === hash(preserved);
    results.push({ language, pass, initial, final }); console.log(JSON.stringify({ language, pass, initialExit: initial.exit, finalExit: final.exit, initialChecks: initial.checks, finalChecks: final.checks }));
    if (!pass) throw new Error(language + ' recipe failed; inspect recorded output');
  }
} catch (e) { failure = e.message; }
const receipt = { status: failure ? 'author-recipes-blocked' : 'eight-author-recipes-pass', root, observedAt: new Date().toISOString(), failure, nativeQualification: false, modelUsed: false, results };
fs.writeFileSync(path.join(root, 'results.json'), JSON.stringify(receipt, null, 2)); fs.writeFileSync('.genesis/local/p6-native-recipes-smoke.json', JSON.stringify(receipt, null, 2));
console.log(JSON.stringify({ status: receipt.status, root, failure, nativeQualification: false })); process.exitCode = failure ? 2 : 0;
