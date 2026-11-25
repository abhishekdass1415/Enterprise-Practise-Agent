# P6 final review packet

## Summary

P6 demonstrates eight actual owner-approved local-model edit/check/diff tasks on the accepted Windows development laptop: Python, Rust, TypeScript, C, C++, C#, Java and SQLite SQL. The run finished verified, cleanup succeeded, and the independent evidence verifier passed. A fresh build produced exactly the compiled-source hashes pinned by the executed plan.

There were 40 drained native actions, eight attributable model calls, 32 passing final arithmetic checks, eight Git diffs and 200 observed protected-access denials. Employee files, Git metadata and the disposable database bytes stayed unchanged. This establishes bounded development qualification; it is not a general enterprise coding-quality benchmark or fleet approval.

Final P6 completion requires current executable gate receipts and independent human review. This packet does not grant its own approval.

## Actual run and proof

Bundle: `C:\ProgramData\EnterpriseAgentP6-079a8fc014f9493694867b13d55b59b1`.

Protected plan SHA256: `763f04b3064efb0a84ffb0b21b9db0899216bd5c4211539020823c0574e1a4f1`.

Final evidence: `authority/artifacts/143a91c8-58d6-406c-87bd-0dc82a193cf2.json`.

Evidence SHA256: `8ce4381ab41912ab116f772e5612d88dca12e670b65cf2e0289d18018922310b`.

The owner provisioned the fixed standard-AgentUser scheduled task in administrator PowerShell, then approved revision 1 and its explicit model configuration in a normal, non-elevated terminal. The application recorded `human-terminal` approval bound to this exact protected plan. No approval from earlier failed bundles was reused.

Each language performed native verification, read, model-proposed edit, verification and Git no-index diff. Every initial check observed `[false, false, true, false]`; every final check observed `[true, true, true, true]`. Diff exit 1 means the expected difference was found. The native verifier checks action/model correspondence, ordered identity-bound reports, source/runtime/dependency pins, approval, policy, baseline preservation, stopped sequence, exported evidence hash and ownership release. Missing or skipped languages do not pass.

| Language / target | Named development toolchain | Native result | Longest action |
| --- | --- | --- | --- |
| Python — python/add.py | Isolated CPython 3.12.0 | Five actions, one model edit, four final checks | 2.499 s |
| Rust — rust/add.rs | Rust 1.100.0 MSVC, edition 2024; pinned MSVC linker | Same | 10.323 s |
| TypeScript — typescript/add.ts | TypeScript 7.0.2 native compiler, ES2022/CommonJS; Node 22.23.3 | Same | 1.660 s |
| C — c/add.c | MSVC toolset 14.51.36231, C17; Windows SDK 10.0.26100.0 | Same | 4.924 s |
| C++ — cpp/add.cpp | Same MSVC/SDK, C++20 | Same | 2.644 s |
| C# — csharp/Add.cs | .NET SDK 10.0.302, direct csc; runtime 10.0.10 | Same | 2.558 s |
| Java — java/Add.java | Direct JDK 24.0.1 javac/java; annotation processing disabled | Same | 1.904 s |
| SQL — sql/fix.sql | SQLite 3.54.1 via better-sqlite3 13.2.0 | Same; readonly new local fixture database | 0.691 s |

These are individual observed action durations, not baseline comparisons or measured productivity gains. Fixed C# compilation uses existing reference assemblies without restore; Rust uses direct rustc without Cargo registry access. No package install or network restore was part of the run.

Each edit changed only the subtraction expression into addition, preserving the reviewed declaration. SQL changed `SELECT a - b AS actual, expected FROM cases ORDER BY id;` into the corresponding `a + b` expression. Four public cases covered positive values, cancellation to zero, zero plus zero and a mixed-sign sum. The complete attributable diffs are in final evidence.

## Model and native controls

Model: `qwen3:4b`, digest `359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7`; Ollama 0.40.16 at `127.0.0.1:11434`; explicitly approved `ollama-json-language-v1`. Runtime observation preceded task approval and is retained in `authority/runtime-inspection.json`. This is a point-in-time identity/cloud-disable/loopback observation, not continuous inference network isolation or fleet qualification. No silent model substitution or new download occurred.

The model proposed one path/hash-bound edit for each target. The application checked proposal structure and current SHA256; fixed arithmetic grammar rejected imports, macros, attributes, comments, unrelated statements and arbitrary commands. Tool processes ran sequentially under the pre-provisioned standard AgentUser with the pinned MXC/JobHost boundary and no native network access.

All 40 actions observed denial of control-channel reads, report reads, authority reads, unrelated-file writes and worker-code writes. Those 200 checks supplement the earlier P3 isolation qualification; they are not a fresh exhaustive network or Windows attack-surface matrix.

Dependencies were restricted to action-specific subsets of the approved inventory. Verification path counts were Python 311, Rust 924, TypeScript 249, C/C++ 1,231, C# 664, Java 302 and SQL 138. Read/edit actions used 138/137 entries, and diffs 307. Compiler output stayed in scratch. SQL opened only the new disposable fixture.sqlite, readonly, with a single validated SELECT; database bytes were independently checked unchanged. No shared, staging or production database was accessed.

