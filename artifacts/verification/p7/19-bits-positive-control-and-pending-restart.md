# BITS outside control: findings and required restart

## Summary

The live-target correction worked: the owner approved the actual WSL endpoint and the standard AgentUser suite started. It stopped at the outside BITS positive control, before the contained guest-network test could qualify. Worker, receiver and foreground hold stopped. The failed task remains disabled, with zero instances and result1; it was not replayed or deleted. The prior coding qualification remains separate preserved evidence.

The original BITS job was created and cancelled approximately five seconds later by the fixture's timeout/cleanup. Exact job-ID Windows events were captured. The original suite did not retain the job's state/error detail before asserting. Its receiver used WSL `/tmp`, which is tmpfs on this laptop; those original logs were unavailable after VM shutdown. Missing logs are not treated as zero traffic or a pass.

A separate, explicitly non-qualifying developer diagnostic ran under the owner identity against a fresh controlled receiver. It waited up to30seconds for each of two synthetic BITS jobs: SystemDefault and per-job NoProxy. Both reported TransientError, zero transferred bytes and: **“There are currently no active network connections. Background Intelligent Transfer Service (BITS) will try again when an adapter is connected.”** Both exact diagnostic jobs were removed; the receiver and foreground hold exited cleanly. No global proxy, service or network setting was changed. This is not an AgentUser qualification and does not establish the underlying cause of BITS's disconnected state.

Windows reports both Component Based Servicing RebootPending and Windows Update RebootRequired. Last boot was 2026-11-16T21:38:36.5000000Z. BITS, netprofm and nsi were running; NlaSvc was stopped/manual, which is recorded without assuming that is an error or changing its startup configuration. A pending Windows restart should be completed before further OS requalification. A restart may resolve stale servicing/connectivity state; success will be checked, not assumed.

## Preserved evidence

- Failed bundle: `C:\ProgramData\EnterpriseAgentP7Check-16dbc2572d3d42fe93bbca094f170d14`.
- Failure capture: `.genesis/local/p7/failed-os-qualification-16dbc2572d3d42fe93bbca094f170d14/`, including approvals, exact target, failure/stop/final records and the original BITS job-ID events. No replay.
- Developer diagnostic: `.genesis/local/p7/owner-bits-diagnostic-058fc27adcd44799a35309235552af83/`. Contains the explicit developer-only intent, generated scripts, state/error histories, receiver-event snapshots, exit proof and non-qualification final record.
- That receiver used nonce-scoped `/var/tmp` and copied observations to local Windows evidence before stopping; it forwarded no DNS and served only synthetic content.

## Harness changes prepared for a future fresh plan

New, unactivated v2 modules preserve BITS state/error history before job cleanup; persist outside probe/receiver observations before assertions; record per-phase outcomes; copy guest observations to owner evidence even on failure; and use persistent `/var/tmp` for the nonce-scoped guest log directory. Missing observations remain explicitly unavailable, not an empty successful log. A fully mocked PowerShell test passed for evidence retention before exact-job cleanup; it performs no service/DNS/network operations.

Future broker validation is stricter: outside BITS must actually transfer, and inside creation of a deferred BITS job must not count as denial. The old consumed plan/modules are unchanged. No replacement suite is provisioned and no checks are waived. A new preflight blocks while Windows reports either pending-reboot flag; that block was confirmed. A fresh plan will be prepared only after the machine's post-restart build and BITS preflight are inspected.

## Required owner action

Save your work and **restart Windows** to complete its pending update when ready. The assistant has not initiated a reboot, restarted services, changed firewall/DNS/proxy configuration or cancelled other jobs. After restart, sign in to AgentUser once, leave it signed in, switch back to normal acer and report that the restart is complete. No old test command should be rerun.

Then inspect the actual OS build/reboot flags, check BITS using a fresh separately labelled preflight, and prepare/review a new one-use qualification plan if the outside control works. If BITS still reports disconnected, investigate that Windows/service issue without weakening containment. A changed OS revision needs explicit target review; do not silently inherit approval.

P7 remains open. Actual affected network/lifetime qualification, final review and the unavailable real-team measured pilot are not replaced by these diagnostics or the successful selected-file coding task.

## Post-restart update

The owner reported restart complete. Read-only inspection confirms last boot `2026-11-21T07:17:39.5000000Z`, both pending-reboot flags clear, and Windows build **26300.9974**. The security owner explicitly selected 26300.9974 as the development requalification target, preserving earlier baselines and without approving fleet use or P7 completion. The separate target preflight now passes all 14 controls for that selected revision.

A fresh automated developer diagnostic (`.genesis/local/p7/owner-bits-diagnostic-f45d24e4e7594c40b181aaf2ba4e2964`) started/stopped its fresh receiver and hold, but the tool-process HTTP connection to the controlled receiver returned `EACCES` before any BITS job was created. Its directory contains no BITS job scripts/results. This does not establish current BITS health or a machine-wide network fault. Prior developer probes ran outside MXC but can still be affected by the Codex/tool process environment; they are not equivalent to an ordinary desktop or standard-AgentUser result.

Next, use **ordinary PowerShell** in the normal acer account for the same separately labelled diagnostic:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/diagnose-owner-bits.mjs --developer-diagnostic
```

This uses fresh nonce-scoped jobs and a temporary controlled receiver, with normal proxy handling and per-job NoProxy compared separately, up to30seconds each. It removes only its own jobs and stops its receiver/hold. No global network/service setting, model or consumed qualification task is changed. It is not qualification evidence. Send the output so tool-context restrictions can be distinguished from actual desktop BITS behavior before preparing another one-use suite.
