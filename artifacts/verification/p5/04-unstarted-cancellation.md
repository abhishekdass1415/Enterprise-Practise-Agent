# Reopen an inspected, never-executed P5 plan

The owner confirmed the plan view appeared and they cancelled/quit before the two reported failed relaunches. Read-only records show phase `cancelled`, zero human task approvals, zero model calls, zero tool actions, zero workspace owners/activities/history, no worker reports/requests, unchanged baseline/Git hashes and the same enabled idle task. Thus the later generic startup messages were the existing-record/no-replay guard, not evidence of a new startup/render defect. Synthetic and real-PTY fake-task rendering checks passed without approving or executing anything.

`reopen-unstarted.mjs` inspects these exact conditions and current setup hashes, requires the original non-elevated owner, and refuses any prior approval/action/worker evidence or database journal. Without arguments it only inspects. With the owner's explicit `--resume`, it preserves the two original databases and an inspection receipt in a new protected `authority/history/unstarted-<id>` directory, allowing a fresh plan review. It does not reset a repository, delete work, replay approval, start a worker, modify a scheduled task or grant new permissions. This is a narrow unstarted qualification recovery, not recovery of uncertain executed effects.

In the **normal account, non-administrator PowerShell**, run:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p5/reopen-unstarted.mjs --resume
```

Only after it reports `unstarted-records-preserved-ready-for-new-plan-review`, run:

```powershell
npm.cmd run demo:repository
```

Review the displayed coding plan and press **y** to approve execution. Pressing **q** before approval cancels the pending task; use q after execution/cleanup finishes. **c** remains cancellation. If either command fails, stop and return the output rather than retrying. No administrator/setup reapproval is needed because the pinned coordinator and scope have not changed.
