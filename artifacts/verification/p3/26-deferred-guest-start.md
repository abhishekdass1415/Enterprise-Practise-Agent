# Deferred receiver start after operator approval

Completion update: the owner approved/provisioned the replacement. The guest listeners started afterward, the actual AgentUser run passed all eighteen owner checks and controlled network cases, and the listener was explicitly stopped with a confirmed stop record/exit 0. The complete Windows command passed all thirteen tests and its network prerequisite. See `27-final-review-packet.md`; final human review remains pending. Earlier pending instructions below are historical.

## Expired run safely retired

The guest fixture used by plan `a002824ae1dd479d8b3eb5b02ada05f9` stopped automatically at its recorded one-hour deadline before the owner provisioned the Windows task. The guest stop record was inspected on 16 November 2026. The approved task was not dispatched against that expired endpoint, and no endpoint, expiry or approval record was silently substituted.

The fixture retirement script verified absence of application-start/state/worker-result markers, zero task instances and Task Scheduler's `267011` never-run result. Its manifest and code hashes were unchanged. It disabled/deleted only the exact task and removed only the matching unchanged synthetic registry value. The protected record at `2026-11-16T15:27:15.4451421Z` reports `retired-unstarted-fixture`; this is not a test pass. Independent inspection confirmed task absence. Its plan/approval and guest logs remain preserved.

## Lifecycle correction

The previous setup incorrectly started the receiver lifetime before waiting for manual approval. The replacement metadata pins the same guest IPv4/IPv6 addresses and fixed HTTP/DNS ports, a fresh fixture nonce, and the exact server-source hash, with lifecycle `start-after-approval`. There is no pre-approval runtime deadline.

After approval, `start-approved-guest.ps1` checks the exact approval/plan, manifest and target hashes, current owner, WSL NAT mode, unchanged assigned guest IPv4 and staged/source program hash. It starts only the fixed temporary listener on the pinned addresses/ports. A changed address, occupied port, changed program or mismatching approval blocks startup instead of selecting an alternative. The receiver lifetime begins at startup and lasts thirty minutes, sufficient for the immediate native run; it is explicitly stopped afterward.

The receiver's live observations include its actual runtime expiry. The client requires a live nonce-matching response before accepting observations. Old explicit expiry metadata is still rejected when expired. The corrected metadata and script parsing checks passed. No replacement listener or Windows task has started yet, and no actual AgentUser network pass is inferred.

## Replacement plan for review

Bundle: `C:\ProgramData\EnterpriseAgentP3-2298b730b6e14dbca04e3f6cd73afe80`.

Plan: `authority\execution-plan.json`, SHA256 `89633e2a6bd2b07eb9e0c87a17162348ebfe586f1dfc9bd01d31c5294febf79b`. The synthetic registry canary remains pending scoped verification/cleanup. The source/target change creates a new plan revision, so the retired plan's approval is not copied or treated as approval of this one.

The owner reviews the replacement plan and provisions its fixed task using `-ProvisionOnly -ApprovePlan` from normal-owner administrator PowerShell with AgentUser signed in. Only after that result will the agent start the pinned guest listeners, execute the non-elevated application immediately, verify authoritative guest observations and cleanup, stop the guest fixture, and run current mandatory gates. Final human review remains separate.
