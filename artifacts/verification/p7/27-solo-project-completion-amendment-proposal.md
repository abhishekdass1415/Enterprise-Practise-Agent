# Proposed P7 amendment for a solo enterprise-agent project

## Summary

The owner clarified that this is an enterprise-agent project being built alone, without a team or enterprise employees available for evaluation. The approved P7 currently requires a measured real-team pilot. Repeating development tests cannot meet that requirement, and this clarification has not yet been recorded as approval to change it.

Proposed resolution: make this project's P7 development milestone require a **fresh, prospectively measured solo development evaluation**, while retaining the enterprise-agent product goal and explicitly reserving real-team/fleet/production readiness for future qualification. This proposal needs the owner's explicit approval before changing the specification, approved task contract or measurement evaluator. It does not itself close P7 or authorize a new native run.

## Exact requirement changes proposed

### SPEC.md NFR-05

Replace its current representative-team evaluation requirement for this milestone with:

> NFR-05: For the solo development milestone, evaluate prospectively selected representative bounded coding tasks against an observed manual baseline for correctness, completion time and human rework. Retain every failure/blocker and actual model/app/helper/toolchain versions. Agree checks and measurement rules before collection and numerical improvement targets only after baseline measurement; assume no fixed task count or unmeasured success claim. Record solo-study limitations. A measured real-team pilot remains future qualification required before claiming enterprise/team productivity or deployment readiness.

### SPEC.md AC-10

Keep the eight-language/toolchain, attributable-diff/check/limitations and local-SQL-fixture requirements. Replace only its measured-pilot completion clause with:

> The P7 development evaluation records an eligible fresh manual baseline and solo agent observations, actual correctness/time/rework, all failed/cancelled/blocked attempts and known study limitations. These records do not establish real-team or fleet readiness.

Update the specification's problem/stakeholder/phase wording to distinguish the current solo development evaluation from a future enterprise-team pilot. Preserve the original approved wording and decision history rather than representing it as already satisfied.

### Revised P7 development task outcome

> Reviewed Windows development package/evidence lifecycle and prospectively measured solo development evaluation, with pre-agreed acceptance checks, an actual manual baseline, correctness/time/human rework, retained failures and explicit enterprise/team limitations.

Use the supported specification/plan revision workflow. Preserve the original real-team P7 contract and its unfulfilled history; activate a clearly identified replacement development task if the harness requires that instead of changing a locked task in place. Do not mark the old real-team task complete, edit generated canonical projections by hand or change harness tools merely to erase the original requirement.

## Checks and boundaries retained

- Typecheck, package verification, measurement verification and final independent human review remain required for the revised task.
- Existing enterprise restrictions, internal/local inference, explicit plan approval, model/version pinning, Windows isolation, cancellation/recovery, bounded tool scope, evidence preservation, no fixed repair cap and no-progress direction remain binding.
- The accepted9974 development baseline/security limits remain in force. No fleet, production, general repository executor or private-data/DLP permission is added.
- The approved stage1-6 proof remains historical at its own recorded sources/environments; no native plan or finished fixture is replayed.

## What fresh evaluation would require

1. Propose a bounded task and agreed checks from an authorized repository, using the nominated public DL-SEC_MP repository if suitable. Avoid simply repeating the already-solved extension task as if it were a clean new baseline. Disclose prior familiarity and any assistant help with task discovery.
2. Before running, review and freeze a new solo registration/protocol: task/snapshot/checks, manual/agent conditions and order, versions, start/stop and interruption rules, rework definition, reviewer and known learning/task-comparability biases. Choose and justify the task coverage at that point; do not infer a ten-task count.
3. Perform an actual new manual baseline and agent run under their concrete approved controls. Keep raw time and actual rework; unknown remains unknown, not zero. A solo case study supplies descriptive observations, not causal productivity estimates.
4. Add a separate source-bound solo evaluator/registration path after this amendment is approved. Keep the frozen old solo protocol/runner and real-team evaluator behavior intact. Verify the new evaluator rejects missing, synthetic, unknown-rework, interrupted or inconsistent observations; the word solo alone must not make a record eligible.
5. Assemble the completed revised-task packet and obtain final independent human review only after its mandatory proof passes.

The existing interrupted manual record and qualification-only agent record stay **ineligible**. Their timing/rework cannot be repaired, relabelled or reused to satisfy the new measured requirement. The change permits a different prospective completion scope; it does not turn old evidence into a passing pilot.

## Approval requested

Approve this amendment if the intended outcome is to finish the **solo development project milestone**, with a measured solo evaluation and explicit limitations, while keeping real-team enterprise qualification as future work. If approved, record the exact decision, revise the specification/plan through supported workflow and prepare the concrete next task/protocol. A separate task-specific approval still precedes native/model execution.
