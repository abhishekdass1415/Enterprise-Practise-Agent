import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import Database from 'better-sqlite3';
import { fixtures, validateSource } from './language-fixtures.mjs';
import { parseLocalSqliteCheck } from './contracts.js';
import { localSqliteFixtureTarget } from './policy.js';

// All commands and check programs are application-owned; model text is never shell text.
export function checkLanguage(bundle, manifest, language, id) {
  const t = manifest.tools, source = path.join(bundle, 'workspace', fixtures[language].path);
  validateSource(language, fs.readFileSync(source, 'utf8'));
  const out = path.join(bundle, 'scratch', id); fs.mkdirSync(out);
  const env = { SystemRoot: process.env.SystemRoot, WINDIR: process.env.SystemRoot, TEMP: out, TMP: out,
    DOTNET_CLI_HOME: out, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1',
    DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE: '1', DOTNET_MULTILEVEL_LOOKUP: '0', DOTNET_ROLL_FORWARD: 'Disable',
    CARGO_NET_OFFLINE: 'true', PATH: t.msvcBin + ';' + path.join(process.env.SystemRoot, 'System32') };
  const commands = [];
  const run = (exe, args) => {
    const r = spawnSync(exe, args, { cwd: out, env, encoding: 'utf8', windowsHide: true, timeout: 20000, maxBuffer: 65536 });
    const value = { executable: exe, args, exit: r.status, error: r.error?.code ?? null, stdout: String(r.stdout ?? ''), stderr: String(r.stderr ?? '') };
    commands.push(value); return value;
  };
  const file = (name, content) => { const p = path.join(out, name); fs.writeFileSync(p, content, { flag: 'wx' }); return p; };
  const expr = 'add(2,3)==5,add(-1,1)==0,add(0,0)==0,add(7,-3)==4';
  if (language === 'sql') {
    const target = localSqliteFixtureTarget(path.join(bundle, 'workspace/sql'), path.join(bundle, 'workspace/sql/fixture.sqlite'));
    const sql = parseLocalSqliteCheck(fs.readFileSync(source, 'utf8'));
    const db = new Database(target, { readonly: true, fileMustExist: true });
    try { const rows = db.prepare(sql).all(); if (rows.length !== 4) throw new Error('Four fixed SQL rows required'); return { exit: rows.every(r => r.actual === r.expected) ? 0 : 1, checks: rows.map(r => r.actual === r.expected), commands: [], database: 'disposable-readonly' }; }
    finally { db.close(); }
  }
  if (language === 'python') {
    const check = file('check.py', 'import json,sys\nns={}\nexec(compile(open(sys.argv[1]).read(),"add.py","exec"),{"__builtins__":{}},ns)\nadd=ns["add"]\nchecks=[' + expr + ']\nprint(json.dumps({"checks":checks}))\nraise SystemExit(0 if all(checks) else 1)\n');
    run(t.python, ['-I', '-S', '-B', check, source]);
  } else if (language === 'typescript') {
    // Explicit files, no project discovery, plugins, ambient types or dependency resolution.
    fs.mkdirSync(path.join(out, 'empty-types'));
    fs.mkdirSync(path.join(out, 'compiled'));
    fs.writeFileSync(path.join(out, 'compiled/package.json'), '{"type":"commonjs"}', { flag: 'wx' });
    const r = run(t.tsc, ['--ignoreConfig', '--strict', '--target', 'ES2022', '--lib', 'ES2022', '--module', 'commonjs', '--typeRoots', path.join(out, 'empty-types'), '--outDir', path.join(out, 'compiled'), source]);
    if (r.exit === 0) run(t.node, ['-e', `const {add}=require(process.argv[1]);const checks=[${expr.replaceAll('==', '===')}];console.log(JSON.stringify({checks}));if(checks.some(v=>!v))process.exitCode=1;`, path.join(out, 'compiled/add.js')]);
  } else if (language === 'java') {
    const check = file('Check.java', `public class Check {public static void main(String[] args){boolean[] checks={${expr.replaceAll('add(', 'Add.sum(')}};System.out.println("{\\"checks\\":"+java.util.Arrays.toString(checks)+"}");for(boolean b:checks)if(!b)System.exit(1);}}`);
    if (run(t.javac, ['-proc:none', '-d', out, source, check]).exit === 0) run(t.java, ['-cp', out, 'Check']);
  } else if (language === 'csharp') {
    const check = file('Check.cs', `using System;public static class Check {public static int Main(){bool[] checks={${expr.replaceAll('add(', 'Add.Sum(')}};Console.WriteLine("{\\"checks\\":["+string.Join(",",Array.ConvertAll(checks,v=>v?"true":"false"))+"]}");foreach(bool b in checks)if(!b)return 1;return 0;}}`);
    const assembly = path.join(out, 'check.dll');
    const refs = fs.readdirSync(t.dotnetRefs).filter(n => n.endsWith('.dll')).map(n => '-reference:' + path.join(t.dotnetRefs, n));
    file('check.runtimeconfig.json', JSON.stringify({ runtimeOptions: { tfm: 'net10.0', framework: { name: 'Microsoft.NETCore.App', version: '10.0.10' }, rollForward: 'Disable' } }));
    if (run(t.dotnet, ['exec', t.csc, '-noconfig', '-nostdlib+', '-target:exe', '-out:' + assembly, ...refs, source, check]).exit === 0) run(t.dotnet, [assembly]);
  } else {
    const executable = path.join(out, 'check.exe');
    const libs = t.libPaths.map(v => '/LIBPATH:' + v);
    let compiled;
    if (language === 'rust') {
      const check = file('check.rs', `#[path=${JSON.stringify(source)}] mod add;fn main(){let checks=[${expr.replaceAll('add(', 'add::add(')}];println!("{{\\"checks\\":[{},{},{},{}]}}",checks[0],checks[1],checks[2],checks[3]);if checks.iter().any(|v| !v){std::process::exit(1);}}`);
      compiled = run(t.rustc, ['--edition=2024', '-C', 'linker=' + t.linker, ...libs.flatMap(v => ['-C', 'link-arg=' + v]), '-o', executable, check]);
    } else {
      const check = file('check.' + language, `#include <stdio.h>\n#include "${source.replaceAll('\\', '/')}"\nint main(void){int checks[4]={${expr}};int failed=0;printf("{\\"checks\\":[");for(int i=0;i<4;i++){printf("%s%s",i?",":"",checks[i]?"true":"false");if(!checks[i])failed=1;}printf("]}\\n");return failed;}`);
      compiled = run(t.cl, ['/nologo', '/W4', '/WX', '/MT', language === 'c' ? '/TC' : '/TP', language === 'c' ? '/std:c17' : '/std:c++20', ...t.includePaths.map(v => '/I' + v), '/Fo' + path.join(out, 'check.obj'), '/Fe' + executable, check, '/link', ...libs]);
    }
    if (compiled.exit === 0) run(executable, []);
  }
  const last = commands.at(-1); let checks = null;
  try { checks = JSON.parse(last.stdout.trim()).checks; } catch { /* Compiler/runtime failures are never passing checks. */ }
  return { exit: last.exit, checks, commands, error: commands.some(r => r.error !== null) };
}
