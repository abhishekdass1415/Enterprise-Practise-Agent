# P3 final human review packet

## Decision requested

Review the implemented native Windows execution boundary and its evidence for the owner-accepted **single development baseline** and controlled WSL2 NAT test target. P3's technical checks now pass; the independent human review gate remains pending. The execution-plan approval used to run the tests was not this final P3 approval.

## Result

The normal-owner application ran without elevation against the actual standard AgentUser task for bundle `2298b730b6e14dbca04e3f6cd73afe80`. It completed with `drained`, primary exit 0, activity `f9da1b44-488b-4e0e-8eb1-1cc314c96b02`. The implementation-bound receipt at `2026-11-16T15:40:21.230Z` has fingerprint `472622923dc851ee953b3e401850eb58585c70dcece2f9e0054a4982ae36e696`.

All **18 protected owner checks passed**. Independent read-only inspection confirmed zero current owners and the matching activity archived as `scheduled-owner-verified`. The exact Windows task and unchanged synthetic registry canary were removed. Controlled BITS jobs were cleaned up by their exact test names. Interrupted experiments retain their original uncertain ownership records intentionally; cleanup never promoted those tasks to verified.

The temporary guest receiver was explicitly stopped after evidence collection; its own `stopped.json` was read and its Windows exec session exited 0. Ubuntu and its existing DNS/services were not stopped or reconfigured. Test directories, approvals, logs and records remain for review; no recursive cleanup or work discard was performed.

`npm.cmd run verify:windows` completed with exit 0: eleven current selected-backend/baseline/permission/recovery tests plus two controller-control tests, **13 passed, zero failed/skipped**. The final diagnostic returned `controlled-development-network-qualified` with no remaining executable prerequisite. Genesis gate evidence is recorded separately after this packet so the final source snapshot includes it.

## What changed and where to inspect

| Area | Files | Enforcement/evidence |
| --- | --- | --- |
| Permission contract | `src/policy.ts`, `create-native-plan.mjs`, `launch-agentuser-task.ps1` | Exact workspace/task/session, code/runtime plan and policy binding; explicit elevated operator approval; model prose cannot mint a permit |
| Execution and ownership | `src/execution.ts` | Durable intent before launch; one writer; matching live results; changed permission stops renewal; unknown effects retain ownership |
| Cancellation/recovery | `JobHost.cs`, `dispatch-control.mjs`, `run-interruption-dispatch.mjs`, `reconcile-interrupted-trial.ps1` | Suspended job assignment, no breakaway, kill-on-close, coordinator identity/control checks, explicit single-use known-drain recovery; unsafe recovery rejected |
| Native worker | `agentuser-run.mjs`, `agentuser-suite.mjs`, `agentuser-payload.mjs`, `agentuser-extended-payload.mjs` | Actual isolated account, immutable staged program, native filesystem/network/environment restrictions, file/Git/PowerShell and descendant tests |
| Network | `guest-network-probes.mjs`, `wsl-network-fixture.py`, `start-approved-guest.ps1` | Live outside baselines and denied contained attempts, independently observed guest logs, exact-job cleanup, deferred receiver startup |
| Current verification | `test/windows.integration.test.ts`, `test/support/job-ownership.test.ts`, `test/support/qualification-policy.test.ts`, `verify-selected-backend.mjs`, `backend-fingerprint.mjs` | Current implementation/approval/artifact/ownership validation; stale or missing receipts block; no consumed-task replay |

Paths not beginning with `src/` or `test/` above are under `artifacts/verification/p3/`, except `tools/execution-helper/JobHost.cs`. Relevant dependency/runtime and npm command declarations are in `package.json` and the pinned lockfile.

## Network observations

The Ubuntu guest is WSL2 in NAT mode with addresses distinct from Windows. Agent execution stayed native Windows. Actual AgentUser outside-sandbox baselines reached all six controlled routes: direct IPv4 HTTP, direct IPv6 link-local HTTP, UDP DNS, native Windows DNS over UDP, native Windows DNS over TCP, and Windows BITS service transfer. The guest recorded **zero contained-phase arrivals** for all six. Contained Windows DNS returned access denied; BITS returned access denied without creating a transfer job.

The standard worker's receiver snapshot and the normal-owner controller's separate live receiver query were both bound into the actual execution proof. Guest-evidence hash: `f9f79f776795a8ce494d90d989c114deee8f39f73c5f181629a87be413dc646c`; independent-observer hash: `91521580535fa53041fd356face5994393751e3c2bfdc9460b4b12140760ff0d`. Receiver source and approved endpoint identities were pinned before startup. No enterprise/public DNS, registered domain, system resolver change, upstream forwarding or firewall change was used.

Earlier packet `22-cross-account-interruption-test.md` records actual controller-loss stop in 5.893 seconds with unknown ownership retained. Packet `23-policy-revocation-and-backend-checklist.md` records actual revocation stop in 4.601 seconds, continued denial and retained ownership. Their completed bundles were not replayed.

## Limits to accept explicitly

- This qualifies the documented Windows x64 development target and fixed bounded native qualification program. It does not enable arbitrary model-directed commands. Local-model qualification and full model/task/UI integration remain P4/P5; the product readiness guard stays blocked.
- Network evidence covers a controlled virtual peer, IPv6 link-local and the named DNS/BITS routes. It is not enterprise fleet, physical internet traversal or exhaustive proof against every possible OS broker.
- The worker uses a dedicated initialized standard-user profile with no personal/enterprise credentials. That provisioning assumption remains binding.
- UI-subsystem initialization remains enabled for the approved PowerShell fixture compatibility path; clipboard and input injection remain denied. A future policy demanding complete UI-subsystem disablement needs separate compatibility qualification.
- Unknown effects cannot be made safe by a timeout, missing PID alone, summary, worker assertion or cleanup. Recovery remains blocked without attributable evidence. Existing work is preserved.
- Sanitization uses the documented fixture mechanisms; this is not a claim of universal enterprise DLP or hardware-backed attestation. Staging/proof records are protected from the untrusted worker/tool path, not from a malicious administrator.
- The earlier same-identity configuration's credential-exposure failure remains preserved as an explicitly separate legacy diagnostic. It was not relabeled as safe.

## Human gate

The approved [Genesis skill](../../../tools/genesis-kit/skills/genesis/SKILL.md) states: **"A separate human approves it only after checking the diff and proof"**. As designated security/project owner, the user can supply this review separately from the implementing agent. Approval must refer to this implementation, evidence and stated development scope. Until then P3 remains active, and no review is inferred from the test/provisioning commands.
