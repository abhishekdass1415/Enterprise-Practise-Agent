# P3 Windows execution-control evaluation

## Summary

**Latest update — 15 November 2026:** the startup blocker was resolved in a controlled, scoped temporary-permission experiment. Exact-key ReadKey access plus the fixture capability allowed the unchanged PowerShell canary to run; permission restoration and unchanged execution policy were verified. The post-restoration negative control failed again. See `07-startup-resolution.md`. Earlier failure sections below remain provenance; complete P3 qualification is still open.

P2 was completed after the owner's actual review; P3 is active. The owner approved a disposable-repository/canary trial with all tool-process networking denied and the future coordinator/model connection separate. Pilot edition/version/build/architecture remain explicitly unknown. The authoring-host probe supports investigation, but the first contained PowerShell launch failed before the canary ran. Required Windows controls are not qualified and real repository execution stays disabled.

## Observed authoring baseline

Read-only registry/runtime inspection on 15 November 2026 reported edition `CoreSingleLanguage`, display version `26H2`, build `26300.9711`, architecture x64. These are authoring-machine observations, not enterprise fleet compatibility. Neither `srt` nor `srt-win` was found on the current PATH; this is not a complete software inventory.

## Candidate findings and decision

Anthropic Sandbox Runtime was reviewed at commit `0bbebed0aa9a8e628dc4df8bc30293550a1988eb`. Its `srt-win` documentation identifies anonymous/derived-token and service-mediated network gaps, including DNS; profile/kept-root grants also require careful review. Those documented gaps prevent selecting it as the sole boundary for our strict denied-network trial. No installer was run. [Pinned official README](https://github.com/anthropics/sandbox-runtime/blob/0bbebed0aa9a8e628dc4df8bc30293550a1988eb/README.md).

Microsoft MXC v1.0.1 is the next evaluation candidate, not an adopted product dependency. Microsoft publishes portable signed native tools, including `wxc-exec.exe` for host probing and JSON-configured workloads. This offers a candidate helper path without changing the application's Node 22 runtime. [Release](https://github.com/microsoft/mxc/releases/tag/v1.0.1), [native-tool documentation](https://learn.microsoft.com/en-us/windows/apps/develop/mxc/releases).

Release source commit: `fda29ac63bc306b7f97f3b86b4b63d44f7f40cf2`. The source is MIT licensed; review native bundle notices before any redistribution. [Pinned license](https://raw.githubusercontent.com/microsoft/mxc/v1.0.1/LICENSE.md).

The TypeScript SDK quickstart currently requires a newer Node runtime and a supported Windows ProcessContainer environment; it also notes that some fallback tiers require administrator host preparation. No SDK/runtime upgrade or host preparation is authorized by merely selecting an evaluation candidate. [Quickstart](https://learn.microsoft.com/en-us/windows/apps/develop/mxc/quickstart).

Backend discovery and request-specific probing are required: an OS name/version alone does not establish containment. Reject degradation that cannot meet policy instead of silently accepting another tier. [Microsoft platform guidance](https://learn.microsoft.com/en-us/windows/apps/develop/mxc/platform-support).

MXC documents per-run telemetry opt-in and consent gating. This evaluation does not enable telemetry or grant consent. Any diagnostics must remain local and sanitized; the product's eventual telemetry policy remains undecided. [Versioned consent contract](https://github.com/microsoft/mxc/blob/v1.0.1/docs/development/architecture/telemetry-consent-design.md).

That statement is version-specific. The current moving-branch README describes a different required-telemetry contract. Do not substitute latest binaries or infer v1.0.1 behavior from current `main`; any version change needs a new review. [Current main README](https://github.com/microsoft/mxc#telemetry).

## Approved trial criteria

These are required observations, not passing results:

| Boundary | Required evidence |
| --- | --- |
| Allowed files | A disposable fixture repository can be read/edited; only explicitly approved runtime/temp paths are available |
| Denied files | Outside-repository canaries and synthetic credential stores cannot be read or changed |
| Protected authority | Policy, approval, SQLite and evidence canaries remain inaccessible to tool processes |
| Path identity | Junctions, links, alternate spellings and rename/replacement attempts cannot bypass denied targets |
| Network | Direct IPv4/IPv6, loopback, DNS and service-mediated egress attempts obey the deny policy; no broad localhost exception |
| Processes | Native PowerShell, descendants, attempted out-of-band launch, cancellation and coordinator death retain effective containment |
| Context/output | Environment and output contain no secret canaries; sanitize before UI/model/export exposure |
| Failure | Missing controls, unsupported tiers or uncertain cleanup block execution; never retry unrestricted |

Use synthetic targets only. Do not read actual personal files, credentials or enterprise source while checking denials. Toolchain compatibility follows actual enterprise combinations later; one PowerShell canary is not eight-language qualification. A host probe is readiness evidence only, not proof of any denied-access result.

## Current operational boundary

Inspect only the official portable v1.0.1 archive in the scoped `tools/execution-helper` location, recording hashes and publisher signatures before executing a candidate. Portable files are excluded from Git; retain their provenance separately. Any subsequent host probe must launch no workload and perform no administrator preparation. No PATH, machine policy, account, ACL grant, service, model or production data change is part of this step.

If probing reports that host preparation is needed, retain the exact result and prepare a bounded setup proposal for IT/owner review before any such command. Do not run `wxc-host-prep.exe`, installers, Learning Mode policy expansion, optional Windows feature setup or an alternative backend automatically. Pilot compatibility stays conditional until its baseline and mandatory policy are supplied.

## Artifact inspection and authoring-host results

The official v1.0.1 portable archive was downloaded and extracted locally; no installer or host-preparation tool was executed. Archive SHA-256: `0e832239454ba7fcd338ff56218a287eef4c0a01c1484084b869f55feff8abe9`.

Authenticode validation reported `Valid` with signer `CN=Microsoft Corporation, O=Microsoft Corporation, L=Redmond, S=Washington, C=US` for both architecture executors and all 11 x64 EXE/DLL files inspected. The selected x64 executor SHA-256 is `090f5d1f7bb93104ab08dcd4e8034ef954aeefcdaf6658dde5f7dff4cfc12f3a`. This is an observed artifact hash, not a claim of a separately published Microsoft checksum. Unselected executors were not run.

`probe-mxc.mjs` verifies the selected bytes and invokes only `--probe`. The saved `02-authoring-host-probe.json` records exit 0, `tier: base-container`, `needsDaclAugmentation: false`, and deny-path capability. That is host discovery only. The native tool's own `--help` also states that `--probe` does not spawn a sandbox.

The approved canary harness (`native-canary.mjs` plus `canary.ps1`) then created a fresh disposable Git repository and synthetic outside/authority files. A junction tests access to a denied target through an allowed path. Controlled IPv4 and IPv6 loopback listeners were reachable from the controller before launch. The child policy denies ingress, egress and host loopback, forbids DACL fallback, disables telemetry, supplies a small explicit environment, and initially disables UI.

The native launch returned `3221225794` (`0xC0000142`, `STATUS_DLL_INIT_FAILED`), with no canary output or allowed-write marker. Outside and authority canaries were unchanged; no listener connection arrived. Those observations do **not** prove denial: the intended workload did not initialize. The helper suggests UI blocking as a possible cause; that is a hypothesis, not authority to relax policy or a confirmed diagnosis. `03-native-canary-result.json` retains the sanitized failure.

## Current gate and next reviewed experiment

`npm.cmd run verify:windows` now reproduces the narrow native trial. It deliberately returns non-success even if those initial checks work, because the full qualification matrix is not implemented/proven. It cannot certify Windows from a probe, a mock receipt, an all-skipped run, or merely unchanged canaries. Typecheck remains a separate check. No other language toolchain or full native adapter is enabled by this diagnostic command.

On 15 November 2026 the owner explicitly approved one fixture-only adjustment: set `ui.disable` to `false` while retaining `clipboard: none`, `injection: false`, and unchanged file/network restrictions. This does not grant enterprise UI approval. The adjusted launch got past the earlier DLL-initialization error but rejected the local canary script with `AuthorizationManager check failed` / `UnauthorizedAccess`. No canary output or allowed-write marker appeared. The initial policy and result remain in their original trial directory; each run retains a separate request, intent and result.

Read-only host execution-policy inspection reported MachinePolicy/UserPolicy/Process `Undefined`, CurrentUser `RemoteSigned`, LocalMachine `Restricted`, and effective policy `RemoteSigned`. No setting was changed. The generated script has no Zone.Identifier stream. This does not establish that the contained process can read the same policy or identity context.

The fixed `--diagnose-policy` option executes only `Get-ExecutionPolicy -List | Format-List` inside the same contained fixture. It is not a script-execution workaround and does not invoke the canary or change policy. It showed the first three scopes as Undefined, then `Requested registry access is not allowed`. The sanitized result is saved separately in `04-policy-diagnostic-result.json`. Registry visibility is a supported investigation lead, not proof of the precise key responsible for the earlier AuthorizationManager failure.

The pinned stable schema does not document a dedicated registry-path grant field. No capability name, broad registry access, DACL mutation, ExecutionPolicy override, unsigned-script workaround, alternate backend or new PowerShell runtime was guessed/applied to make this pass. An existing `pwsh` was not found on PATH or under `C:\Program Files\PowerShell`; that limited check is not a full software inventory. [Pinned schema](https://raw.githubusercontent.com/microsoft/mxc/v1.0.1/schemas/stable/mxc-config.schema.1.0.0.json).

Native deny-and-record diagnostics were then collected in block mode, without granting access or retaining ETL. They reported 30 denials and explicitly included a read denial for `HKCU\SOFTWARE\Microsoft\PowerShell\1\ShellIds\Microsoft.PowerShell`. Other runtime denials exist, so this identifies an actual relevant resource denial rather than proving a single root cause. See `05-policy-denial-findings.md` for the reviewable evidence and next-resolution boundary.

The current blocker is a supported way to let native PowerShell initialize and honor its policy inside the selected containment boundary. Resolve that with the enterprise platform/security/IT owner or a reviewed upstream-supported configuration before widening access or provisioning another runtime. Do not interpret an employee's fixture approval as overriding a mandatory enterprise restriction. P3 is not ready for completion or independent-review approval.

Even after startup works, full process-tree/cancellation/crash, controlled remote egress/DNS, protected app-state, all real tool paths, actual pilot baseline, mandatory enterprise policy and IT/security review remain required. The narrow loopback trial supplies no remote-network or DNS proof. No host-prep, account setup, PATH change, model setup or project commit/push occurred.
