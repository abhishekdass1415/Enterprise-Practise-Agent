# Fixture UI adjustment and PowerShell authorization blocker

## Summary

The owner approved `ui.disable: false` for this harmless fixture on 15 November 2026. Clipboard access and input injection remain denied; file/network policy, telemetry disablement and the prohibition on DACL fallback are unchanged.

The adjusted native launch got past `STATUS_DLL_INIT_FAILED`, then rejected the local script with `AuthorizationManager check failed` / `UnauthorizedAccess`. The canary itself still did not run. P3 remains blocked; no filesystem/network qualification or independent review approval is claimed.

## Evidence obtained without widening access

1. Host read-only policy lookup: effective `RemoteSigned`, CurrentUser `RemoteSigned`, LocalMachine `Restricted`, MachinePolicy/UserPolicy/Process `Undefined`. These are authoring-host facts, not pilot policy.
2. Fixed contained read-only policy lookup: the first three scopes were visible, then the command reported registry access denied. It did not change policy or run the script.
3. MXC native denial capture in **block** mode: 30 denials reported, not truncated. The record explicitly includes a denied **read** of the authoring user's `HKCU\SOFTWARE\Microsoft\PowerShell\1\ShellIds\Microsoft.PowerShell` key. Other runtime-resource denials were also recorded, so the record does not prove this is the only cause.

This names a concrete policy-resource denial associated with the authorization failure. It is more specific than assuming that signing the script or changing a PowerShell flag will solve it. The exact raw trace is retained locally under the generated trial directory; only the generalized registry path is reproduced here. Native deny-and-record diagnostics are not permissive `--audit`, and `retainEtl` was false.

All trial requests, intent records and results remain separate under the ignored portable-candidate trial directory. No canary write marker or script result appeared. Unchanged denied files and zero listener arrivals therefore remain **non-evidence** of successful containment.

## Required next resolution

Platform/security/IT needs a supported way to expose the necessary PowerShell policy information read-only to the intended container identity, or a supported native runtime/configuration that honors that policy without the failed access. The current pinned JSON schema does not document a dedicated registry-path grant. No capability name or broader grant was guessed.

Do not change execution policy, grant access to a whole user hive/profile, enable permissive learning, substitute a runtime/backend silently, or execute the script through an alternate route merely to evade the authorization check. Signing alone must not be advertised as a demonstrated fix for an unreadable policy key. Any proposed registry/host preparation needs its own concrete target/effect and review before application.

The remaining full P3 matrix also includes actual pilot baseline, protected app-state across all tool paths, descendants/cancellation/crash, and controlled remote-egress/DNS evidence. The current UI experiment is only a fixture compatibility finding, not enterprise permission for UI access.
