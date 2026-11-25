# P1 fixture flow — implementation and review

## Summary

P0 was completed through Genesis after the project owner explicitly reviewed and approved its changes. P1 now provides an explicit fixture-only Ink conversation: synthetic task → reviewed plan revision → terminal approval choice → validated synthetic check → SQLite observation and readable sanitized report. Real inference, shell execution and repository edits are disabled. P1 awaits independent human review; P2 has not started.

## What changed

- `src/cli.tsx` discovers the existing Git root/branch and requires both explicit `--fixture` and a new state directory. Without fixture options it reports missing approved inference/controls and exits unsuccessfully. It performs only read-only Git discovery; no model setup or repository creation.
- `src/ui.tsx` displays task/session, plan scope/actions/checks/uncertainties, progress and evidence. Enter `approve`, `changes YOUR REQUEST`, `cancel`, or `quit`; Escape/Ctrl+C cancel. Approval binds to the revision displayed by that input callback. Pasted text does not itself submit approval.
- `src/task.ts` owns transitions, rejects stale directions and overlapping observations, records intent before invocation, checks current policy before invocation, preserves late cancellation/steering results, and never verifies a newer revision with an older observation.
- `src/store.ts` uses short SQLite transactions, foreign keys and separate session/task/plan/approval/attempt/evidence records. No authority is restored from an unvalidated database snapshot. Fresh directories are required because resume and writer ownership are P2 work.
- `src/context.ts` constructs bounded task/plan/approval context, preserves source references, excludes changed evidence and keeps retrieved instructions/discussion subordinate to application authority. The live fixture uses current task/plan context; retrieval cases are synthetic tests, not a repository retriever.
- `src/evidence.ts` sanitizes fixture secret rules, common token canaries, terminal escapes and metadata. Chunked text is buffered before exposure. It writes readable reports for verified, paused/blocked/failed and cancelled outcomes. Artifacts/references precede persistence of a verified snapshot.
- `package.json` adds the approved typecheck/build/test scripts and explicit CLI startup. No new dependencies or skills were added.

Plans are deliberately fixed synthetic plans. Change requests create a new revision and retain the requested clarification; this is not a live model generating arbitrary implementation plans. The approved scope includes fixture state/evidence writes, not source edits.

## Verification

Mandatory Genesis commands: `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd run test:flow`, `npm.cmd run test:context`. Their current-source results are retained by Genesis under `.genesis/evidence/`.

The deterministic suite has 16 cases (14 flow/authority/UI, 2 context). It covers approval forgery/staleness, model text failing to grant authority, current denials, missing handling controls, invalid arguments/results, durable intent, sanitized evidence, productive repairs beyond three failures, no-progress pause, one in-flight observation, cancellation at intent and during observation, steering, withheld raw errors, failed persistence, report-write failure, provenance, stale context and split/control-character canaries.

Tool-driven native Windows terminal smoke checks exercised task entry, visible root/branch, revision 1 → Request changes → revision 2 → Approve → synthetic verified report, then a separate Cancel → cancelled report. These simulated terminal choices test the input route; they are not the project owner's independent human review or evidence of employee task completion. Local smoke state is excluded from Git. A rendering test checks the current view; the mandatory build checks the final source revision.

No report was fabricated from an earlier passing probe. The report-write failure regression checks the actual persisted snapshot and preserves an existing fixture file.

## Try the fixture and review

From the repository root in an interactive native Windows terminal:

```powershell
npm.cmd run build
npm.cmd start -- --fixture --state-dir artifacts/verification/p1/owner-demo-1
```

The directory must not already exist; use another `owner-demo-` suffix for another run. Enter a harmless synthetic task, press Enter, inspect the plan, optionally enter `changes` followed by a clarification, then enter `approve` or `cancel`. Enter `quit` to close. The displayed report path points to sanitized JSON; `fixture.sqlite` retains the structured records. Use no enterprise source or credentials in this demo.

Review both the source changes and Genesis proof. Confirm that scope and limitations are visible and that the interactive controls behave as expected before approving P1's independent-review gate. Silence never approves it.

## Limits and next step

“Verified” is explicitly limited to a synthetic check. No actual repository test, model, sandbox, enterprise secret policy, OS isolation, crash recovery, child interruption, multi-process workspace exclusion or productivity effect is qualified. The sanitizer demonstrates fixture mechanics, not complete secret detection. Its literal rules/common token patterns are insufficient for enterprise deployment. Exact repeated evidence/next-step pairs trigger no-progress pause; semantic stagnation still needs human judgment. Repair attempts have no count cap.

P1 does not offer resume. It preserves records and refuses reuse of an existing demo directory. P2 will implement and qualify recovery, artifacts and exclusive workspace ownership. No commit or push has been made.
