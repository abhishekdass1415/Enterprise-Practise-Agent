# P5 negative paths — implementation and native handoff

## Summary

The remaining control paths are implemented and tested through the actual `RepositoryTask` coordinator with explicitly synthetic scheduler/model transport. Eleven negative/control cases pass, using real SQLite records, disposable files, the approved isolated Python and an actual cancellable child. Synthetic observations are not native Windows isolation evidence. Two fresh protected bundles are prepared for native cancellation/revised approval and a current-source positive run. Neither has been provisioned or started. P5 remains incomplete until those runs, current gates and separate human review pass.

## Changes and observed tests

- Requesting changes invalidates the current approval. Before execution, `n` reviews a new bounded revision and `y` must approve that revision. Earlier plans remain in history. Widening scope is rejected and requires new protected setup; this fixed pilot does not implement arbitrary plan editing.
- Policy denial blocks approval. Revocation immediately before dispatch records the intent as **not dispatched**, publishes no native request and does not invoke the model. This fixes the prior cleanup mismatch between intent count and dispatched sequence.
- Cancellation stops new actions, attempts native interruption through an inactive lease before waiting for drain, preserves files and evidence, and retains uncertain outcomes. Reopening an executed database cannot replay it.
- Recovery inspection reads current files, late worker results, finalized evidence, ownership and task absence. Undrained results, changed effects, denied policy or missing proof block recovery. Explicit `--resume` reinspects and records a request requiring a **fresh protected runner and fresh plan approval**. It does not continue the consumed worker, reuse approval, undo edits or claim that arbitrary interrupted execution can resume automatically.
- No-progress detection binds candidate content to verification evidence independently of a changing before-hash. Identical current content or a repeated candidate without new evidence pauses with a recorded reason. Distinct proposals can exceed three attempts; there is no count cap.
- Stop reasons now remain in sanitized task evidence instead of being replaced by a generic message.
- A Windows lease replacement race was observed in stress tests. A transient replacement failure retains only a previously valid, same-epoch lease with matching active state and a short remaining lifetime. Identity, state, malformed timestamps and expiry remain binding. Persistent replacement failure stops execution. Stop-lease publication now precedes the drain wait.

The eleven cases cover revised approval/scope widening, denial before approval, revocation at dispatch, actual fixture-child cancellation and explicit recovery, repeated content, more-than-three candidates, unauthorized tool-like instructions, changes during an in-flight model response, transient lease replacement, persistent lease failure and changing before-hashes. There are 12 TAP tests including the parent group, zero failures/skips. The shared flow/recovery/model/context regressions passed (14/15/2/2 tests). Typecheck and build passed. Local receipts/logs: `.genesis/local/p5-negative-tests.json` and `.genesis/local/p5-negative-regression.log`.

## Preserved history and current candidates

The successful `b3a8081c8b9644689ab4f942907b1fda` run is preserved unchanged as historical proof. Source changes require a fresh current-code run; the verifier will not accept that older trial as current qualification.

Two early **unapproved and unstarted** preparations (`4be13c3499bf42c89da55e3945db0034`, `64fb9c2f1e024efca9197745c564db30`) were preserved when the final stop-lease correction changed coordinator bytes. Their local pointer/intent JSONs are archived with inspection records; their protected bundles were not deleted, moved or executed.

| Current slot | Bundle nonce | Purpose |
| --- | --- | --- |
| negative | e419b4317c144c0b95b7acbfba2e75f0 | Real revised approval and cancellation of the first active native action |
| refresh | 735150fd520c4c4a954b0c2769b5bf18 | Fresh local-model edit/check/diff with current sources |

Both audits verified 2,363 runtime hashes, 158 runtime read grants, 24 repository read grants, 14 coordinator pins, staged code/runtime/baseline/Git hashes and absent approval/database/activity/task state. Receipt: `.genesis/local/p5-remaining-audit.json`.

## Next operator step

Keep AgentUser signed in. From the normal owner account, open PowerShell **as administrator**:

```powershell
& "C:\ProgramData\EnterpriseAgentP5-e419b4317c144c0b95b7acbfba2e75f0\authority\provision-remaining.ps1" -ProvisionOnly -ApprovePlan
```

This hash-bound script provisions exactly the two reviewed tasks without starting either. Script SHA256: `48f9480fc39b7e5075862f074604e9956993100e6b72c0bd13b165c60228fe01`. It prechecks both targets and refuses partially approved/started replay. Return both JSON results. If one fails, inspect the partial state; do not repeat provisioning blindly.

## Subsequent sequence after provisioning verification

These are later steps, not a request to run them before verification:

1. In a normal non-admin repository terminal, run `npm.cmd run demo:repository:negative`. Press `r`, then `n` to review revision 2, then `y` after review. The protected scenario deliberately holds the first native action briefly and requests cancellation once its active marker is observed. Expected outcome: **cancelled**, with no model call/edit. Wait for final evidence, then quit.
2. Inspect late effects/drain/ownership. Run the read-only `node artifacts/verification/p5/inspect-interrupted.mjs` first. Only after review and explicit direction use `--resume`; this records a freshly inspected request and requires a new protected runner/plan, without replaying the consumed worker.
3. Verify the pinned local runtime in the normal owner terminal. Run `npm.cmd run demo:repository:refresh`, separately review and approve its new plan, then wait for the current-code verified result. No approval carries automatically between these repositories.
4. Run current P5 gates. `verify:repository` now requires the actual refreshed positive task, native cancellation with revision-2 human approval, explicit recovery evidence and the coordinator negative suite. Missing prerequisites fail the gate.
5. Prepare the final diff/evidence/limitations packet and obtain separate human review before completing P5.
