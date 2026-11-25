---
type: deployment-decisions
repos: []
status: windows-11-and-it-provisioning-confirmed-build-open
date: 2026-11-14
---

# Windows-first pilot deployment

## Summary

The user narrowed the initial pilot to Windows and allowed enterprise IT to provision reviewed helpers requiring administrator setup. Native Windows/PowerShell remains the intended execution environment. Linux and macOS are deferred. The user confirmed Windows 11 on 15 November 2026. Edition, feature release and exact build remain unknown. This correction supersedes earlier three-OS pilot commitments; all eight languages and other behavior/security boundaries remain in scope.

## Confirmed scope and authority

- Initial OS: Windows 11 with native PowerShell. Windows 10 is outside the initial pilot; edition, feature release and exact build remain unspecified.
- Existing native PowerShell direction remains; WSL is not selected as a replacement.
- Enterprise IT may provision reviewed helpers requiring administrator setup.
- IT setup permission is not permission for model-generated coding tasks to run as administrator, or to alter machine policy automatically.
- No specific helper, installer, privileged service or configuration has been selected. Required-control failures still block execution.
- Python primary plus Rust, TypeScript, C, C++, C#, Java and SQL remain required. Validate actual pilot language/environment combinations.
- Local inference on each developer's device, TypeScript/Node LTS/Ink application and local SQLite/artifact storage remain selected; hardware and exact model/runtime remain unknown.

## Effect on earlier documents

Stage 1 scope/specification and Stage 6 environment scope were updated. Older research and contracts retain their original three-platform context as provenance; this explicit latest scope change governs initial delivery. Avoid spending pilot implementation effort on Linux/macOS adapters unless later reauthorized.

## Confirmed OS family; build inventory remains open

Recommend a currently supported Windows 11 edition/build as the initial baseline, subject to enterprise inventory. Windows 11 is now confirmed. A supported edition/build is still to be inventoried; that choice does not prove availability of a particular isolation backend. The current Microsoft release table has different servicing periods by edition, so record edition/version/build and do not treat the name Windows 11 as an immutable compatibility target. [Microsoft Windows 11 release information](https://learn.microsoft.com/en-us/windows/release-health/windows11-release-information).

The platform-research candidate has alpha/experimental Windows paths and backend-specific constraints. Once the Windows baseline is known, narrow to a reviewed candidate and define validation gates for PowerShell, installed toolchains, filesystem/network boundaries, protected state and process recovery. No helper can be declared suitable from documentation alone.

## Next design step

Narrow the enforcement evaluation to Windows 11/native PowerShell. Record the actual edition, feature release, build and architecture when pilot devices are available. Do not assume a particular isolation backend is available solely because the OS is Windows 11. Do not assume the user's development machine represents the enterprise fleet or automatically inspect it as a substitute for fleet information.

## Provenance

Explicit user direction: initially Windows; yes to IT provisioning reviewed administrator-setup helpers. Official release documentation checked on 14 November 2026. No device provisioning, installer execution, runtime modification, sandbox test or product implementation occurred.

Update provenance: on 15 November 2026 the user explicitly selected Windows 11.

