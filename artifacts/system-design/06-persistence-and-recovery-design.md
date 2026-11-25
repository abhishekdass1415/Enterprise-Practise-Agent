---
type: system-design
repos: []
status: persistence-design-draft-workspace-write-exclusivity-confirmed
date: 2026-11-14
---

# Persistence design and recovery

## Summary

Use the approved local SQLite database for related structured records and separate sanitized files for large artifacts. Keep task authority in application state and retain approval provenance. Persist action intent before invocation; incomplete or uncertain action results must be reconciled before replay. This draft makes the approved storage approach concrete without installing a driver, creating a database or authorizing product implementation.

## Minimum logical records

| Record | Minimum content | Relationship/invariant |
| --- | --- | --- |
| Repository/session | Stable local identity, canonical workspace reference, session identity | A session belongs to one selected repository; no cross-repository transfer of approval. |
| Task | Task ID, session/repository reference, request, phase, outcome/stop reason, active plan reference | Application owns transitions; no model text directly updates authority. |
| Plan revision | Plan ID/revision, task, intended outcome, scope/actions/checks, uncertainties | Approval targets an exact reviewed revision. Preserve superseded versions. |
| Approval decision | Approval ID, task/plan revision, decision, source, time, scope binding | Only actual developer approval is recorded; current enterprise policy independently constrains execution. |
| Action attempt | Attempt ID, task/plan/approval references where required, action, input scope, start/result times, observed status, uncertainty | Each execution attempt has its own identity. Intent must be committed before invoking a tool. |
| Model configuration | Configuration reference, model/version and relevant serving/quantization/context details | Configuration attributable per task/attempt; changes visible and validated. |
| Evidence/artifact reference | Task/attempt, kind, source/freshness references, sanitized content or artifact reference, digest/size where applicable | Observations distinct from model claims; missing evidence does not establish success. |

These are logical records, not necessarily one SQL table each. Avoid extra services or generalized event-sourcing machinery. Use foreign keys and constraints where appropriate; exact schema, indexes and migration strategy follow the chosen Node/SQLite integration.

## Approval and execution ordering

```text
Review plan revision
  -> record actual approval decision
  -> on each action: recheck phase / approval / effective policy
  -> commit action-intent record
  -> invoke one permitted tool
  -> sanitize and retain observed result / artifact
  -> commit result and applicable task-state update
```

Read-only actions may not require plan approval, but still obey policy. A destructive operation must be explicitly covered. An approval reference is not an entitlement to any arbitrary command. Material changes require a new approved revision; old approval history remains unchanged except under applicable retention rules.

If intent persistence fails, do not start the tool. If execution occurs but result persistence fails, stop further state-changing work and report uncertainty. A recorded intent may precede a crash before invocation, so it does not itself prove the command ran. A success record must describe observed evidence rather than infer success from process disappearance.

## Artifact lifecycle and recovery

For a separate artifact, write only permitted sanitized content to a staging location in approved app state. Finalize its file identity before committing the database reference; exact atomic-write/fsync behavior must be validated on supported local filesystems. Bind the reference to its content and originating attempt.

A crash may leave an orphan file, missing reference or unfinished attempt. On restart, inspect and reconcile rather than fabricate completion or automatically replay side effects. An artifact file alone is not proof of a successfully committed action result. Missing/mismatched required evidence blocks a verified claim until resolved.

Do not automatically delete orphan evidence as a recovery shortcut. Cleanup, export and retention must follow enterprise policy and preserve uncertain-action investigation. Database transactions do not include external files, shell effects or a separate model server.

## Ownership, paths and integrity

The database/artifacts live in explicitly approved local agent-state locations. Exact application name and paths are not chosen. Do not store credentials or unredacted secret output. Keep active databases off unsupported network/sync-backed storage unless separately validated. Source edits remain in the selected repository, not in the evidence store.

The application is the logical writer of task authority. Model tools should not receive write access to the evidence database, approval records or policy configuration. Effective protection requires the later process/OS isolation design; folder names or hashes alone do not protect against a process with equivalent write authority.

Export a human-readable review bundle identifying task, approved plan, actual configuration, diff, observed commands/results and limitations. Export remains separate from active state and cannot manufacture approval.

## Concurrency decision: confirmed

The user approved at most one state-changing task session per selected repository/workspace at a time. Other sessions may inspect permitted state, but must acquire the same write authority before mutation. Separate repositories may have independent sessions; device-wide/model concurrency limits remain open.

The exact identity/locking behavior for linked worktrees and nested repositories needs design. A lock must not be released merely because a UI disappeared if a child process may still mutate files. Do not use elapsed time alone to assume work stopped. The exclusivity rule is approved; lock identity and recovery mechanisms remain design details.

## Driver and durability validation still required

Pin supported Node, SQLite and driver versions. Evaluate built-in node:sqlite's release-candidate status against enterprise requirements before choosing it, or select a justified supported driver. Validate local filesystem durability, connection configuration, migration behavior, busy/error handling, output size and UI responsiveness. Choose journaling mode after concurrency is settled; if WAL is selected, ensure the documented corruption fix is present.

Necessary later checks include interrupted intent/result writes, artifact/reference mismatch, duplicate resume, approval-revision mismatch, cancellation with a surviving process, and two writers to one workspace. No tests have been implemented or run in this design step.

## Provenance and status

Storage approach explicitly approved by the user in chat; state/approval/crash-recovery behavior approved in 04-task-state-and-evidence.md. Research and driver caveats are in 05-local-persistence-options.md. Workspace write exclusivity was explicitly approved by the user in chat. This is not the approved complete system design or implementation plan; Genesis formal approval/setup and product code remain deferred.

