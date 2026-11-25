# AgentUser Node startup: metadata traversal correction

**Latest result:** the fresh corrected bundle ran successfully as AgentUser. Normal-account verification passed all checks and removed its synthetic value. See `12-agentuser-verified-result.md`. Pending-run statements below describe the staging state before that execution.

## Finding — 16 November 2026

The first real AgentUser run used the expected standard-user SID, but the contained Node v22.23.3 process exited before its payload initialized: `realpathSync` failed on `lstat 'C:\'`. Owner verification confirmed immutable inputs, unchanged protected file/controller evidence, no payload marker, and removal of the first trial's exact synthetic employee registry value. The failed bundle and its verification remain intact.

The request allowed script/runtime file contents but omitted ancestor-directory metadata traversal used by Node's module resolver. The correction uses `processContainer.filesystem.enumeratePaths` for the volume root and the precise ProgramData/Program Files/Windows ancestors. It does not grant drive-wide content reads, modify Windows ACLs or relax network restrictions. Startup requires the native probe to advertise enumeration support; unsupported hosts fail rather than receive a broader fallback. [Pinned schema guidance](https://raw.githubusercontent.com/microsoft/mxc/v1.0.1/docs/schema.md#filesystem-policy).

## Validation already performed

`node-path-preflight.mjs` ran a fixed contained Node payload under the normal account. It produced `NODE_METADATA_STARTUP_OK`; the same payload could not read a synthetic sibling file outside its granted workspace despite metadata access to the parent. The controller verified that file remained unchanged. This is a real startup/permission check, **not** an AgentUser credential-boundary pass.

## Fresh trial to run as AgentUser

The original failed trial was not overwritten or reused. A new protected bundle, fresh nonce and new exact synthetic registry value were prepared:

```powershell
& "C:\Program Files\nodejs\node.exe" "C:\ProgramData\EnterpriseAgentP3-18d43accb9414f16bb13f8f06153b77a\agentuser-run.mjs"
```

Run once in ordinary PowerShell while signed into AgentUser. Keep the normal account signed in using Switch user. Return to the normal account afterward; the owner verifier will inspect this new result and clean its synthetic value. No password, npm install, execution-policy override or administrator launch is required.

The bundle code is read-only for AgentUser, authority remains owner-only, and only scratch/results are writable. File-content grants and denies, denied networking, disabled clipboard/input injection, disabled telemetry, pinned helper bytes and no-DACL-fallback settings remain. Metadata visibility is not employee-file or registry access permission.

The new AgentUser run is still pending. The earlier same-identity registry exposure and other outstanding P3 requirements remain open until actual independent evidence closes them. No success or P3 approval is inferred from this correction.
