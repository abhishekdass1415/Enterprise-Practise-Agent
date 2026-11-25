# Native permission contract and current Windows proof

## Actual approved execution and current verifier result

The owner explicitly approved the exact plan and provisioned its fixed task at `2026-11-16T12:47:04.1173307Z`. The non-elevated application completed with `drained`, primary exit 0, activity `bf7bd386-5c50-49ee-9159-c639a4799312`. Its actual execution receipt at `2026-11-16T12:48:00.082Z` reports `native-fixed-plan-pass`, implementation fingerprint `6cc700bf8a5fcd8ba680f713d69dc3b0ebb9cf80012414b8f2ef603dd791c411`. All fifteen protected owner checks passed, including scoped synthetic registry cleanup. The selected verifier independently confirmed current implementation/approval/artifact bindings, task absence and released/archived ownership.

`npm.cmd run verify:windows` then executed all eleven selected-backend/baseline/permission/recovery tests and both controller-control tests: **13 passed, zero failed or skipped**. Its final prerequisite diagnostic returned `blocked` solely for unavailable off-machine/service-mediated network qualification. The overall command is therefore **not passing**, and P3 remains active. Independent human review is still pending. Earlier prepared/unapproved/missing-receipt statements below describe the prior state and are superseded by these observed results.

Bundle `4048ec4b46ed491fbd28a86b0228e159` is complete; do not approve, provision or execute it again. Read-only current-implementation verification may be repeated without replaying its native work.

## Implemented contract

The selected fixed native execution path now requires a separate application-owned execution plan and explicit operator approval. The plan binds the nonce, original task/session, canonical workspace identity/root, worker identity, native manifest, bridge/verifier, parent executor/policy module bytes, current policy bytes, native writable/denied roots and deny-all tool networking. No model/request field is accepted as approval.

`nativeQualificationPermission` loads these records from the protected authority directory and rejects missing, malformed, stale, wrong-source or wrong-scope approval. The application checks the same permission fingerprint before bridge operations and control renewals, records it with the durable intent/result, and attempts interruption on change. Stopping work remains possible after revocation. The bounded plan is a fixed P3 qualification program; it does not authorize arbitrary shell commands or enable the production model/UI path.

Nine focused ownership/policy/recovery tests pass. The new test rejects missing/model-sourced/stale approval, changed task/workspace/manifest/network/writable scope, and policy denial. Typechecking and builds pass. Existing controller-loss and policy-revocation evidence remains valid for its historical code; it is not silently promoted to proof for the new permission path.

## Updated Windows verifier

The selected-path verifier checks an actual execution receipt against current backend source, compiled executor/policy, runtime/helper/native-library bytes, explicit plan and approval hashes, native results, protected owner checks, current workspace artifacts, ownership archive and task absence. It rechecks the accepted baseline. It never replays a consumed task. Documentation changes do not make native code stale; changes to relevant implementation/runtime bytes do. This is application-owned test evidence, not hardware attestation.

The previous same-identity integration test source is preserved verbatim as `test/support/legacy-windows-diagnostic.ts`, explicitly runnable with `test:windows:legacy`. It remains an unqualified diagnostic with its known exposure failure. It was not rewritten to turn that unsafe configuration into a pass. The normal verifier now targets the selected isolated identity. This selection does not waive protected file/registry/network/descendant requirements.

An actual verifier run passed the development baseline and nine focused tests, then **failed** because the consumed policy-revocation bundle has no current permission-bound execution receipt. That is the correct fail-closed prerequisite result. No current Windows pass is claimed before a new approved run.

## Reviewable execution plan

Prepared bundle: `C:\ProgramData\EnterpriseAgentP3-4048ec4b46ed491fbd28a86b0228e159`.

Plan: `authority\execution-plan.json`, SHA256 `68d441df82eb00b0b88da154a658b61e3b2539f8ed50344f46f690d1bf64515d`. It is **not approved**, and no task is registered or running. The exact synthetic registry canary is pending the later scoped verification/cleanup.

The bounded work is the fixed native read/search/edit/Git/PowerShell suite, descendant lifecycle checks and synthetic local TCP/DNS tests. Native writes are limited to this disposable workspace; native access to authority/control/reports and the development repository is denied. The trusted test controller writes reports/control and temporarily hosts local listeners for denied-network checks. It performs no external inference, remote Git operation, deployment, production database access, new account setup, machine policy change or password handling. Read-only runtime and metadata traversal grants remain the already tested scoped grants in the pinned native program.

After reviewing that plan, the owner can explicitly approve its exact bytes and provision the fixed task by running the staged launcher with **both** `-ProvisionOnly -ApprovePlan` in normal-owner administrator PowerShell. The new flag writes a one-time approval record only after checking an elevated owner token and matching plan/manifest/identity pins. Ordinary application execution cannot call an approval bridge operation; Worker/native roles cannot access the authority directory. Provisioning starts no work. Approval is for this exact bounded plan, not final P3 signoff.

After provisioning, run the normal non-elevated application driver once, then `test:windows:local` to validate the new receipt. The driver emits the receipt only after actual successful native execution, owner verification and ownership release, with unchanged implementation bytes before/after execution.

## Overall P3 limitation

`verify:windows` still ends blocked when off-machine/service-mediated qualification remains unavailable. A local Windows pass cannot fill that gap. Final independent human review remains separate and cannot be supplied by the implementing agent. The approved [Genesis skill](../../../tools/genesis-kit/skills/genesis/SKILL.md) requires current passing mandatory checks and says, "A separate human approves it only after checking the diff and proof". P3 is not marked complete or activated past that gate.
