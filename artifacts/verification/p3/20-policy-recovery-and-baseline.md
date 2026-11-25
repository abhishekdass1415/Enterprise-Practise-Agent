# Policy, recovery and accepted development baseline

## Policy-checked cross-account application result

The owner provisioned bundle `66308c6f4afc4986b505fa923fce1a9f` at `2026-11-16T10:58:44.2597415Z`. The application then ran with an explicitly checked non-elevated normal-owner token and returned `drained`, primary exit 0, activity `bcd4c452-f7d7-4bd4-958e-b3334f62ebd2`. Protected owner verification at `2026-11-16T10:59:26.1098954Z` passed all thirteen checks. Independent read-only inspection confirmed zero active SQLite owners, the exited activity archived as `scheduled-owner-verified` with the matching nonce, and absence of the exact temporary task. The unchanged synthetic registry value was removed and removal confirmed. This bundle is complete; do not reprovision or replay it. Earlier pending instructions below are historical and superseded by this result.

This establishes the policy-checked fixed qualification path. It does not establish production command authorization, policy-revocation behavior during an actual cross-account run, recovery of an unfinished scheduled dispatch, remote-egress qualification or final P3 approval.

## Implemented and measured

- The security owner explicitly accepted the development-only Windows baseline in chat. The read-only `verify-development-baseline.ps1` check at `2026-11-16T10:54:36.4977571Z` returned `accepted-development-baseline-match`; all fourteen checks passed: edition/display/build/architecture, Node, standard enabled AgentUser, unchanged execution policy, native PowerShell, Git, MXC bytes/publisher, JobHost source/bytes and native readiness tier. This is not fleet-wide qualification or approval of an unrestricted product.
- `inspectRecovery` and `resumeRecovered` add explicit ownership recovery after controller death. A live/reused PID or inspection error blocks recovery. Only exited activities or this application's previously validated persisted drain observations are recoverable. Unknown effects remain blocked. Inspection is process-local, bound to the original workspace/session/task and exact owner/activity fingerprint, rechecked transactionally and consumed once. Old records are archived with reconciliation attribution. Recovery grants ownership only, not execution, approval, verified task outcome or automatic resume.
- Actual killed-controller tests prove known-drain recovery and continued blocking for unknown effects, live owners, stale evidence, wrong task and reused inspection tokens. This is not recovery of an unfinished cross-account scheduled dispatch, whose missing worker/drain evidence remains uncertain.
- Fixed-suite dispatch now requires a protected nonce-bound qualification policy with an exact purpose and revision. Missing/denied/malformed/wrong-scope/expanded policy blocks execution. The application rechecks its fingerprint before bridge operations; revocation/change attempts to stop the fixed task and retains uncertain ownership. The stop operation remains available to contain already-started effects. This policy cannot authorize production commands, and `productionReadiness()` remains blocked. Production policy ownership/protection, normalized current-plan approval and general command mediation remain separate obligations.

Eight focused policy/ownership/recovery tests pass. All twenty-nine affected task/approval/UI and existing recovery tests pass. TypeScript typechecking and application/test builds pass. The mandatory Windows qualification gate and final human review have not been relabeled as passing.

## Pending current application qualification

The prior completed application-to-AgentUser bundle remains historical proof for its previous application version. A fresh bundle `C:\ProgramData\EnterpriseAgentP3-66308c6f4afc4986b505fa923fce1a9f` is prepared with the new nonce-bound fixed-suite policy. Its root and worker code use the existing approved disposable boundary; the policy/bridge/verifier remain in the owner-only authority directory. The exact synthetic registry canary is pending normal-owner verification/cleanup. No task has been registered or started.

The normal owner must provision its fixed task once from administrator PowerShell using the staged launcher with `-ProvisionOnly`, while AgentUser is signed in. Then the agent can run the normal non-elevated application driver and inspect its policy-checked dispatch, owner verification, task cleanup and ownership archive. Do not manually run the worker or replay completed bundles.

`prepare-application-dispatch.ps1` makes this preparation reproducible. Its policy expresses the previously approved fixed P3 fixture scope only; it adds no production authorization, service, startup trigger, password API, external networking or execution-policy override.

## Review status and remaining exit criteria

Review these source changes in `src/execution.ts`, `src/policy.ts`, `test/support/job-ownership.test.ts`, `test/support/job-recovery-worker.ts`, `test/support/qualification-policy.test.ts` and the named P3 fixture scripts. In particular, ownership inspection is intentionally unavailable for unknown effects, and the fixture policy is not an enterprise production trust anchor.

The development baseline decision and validation are now complete for the selected target. Production general dispatch/current-plan policy integration and protected provisioning, unfinished cross-account recovery, approved remote/service-mediated egress fixtures, fresh mandatory qualification proof and final human review remain open. Approved remote targets/resolvers were reported unavailable; no arbitrary remote address or loopback substitute was selected.

The final review gate cannot be satisfied by these implementation self-checks. The [Genesis skill](../../../tools/genesis-kit/skills/genesis/SKILL.md) requires: "Every mandatory check must pass against the current source hash" and "A separate human approves it only after checking the diff and proof". The user may review as the designated security owner; this implementing agent cannot supply that approval.
