# P7 post-VPN development requalification

## Summary

The ordinary acer desktop diagnostic succeeded after the owner disconnected Proton VPN without changing its internal settings. Both SystemDefault and per-job NoProxy BITS jobs transferred all 42 synthetic bytes, and independent receiver logs contain both phases. Both exact jobs were removed; receiver and foreground hold stopped. This comparison associates the observed block with the VPN-connected state; it does not identify a specific VPN setting or establish AgentUser containment qualification.

Evidence: `.genesis/local/p7/owner-bits-diagnostic-0591fbeca6494782ae96ea24bcdc5602/`. Earlier EACCES and BITS failures remain preserved. The inspected Codex outbound rules target SID1007, whereas the user confirmed ordinary Start-menu PowerShell ran acer SID1001. Those rules were not changed or attributed as the cause of the desktop failure.

## Fresh one-use plan

- Bundle: `C:\ProgramData\EnterpriseAgentP7Check-a4724f5c3b27475f8ff9e559990f2841`.
- Explicitly selected development target: Windows11 x64 CoreSingleLanguage26H2 build26300.9974. Earlier baselines remain historical; this is not fleet acceptance.
- Manifest SHA256: `d76cce893d31f58418b184a263878b4e9f17c81eba5ac1cad0636a678918464f`.
- Review SHA256: `35969408c6d95fbb9edc98c9191d02addc01a53e1541acbe66b980e9efc2c56a`.
- Pointer: `.genesis/local/p7-os-live-v2-runner.json`.

This new plan uses the v2 evidence-capture suite, worker and verifier selected for9974. It retains BITS state/error history, requires a transferred outside BITS control and denial of contained BITS job creation, preserves guest observations before assertions/cleanup and uses nonce-scoped persistent `/var/tmp` guest logs. The exact live WSL target is discovered and displayed before application approval, bound to that approval, and cannot silently change. No model, real coding task, installation, VPN/firewall/DNS/proxy/service configuration or old-task replay is included. Old failed tasks and bundles are preserved. Only this new task may be removed after success, stopped worker and zero instances.

The owner-context preflight passed; the provisioner preview validated the hashes and reported startsWork=false. Three tests passed: mocked BITS state/error capture, endpoint rejection rules and foreground hold lifecycle. The restricted Codex run could not execute PowerShell/WSL children; those failed test attempts were followed by an explicit owner-context run, without changing machine execution policy. Six v2 JavaScript modules passed syntax checks. These checks do not replace the actual native suite or independent human review.

## Operator steps

Keep Proton disconnected during this comparison. Keep standard AgentUser signed in, then return to acer. Review the protected `authority/review.md` file.

From **acer PowerShell as administrator**, run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7Check-a4724f5c3b27475f8ff9e559990f2841\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

Administrator setup only registers the fixed standard-user task; it does not start it or use a password. No stale-task retirement flag is needed.

Then from **ordinary acer PowerShell**, run:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/run-live-os-requalification-v2.mjs
```

Review the displayed plan and exact live target; type uppercase `APPROVE` only if acceptable. Keep the terminal open until the final output and send that output. On failure/cancellation, preserve all evidence and do not replay the consumed plan.

After a verified run, use the read-only verifier `node artifacts/verification/p7/verify-live-os-requalification-v2.mjs` to inspect both approvals, selected target, hashes, outside/contained/after controls, receiver logs and eight lifetime/tool outcomes, plus worker/guest/hold stop and task removal. Human review remains separate.

P7 remains open pending actual affected qualification, final current-proof review and the unavailable measured real-team pilot. The solo manual record has unknown rework and interrupted timing; the successful coding run is development qualification, not a valid measured productivity comparison.
