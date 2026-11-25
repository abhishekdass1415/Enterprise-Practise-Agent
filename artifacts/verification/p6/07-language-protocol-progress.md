# P6 language protocol implementation checkpoint

The owner explicitly approved adding `src/model.ts` to P6 scope. Genesis now records that extension. The earlier proposal in 06-language-model-scope-proposal.md is historical; its narrow protocol patch has been applied.

The explicitly selected language protocol binds each proposal to one of eight fixed target paths and its current SHA256. Cross-file, stale, malformed and authority-bearing proposals are rejected. Existing runtime/model identity checks and execution permissions remain binding. This source approval does not approve a native execution plan or a new model configuration.

Validation: TypeScript type checking passed. Five synthetic model transport/protocol and disposable SQLite tests passed outside the Codex sandbox. The initial sandbox run failed because loopback transport and junction setup were restricted; it is not native enterprise isolation evidence. The flow, recovery/execution and context suites passed 14, 15 and 2 tests respectively, with zero failures (local log: .genesis/local/p6-model-regression.log).

Setup checkpoint: C++/SDK retry completed with exit 0 and no restart. Trusted C/C++ smoke checks passed. Exact Rust 1.100.0 was installed in project-local roots without global PATH changes; trusted Rust compile/link checks passed. Original failure, installer update and retry evidence remain preserved. See 05-toolchains-installed-and-checked.md and local receipts.

Remaining: implement and execute protected application/model/native edit-check-diff qualification for all eight languages; bind the exact runtime/model protocol and toolchain configuration to reviewed plans; provide a truthful verify:languages gate; obtain independent human review. Author smoke checks and synthetic tests do not complete P6. No further installer rerun is requested.
