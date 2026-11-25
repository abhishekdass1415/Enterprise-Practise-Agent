---
type: decision-record
repos: []
status: decisions-confirmed
date: 2026-11-14
---

# Agency and autonomy decisions

## Summary

An approved bounded plan permits its stated work within enterprise policy. Material scope expansion or separately controlled actions require approval. The agent may repair and verify without a fixed attempt-count limit. Cancellation preserves edits and evidence and attempts interruption; rollback is separate. Resume requires explicit instruction and state inspection. Outcomes distinguish verified, unverified, blocked, failed and cancelled.

## Confirmed decisions

| Area | Contract |
| --- | --- |
| Approval scope | One plan approval covers bounded edits, commands and verification. Material scope expansion or policy-required actions require another approval. Enterprise denials remain binding. |
| Repair and verification | No fixed limit on repair-and-verification attempts. Continue only within approved scope and enterprise policy. Stop earlier when blocked, cancelled, or further work requires new approval. |
| Cancellation | Stop new actions, attempt to interrupt the current command, preserve edits/evidence, and report partial or uncertain effects. Revert/cleanup follows separate applicable approval and policy. |
| Resume | Explicit developer instruction is required after cancellation/interruption. Inspect current repository state, prior command state and evidence. Reuse approval only while plan/scope and policy remain valid. Do not blindly replay commands with uncertain effects. |
| Outcome reporting | Distinguish verified, unverified, blocked, failed and cancelled, with evidence and limitations. Verified means agreed checks passed; human review still follows. |

## Superseded proposal

Earlier rounds proposed enterprise-configured repair-count budgets and later a three-attempt default. The user subsequently rejected all fixed repair/verification attempt limits. That explicit correction supersedes the earlier budget proposal and the request for a numerical default. Do not treat three attempts, a configurable count, or a hidden retry cap as approved.

Removing the attempt-count limit does not expand repository scope, permissions, external access or approval authority. It does not decide time/cost limits; those remain unapproved rather than silently added as substitutes.

## Confirmed: repeated attempts without progress

The user explicitly approved this rule: if repeated attempts produce no new evidence or viable next step, report the failure, attempted approaches and uncertainty, then ask the developer how to proceed. Pause further repair work pending direction. This is a progress-based stopping condition, not an attempt-count budget. Its detection mechanism and concrete evaluation cases remain to be designed.

New developer direction must still respect enterprise policy and the approved task scope. Unlimited attempts do not guarantee success or termination.

## Later validation

Exact approval representation, process interruption, policy enforcement, evidence storage and progress detection remain design/implementation questions. Stage 1 pilot inputs and enterprise policy values remain open.

## Provenance

- First decision round: approval scope, within-scope repairs and cancellation accepted in chat.
- Second round: budget controls/unit, explicit resume and outcome categories initially accepted; numerical count remained unanswered.
- Latest explicit correction: no limits on repair and verification attempts. This governs repair-count behavior.
- Original proposals remain in 01-agency-and-autonomy-questions.md for history; this record governs current decisions.

