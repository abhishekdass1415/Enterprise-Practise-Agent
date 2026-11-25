# P6 startup failure diagnosis and fresh-run handoff

## Summary

The approved first run exited before worker readiness. Inspection found the scheduled task disabled, zero live task instances, last result 1, no matching worker process, zero action/model records, empty request/report/scratch directories, unchanged staged code and unchanged workspace baseline. Its final unverified evidence and retained workspace ownership remain intact. No task was replayed and no ownership was cleared.

A definite startup contract defect was found: P6 emitted control leases expiring 8,000 ms ahead, while the shared worker rejects anything beyond 6,000 ms. A regression test against the actual shared validator reproduces rejection of the old lease and acceptance/renewal/revocation of the corrected 4,000 ms lease. Because original stderr was not captured, the exact first exception from that particular worker cannot be proved retrospectively; this defect necessarily blocks readiness if startup reaches control validation.

The new worker records a startup failure stage and bounded reason before readiness. A deliberate wrong-identity diagnostic confirms it exits with a stage record and no dispatch. The coordinator surfaces this record promptly instead of waiting for an unexplained timeout. No isolation rule or model restriction was weakened. Runtime inventory now uses the same readonly traversal/hash checks in Node to reduce PowerShell per-file overhead.

## Preserved original

Consumed bundle: `C:\ProgramData\EnterpriseAgentP6-63e5ddde4bac49edad934755421b8892`.

Evidence: `authority/artifacts/708a2cbf-b22d-40bf-95a3-a3ff157c5ea9.json`, SHA256 `bbfc2abbd9ca8175df66e95544a90153a597254b3b595b3c02515fe5b9ff11ef`.

Inspection: `.genesis/local/p6-startup-failure-inspection.json`. Its disabled task and retained ownership are preserved. Do not run the old demo or modify its records to make it reusable.

## Fresh run

New bundle: `C:\ProgramData\EnterpriseAgentP6-5c9c3a6185ae4cceaf8a1a7106519eed`.

The scope remains eight fixed arithmetic source files, explicitly approved disposable baseline overlap, known toolchains, readonly compiler/runtime dependencies, scratch outputs, network-denied native workloads, local readonly SQLite checks and the same approved local model/digest. The new plan has a distinct nonce and needs actual new approval. Previous task approval is not carried forward.

Review its `authority/review.md` and `authority/plan.json`. Keep AgentUser signed in; return to the normal account. In the normal account's administrator PowerShell, run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP6-5c9c3a6185ae4cceaf8a1a7106519eed\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This registers the fixed standard-AgentUser task without a password or execution. Windows requires administrator elevation for that cross-account provisioning; Codex sandbox escalation is not UAC elevation.

Then in normal, non-administrator PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:languages:retry
```

Review the displayed plan and type `APPROVE` only if accepted. Return its output/evidence. Do not rerun a started or uncertain bundle.

P6 remains incomplete until actual native/model proof for all eight languages passes `verify:languages` and a human reviews the final proof. The author recipe checks and startup regressions do not substitute for that proof.
