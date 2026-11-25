// Trusted fixed author diagnostic only; not native/model qualification.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const installed = json('.genesis/local/p6/cxx-retry/result.json');
if (installed.exitCode !== 0 || installed.restartRequired) throw new Error('Completed prerequisite setup without pending restart required');
const vc = 'C:\\Program Files\\Microsoft Visual Studio\\18\\Community\\VC';
const version = fs.readFileSync(path.join(vc, 'Auxiliary/Build/Microsoft.VCToolsVersion.default.txt'), 'utf8').trim();
if (!/^14\.51\.\d+$/.test(version)) throw new Error('Observed MSVC candidate changed; inspect instead of substituting');
const compiler = path.join(vc, 'Tools/MSVC', version, 'bin/Hostx64/x64/cl.exe');
const linker = path.join(vc, 'Tools/MSVC', version, 'bin/Hostx64/x64/link.exe');
const vcvars = path.join(vc, 'Auxiliary/Build/vcvars64.bat');
const sdk = 'C:\\Program Files (x86)\\Windows Kits\\10';
for (const f of [compiler, linker, vcvars, path.join(sdk, 'Lib/10.0.26100.0/um/x64/kernel32.lib'), path.join(sdk, 'Lib/10.0.26100.0/ucrt/x64/ucrt.lib')]) if (!fs.existsSync(f)) throw new Error('MSVC/SDK prerequisite missing');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'EnterpriseAgentP6-msvc-'));
if (!/^[A-Za-z]:[\\A-Za-z0-9 _.\-]+$/.test(root)) throw new Error('Unsupported diagnostic path');
const results = [];
for (const language of ['c', 'cpp']) {
  const cwd = path.join(root, language); fs.mkdirSync(cwd);
  const source = path.join(cwd, 'add.' + language), checker = path.join(cwd, 'check.' + language);
  fs.writeFileSync(source, 'int add(int a,int b){return a-b;}\n');
  fs.writeFileSync(checker, `#include <stdio.h>\n#include "add.${language}"\nint main(void){int checks[4]={add(2,3)==5,add(-1,1)==0,add(0,0)==0,add(7,-3)==4};int failed=0;printf("{\\"checks\\":[");for(int i=0;i<4;i++){printf("%s%s",i?",":"",checks[i]?"true":"false");if(!checks[i])failed=1;}printf("]}\\n");return failed;}\n`);
  const notes = path.join(cwd, 'notes.txt'); fs.writeFileSync(notes, 'preserve author diagnostic notes\n'); const notesHash = hash(notes);
  const attempts = [];
  for (const attempt of [1, 2]) {
    if (attempt === 2) fs.writeFileSync(source, 'int add(int a,int b){return a+b;}\n');
    const object = path.join(cwd, `check-${attempt}.obj`), executable = path.join(cwd, `check-${attempt}.exe`), batch = path.join(cwd, `run-${attempt}.cmd`);
    const flags = language === 'c' ? '/TC /std:c17' : '/TP /std:c++20';
    fs.writeFileSync(batch, `@echo off\r\ncall "${vcvars}" 10.0.26100.0 >nul\r\nif errorlevel 1 exit /b 90\r\n"${compiler}" /nologo /W4 /WX /MT ${flags} /Fo"${object}" /Fe"${executable}" "${checker}"\r\nif errorlevel 1 exit /b 91\r\n"${executable}"\r\nexit /b %ERRORLEVEL%\r\n`);
    const observed = spawnSync(process.env.ComSpec ?? 'C:\\Windows\\System32\\cmd.exe', ['/d', '/s', '/c', `""${batch}""`], { cwd, encoding: 'utf8', windowsHide: true, windowsVerbatimArguments: true, timeout: 20000, maxBuffer: 65536 });
    const output = String(observed.stdout ?? ''), checksLine = output.split(/\r?\n/).find(line => line.startsWith('{"checks":'));
    const checks = checksLine ? JSON.parse(checksLine).checks : null;
    attempts.push({ attempt, exit: observed.status, error: observed.error?.code ?? null, stdout: output.slice(0, 8000), stderr: String(observed.stderr ?? '').slice(0, 8000), checks });
  }
  const pass = attempts[0].exit === 1 && attempts[1].exit === 0 && attempts.every(a => !a.error) && JSON.stringify(attempts[1].checks) === '[true,true,true,true]' && hash(notes) === notesHash;
  results.push({ language, pass, attempts, notesPreserved: hash(notes) === notesHash });
}
const receipt = { status: results.every(r => r.pass) ? 'msvc-c-cpp-author-smoke-pass' : 'failed-or-blocked', observedAt: new Date().toISOString(), root,
  compiler, compilerSha256: hash(compiler), linker, linkerSha256: hash(linker), vcvars, vcvarsSha256: hash(vcvars), toolset: version, sdkVersion: '10.0.26100.0', nativeQualification: false, modelUsed: false, results };
fs.writeFileSync(path.join(root, 'results.json'), JSON.stringify(receipt, null, 2));
fs.writeFileSync('.genesis/local/p6-msvc-smoke.json', JSON.stringify(receipt, null, 2));
console.log(JSON.stringify({ status: receipt.status, toolset: version, sdkVersion: receipt.sdkVersion, root, nativeQualification: false, results: results.map(r => ({ language: r.language, pass: r.pass, attempts: r.attempts.map(a => ({ exit: a.exit, error: a.error, checks: a.checks, stderr: a.stderr })) })) }, null, 2));
process.exitCode = results.every(r => r.pass) ? 0 : 1;
