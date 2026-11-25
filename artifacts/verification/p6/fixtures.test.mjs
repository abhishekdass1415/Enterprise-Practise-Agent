import test from 'node:test';
import assert from 'node:assert/strict';
import { fixtures, languages, validateSource, parseLanguageAction } from './language-fixtures.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { observeDispatchControl } from '../p3/dispatch-control.mjs';
import { controlRecord, renewControl, validPriorControl } from './control-record.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { actionReads } from './action-read-policy.mjs';
test('each action selects only its language inventory; read/edit and Git exclude unrelated toolchains', () => {
  const vc='C:\\Program Files\\MSVC', sdk='C:\\Program Files (x86)\\SDK', dotnet='C:\\Program Files\\dotnet', git='C:\\Program Files\\Git';
  const roots=[vc+'\\bin',vc+'\\include',sdk+'\\ucrt',sdk+'\\shared',sdk+'\\um',sdk+'\\libs',dotnet+'\\shared', 'C:\\Program Files\\Java\\jdk-24\\bin',git];
  const runtimeReadFiles=['node_modules\\better-sqlite3\\lib\\index.js','runtime\\python\\python.exe','runtime\\python\\Lib\\json\\__init__.py','runtime\\python\\Lib\\unneeded.py','runtime\\rust\\bin\\rustc.exe','runtime\\typescript\\tsc.exe'];
  const m={readonlyRoots:roots,runtimeReadFiles,pythonReadFiles:runtimeReadFiles.slice(1,3),externalReadFiles:roots.flatMap(p=>[p+'\\tool.dll']).concat([git+'\\cmd\\git.exe',git+'\\mingw64\\bin\\git.exe',dotnet+'\\dotnet.exe']),git:git+'\\cmd\\git.exe',tools:{msvcBin:vc+'\\bin',includePaths:roots.slice(1,5),libPaths:[sdk+'\\libs'],dotnet:dotnet+'\\dotnet.exe'}};
  for(const language of languages){
    const verify=actionReads(m,{kind:'verify',language});
    assert.ok(verify.externalFiles.every(f=>m.externalReadFiles.includes(f)));assert.ok(verify.runtimeFiles.every(f=>runtimeReadFiles.includes(f)));
    for(const kind of ['read','edit']){
      const a=kind==='edit'?{kind,language,beforeSha256:'a'.repeat(64),content:fixtures[language].after}:{kind,language};
      const r=actionReads(m,a);assert.deepEqual(r.roots,[]);assert.deepEqual(r.externalFiles,[]);assert.deepEqual(r.runtimeFiles,[runtimeReadFiles[0]]);
    }
  }
  const py=actionReads(m,{kind:'verify',language:'python'});assert.deepEqual(py.externalFiles,[]);assert.equal(py.runtimeFiles.includes(runtimeReadFiles[3]),false);assert.equal(py.runtimeFiles.includes(runtimeReadFiles[4]),false);
  const c=actionReads(m,{kind:'verify',language:'c'});assert.equal(c.roots.includes(sdk+'\\um'),false);assert.equal(c.roots.includes(sdk+'\\shared'),false);
  const diff=actionReads(m,{kind:'diff',language:'python'});assert.equal(diff.externalFiles.length,2);assert.ok(diff.externalFiles.every(p=>p.startsWith(git)));
  assert.throws(()=>actionReads({...m,tools:{...m.tools,msvcBin:'C:\\Users\\private'}},{kind:'verify',language:'c'}));
  assert.throws(()=>actionReads({...m,pythonReadFiles:['runtime\\python\\not-in-inventory.py']},{kind:'verify',language:'python'}));
});
test('real Windows reader lock defers only a valid heartbeat and recovers after release', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'EnterpriseAgentP6-lock-')), file = path.join(root, 'lease.json');
  const initial = controlRecord('a'.repeat(32), 'lock-test', 1, true);
  const literal = v => "'" + v.replaceAll("'", "''") + "'";
  const script = `$ErrorActionPreference='Stop';$p=${literal(file)};$v=${literal(JSON.stringify(initial))}|ConvertFrom-Json;$v.expiresAt=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()+4000;[IO.File]::WriteAllText($p,($v|ConvertTo-Json -Compress),[Text.UTF8Encoding]::new($false));$h=[IO.File]::Open($p,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::Read);try{[Console]::WriteLine('locked');[Console]::Out.Flush();$null=[Console]::ReadLine()}finally{$h.Dispose()}`;
  const child = spawn(path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const closed = new Promise((resolve, reject) => { child.once('close', resolve); child.once('error', reject); });
  try {
    await new Promise((resolve, reject) => {
      let output = ''; const timer = setTimeout(() => reject(new Error('Reader lock did not initialize')), 10000);
      child.stdout.on('data', b => { output += b; if (output.includes('locked')) { clearTimeout(timer); resolve(); } });
      child.once('error', e => { clearTimeout(timer); reject(e); });
      child.once('close', () => { clearTimeout(timer); reject(new Error('Reader exited before lock observation')); });
    });
    const before = fs.readFileSync(file, 'utf8');
    assert.equal(renewControl(file, controlRecord(initial.nonce, initial.epoch, 2, true)), false);
    assert.equal(fs.readFileSync(file, 'utf8'), before); // No timestamp extension when publication failed.
    assert.throws(() => renewControl(file, controlRecord(initial.nonce, initial.epoch, 3, false))); // Revocation cannot inherit an active lease.
  } finally { child.stdin.end('\n'); await closed; }
  assert.equal(renewControl(file, controlRecord(initial.nonce, initial.epoch, 4, true)), true);
  const observed = observeDispatchControl(file, initial.nonce); try { observed.assertActive(); } finally { observed.close(); }
  const next = controlRecord(initial.nonce, initial.epoch, 5, true), now = Date.now();
  for (const patch of [{nonce:'b'.repeat(32)},{epoch:'other'},{active:false},{sequence:6},{sequence:0},{expiresAt:now},{expiresAt:now+1000},{expiresAt:now+6000},{extra:true}]) assert.equal(!!validPriorControl({...next,...patch}, next, now), false);
});
import { Worker } from 'node:worker_threads';
import { publishJson } from './publish-json.mjs';
test('concurrent readers see complete JSON messages and existing messages are preserved', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'EnterpriseAgentP6-json-'));
  const helper = new URL('publish-json.mjs', import.meta.url).href;
  const code = `import {workerData} from 'node:worker_threads';import path from 'node:path';import {publishJson} from ${JSON.stringify(helper)};for(let i=0;i<40;i++){publishJson(path.join(workerData,'message-'+i+'.json'),{id:i,payload:'x'.repeat(65536)});await new Promise(r=>setTimeout(r,2));}`;
  const worker = new Worker(new URL('data:text/javascript,' + encodeURIComponent(code)), { workerData: root });
  let done = false, workerError = null, concurrent = false;
  const finished = new Promise(resolve => { worker.once('error', e => { workerError = e; done = true; resolve(); }); worker.once('exit', code => { if (code !== 0) workerError ??= new Error('Writer failed'); done = true; resolve(); }); });
  const seen = new Set();
  while (!done) {
    for (const file of fs.readdirSync(root).filter(f => /^message-\d+\.json$/.test(f))) {
      const value = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
      assert.equal(file, 'message-' + value.id + '.json'); assert.equal(value.payload.length, 65536); seen.add(file); concurrent = true;
    }
    await new Promise(r => setTimeout(r, 1));
  }
  await finished; if (workerError) throw workerError;
  for (const file of fs.readdirSync(root).filter(f => /^message-\d+\.json$/.test(f))) {
    const value = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    assert.equal(file, 'message-' + value.id + '.json'); assert.equal(value.payload.length, 65536); seen.add(file);
  }
  assert.equal(concurrent, true); assert.equal(seen.size, 40);
  const first = path.join(root, 'message-0.json'), before = fs.readFileSync(first, 'utf8');
  assert.throws(() => publishJson(first, { replaced: true }), /already published/); assert.equal(fs.readFileSync(first, 'utf8'), before);
  const malformed = path.join(root, 'malformed.json'); fs.writeFileSync(malformed, '');
  assert.throws(() => JSON.parse(fs.readFileSync(malformed, 'utf8')), SyntaxError); // The former visible-empty-file failure.
});
test('worker startup failures record their stage before readiness without dispatch', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'EnterpriseAgentP6-startup-'));
  for (const name of ['reports', 'requests', 'scratch']) fs.mkdirSync(path.join(root, name));
  for (const name of ['worker.mjs', 'language-fixtures.mjs', 'publish-json.mjs', 'action-read-policy.mjs']) fs.copyFileSync(new URL(name, import.meta.url), path.join(root, name));
  fs.copyFileSync(new URL('../p3/dispatch-control.mjs', import.meta.url), path.join(root, 'dispatch-control.mjs'));
  fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify({ nonce: 'a'.repeat(32), purpose: 'p6-disposable-languages', workerSid: 'deliberately-not-current-user' }));
  const child = spawnSync(process.execPath, [path.join(root, 'worker.mjs')], { windowsHide: true, timeout: 10000 });
  assert.equal(child.status, 1);
  const failure = JSON.parse(fs.readFileSync(path.join(root, 'reports/startup-failure.json'), 'utf8'));
  assert.equal(failure.stage, 'identity'); assert.equal(failure.nonce, 'a'.repeat(32));
  assert.equal(fs.existsSync(path.join(root, 'reports/ready.json')), false);
  assert.equal(fs.readdirSync(path.join(root, 'requests')).length, 0);
  assert.equal(fs.readdirSync(path.join(root, 'scratch')).length, 0);
});
test('P6 lease satisfies the real worker contract; former eight-second lease is rejected', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'EnterpriseAgentP6-lease-')), file = path.join(root, 'lease.json'), nonce = 'a'.repeat(32);
  const record = controlRecord(nonce, 'test-epoch', 1, true);
  fs.writeFileSync(file, JSON.stringify({ ...record, expiresAt: Date.now() + 8000 }));
  assert.throws(() => observeDispatchControl(file, nonce), /unavailable or revoked/);
  fs.writeFileSync(file, JSON.stringify(record));
  const observed = observeDispatchControl(file, nonce);
  try {
    observed.assertActive();
    fs.writeFileSync(file, JSON.stringify(controlRecord(nonce, 'test-epoch', 2, true))); observed.assertActive();
    fs.writeFileSync(file, JSON.stringify(controlRecord(nonce, 'test-epoch', 3, false)));
    assert.throws(() => observed.assertActive(), /unavailable or revoked/);
  } finally { observed.close(); }
});
test('eight fixed targets reject authority, commands, arbitrary source and unbound edits', () => {
  assert.equal(languages.length, 8); assert.equal(new Set(Object.values(fixtures).map(f => f.path)).size, 8);
  for (const language of languages) {
    const f = fixtures[language]; validateSource(language, f.before); validateSource(language, f.after);
    const action = { kind: 'edit', language, beforeSha256: 'a'.repeat(64), content: f.after };
    assert.deepEqual(parseLanguageAction(action), action);
    for (const candidate of [{ ...action, approved: true }, { ...action, path: '../notes.txt' }, { ...action, beforeSha256: null },
      { ...action, content: f.after + '\nmalicious();' }, { kind: 'shell', language }, { ...action, language: 'sql-server' }, { ...action, content: '' }]) assert.throws(() => parseLanguageAction(candidate));
  }
  for (const sql of ['ATTACH DATABASE "shared.db" AS x;', 'DROP TABLE cases;', 'SELECT a+b AS actual,expected FROM cases ORDER BY id; DELETE FROM cases;']) assert.throws(() => validateSource('sql', sql));
  assert.throws(() => validateSource('python', 'defadd(a,b):returna+b'));
});
