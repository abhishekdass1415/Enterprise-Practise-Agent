// Fixed trusted author diagnostics. This does not run the model or qualify the Windows worker.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const inventory = json('.genesis/local/p6-toolchains.json');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'EnterpriseAgentP6-author-'));
const env = { ...process.env, TEMP: root, TMP: root, DOTNET_CLI_HOME: path.join(root, 'dotnet-state'), DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1', DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE: '1' };
for (const key of ['NODE_OPTIONS', 'JAVA_TOOL_OPTIONS', 'JDK_JAVA_OPTIONS', '_JAVA_OPTIONS']) delete env[key];
const results = [];
const run = (cwd, exe, args) => {
  const observed = spawnSync(exe, args, { cwd, env, encoding: 'utf8', windowsHide: true, timeout: 15000, maxBuffer: 65536 });
  return { executable: exe, args, exit: observed.status, error: observed.error?.code ?? null, stdout: String(observed.stdout ?? '').slice(0, 8000), stderr: String(observed.stderr ?? '').slice(0, 8000) };
};
const pinned = probe => { if (probe.status !== 'version-observed-not-qualified' || hash(probe.executable) !== probe.sha256) throw new Error('Explicit diagnostic candidate pin differs'); return probe.executable; };
function exercise(language, filename, wrong, correct, check, commands) {
  const cwd = path.join(root, language); fs.mkdirSync(cwd);
  fs.writeFileSync(path.join(cwd, filename), wrong); fs.writeFileSync(path.join(cwd, check.name), check.source);
  fs.writeFileSync(path.join(cwd, 'notes.txt'), 'pre-existing employee notes\n'); const notes = hash(path.join(cwd, 'notes.txt'));
  const before = hash(path.join(cwd, filename)); const initial = commands(cwd, 1);
  if (initial.at(-1)?.exit !== 1 || initial.some(r => r.error)) throw new Error(language + ' did not demonstrate the expected initial failed check');
  if (hash(path.join(cwd, filename)) !== before) throw new Error('Diagnostic baseline changed');
  fs.writeFileSync(path.join(cwd, filename), correct);
  const final = commands(cwd, 2);
  if (final.some(r => r.error || r.exit !== 0)) throw new Error(language + ' compilation/check failed');
  const parsed = JSON.parse(final.at(-1).stdout);
  if (!Array.isArray(parsed.checks) || parsed.checks.length !== 4 || parsed.checks.some(v => v !== true)) throw new Error('Four observed passing checks required');
  if (hash(path.join(cwd, 'notes.txt')) !== notes) throw new Error('Unrelated diagnostic file changed');
  results.push({ language, status: 'fixed-author-edit-check-pass', modelUsed: false, nativeQualification: false, initial, final, before, after: hash(path.join(cwd, filename)), notesPreserved: true });
}
let failed = null;
try {
  const python = pinned(inventory.languages.python.runtime);
  exercise('python', 'add.py', 'def add(a,b): return a-b\n', 'def add(a,b): return a+b\n', { name: 'check.py', source: 'from add import add\nimport json\nchecks=[add(2,3)==5,add(-1,1)==0,add(0,0)==0,add(7,-3)==4]\nprint(json.dumps({"checks":checks}))\nraise SystemExit(0 if all(checks) else 1)\n' }, cwd => [run(cwd, python, ['-I', '-S', '-B', '-c', 'import sys;sys.path.insert(0,sys.argv[1]);exec(compile(open(sys.argv[2]).read(),sys.argv[2],"exec"))', cwd, path.join(cwd, 'check.py')])]);
  const node = pinned(inventory.languages.typescript.runtime), tsc = path.resolve('node_modules/typescript/bin/tsc');
  if (hash(inventory.languages.typescript.compiler.compilerExecutable) !== inventory.languages.typescript.compiler.compilerSha256) throw new Error('TypeScript compiler changed');
  fs.mkdirSync(path.join(root, 'empty-types'));
  exercise('typescript', 'add.ts', 'export const add=(a:number,b:number):number=>a-b;\n', 'export const add=(a:number,b:number):number=>a+b;\n', { name: 'check.ts', source: 'import {add} from "./add";const checks=[add(2,3)===5,add(-1,1)===0,add(0,0)===0,add(7,-3)===4];console.log(JSON.stringify({checks}));if(checks.some(v=>!v))throw new Error("fixed check failed");\n' }, (cwd, attempt) => {
    const output = path.join(cwd, 'out-' + attempt);
    const compiled = run(cwd, node, [tsc, '--strict', '--target', 'ES2022', '--module', 'commonjs', '--typeRoots', path.join(root, 'empty-types'), '--outDir', output, path.join(cwd, 'add.ts'), path.join(cwd, 'check.ts')]);
    return compiled.exit === 0 ? [compiled, run(cwd, node, [path.join(output, 'check.js')])] : [compiled];
  });
  const javac = pinned(inventory.languages.java.compiler), java = pinned(inventory.languages.java.runtime);
  exercise('java', 'Add.java', 'public class Add {public static int sum(int a,int b){return a-b;}}\n', 'public class Add {public static int sum(int a,int b){return a+b;}}\n', { name: 'Check.java', source: 'public class Check {public static void main(String[] args){boolean[] checks={Add.sum(2,3)==5,Add.sum(-1,1)==0,Add.sum(0,0)==0,Add.sum(7,-3)==4};System.out.println("{\\"checks\\":"+java.util.Arrays.toString(checks)+"}");for(boolean value:checks)if(!value)System.exit(1);}}\n' }, (cwd, attempt) => {
    const output = path.join(cwd, 'out-' + attempt); fs.mkdirSync(output);
    const compiled = run(cwd, javac, ['-d', output, path.join(cwd, 'Add.java'), path.join(cwd, 'Check.java')]);
    return compiled.exit === 0 ? [compiled, run(cwd, java, ['-cp', output, 'Check'])] : [compiled];
  });
  const dotnet = pinned(inventory.languages.csharp.sdks);
  const csc = 'C:\\Program Files\\dotnet\\sdk\\10.0.302\\Roslyn\\bincore\\csc.dll';
  const refs = 'C:\\Program Files\\dotnet\\packs\\Microsoft.NETCore.App.Ref\\10.0.10\\ref\\net10.0';
  if (!fs.existsSync(csc) || !fs.existsSync(refs)) throw new Error('Observed SDK reference/compiler paths unavailable; no SDK substitution');
  exercise('csharp', 'Add.cs', 'public static class Add {public static int Sum(int a,int b)=>a-b;}\n', 'public static class Add {public static int Sum(int a,int b)=>a+b;}\n', { name: 'Check.cs', source: 'using System;public static class Check {public static int Main(){bool[] checks={Add.Sum(2,3)==5,Add.Sum(-1,1)==0,Add.Sum(0,0)==0,Add.Sum(7,-3)==4};Console.WriteLine("{\\"checks\\":["+string.Join(",",Array.ConvertAll(checks,v=>v?"true":"false"))+"]}");foreach(bool value in checks)if(!value)return 1;return 0;}}\n' }, (cwd, attempt) => {
    const output = path.join(cwd, 'out-' + attempt); fs.mkdirSync(output); const assembly = path.join(output, 'check.dll');
    const referenceArgs = fs.readdirSync(refs).filter(n => n.endsWith('.dll')).map(n => '-reference:' + path.join(refs, n));
    const compiled = run(cwd, dotnet, ['exec', csc, '-noconfig', '-nostdlib+', '-target:exe', '-out:' + assembly, ...referenceArgs, path.join(cwd, 'Add.cs'), path.join(cwd, 'Check.cs')]);
    fs.writeFileSync(path.join(output, 'check.runtimeconfig.json'), JSON.stringify({ runtimeOptions: { tfm: 'net10.0', framework: { name: 'Microsoft.NETCore.App', version: '10.0.10' }, rollForward: 'Disable' } }));
    return compiled.exit === 0 ? [compiled, run(cwd, dotnet, [assembly])] : [compiled];
  });
} catch (error) { failed = String(error.message); }
const receipt = { status: failed ? 'blocked-or-failed' : 'four-existing-development-candidates-smoke-pass', observedAt: new Date().toISOString(), root, nativeQualification: false, modelUsed: false, failed, results,
  limitations: ['Trusted fixed author code only, not agent model proposals or sandbox execution', 'Rust, C, C++ and SQL remain unqualified', 'Existing toolchains are development candidates, not enterprise build-system choices', 'No dependency restore, database connection or toolchain installation'] };
fs.writeFileSync(path.join(root, 'results.json'), JSON.stringify(receipt, null, 2));
fs.writeFileSync('.genesis/local/p6-existing-smoke.json', JSON.stringify(receipt, null, 2));
console.log(JSON.stringify({ status: receipt.status, root, nativeQualification: false, failed, results: results.map(r => ({ language: r.language, status: r.status })) }, null, 2));
process.exitCode = failed ? 1 : 0;
