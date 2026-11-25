# PowerShell startup blocker resolved in the controlled fixture

## Summary

The fixture's remaining startup failure was access to the CurrentUser PowerShell policy key. The documented registryRead capability alone was insufficient on this host. A temporary, noninheriting ReadKey grant on the exact key to a fresh fixture capability SID allowed the unchanged `.ps1` canary to run without changing or bypassing execution policy.

The original DACL was restored and verified, and the policy value/type remained unchanged. A negative control after restoration reproduced AuthorizationManager failure. P3 can continue from this demonstrated compatibility solution; the overall Windows security qualification is not complete.

## Evidence

| Configuration | Observed result |
| --- | --- |
| No-UI policy | DLL initialization failure, no canary execution |
| Approved fixture UI initialization | PowerShell script authorization failed |
| registryRead alone | Policy query/native registry read denied; canary still failed |
| registryRead plus exact-key custom-capability ReadKey ACE | Native canary exited 0; allowed reads/writes worked |
| Same registryRead configuration after original ACL restoration | AuthorizationManager failure returned |

The successful fixed fixture reported all three denied targets as unreadable/unwritable: synthetic outside credential file, synthetic authority file, and an outside target reached through a junction. The controller independently observed the expected allowed-write marker, unchanged outside/authority files, and zero connections to its previously reachable IPv4/IPv6 loopback listener. No real credential store or enterprise repository was used.

Successful native result: local `07-policy-key-resolution.json`. Immutable per-run policy/intent/results and the permission-change record are retained under ignored `tools/execution-helper/mxc-v1.0.1/trials` and `policy-key-trials`. The wrapper intentionally returns non-success for full qualification even when the contained process exits 0; its recorded childExit 2 is that qualification status, not a failed native startup.

## Target and permission lifecycle

Target: `HKCU\SOFTWARE\Microsoft\PowerShell\1\ShellIds\Microsoft.PowerShell`.

Permission: ReadKey only, inheritance None, for one fresh capability SID used in the fixed trial's container policy. No ExecutionPolicy value, key owner, parent/hive/profile ACL, machine policy, model/runtime installation or native backend was changed. The temporary grant's original/proposed DACLs were saved before mutation. The successful record reports applied=true, restored=true and policyValueUnchanged=true.

The targeted action was approved through the execution environment's scoped approval mechanism after the owner requested a solution. This does not represent enterprise platform/security approval, universal safety, or a P3 independent-review sign-off. The capability name is not a secret or an exclusive code identity.

The apply script restores only when current permissions match its own proposed descriptor; unexpected concurrent edits require reconciliation. Hard termination can prevent finally-based cleanup. Therefore this script is an experimental compatibility tool, not a reviewed production permission broker.

## Required next work in P3

Replace the coarse startup blocker with explicit qualification of the permission lifecycle and registry/credential boundary. Do not permanently grant registryRead or expose a whole hive/profile merely because the synthetic task starts. Decide the enterprise-approved provisioning/identity/cleanup mechanism before enabling real tools.

Continue testing descendants, cancellation and coordinator death, actual protected agent state across every tool path, controlled remote-egress/DNS behavior, output handling, and actual supported pilot baseline/toolchains. Preserve fail-closed behavior and require current native evidence plus independent review before P3 completion. The normal Windows gate remains non-success because this broader qualification has not been demonstrated.
