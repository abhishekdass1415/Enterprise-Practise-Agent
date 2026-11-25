# Targeted PowerShell policy-key experiment

## Current result — 15 November 2026

The exact temporary operation was submitted through the environment approval mechanism after the owner requested investigation and resolution. It was approved and executed. The experiment added one noninheriting ReadKey ACE for a fresh capability SID, ran the fixed fixture, restored the original DACL and verified the ExecutionPolicy value/type were unchanged. This is not an enterprise deployment approval or independent P3 review.

The native canary exited 0, reported allowed reads/writes and denied outside/authority/junction reads/writes, and made no IPv4/IPv6 loopback connection. The host independently observed the allowed-write marker and unchanged protected files. After restoration, a control with registryRead but without the key grant again failed with AuthorizationManager. This isolates the missing policy-key access as the remaining startup blocker in this fixture. Full qualification is still open; see `07-startup-resolution.md`.

## Finding

The contained startup problem has two observed stages. Blocking Win32k initialization produced `STATUS_DLL_INIT_FAILED`; the owner-approved fixture UI adjustment got past it. The remaining PowerShell authorization failure accompanies a denied read of its CurrentUser policy key.

Further controlled experiments found:

- Adding the documented `registryRead` capability alone did not fix the fixed policy query.
- A direct `reg.exe query` for only the `ExecutionPolicy` value also returned access denied. This rules out an explanation confined solely to PowerShell's formatting/cmdlet logic.
- The host can read that value and reports `RemoteSigned`. Its key DACL has user/SYSTEM/administrator/Restricted Code entries, but no explicit grant to the fixture's capability identity. That is an access-control compatibility lead, not proof that the proposed change will fix every startup dependency.

Microsoft documents capability-SID resource authorization and the dual-principal access check. The generic registry capability does not justify assuming access to a particular private user key. [Microsoft AppContainer guidance](https://learn.microsoft.com/en-us/windows/win32/secauthz/implementing-an-appcontainer).

## Reviewed experimental action

`proposed-policy-key-trial.ps1` defaults to preview. Its optional `-Apply` action would:

1. Refuse the experiment if MachinePolicy or UserPolicy is configured.
2. Generate a fresh named capability and derive its SID using the documented Windows API. [API](https://learn.microsoft.com/en-us/windows/win32/api/securitybaseapi/nf-securitybaseapi-derivecapabilitysidsfromname).
3. Save the existing key DACL and `ExecutionPolicy` value/type in a local record before changing anything.
4. Add **ReadKey**, with **no inheritance**, for that capability SID to exactly `HKCU\SOFTWARE\Microsoft\PowerShell\1\ShellIds\Microsoft.PowerShell`. No parent/hive/profile grant, key creation, policy value write, ownership change, or administrator/runtime installation is requested.
5. Run the fixed synthetic canary once, with the fresh capability plus `registryRead` in that container request. File/network denies, clipboard/input restrictions, telemetry disablement and `allowDaclMutation: false` remain in the request. The previously approved fixture-only UI setting remains.
6. In `finally`, restore and verify the original DACL if the current descriptor matches the experiment's descriptor. If it already matches the original, preserve that state. An unexpected concurrent descriptor is left for explicit reconciliation instead of blind overwrite. Verify the execution-policy value/type remain unchanged.

This is a **host registry-permission change**, even though it does not change an execution-policy value. It was submitted as an exact scoped elevated action rather than silently applied under the earlier UI-only experiment. Future enterprise use still requires platform/security review of the target, capability identity, lifecycle and cleanup mechanism.

Capability names are not a secret or a unique code identity. Any process able to request the same capability may potentially use its grant while present. Scope the experiment to this authoring machine and fixed harmless fixture only; it is not an enterprise credential-isolation design.

## Preview and rollback limits

The default preview successfully derived a fresh SID and constructed one noninheriting `ReadKey` ACE. No ACL grant, execution-policy setting or contained workload is performed by preview. Original/proposed descriptors and preview records stay locally under the ignored `tools/execution-helper/mxc-v1.0.1/policy-key-trials` directory.

The script can restore permissions after ordinary exceptions. A killed host process or machine crash can prevent `finally` from running. The saved original/proposed descriptors identify the exact change for reviewed recovery; do not claim guaranteed automatic cleanup. Concurrent ACL changes deliberately stop automatic restoration.

Preview command:

```powershell
& .\artifacts\verification\p3\proposed-policy-key-trial.ps1
```

The apply command used for the approved operation was:

```powershell
& .\artifacts\verification\p3\proposed-policy-key-trial.ps1 -Apply
```

## Success criterion

The experiment supports this hypothesis only if the unchanged `.ps1` canary begins running, allowed read/write checks succeed, denied targets remain unchanged and inaccessible, and restoration/value checks pass. A still-failed launch remains a failed experiment. Even success would resolve a compatibility blocker only: complete P3 qualification, registry/credential exposure, process trees, remote egress/DNS, actual pilot configuration and independent review remain open.
