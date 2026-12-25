# Windows alpha release candidate

## Qualification matrix

Record the source revision, archive SHA-256, Windows edition/build, architecture, runtime versions, and scenario results for each candidate. A Windows update or change to the package, model identity, native helpers, or worker profile requires reassessment of the affected gates.

| Component | Candidate scope | Evidence required |
| --- | --- | --- |
| Windows | Windows 11 26H2 x64, CoreSingleLanguage, build 26300.10253 | Fresh local-prefix install and live installed workflow on this build |
| Launcher and packaging | Node 22.23.3 x64 and npm 12.0.2 | Offline build, install, diagnostics, denial, and uninstall from the candidate archive |
| Repository and toolchain | Public Python fixtures, Git for Windows, and the interpreter and test environment bound to each qualified profile | Exact Git, Python and test tool versions in the live receipt, plus preserved source and staged changes |
| Inference | Organization-approved local Ollama configuration | Record the approved configuration fingerprint, runtime version and model digest. Verify identity and unavailable-service behavior with the installed CLI |
| Native execution | Protected Windows AgentUser profile and reviewed native helpers for the selected fixture | Fresh profile identity, helper hashes, manual plan approval, and observed process cleanup |

The installed execution path is limited to qualified fixture profiles. The general repository planning flow and supported native execution scope differ. A3 live observations on build 26300.10075 and earlier A2 runs remain historical evidence. See the [Windows development guide](windows-development.md) for setup and [A2 workflow contract](a2-coding-loop-contract.md) for execution constraints.

## Release gates

1. Run typecheck, the focused alpha regression suite, and `npm.cmd run verify:package`. Retain exit codes, test counts, and the package receipt. Compare the production dependency and license inventory with the archive's bundled packages. Review license obligations and separately managed components before distribution.
2. Use the exact verified archive on each required matrix row. Exercise installed repository intake, planning, fresh approval, bounded execution, failure feedback, repair, diff, and evidence export. Compare source and index hashes and record test outcomes.
3. Record installed outcomes for policy denial, model identity mismatch or unavailability, worker unavailability, cancellation, interruption and explicit recovery. Confirm zero remaining worker processes and retention of uncertain state. Verify documentation selection and evidence access under the configured operator roles. Use inert prompt-injection and secret-canary scenarios to verify context and evidence handling. Retain failure records and underlying observations.
4. Obtain independent security review of the exact archive and evidence, real-user acceptance on the supported workflow, and explicit human release approval. Record unresolved findings, reviewer identity, decision, and date. Comparative productivity claims require a separate eligible measured evaluation.

## Install, upgrade, and rollback

Verify the candidate SHA-256 and follow the [offline installation instructions](windows-development.md#package-and-verify). Keep the candidate, the previously accepted archive and prefix, and task state in separate locations. Select the intended prefix explicitly when invoking the launcher.

For an upgrade, finish or reconcile outstanding actions before switching. Install the candidate into a fresh prefix, preserve the previous prefix, and use a fresh approved state root for the candidate. Run `--version` and `--doctor` from the candidate launcher. Confirm the expected repository, approved model, policy and worker status before starting work. Validate legacy-state inspection or any state migration separately before opening shared state with a different version.

To roll back, reconcile in-flight work and point the operator back to the previous verified prefix and its original state root. Recheck version and doctor. Preserve candidate evidence separately and use app-only uninstall on the candidate prefix when appropriate. Keep original repositories, policy, runtimes, and worker provisioning under their existing ownership.

## Support and known limits

Capture archive SHA-256, version, Windows build, the affected task ID, a sanitized doctor result and, where authorized, an exported evidence summary. Report expected and observed behavior and whether the worker drained. Use the installed inspection commands for an interrupted task and follow the recovery guidance in the Windows development guide. A consumed or uncertain native profile requires review and fresh provisioning before another execution.

The terminal redraws the whole screen and may wrap long paths. Some rejected actions have generic messages. Current qualification is bounded to public fixtures and the named configurations. Private data, general repository execution, other OS or model variants, and fleet deployment require separate qualification.
