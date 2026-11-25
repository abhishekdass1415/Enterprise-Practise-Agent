# P6 selected development defaults and setup proposal

## Summary

The owner selected **SQLite disposable local files** and **minimal development defaults**. Existing Python, TypeScript, Java and .NET candidates remain available. The missing C/C++/Rust setup is concrete and reviewable below; no installer or runtime download has run. SQLite author diagnostics and denial tests passed; native/model qualification for all eight languages is still required.

## SQL work completed

New fixtures create a `cases` table with four public arithmetic rows in a new, unique temporary `fixture.sqlite`; no existing database is dropped or overwritten. The SQL-file task changes subtraction to addition. Actual read-only SQLite queries first fail three checks, then pass all four after the edit. Database bytes and an unrelated notes file remain unchanged across verification.

The fixed grammar permits only the reviewed SELECT over `cases`. ATTACH, DDL/DML, PRAGMA, multiple statements and unrelated table reads are rejected. Target preflight rejects connection strings, network/shared/other file targets, hardlinks and linked roots; it supplies no native permission. A secret-bearing target canary produces a generic error without echoing the secret. The native OS boundary must still enforce the approved locations during later worker qualification.

`test/languages.integration.test.ts`: two actual SQLite author integration tests passed, zero failures/skips. Strict typecheck passed. These tests are not eight-language/native/model proof and do not complete P6. General SQLite migrations or arbitrary SQL remain outside this fixed fixture.

## Proposed missing tools

The exact machine/component targets and effects are in [setup-plan.json](setup-plan.json).

1. **C/C++:** add `Microsoft.VisualStudio.Component.VC.Tools.x86.x64` and `Microsoft.VisualStudio.Component.Windows11SDK.26100` to the existing Visual Studio Community instance at `C:\Program Files\Microsoft Visual Studio\18\Community`, using its already installed Microsoft-signed setup executable. This adds machine-level compiler/linker/headers/libraries, the SDK and required dependencies/registrations. The script requests no forced application closure, automatic reboot, recommended workload or installer self-update. Resolved compiler/SDK versions must be recorded and pinned before qualification.
2. **Rust:** propose exact `1.100.0-x86_64-pc-windows-msvc`, minimal profile, isolated project-local Rustup/Cargo directories, no user/machine PATH changes. After approval, verify official download checksums and record bootstrapper version/hash before installation. Validate MSVC prerequisites first; do not allow Rustup to install extra prerequisites or select a moving toolchain alias silently.

`install-cxx.ps1` is **preview-only by default**. `-Run` requires actual administrator PowerShell, validates the pinned Microsoft signature/hash and fixed targets, records intent before starting, refuses replay of an existing install intent, waits for and records the result, and does not reboot. It has not been run. The Rust installation command/artifact validation will be finalized after setup approval and prerequisite validation; nothing is downloaded in advance.

Download/installation size is not yet resolved. Do not substitute a numerical estimate for an installer manifest result. This is development setup on the accepted laptop, not approval of enterprise fleet licensing/deployment or every compiler/SDK version.

## Sources

- [Rust's MSVC prerequisites](https://rust-lang.github.io/rustup/installation/windows-msvc.html): Microsoft linker/library dependencies and minimal prerequisite choices.
- [Rust 1.100.0 announcement](https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/): the named released version proposed here.
- [Rustup profiles](https://rust-lang.github.io/rustup/concepts/profiles.html): minimal profile selection.
- [Microsoft installer parameters](https://learn.microsoft.com/en-us/visualstudio/install/use-command-line-parameters-to-install-visual-studio?view=vs-2026): modifying a named instance, explicit components, quiet/no-restart/no-update behavior. `setup.exe` does not support bootstrapper-only `--wait`; PowerShell observes its process instead.
- Installed instance catalog `C:\ProgramData\Microsoft\VisualStudio\Packages\_Instances\71388816\catalog.json`: confirms the proposed component IDs exist for this actual installation. The existing setup executable signature is Valid, publisher Microsoft Corporation, SHA256 `ffcec84bda5c630d7cc29d233ebc6ea669c2b5a437130dee8973feed51d184b9`.

## Next approval and work

Owner approval is needed before downloading/installing these missing tools because the proposal modifies the existing machine installation and acquires a new Rust toolchain. Selecting minimal defaults selected the proposal direction; it did not run setup.

After approval, perform reviewed Microsoft prerequisite setup, inspect resolved results, then prepare/install the exact isolated Rust candidate and retain hashes/versions. Continue building the eight-language native fixture matrix, using the already approved local model and qualified execution controls. A missing language/toolchain or missing native proof must keep the phase pending.
