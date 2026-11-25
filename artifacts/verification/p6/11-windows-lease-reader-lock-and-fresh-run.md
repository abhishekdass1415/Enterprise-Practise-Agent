# P6 Windows heartbeat reader-lock diagnosis

## Summary

The third approved run completed native Python verification (the expected initial failure) and read, made one real local-model proposal, then dispatched an edit. A Windows EPERM while replacing control/lease.json caused the coordinator to revoke execution. The third native job drained with exit 130 and no result. Cleanup completed; ownership is released. All original workspace hashes still match, including python/add.py, employee files, SQLite bytes and Git metadata. No successful edit or language completion is inferred.

The completed evidence is in bundle 737dc35ab05b45f4b11ab4eda4e5c259, authority/artifacts/60eba9a9-b7d8-4462-83ac-59b549cd873a.json, SHA256 b777955ad8cf83302f89f9341b5fce5dd16a7679e32c72c611ed9b48fd31da86. Read-only reconciliation is saved at .genesis/local/p6-lease-failure-inspection.json. All three action reports match sequence/identity and show native drain. The bundle remains consumed and is not replayed.

## Cause and correction

The P6 heartbeat writer omitted P5's existing Windows reader-lock handling. Windows can briefly deny rename while a reader holds the target without delete sharing. P6 treated every such collision as loss of execution authority.

P6 now applies the same bounded rule as P5: defer only EPERM/EACCES/EBUSY when the already published lease has the same nonce, epoch and active state, a valid earlier sequence, and more than one second of remaining validity within the four-second lease window. Failed publication does not extend the old timestamp. The next scheduled heartbeat tries again. Expired, near-expiry, malformed, revoked, changed-identity or changed-state records block; cancellation cannot inherit an active lease. Other errors still block immediately. Required enterprise controls and denials are unchanged.

A regression holds an actual Windows FileShare.Read lock, observes safe deferral without timestamp extension, checks revocation fails under the lock, releases the handle, and observes successful renewal accepted by the real worker validator. Negative cases cover expiry, identity/state changes, future sequences and unexpected fields. All eight local P6 tests pass, including JSON concurrency, startup diagnostics, the six-second validator contract, language proposal binding and SQLite denials.

## New protected run

Fresh bundle: C:\ProgramData\EnterpriseAgentP6-f0b4773b2f684df5a190e750bfba55c3.

The eight targets, named toolchains, local model/digest, no-network native workloads, readonly dependency inventory and disposable SQLite boundary remain as previously reviewed. This is a fresh workspace and protected plan requiring new actual approval; previous task approval is not reused.

Review authority/review.md and authority/plan.json in the new bundle. Keep AgentUser signed in, return to the normal account, and run once in administrator PowerShell:

```powershell
& 'C:\ProgramData\EnterpriseAgentP6-f0b4773b2f684df5a190e750bfba55c3\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This only registers the fixed standard-user task. Windows requires administrator elevation for this cross-account provisioning; Codex sandbox escalation does not provide UAC elevation.

In normal, non-administrator PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:languages:lease
```

Review the plan, type APPROVE if accepted, and return the output/evidence. Do not replay a consumed bundle. P6 still requires actual passing native/model tasks for all eight languages, the verify:languages gate and final human review.
