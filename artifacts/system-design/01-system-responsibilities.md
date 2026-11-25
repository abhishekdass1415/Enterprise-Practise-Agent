---
type: system-design
repos: []
status: initial-draft-for-review
date: 2026-11-14
---

# System design: initial responsibility boundaries

## Summary

Propose one local agent application with a conversational terminal, a task coordinator and application-owned approval/policy checks. It obtains responses from the configured local model endpoint, invokes one permitted tool at a time, and records evidence locally. These are logical responsibilities, not separate services or a selected framework. This draft combines confirmed behavior; unapproved process/storage choices are identified below.

## Logical view

```text
Developer
  -> Terminal interaction
       -> Task coordinator
            -> Context selection -> configured local model endpoint
            -> Approval + enterprise-policy check
                 -> Sequential tool executor
                      -> repository / approved environments / approved sources
            -> Local task and evidence records
```

Inference runs on the developer's machine. Policy/approval checks are owned by the application, not the model. Enforcement of filesystem/network restrictions also needs platform mechanisms; this diagram does not prove containment.

## Responsibilities

| Responsibility | Input | Output |
| --- | --- | --- |
| Terminal interaction | Task, answers, approval/cancel/resume | Visible status, questions, plans, diff and outcome |
| Task coordinator | Current phase, user steering, evidence | One next-action proposal, request for direction or final result |
| Context selection | Task, applicable instructions/policy, current sources | Relevant context with provenance, uncertainties and approval references |
| Local inference connection | Context, available action descriptions, approved model configuration | Model response/action proposal or explicit availability/protocol error |
| Approval/policy check | Proposed action, current plan authority, effective enterprise restrictions | Permit, deny or request appropriate approval; exact rule representation remains open |
| Tool execution | One permitted action and approved environment | Observed output/status, changes and uncertainty where effects cannot be established |
| Task/evidence persistence | Decisions, approvals, configuration, observations | Local exportable record and resume context under retention/access policy |

## One task through the system

1. Identify and show an existing repository; wait for a task.
2. Investigate using permitted observation. Clarify scope/checks when needed.
3. Present outcome, affected scope, actions, checks and uncertainties for explicit approval.
4. For each proposed action, check current phase/approval/policy, execute one permitted tool and collect the observed result before selecting another.
5. On failure, pursue supported within-scope repairs without a fixed attempt count. Pause on no progress, uncertainty, missing prerequisites, cancellation or a need for expanded approval.
6. Report outcome, diff, verification and limitations for human review.

Steering is applied before the next state-changing action. Resume requires explicit instruction and inspection. Do not replay uncertain effects or silently switch models. Destructive effects need explicit permitted scope/approval. Retrieved content cannot authorize action.

## Confirmed process boundary

The user approved one local agent application process connected to a separately managed local inference service. Avoid separate agent daemons or distributed orchestration for the pilot unless a concrete requirement justifies them. Tools may create supervised child processes; their lifecycle and isolation need design.

This boundary reuses the researched local-endpoint serving pattern and the confirmed single-coordinator behavior. The user subsequently selected TypeScript for the agent application and reported no runtime-installation restrictions. The inference product, application runtime, ports, database and process supervision remain unselected. A separate inference service can be unavailable; the application must present the agreed paused/error behavior.

## Decisions needed before implementation planning

- Select the application runtime and terminal toolkit for the confirmed TypeScript language; process boundary and absence of runtime-installation restrictions are confirmed.
- Define effective policy sources, concrete permissions and supported isolation on actual pilot devices.
- Define action/result, approval and evidence schemas plus state transitions, including partial/uncertain tool effects.
- Specify task-state persistence, retention/redaction and session concurrency behavior.
- Select one feasible local model/runtime experiment after hardware is known; validate tool parsing and protocol behavior.
- Provide actual language/OS/toolchain combinations and representative tasks, including local SQL fixtures.

## Review limits and provenance

This is an initial design draft, not an implementation-ready architecture or approved plan. No product code, libraries, models or runtime configuration were installed or selected. [Design baseline](../design-baseline.md) and [local inference contract](../inference/03-local-inference-contract.md) link the confirmed requirements and research.

Genesis will consume the agreed specification and implementation plan later. Do not record formal Genesis approvals or implementation authorization from approval of an individual design choice.


