---
type: behavior-contract
repos: []
status: consolidated-from-confirmed-decisions
date: 2026-11-14
---

# Local inference contract

## Summary

Inference runs on each developer's machine. Different devices may use different enterprise-approved models, provided each configuration passes pilot checks and its model/version is recorded. Substitutions are never silent. An unavailable model pauses model-dependent work; a configuration change is visible, recorded and checked before continuation. Hardware remains unknown, so no serving product, model size or performance promise is selected.

## Deployment and model eligibility

- Each developer's machine hosts inference; no shared-server or external-model fallback is approved.
- Enterprise-approved models may vary across devices. Each supported configuration must pass the pilot checks.
- Record the model/version and relevant configuration in task evidence. Quantization, runtime and context settings must be attributable where they affect the configuration.
- Hardware eligibility must be established; do not assume that a device can run a shortlisted model.
- Model permission and task-level plan approval are separate. Neither can override mandatory enterprise restrictions.

## Model unavailable

Pause model-dependent work and explain why the configured model is unavailable or incompatible. Ask for setup input or an explicit approved alternative. Do not automatically download, install or substitute another model.

If an alternative's device compatibility is unknown, report that uncertainty rather than presenting it as validated. Setup follows existing approval scope, approved-source and credential-handling rules.

## Configuration changes

Make changes visible and record the new configuration. Check enterprise approval and pilot-validation status, then reassess affected context and evidence before continuing. Do not blindly continue an active generation or attribute historical checks to the new model.

Preserve valid historical tool results. A model switch does not automatically invalidate every repository observation or test result; relevant source/environment changes determine what must be rechecked.

## Acceptance examples

| Situation | Expected behavior |
| --- | --- |
| Two eligible devices use different approved configurations | Permit both after required pilot validation; record actual configuration per task. |
| Configured model cannot start or is unavailable | Pause model-dependent work; explain the problem and request input. |
| A different model could fit | Require an explicit permitted choice; no silent fallback/download. |
| Configuration changes mid-task | Make change visible, record and validate it, reassess affected context/evidence before continuing. |
| Prior tool evidence remains current | Retain its original provenance rather than discarding it or attributing it to the new model. |

These are desired validation cases, not executed checks.

## Open implementation inputs

Device OS/architecture, RAM, accelerator/memory if any, storage and installation restrictions; exact model artifacts, serving/runtime versions, protocol and tool-call templates; supported context settings and performance targets. No model manager, routing service, automatic profiler or multi-model execution is approved merely by permitting per-device configurations.

## Provenance

[Decision record](02-local-inference-decisions.md) captures explicit user answers: hardware unknown, each developer's machine, validated approved models may differ, no silent substitutions, and both lifecycle decisions accepted. [Research](01-internal-inference-research.md) is a conditional shortlist, not a selected stack.

All prior product, autonomy, context, tool and security contracts remain binding. Product implementation and formal Genesis specification/plan approvals have not occurred.
