# Policy revocation and remaining backend qualification

## Actual policy-revocation result

The owner provisioned `9856e28da70b407ea457a8d5495a8362` at `2026-11-16T12:25:18.7436941Z`. The interruption driver ran with an explicitly checked non-elevated normal-owner token and returned `interruption-test-pass` for policy revocation. Protected observation recorded stopped work, retained uncertain ownership and continued denial in 4,601 ms after revocation, before the fixture natural limits.

Protected reconciliation at `2026-11-16T12:25:56.1304614Z` passed all eight checks, including descendant absence, stopped heartbeat, policy still denied and exact synthetic registry cleanup. Independent inspection confirmed that the policy remains false and the exact temporary task is absent. Ownership remains uncertain and unsafe recovery remains blocked; this test did not mark interrupted work verified. The bundle is complete as a revocation experiment and must not be replayed. Prepared/pending statements below are historical and superseded by this result.

## Next actual test

Prepared bundle `C:\ProgramData\EnterpriseAgentP3-9856e28da70b407ea457a8d5495a8362` has scenario `policy-revocation`. It is not provisioned or executed. Its exact synthetic registry canary remains pending scoped reconciliation. Previous controller-loss bundle `e21cfba3cfe44cb884d584e83d95ebdc` remains complete, preserved and non-replayable.

After the fixed task is provisioned, the normal non-elevated interruption driver waits for a live contained AgentUser descendant and growing heartbeat, changes only this fixture's owner-controlled policy to `allow: false`, and leaves it denied. It requires a blocked/uncertain application result, stopped worker and descendant before natural timeouts, retained pending ownership, and rejected unsafe recovery. New assertions check that the policy remains false and the application's policy parser still rejects it. The protected reconciler independently checks that denial before cleaning the unchanged synthetic canary. Task cleanup does not release ownership or claim a verified coding task.

The existing staged one-shot provisioning mode is unchanged. Only JavaScript/PowerShell syntax checks were needed for the added policy assertions; the actual cross-account revocation result is still pending. No successful runtime result is inferred from staging.

## P3 backend checklist against the approved plan

| Requirement | Evidence/status | Remaining qualification |
| --- | --- | --- |
| Accepted development target | Security-owner decision and fourteen passing baseline checks | No additional device/fleet support claimed |
| Selected native identity and fixed application dispatch | Real non-administrator AgentUser, immutable staged code, explicit non-elevated application dispatch, protected owner verification and ownership archive | Current-source full selected-path proof; fixed commands do not authorize arbitrary production requests |
| Read/search/edit/Git/PowerShell and denied effects | Actual native fixed-suite observations plus historical path/SQLite/registry canaries | Consolidate relevant negative controls with the selected isolated-identity verifier; retain original failures honestly |
| Cancellation/controller death and ownership | Real job-tree tests, explicit known-drain recovery tests and actual AgentUser controller-loss result; unknown effects remain blocked | Actual policy-revocation result and selected-backend current proof |
| Mandatory permission contract | Fixture policy checks fail closed and revoke control; normalized task approval tests pass separately | Bind bounded native action to current application approval/scope and protected effective policy; cannot substitute a caller-provided hash or fixture boolean for a production permit |
| Network | Loopback TCP/DNS and own assigned non-loopback IPv4 tests with reachable baselines and denied contained arrivals | Off-machine/service-mediated checks remain unavailable and unqualified; no arbitrary public endpoints |
| Executable exit proof and security review | Local evidence/provenance retained; requirements now accurately reported | Current mandatory Windows gate and final human diff/proof review remain pending |

P5 owns the complete model/context/task/policy/store/UI integration and first model-driven disposable coding task. P3 still owns qualification of the bounded native backend and its enforcement contract; this checklist does not waive that obligation.

The prerequisite diagnostic was updated to stop reporting the accepted baseline or tested identity setup as missing. Its result remains **blocked**, and no failed Windows gate or independent review was changed to pass.
