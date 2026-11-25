# P6 — eight-language qualification started

## Summary

The owner reviewed the final P5 packet and instructed continuation on 17 November 2026. Genesis recorded that actual human approval and completed P5 before activating P6. P5's bounded qualification and disclosed limitations are preserved; P6 is active and incomplete.

P6 must qualify Python, Rust, TypeScript, C, C++, C#/.NET, Java and SQL on named actual Windows toolchains. No language is qualified merely because its version command or an author smoke check succeeds. No full language-by-OS matrix or enterprise build-system preference is assumed.

## Current laptop discovery

| Language | Observed development candidate | Current status |
| --- | --- | --- |
| Python | Approved isolated Python 3.12.0 copy from P5 | Trusted author edit/check diagnostic passed; P6 native qualification pending |
| TypeScript | Existing TypeScript 7.0.2 native compiler through its installed Node wrapper; Node 22.23.3 | Trusted author compile/edit/check diagnostic passed; P6 native qualification pending |
| C# | .NET SDK 10.0.302; Microsoft.NETCore.App 10.0.10; bundled Roslyn compiler and reference assemblies | Trusted offline author compile/edit/check diagnostic passed; P6 native qualification pending |
| Java | Direct `C:\Program Files\Java\jdk-24\bin` Java/Javac 24.0.1 | Trusted author compile/edit/check diagnostic passed; P6 native qualification pending |
| Rust | No compiler/Cargo found on PATH or the checked standard user Cargo paths | Toolchain choice/setup remains open; absence everywhere is not claimed |
| C | No compiler on PATH or named LLVM/MinGW/MSYS2 paths; vswhere returned no installed C++ tools component | Toolchain choice/setup remains open |
| C++ | Same C++ component discovery; Visual Studio Community 2026 is present but that does not establish an installed C++ compiler | Toolchain choice/setup remains open |
| SQL | SQLCMD client present; existing better-sqlite3 13.2.0 dependency available | Dialect and disposable local target await owner selection; no database connection was made |

The Oracle `javapath` launcher hung on `java -version`. Its exact assistant-owned process and probe shell were inspected and stopped; no user application was stopped. Bounded direct JDK version probes then succeeded. Future probes use direct explicit paths and timeouts, not the launcher or an automatic runtime substitution.

TypeScript 7's installed package contains a native compiler rather than the old `lib/typescript.js` layout. Discovery now records the actual installed `@typescript/typescript-win32-x64/lib/tsc.exe` hash. No package was downloaded or changed.

## Author diagnostic evidence

`inventory-toolchains.mjs` records candidate versions/hashes at `.genesis/local/p6-toolchains.json`. It neither installs tools nor invokes Rustup shims. SQL client discovery does not connect to a server.

`smoke-existing.mjs` runs only fixed trusted author-written code in a new temporary directory. Python, TypeScript, Java and C# each demonstrated an initial failed sum check, an attributable source replacement, four actual passing checks, and preservation of an unrelated notes file. Java/TypeScript/C# compilation must succeed before its output is executed. C# uses the existing compiler/reference assemblies directly, without NuGet/package restore, and an exact installed runtime configuration.

Successful receipt: `.genesis/local/p6-existing-smoke.json`.

Retained trial: `C:\Users\acer\AppData\Local\Temp\EnterpriseAgentP6-author-nOAR8C\results.json`.

These receipts explicitly say `nativeQualification: false` and `modelUsed: false`. They do not establish that compilers run under the qualified standard-account/container boundary or that the model can complete these language tasks. No SDK/runtime/global settings were installed or modified, and no SQL/shared/production database was contacted.

## Decisions pending and next work

Two focused questions were sent to the owner while independent discovery/diagnostics continued:

1. Select the SQL dialect/local disposable target. SQLite files can use the existing dependency; an installed SQL Server client alone does not authorize a server or dialect choice.
2. Identify preferred Rust/C/C++/C#/Java toolchains and build systems, or permit minimal development defaults. Missing downloads/installations still need a concrete scoped proposal before execution.

After those answers, prepare the actual eight-language matrix and checks, review any required environment setup, implement bounded native language fixtures using shared execution/ownership/evidence controls, and qualify actual edit/check/diff behavior. Keep missing/denied cases visibly blocked. SQL needs explicit permitted schema/data effects and rejected shared/production targets. Finish current `verify:languages`, typecheck and separate human review only after required evidence exists. Python-only or author-smoke success cannot complete P6.