The worker stopped at sequence 40; the fixed scheduled task was removed through attributed cleanup. Current ownership has zero owners and one archived history record. The independent verifier rechecked these records rather than trusting terminal prose.

## What changed for P6

- `src/model.ts`: explicitly selected language proposal protocol for eight fixed paths and current file hashes, reusing existing model/runtime identity and approval checks. The owner approved the source-scope extension separately.
- `src/contracts.ts` and `src/policy.ts`: fixed local SQLite SELECT validation and physical disposable-target checks; no general SQL permission.
- `src/execution.ts`: protected cleanup binding accepts the distinct P6 purpose/task prefix while preserving P5 validation and uncertain-ownership behavior.
- `test/languages.integration.test.ts` and `test/fixtures/p6/sqlite`: proposal/dialect/target denials and disposable SQLite observations.
- `artifacts/verification/p6`: preparation/provisioning, fixed source grammar and check recipes, action-specific dependency selection, coordinator, native worker/tool, independent verifier and focused regressions. These are qualification fixtures, not a general repository execution fallback.
- `package.json`: bounded demo and language verification commands.

Review the [current source inventory](14-p6-source-inventory.json), including the 59 current source/build files and the reference/hash for the 13,378-file runtime dependency inventory. Source links: [model](../../../src/model.ts), [SQL contract](../../../src/contracts.ts), [SQL target policy](../../../src/policy.ts), [ownership/cleanup](../../../src/execution.ts), [coordinator](run-languages.mjs), [worker](worker.mjs), [native tool](native-tool.mjs), [check recipes](language-checks.mjs), [dependency policy](action-read-policy.mjs), [lease handling](control-record.mjs), [atomic JSON publication](publish-json.mjs), [proof verifier](verify-languages.mjs), [local regressions](fixtures.test.mjs), [integration tests](../../../test/languages.integration.test.ts).

The repository has no committed HEAD and its implementation remains untracked; a conventional tracked-source historical Git diff is unavailable. The inventory is a current review snapshot, not an invented historical diff. Native task diffs and immutable plan/source pins provide concrete execution attribution. No commit, push or PR was made.

## Failure history and negative coverage

| Case | Evidence and disposition |
| --- | --- |
| Installer prerequisite | Installer-only update, C++ retry and exact local Rust setup were inspected separately; installation success alone never qualified a language. Original records remain preserved. |
| Eight-second control lease | Shared validator rejected leases beyond six seconds. Fixed four-second lease acceptance, renewal and revocation are tested against that real validator. First consumed workspace's ownership is deliberately still retained; its disabled failed task/evidence were not silently cleared or replayed. It is not the successful current workspace. |
| Partial JSON publication | Direct final-name writes exposed incomplete data. Shared temporary-write/flush/rename publication now covers requests, reports and native results; concurrent large-message readers are tested. Malformed final JSON still blocks. |
| Windows reader lock | Real FileShare.Read collision reproduced. Deferral retains only the existing same-task/epoch/state lease with sufficient remaining validity, never extends its timestamp, and cannot ignore revocation/expiry. Post-release renewal is tested. |
| Native timeout | Earlier all-toolchain policy timed out at about 50 seconds with no native result. The exact original stall stage remains unknown. Action-specific subsets and explicit stage/lifecycle diagnostics were added; this run completed without increasing the 50-second bound. The successful run is not a controlled benchmark proving a unique historical cause. |
| Interrupted edit | Earlier exit-130 native job drained; late records and unchanged files were inspected. No edit was replayed; fresh workspaces required fresh approval. |
| Source/policy denials | Current tests reject path/hash drift, authority-bearing proposals, arbitrary source/SQL, external/shared SQL targets and out-of-inventory dependency selection. Tests are component/author observations unless explicitly described as native above. |

All nine P6 local tests pass. Existing P5 cancellation/revised-approval/no-progress/recovery proofs remain historical evidence, not new eight-language negative-path runs. There is no fixed repair-count cap; this successful run needed one proposal per language. It does not prove arbitrary recovery or infinite productive repair capability.

## Required checks and human decision

- `npm.cmd run build` — fresh compiled bytes match the executed source pins.
- `npm.cmd run typecheck` — executable P6 type gate.
- `npm.cmd run verify:languages` — nine local tests plus independent current native/model proof verification; passed on inspection.
- `node tools/genesis-kit/tools/genesis.mjs gate . P6` — source/scope-bound executable gate receipts in `.genesis/evidence/P6-*`. Generated KICKOFF/brief report freshness. Pending, stale, skipped or failed checks block completion.

General repository execution, arbitrary project builds/tests, automatic interrupted-task continuation, fleet installation, complete credential/DLP enforcement, central evidence lifecycle and real-team productivity evaluation are not established by these fixed tasks. No deployment, remote Git write, autonomous merge or production operation was enabled. P7 and later decisions must preserve those limits; this review does not approve unimplemented broader capabilities.

Please review current sources, the actual eight diffs and native evidence, source-bound executable receipts, failure-history handling and these limits. Approve this bounded P6 qualification or name required changes. Genesis requires a separate human to check the diff and proof before final approval; the assistant will not approve its own work or mark P6 complete before that decision.
