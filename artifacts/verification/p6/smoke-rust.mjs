// Fixed trusted author diagnostic; no Cargo packages, model calls or native worker qualification.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const rust = json('.genesis/local/p6/rust-manager/result.json'), vc = json('.genesis/local/p6-msvc-smoke.json');
if (rust.status !== 'isolated-rust-installed-not-qualified' || rust.toolchain !== '1.100.0-x86_64-pc-windows-msvc' || hash(rust.rustc) !== rust.rustcSha256 || hash(vc.linker) !== vc.linkerSha256) throw new Error('Explicit diagnostic pins differ');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'EnterpriseAgentP6-rust-'));
if (!/^[A-Za-z]:[\\A-Za-z0-9 _.\-]+$/.test(root)) throw new Error('Unsupported diagnostic path');
const source = path.join(root, 'add.rs'), checker = path.join(root, 'check.rs'), notes = path.join(root, 'notes.txt');
fs.writeFileSync(source, 'pub fn add(a:i32,b:i32)->i32{a-b}\n'); fs.writeFileSync(notes, 'preserve author diagnostic notes\n'); const notesHash = hash(notes);
fs.writeFileSync(checker, 'mod add;fn main(){let checks=[add::add(2,3)==5,add::add(-1,1)==0,add::add(0,0)==0,add::add(7,-3)==4];println!("{{\\"checks\\":[{},{},{},{}]}}",checks[0],checks[1],checks[2],checks[3]);if checks.iter().any(|v| !v){std::process::exit(1);}}\n');
const attempts = [];
for (const attempt of [1, 2]) {
  if (attempt === 2) fs.writeFileSync(source, 'pub fn add(a:i32,b:i32)->i32{a+b}\n');
  const batch = path.join(root, `run-${attempt}.cmd`), executable = path.join(root, `check-${attempt}.exe`);
  fs.writeFileSync(batch, `@echo off\r\ncall "${vc.vcvars}" 10.0.26100.0 >nul\r\nif errorlevel 1 exit /b 90\r\n"${rust.rustc}" --edition=2024 -C linker="${vc.linker}" -o "${executable}" "${checker}"\r\nif errorlevel 1 exit /b 91\r\n"${executable}"\r\nexit /b %ERRORLEVEL%\r\n`);
  const observed = spawnSync(process.env.ComSpec ?? 'C:\\Windows\\System32\\cmd.exe', ['/d', '/s', '/c', `""${batch}""`], { cwd: root, windowsHide: true, windowsVerbatimArguments: true, encoding: 'utf8', timeout: 20000, maxBuffer: 65536, env: { ...process.env, CARGO_NET_OFFLINE: 'true' } });
  const stdout = String(observed.stdout ?? ''), line = stdout.split(/\r?\n/).find(v => v.startsWith('{"checks":'));
  attempts.push({ attempt, exit: observed.status, error: observed.error?.code ?? null, checks: line ? JSON.parse(line).checks : null, stdout: stdout.slice(0, 8000), stderr: String(observed.stderr ?? '').slice(0, 8000) });
}
const pass = attempts[0].exit === 1 && attempts[1].exit === 0 && attempts.every(r => !r.error) && JSON.stringify(attempts[1].checks) === '[true,true,true,true]' && hash(notes) === notesHash;
const receipt = { status: pass ? 'rust-author-smoke-pass' : 'failed-or-blocked', observedAt: new Date().toISOString(), root, toolchain: rust.toolchain, compilerSha256: rust.rustcSha256,
  attempts, notesPreserved: hash(notes) === notesHash, nativeQualification: false, modelUsed: false, cargoRegistryAccess: false };
fs.writeFileSync(path.join(root, 'results.json'), JSON.stringify(receipt, null, 2)); fs.writeFileSync('.genesis/local/p6-rust-smoke.json', JSON.stringify(receipt, null, 2));
console.log(JSON.stringify(receipt, null, 2)); process.exitCode = pass ? 0 : 1;
