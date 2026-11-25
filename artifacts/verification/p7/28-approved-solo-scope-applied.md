# Approved solo P7 scope applied

## Summary

The owner explicitly approved the exact amendment in handoff27. Genesis recorded `DECISION-a5a8a81d`. The specification now states the fresh measured solo development requirement in NFR-05 and AC-10, with enterprise/team readiness left for future qualification. Related problem/stakeholder/phase wording was updated; security controls and final independent human review remain binding.

The specification check passed25 requirement identifiers. Its approval records the actual owner amendment rather than an assistant-generated approval. The supported task/plan workflow created replacement `P7-DEV`, checked the plan and activated that replacement under the same approved amendment. No harness code or generated canonical file was edited by hand.

## Preserved original contract

Genesis locks task outcomes. The supported `control reject` operation therefore retains the original P7 as a superseded, **uncompleted** real-team contract, with that explicit reason; it is not labelled a completed team pilot or a failed native test. P0-P6 and their evidence were not rerun or rewritten.

Capture: `.genesis/local/p7/approved-solo-amendment-628139e4-8c3f-452d-b04a-48d275cee237/` contains the old specification, generated plan, P7 context and workflow state, plus the approved amendment and receipt. Its proposal SHA256 is `3e8c2fbf6145353ea6c098ab287dee6e27d9bec6a5c151c6a77f1413f7535456`. The original spec SHA256 is `ba6b4c1078b185b38ee4e2ab3c7b9208aec048c695a5218222f59bd68f5a909e`.

## Active development task

Outcome: reviewed Windows development package/evidence lifecycle and prospectively measured solo evaluation with pre-agreed checks, an actual manual baseline, correctness/time/human rework, retained failures and explicit enterprise/team limitations.

The replacement depends on P6 and references the same P7 functional/security requirements, including amended NFR-05/AC-10. Its high-risk review requirement is retained. Gates are:

- `typecheck`: `npm.cmd run typecheck`.
- `package`: `npm.cmd run verify:package`.
- `solo-pilot`: `npm.cmd run verify:solo-pilot`.
- `independent-review`: actual final human review after current mandatory executable proof passes.

The separate solo-pilot command/registration/evaluator is still to be implemented. Naming a gate does not satisfy it. The original `verify:pilot` and frozen solo/team-eligibility behavior remain unchanged. The old interrupted manual and qualification-only agent records remain ineligible; no measurement, model call or native task was started by this scope revision.

The public deployment guide reflects the revised milestone. The existing package/archive receipts remain historical; a changed package will be rebuilt/verified after the new implementation is ready. Prior packaging, Windows, local-model and terminal evidence remain separately scoped observations rather than automatic proof of the new measurement gate.

## Next step

Handoff29 proposes a fresh bounded task and prospective measurement conditions for owner agreement before checker registration or data collection. Actual native execution will still require its concrete protected plan and separate application approval. No task selection or scope amendment can supply a missing baseline or fabricate a result.
