# P7 entry, scope and current status

## Summary

The owner explicitly approved P6 after reviewing its final packet. Genesis recorded the human independent-review approval, completed P6 and activated P7. P6's reviewed evidence remains historical at its approved source hashes; normal P7 source changes do not authorize replay of consumed P6 bundles.

P7 is active, not complete. The first implemented slice is an offline Windows development package with a verified disposable install/version/doctor/default-denial/app-only-uninstall path. The owner also selected local evidence, no telemetry or central upload, and preservation until explicitly reviewed removal as the development baseline. Enterprise retention/access approval remains separate.

The owner reported that real-team participants/tasks/baselines are currently unavailable and nominated the public DL-SEC_MP repository as a test candidate. Its pinned public metadata, file tree, README, manifests and selected source files were inspected read-only. No candidate repository code was executed, dependencies installed, model files loaded, training performed, server started, remote repository modified or credentials requested.

## P7 contract

Outcome: reviewed Windows setup/evidence lifecycle and measured real-team pilot with agreed acceptance checks, actual human baseline, correctness, completion time, human rework and retained failures.

Approved scope includes application CLI/UI, state/evidence/policy modules, package/pilot tests, package metadata, README, deployment documentation, package tooling and artifacts/verification/p7. Existing enterprise restrictions remain binding. No new skills, runtime, model, helper installation or production permission was selected.

## Implemented and checked

- Explicit package file whitelist and bundled production dependencies. Builds use offline npm, disabled lifecycle scripts, isolated cache/config and no publish/global install.
- Windows x64/Node 22.23.3 launcher. Missing runtime blocks without downloading or substituting. Native development-demo entrypoints are blocked by the package launcher.
- Version and diagnostic commands. Doctor reports build limits; it does not certify inference or enterprise isolation.
- Clear default denial: general repository execution is not enabled in this qualification build. This replaces the stale statement that no local model/control qualification exists anywhere.
- A disposable-prefix integration test installs the exact SHA256-pinned archive offline, verifies installed launch/denials, checks private state is excluded, and uninstalls only the new app while preserving sibling fixture evidence. The resolved uninstall target is checked to stay inside the disposable test root.
- `npm.cmd run verify:package` passed. This is the first development package smoke subset, not the full P7 install/cancel/resume/export/security matrix or a pilot-readiness claim. No formal P7 completion gate has been declared satisfied from this subset.

Receipts: .genesis/local/p7-package.json and .genesis/local/p7-package-verification.json. The built archive contains 5,135 files and 13,453,991 bytes; SHA256 7d2472182a90e8385533f052439f05ad57192b29b9a3c03a87750f4039d61beb. The failed initial pack-metadata parse and its output archive remain preserved; npm 12's named-object JSON response is now handled and raw result metadata is retained.

## Required work still open

| Area | Status / next evidence |
| --- | --- |
| Packaged interactive start/approval/cancel | Needs package-specific validation; current smoke uses version/doctor/default-denial only |
| Explicit recovery/resume | Backend inspection/recovery exists for earlier fixtures; general packaged continuation is not qualified |
| Evidence export, retention and access | Development preservation/no-upload policy selected; export/lifecycle and real-data controls still need validation |
| Enterprise security acceptance | Required-control and secret-handling acceptance must not be inferred from packaging or literal canary sanitization |
| Real repository execution | Current native runners qualify fixed arithmetic targets. The application does not yet expose a general bounded workflow for DL-SEC_MP; this gap needs a concrete design/file-scope review before expansion |
| Candidate tasks | A concrete upload-extension task is proposed in 02-dl-sec-repository-candidate.md; checks must be agreed before evaluation |
| Measured pilot | Actual participants, task acceptance, human baseline, agent runs, rework measurements and retained failures unavailable/pending; no improvement targets fabricated |
| Final review | P7 executable proof and independent human review remain pending |

Do not deploy, advertise general enterprise readiness, reuse old approvals for the candidate repository, remove trial evidence or report synthetic tasks as a measured team pilot. No action has been taken to an external repository beyond anonymous public reads.
