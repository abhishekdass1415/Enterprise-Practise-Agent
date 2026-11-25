# P6 toolchain setup completed — native language qualification pending

## Summary

The quiet C++/SDK installation was still working when the owner reported no prompt. Live observation showed package progress, the SDK child exiting 0, and the parent completing afterward. The final C++ retry result is **exit 0, restartRequired false**; no installer process remains. Both trusted C/C++ compile/link/check diagnostics passed.

The already-approved isolated Rust setup then completed: Rust **1.100.0**, MSVC x64, minimal profile, actual version/host/sysroot checked. Its trusted compile/link/check diagnostic passed too. There is no remaining installer action for the owner at this checkpoint. P6 is not complete: these are trusted author diagnostics, not all-eight-language agent/model/native qualification.

## Observed Microsoft setup

- MSVC toolset: `14.51.36231`.
- Compiler file version: `19.51.36252.0`.
- SDK library directory: `10.0.26100.0`, with the required x64 kernel32/UCRT libraries present.
- Actual C and C++ fixtures each observed an initial failing subtraction check, a bounded addition edit, four final passing checks, and unchanged unrelated notes.
- C17 and C++20 were used only as named diagnostic compiler modes, not assumed enterprise project requirements.

Records: `.genesis/local/p6/cxx-retry/result.json` and `.genesis/local/p6-msvc-smoke.json`. The owner terminal was waiting because `Start-Process -Wait` observes installer completion. Cancelling/relaunching was unnecessary. The first author diagnostic failed before reaching the compiler because of cmd.exe quoting; that attempt is preserved, and corrected quoting passed in a separate new temporary directory.

## Observed Rust setup

- Toolchain: `1.100.0-x86_64-pc-windows-msvc`.
- Rustc: `1.100.0 (0ef1bc386 2026-11-09)`; Cargo: `1.100.0 (3acc79c0c 2026-11-05)`.
- Rustc SHA256: `d4f8a0283de2dba0dc458cd13c333337d2b76c3649eb39e91c4acce618e661a1`.
- Rustup manager: `1.29.3 (edbc831ce 2026-11-02)`, official published checksum verified; SHA256 `38027d51d69a5d05493627a0634dbea52d6cd793c8f072d2373d3f4163eec7db`.
- Rustup/Cargo state uses the approved `.genesis/local/p6/rustup` and `cargo` locations. The verified multicall binary is deployed directly as the local `rustup.exe`; bootstrapper self-install is not invoked, avoiding its profile/uninstaller registration and automatic prerequisite setup path. Global PATH configuration is not modified by these scripts.
- Self-update is disabled locally; exact target/version and minimal profile are explicit. No Cargo package registry access was used.
- Rust 2024 diagnostic compilation uses the observed MSVC linker/SDK and four fixed integer checks. It does not establish compatibility with arbitrary Rust enterprise projects.

The first wrapper incorrectly captured a null exit code after applying the local self-update setting. It stopped before toolchain installation. The process was observed absent, the desired setting was read back, and no later install intent/toolchain existed. A separate reconciliation record preserved that null-exit history; the remaining exact toolchain installation then completed with a correctly observed exit 0. No blind replay or alternative toolchain was used.

Records: `.genesis/local/p6/rust-manager/{intent,download,reconciliation,install-toolchain.result,result}.json` and `.genesis/local/p6-rust-smoke.json`. All receipts explicitly distinguish setup/author checks from native qualification.

## Current matrix

Python, TypeScript, Java, C#, C, C++ and Rust have passed fixed trusted author edit/check diagnostics on their named installed candidates. SQLite local-file edit/check and denial tests passed separately. Actual model-driven edits and native boundary qualification across the P6 matrix remain pending.

The next source integration needs an explicitly path-bound language proposal protocol. The existing P5 adapter only proposes `calc.py` edits; it cannot truthfully serve Java/Rust/SQL files by pretending they are Python. See the narrow proposal in `06-language-model-scope-proposal.md`.
