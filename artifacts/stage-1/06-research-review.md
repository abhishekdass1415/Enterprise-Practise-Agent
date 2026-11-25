# Research review: Stage 1

Research: [05-research-findings.md](05-research-findings.md). Reviewed 14 November 2026. The first decision round below was explicitly approved by the user in chat on 14 November 2026. Later proposals remain unapproved.

## What the research establishes

- Session identity is often cwd-based; it does not itself enforce one repository per task.
- Repository instructions and mandatory enterprise policy are distinct.
- Running on Windows, Linux and macOS does not imply identical isolation guarantees.
- Undo/checkpoints have limited coverage and cannot reverse every shell or remote effect.
- Internal inference endpoints exist in prior art; protocol compatibility, model quality and complete containment require verification.
- Test success and time saved need separate evaluation. Human review/rework belong in the time measurement.

## First decision round: approved

| Decision | Approved answer | Why it matters |
| --- | --- | --- |
| External access | Internal inference remains mandatory. Permit only enterprise-approved documentation and dependency sources; no user exception may override enterprise denial. | Distinguishes model hosting from documentation/package access without prescribing enforcement. |
| Remote Git scope | First pilot works in an existing local checkout and returns a diff plus verification evidence. Human handles push/PR creation. | Tests the main value without committing to connectors. A GitHub reference connector is not automatically required. |
| Windows environment | Include native Windows/PowerShell, Linux and macOS. Treat WSL2 as additional coverage only if pilot employees need it. Confirm actual OS versions/toolchains before setting acceptance targets. | Avoids counting WSL-only support as native Windows support. |

These decisions do not approve an architecture. Next round covers policy ownership, evidence retention and pilot task/target choices. Those will be informed by actual enterprise constraints and task samples.

## Open technical facts for later validation

No candidate was certified. Internal model/hardware availability, exact Python environments, effective policy on managed devices, exhaustive egress paths and runtime behavior remain unknown. The findings document distinguishes documentation review from checks actually run.


## Second decision round: approved

Explicitly approved by the user in chat on 14 November 2026:

- Enterprise platform/security owns mandatory restrictions; project leads set preferences within them.
- Pilot evidence is local and exportable: task, approved plan, changes, commands, verification results and unresolved limitations. Enterprise policy governs retention/access. Central collection remains undecided.
- The team nominates representative Python tasks and repositories and agrees acceptance checks before evaluation. Measure the baseline before numerical improvement targets. No ten-task commitment.

The consolidated Stage 1 specification is in 07-stage-1-problem-specification.md. Its acceptance scenarios organize the agreed boundaries for review; they do not select enforcement mechanisms or implementation architecture.
