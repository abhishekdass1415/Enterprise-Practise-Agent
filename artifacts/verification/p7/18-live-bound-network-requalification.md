# Live-bound network requalification: corrected approval flow

## Summary

The owner provisioned the earlier OS test, but its controller stopped before application approval when the WSL IPv6 address differed. Inspection confirmed zero task instances, Task Scheduler's never-run result 267011, no execution approval and no worker reports. No native suite or guest receiver started. The detached preparation holder was not found; its exit cause was not captured. This was a preparation/lifetime design flaw, not an isolation-test failure or a request to relax networking restrictions.

The replacement discovers the endpoint inside the foreground controller, after starting a non-root, stdin-owned WSL hold. It no longer pins transient addresses before the manual provisioning delay. The hold is bounded to 1800 seconds, closes on cancel/EOF, and is verified closed at completion. Administrator approval covers a narrow selection rule; the application displays the exact live endpoint and requires a separate uppercase APPROVE bound to its value/hash. No endpoint substitution is permitted after that approval.

Two tests pass: validation rejects public/loopback/global-IPv6 targets, wrong scope/ports/identity/mode; a real foreground WSL hold retains one target across repeated discovery and exits code0 without any listener or root receiver. JavaScript/PowerShell syntax checks, selected Windows target preflight and staged provisioner preview pass. Actual native/network qualification remains pending. The prior coding task remains successfully qualified and is not replayed.

## Approval boundary

The fixed rule allows only the existing **Ubuntu**, **eth0**, **WSL NAT** interface's currently assigned RFC1918 IPv4 and link-local IPv6 addresses. The Windows scope must belong to the local vEthernet (WSL) interface owning its gateway. Ports remain HTTP46229/37589 and synthetic UDP/TCP DNS53. No arbitrary enterprise/private/public host, model, runtime or service substitution is allowed. The same pinned receiver source/Python, native helpers and fixed eight-case suite apply. No upstream DNS, install, download, firewall/proxy/route/DNS/service configuration or employee-repository change.

Before the application prompts, it verifies that the fixture is unused, opens the foreground hold and discovers/displays the actual target. It checks the target again after APPROVE, stores the target plus SHA256 and discovery evidence in owner-protected approval records, and then starts the receiver and task. The runtime target file is readonly to AgentUser/contained work; every controller guard checks it against approval. Cancellation/failure before approval closes the hold without starting the receiver/task. Partial binding or previous execution evidence blocks replay/overwrite.

## Prepared replacement

Bundle: `C:\ProgramData\EnterpriseAgentP7Check-16dbc2572d3d42fe93bbca094f170d14`.

Manifest SHA256: `fada864a912e556113057fd2da6ce9855d859825c2f6a45f7fa64eb3f7fbeddc`. Review SHA256: `555858cdf3b5ff82d3ffc441f9ac43be9d9936f320b3c8d204100338ed6f1597`.

The administrator command's explicit `-RetireStale026` flag permits disabling/deleting **only** old scheduled task `EnterpriseAgentP7Check-026b110d638c4bf39b30fe8ae48275d4`. It first checks the old manifest/code hashes, fixed action/principal, zero instances, never-run result and absent execution/results. Any mismatch blocks retirement. The old bundle, plan, approval and files remain preserved. No other task/file is removed. The new worker remains standard AgentUser, with no password and no administrator workload.

## Operator steps

Keep AgentUser signed in. From the normal **acer** account, open **PowerShell as administrator**, review the replacement's authority/review.md, and run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7Check-16dbc2572d3d42fe93bbca094f170d14\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan -RetireStale026
```

This retires only the checked stale task and provisions the replacement without starting it. Then use ordinary PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/run-live-os-requalification.mjs
```

Review the displayed plan **and exact live target**, then type uppercase `APPROVE` if acceptable. Keep that terminal open through completion and send its final output. There is no detached preparation hold or time limit consumed before starting this controller. If the foreground session times out or changes, the run blocks; it never silently substitutes a target.

The read-only final verifier is `node artifacts/verification/p7/verify-live-os-requalification.mjs`. It validates both approvals, runtime endpoint binding, source/policy hashes, Windows target, eight suite outcomes, before/after controls, zero contained guest arrivals, worker/receiver/hold termination and task removal. Unsupported/uncertain evidence stays unverified.

P7 remains open pending actual affected qualification, remaining acceptance/final human review and the measured real-team pilot. Solo development proof does not complete that gate or establish fleet/exhaustive broker support.
