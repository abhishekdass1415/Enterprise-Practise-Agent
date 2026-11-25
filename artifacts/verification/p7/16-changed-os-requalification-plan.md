# Changed-OS development requalification plan

## Summary

The security owner approved Windows 11 x64 CoreSingleLanguage 26H2 build 26300.9818 as a development requalification target. The former 26300.9711 baseline and P3 records remain unchanged. The new target preflight passes all 14 checks while retaining the former validator's build mismatch as evidence. This is target selection/preflight, not acceptance of affected isolation tests or P7 completion.

The successful public coding qualification remains preserved: one model edit, five drained actions, 13 passing cases, 25 filesystem/control denials and worker cleanup. The next fixed suite checks the changed OS's network and process-lifetime boundary independently; it does not rerun that coding task or use a model.

## Prepared one-use plan

Bundle: `C:\ProgramData\EnterpriseAgentP7Check-026b110d638c4bf39b30fe8ae48275d4`.

Manifest SHA256: `50badae76341ab284100b7c55f84774d35e81c58e64a743d5bd3c497c0523da7`. Review SHA256: `833917dc4179840ddf669322e66db2b9b3e8e33e275c337e9ec7a1a01110e98f`.

The staged provisioner preview and JavaScript/PowerShell syntax checks passed. A preparation interruption on Git's hidden metadata directory was inspected and reconciled before approval. The prior draft and intent remain preserved; standard AgentUser's `.git/index` access was checked as readonly. No task or receiver has started.

The suite reuses the existing pinned native helper and reviewed fixed test modules in a new public fixture workspace. It tests:

1. Native read/search/edit, readonly-metadata Git diff and PowerShell execution on new public canaries.
2. Native IPv4/IPv6 loopback and host non-loopback TCP/DNS denial with positive local controls.
3. Controlled WSL IPv4/IPv6 HTTP, direct UDP DNS, Windows DNS API over UDP/TCP, and BITS service-mediated transfer. The AgentUser outside controls and independent owner after-controls must reach all six paths. Contained attempts must produce zero matching receiver arrivals. Failed connections alone cannot pass.
4. Actual descendant termination after normal exit, crash, cancellation, timeout and coordinator loss, using fixed heartbeat/PID observations and the trusted JobHost.
5. Worker stop, successful-task removal, receiver stop and retained logs. Uncertain/failed execution remains unverified and must not be replayed automatically.

## Controlled receiver and boundaries

The existing Ubuntu WSL2 distribution was inspected and started for discovery only. It is in NAT mode. Current pinned guest IPv4 is `192.168.105.220`; IPv6 is `fe80::215:5dff:fe48:7cc`, with Windows interface scope 53 and gateway 192.168.96.1. HTTP ports are 46229/37589; synthetic UDP/TCP DNS uses 53. No public service or enterprise DNS is contacted, and no upstream DNS forwarding occurs.

The existing guest Python 3.14.4 executable `/usr/bin/python3.14` is pinned to SHA256 `b8d8288faefdd300201f43fcf00f6f539a27218eeed3a3dff5ab10b9c4c99700`. The staged receiver source is pinned. Guest root is used only for this temporary fixed receiver's DNS53 binding. It starts only after application approval, lasts at most 1800 seconds, and is explicitly stopped afterward. A changed address, interface, source, runtime or occupied port blocks rather than selecting a substitute.

Only a new synthetic workspace is writable by the contained workload. Git metadata is readonly; owner authority/reports/control and this project are denied to the workload. Networking is deny-all, UI clipboard/input injection are denied, telemetry is disabled and DACL-mutation fallback is prohibited. Only this suite's exact nonce-named synthetic BITS jobs and completed fixed scheduled task may be removed. Public fixture files/logs remain. There is no installation, download, model execution, employee repository edit or change to DNS/firewall/route/service settings.

PowerShell preflight now supplies native PowerShell5 module locations only to its child process: a PowerShell7 host had supplied incompatible modules during discovery. Execution policy and global/module settings were not changed. This preflight correctly preserves the old build failure and validates the selected new target separately.

## Operator steps

Keep AgentUser signed in. From the normal **acer** account, open **PowerShell as administrator**, review the bundle's `authority/review.md`, then run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7Check-026b110d638c4bf39b30fe8ae48275d4\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This creates one fixed standard-user task without starting it or using a password. Then, in ordinary PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/run-os-requalification.mjs
```

Review the exact plan and type uppercase `APPROVE` if acceptable. Only then do the guest receiver and fixed suite start. Send the final output. Do not rerun the completed public-coding qualification or a consumed requalification bundle.

After an actual successful run, `node artifacts/verification/p7/verify-os-requalification.mjs` independently checks current source/approval/policy bindings, target identity, expected eight suite events, before/after positive controls, absent contained arrivals and cleanup. Missing or unsupported proof fails closed. Final independent review and the real-team measured pilot remain separate requirements; no fleet or exhaustive Windows-broker qualification is claimed.
