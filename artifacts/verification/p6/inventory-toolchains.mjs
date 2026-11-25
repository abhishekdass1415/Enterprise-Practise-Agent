// Development discovery only: no installation, package restore, database connection or native qualification.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import Database from 'better-sqlite3';
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const environment = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1', DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE: '1' };
for (const key of ['NODE_OPTIONS', 'JAVA_TOOL_OPTIONS', 'JDK_JAVA_OPTIONS', '_JAVA_OPTIONS']) delete environment[key];
const probe = (executable, args) => {
  if (!fs.existsSync(executable)) return { status: 'not-found', executable };
  const result = spawnSync(executable, args, { encoding: 'utf8', windowsHide: true, timeout: 8000, maxBuffer: 65536, env: environment });
  return { status: result.status === 0 ? 'version-observed-not-qualified' : 'blocked', executable, sha256: hash(executable), args,
    exit: result.status, error: result.error?.code ?? null, stdout: String(result.stdout ?? '').slice(0, 6000), stderr: String(result.stderr ?? '').slice(0, 2000) };
};
const pointer = json('.genesis/local/p5-refresh-runner.json'), previous = json(path.join(pointer.bundle, 'manifest.json'));
if (hash(path.join(pointer.bundle, 'manifest.json')) !== pointer.manifestSha256 || hash(previous.python) !== previous.runtimes[previous.python]) throw new Error('Previously approved Python pin differs; no substitution');
const python = probe(previous.python, ['-I', '-S', '-B', '-c', 'import ast,json,sys; print(json.dumps({"version":sys.version,"prefix":sys.prefix}))']);
const node = probe(process.execPath, ['--version']);
const typescriptExecutable = path.resolve('node_modules/@typescript/typescript-win32-x64/lib/tsc.exe');
const typescript = { ...probe(process.execPath, [path.resolve('node_modules/typescript/bin/tsc'), '--version']), compilerExecutable: typescriptExecutable, compilerSha256: hash(typescriptExecutable) };
const dotnet = probe('C:\\Program Files\\dotnet\\dotnet.exe', ['--list-sdks']);
const dotnetRuntimes = probe('C:\\Program Files\\dotnet\\dotnet.exe', ['--list-runtimes']);
const jdkRoot = 'C:\\Program Files\\Java\\jdk-24';
const java = probe(path.join(jdkRoot, 'bin/java.exe'), ['-version']);
const javac = probe(path.join(jdkRoot, 'bin/javac.exe'), ['-version']);
const vswhere = 'C:\\Program Files (x86)\\Microsoft Visual Studio\\Installer\\vswhere.exe';
const vc = probe(vswhere, ['-all', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-format', 'json']);
const compilerCandidates = ['C:\\Program Files\\LLVM\\bin\\clang.exe', 'C:\\msys64\\ucrt64\\bin\\gcc.exe', 'C:\\msys64\\mingw64\\bin\\gcc.exe', 'C:\\MinGW\\bin\\gcc.exe', 'C:\\mingw64\\bin\\gcc.exe'];
const rustCandidates = ['C:\\Users\\acer\\.cargo\\bin\\rustc.exe', 'C:\\Users\\acer\\.cargo\\bin\\cargo.exe'];
const rustLocations = rustCandidates.map(file => ({ file, exists: fs.existsSync(file) }));
const compilerLocations = compilerCandidates.map(file => ({ file, exists: fs.existsSync(file) }));
const vcInstances = vc.status === 'version-observed-not-qualified' ? JSON.parse(vc.stdout) : null;
const cStatus = compilerLocations.some(item => item.exists) || vcInstances?.length ? 'candidate-present-not-probed' : vcInstances === null ? 'discovery-blocked' : 'not-found-in-checked-locations';
let rust = { status: rustLocations.some(item => item.exists) ? 'candidate-present-not-probed' : 'not-found-in-checked-locations', checked: rustLocations, note: 'Rustup shims are not invoked; discovery must not trigger downloads.' };
if (fs.existsSync('.genesis/local/p6/rust-manager/result.json')) {
  const installedRust = json('.genesis/local/p6/rust-manager/result.json');
  if (installedRust.toolchain !== '1.100.0-x86_64-pc-windows-msvc' || hash(installedRust.rustc) !== installedRust.rustcSha256) throw new Error('Approved isolated Rust candidate changed');
  rust = { status: 'version-observed-not-qualified', runtime: probe(installedRust.rustc, ['--version', '--verbose']), cargo: probe(installedRust.cargo, ['--version']), toolchain: installedRust.toolchain, nativeQualification: false };
}
const sqlite = new Database(':memory:');
let sqliteVersion; try { sqliteVersion = sqlite.prepare('SELECT sqlite_version() AS version').get().version; } finally { sqlite.close(); }
const sqlcmd = 'C:\\Program Files\\Microsoft SQL Server\\Client SDK\\ODBC\\170\\Tools\\Binn\\SQLCMD.EXE';
const receipt = { status: 'p6-development-toolchain-discovery', nativeQualification: false, observedAt: new Date().toISOString(), platform: process.platform, architecture: process.arch,
  languages: {
    python: { status: python.status, runtime: python },
    typescript: { status: typescript.status, runtime: node, compiler: typescript },
    csharp: { status: dotnet.status, sdks: dotnet, runtimes: dotnetRuntimes },
    java: { status: java.status === 'version-observed-not-qualified' && javac.status === 'version-observed-not-qualified' ? 'version-observed-not-qualified' : 'blocked', runtime: java, compiler: javac,
      note: 'Use explicit direct JDK paths for diagnostics; Oracle javapath java -version hung and was stopped after owned-process inspection.' },
    rust,
    c: { status: cStatus, checked: compilerLocations, visualStudioCxx: vc },
    cpp: { status: cStatus, note: 'See the C compiler locations and vswhere component result; presence alone does not establish usability.' },
    sql: { status: 'selected-sqlite-native-qualification-pending', dialect: 'SQLite', existingUnusedClient: { executable: sqlcmd, exists: fs.existsSync(sqlcmd) },
      sqliteDependencyVersion: json('node_modules/better-sqlite3/package.json').version, sqliteVersion, metadataOnlyInMemoryProbe: true, externalDatabaseConnections: 0 }
  }, limitations: ['Version discovery is not build/test or native sandbox qualification', 'These are laptop development candidates, not enterprise toolchain decisions', 'No complete-machine search or claim that missing candidates are absent everywhere', 'No runtime or system-wide settings changed'] };
fs.mkdirSync('.genesis/local', { recursive: true });
fs.writeFileSync('.genesis/local/p6-toolchains.json', JSON.stringify(receipt, null, 2));
console.log(JSON.stringify({ status: receipt.status, nativeQualification: false, languages: Object.fromEntries(Object.entries(receipt.languages).map(([key, value]) => [key, value.status])) }, null, 2));
