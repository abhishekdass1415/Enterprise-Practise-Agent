# P2 recovery and workspace ownership

## Summary

P1 was completed after the project owner explicitly approved the local Genesis tooling correction and refreshed executable proof. P2 is active. Its recovery/ownership implementation passes 15 dedicated tests, including actual process termination and a surviving descendant. Build and context checks also passed during development.

The owner explicitly approved adding `test/ui.test.tsx` to P2 scope on 15 November 2026. The two-line whitespace normalization in `ui-test-whitespace.patch` is now applied. All assertions remain; they check visible words across terminal wrapping. P2 still requires fresh mandatory proof and independent human review before completion.

## Implementation

- `src/store.ts`: transactional schema versions 1/2, legacy result migration, `foreign_keys=ON`, `synchronous=FULL`, rollback journaling, intent/invoked/observed/reconciled stages, normalized task/plan/approval validation, artifact inspection, and single-use source-current resume tokens. A failed migration or authority transaction preserves prior data. Reconciliation retains prior intent/result records in its review record.
- `src/evidence.ts`: sanitized staging file → file flush → same-directory rename → reference → final snapshot. Recovery identifies missing, mismatched, orphan and unfinalized artifacts without deleting them. Artifact inventory rejects symlinks instead of following them to unapproved data. Process-crash tests do not prove sudden-power-loss durability or directory-metadata flush behavior.
- `src/task.ts`: explicit paused recovery, repository/branch checks, human inspection/reconciliation/resume directions, a newly reviewed plan revision after resume, cancellation signals, and current ownership checks when a lease is attached. No old action is replayed. Intent records carry plan/approval/configuration attribution.
- `src/execution.ts`: cooperative SQLite writer registry keyed by actual filesystem identity of canonical shared Git metadata. Owners carry session/task, PID, process-instance nonce and random owner token. Lease attachment checks the actual task/session. Completed ownership observations are archived before releasing a lease. No timed stealing or PID-only takeover exists.
- `test/recovery.test.ts`, `test/execution.test.ts`, `test/support/*`: controlled temporary-state and process fixtures. No new dependency or skill was added.

Recovery inspections do not silently reinstate a saved verified claim. The returned task is paused/unverified. Unresolved intent/effect/artifact issues block resume; stale inspection tokens are rejected. A human's reconciliation statement records inspected effects, not automatic rollback or proof that an arbitrary command never ran.

## Dedicated evidence

`npm.cmd run test:recovery`: 15 tests pass on the authoring Windows x64/Node 22 environment.

| Case | Observed behavior |
| --- | --- |
| Kill after intent, before invocation marker | No invocation recorded; explicit inspection required |
| Kill after fixture effect, before result | Effect file preserved; effects remain uncertain |
| Kill after artifact creation, before reference | Orphan retained and reported; resume blocked |
| Kill after observed result | Paused recovery; explicit resume creates a new plan, without replay |
| Kill during an uncommitted SQLite update | Uncommitted verified snapshot rolls back |
| Missing/tampered/partial artifact | Reported and blocks resume; original files retained |
| Stale inspection or malformed/forged authority | Rejected |
| Foreign-key failure / failed migration | No partial task authority or lost prior data |
| Two independent processes | Second writer denied |
| Owner dies / actual descendant survives | Ownership retained; replacement denied |
| Junction/case aliases | Same ownership key |
| Linked worktrees | Serialized by common Git metadata |
| Nested repository | Explicitly unsupported, blocked |
| Cooperative cancellation | Abort requested; trusted leaf exit observed before release |
| Attached lease released | Coordinator refuses invocation |

Temporary Git initialization and one empty fixture commit occur only in generated test repositories to exercise worktree identity. No project commit/push or remote access occurs. Sandbox restrictions blocked temporary Git metadata and atomic renames; approved escalation allowed the same local tests to run. This is not evidence of product sandbox containment.

## P1 assertion correction and authorized scope amendment

The initial P2 regression run reported 13/14 passing flow tests. Its failing assertion searched for the contiguous string `Human review required` in rendered output. On this native Windows temporary-path layout, Ink wraps that phrase across lines at the test's 160-column width. All three words were rendered. That failed proof is retained as history.

After explicit scope authorization, the two-line test patch normalizes whitespace in the before/after rendered strings, preserving every assertion. No test filter, fixture-path workaround or skipped assertion substitutes for the check.

The pinned Genesis CLI had no amendment operation for an active task. Its local `task extend-scope` addition records one existing file only, requires human/reason/source attribution, checks the active approved workflow, retains prior scope/plan approval history, validates requirement coverage, and updates generated views through the normal canonical save path. It preserves old proof records; the changed configuration makes them stale. It cannot complete a task or approve its independent review. Invocation recorded the actual owner's scope-extension reply and only `test/ui.test.tsx`. Neither raw project state nor generated PLAN was edited by hand.

Tooling source and tests are in `tools/genesis-kit/tools/genesis.mjs` and `tools/genesis-kit/tests/missing-directory-scope.test.mjs`, based on upstream `c5afb26aabbf94aa57daf3e6fcb79da64b6dd910` with the previously reviewed directory fix. Review this additional local tooling change along with the P2 diff and current proof. Its regression cases reject missing attribution/directory scopes, preserve history, require fresh proof, reject terminal-task amendments, and retain the original real-file scope checks.

## Reviewer harness

After building, an interactive synthetic inspection/resume demonstration is available:

```powershell
npm.cmd run build
node artifacts/verification/p2/recovery-demo.mjs artifacts/verification/p2/owner-demo-1
```

Use a new `owner-demo-` directory each run. It asks for actual terminal choices before recording fixture plan approval, reconciliation and resume. It writes a known intent, closes/reopens storage before invocation, shows the uncertainty, and leaves the resumed revision awaiting approval. It invokes no real model or repository tool and claims no verified task completion. This harness is a review aid, not a production resume command.

## Deliberate limits and storage proposal

The normal P1 CLI still starts fresh fixture sessions. P2 recovery/ownership APIs and the reviewer harness are not yet a production CLI resume flow. Pure synthetic checks may run without a repository lease because they have no repository effects; any future real tool integration must require qualified ownership and containment. Only trusted reviewed leaf fixtures may use `observeFixtureChild`; direct-child exit cannot certify arbitrary descendants. Unknown trees/launch gaps remain pending.

All cooperating sessions must use one explicitly approved registry path. Different registries, network/sync-backed filesystems, multiple Windows accounts, malicious peers and external writers are not coordinated by this implementation. Uncertain/crashed owners cannot be forcibly reclaimed by this API; they remain blocked until a reviewed recovery mechanism can establish safety. No timer or generic force-unlock is supplied. P3 must qualify native supervision/access controls before enabling real effects.

Proposed location for later enterprise review: `%LOCALAPPDATA%\EnterprisePractiseAgent\` for per-user state, reports and a single `ownership.sqlite` registry outside repositories. This is a proposal only; no directory there was provisioned. Shared-user or machine-wide workspaces need an IT-approved common coordination boundary. Retention, access, telemetry and central collection remain enterprise decisions.

The immediate next step is to review current mandatory-gate proof and give actual independent human review approval. Scope-extension approval alone does not approve P2 completion. P3 has not started. No task completion or reviewer approval has been fabricated.
