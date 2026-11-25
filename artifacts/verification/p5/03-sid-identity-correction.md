# P5 Task Scheduler identity correction

The owner's provisioning succeeded for bundle `8c874371e3e54421973b4d0bc37d3abc`, without starting it. Read-only inspection returned principal `AgentUser`, logon type 3, run level 0, exactly the expected Node/worker action and working directory, zero triggers and zero running instances. It was the correct account: Windows resolved that name to the exact pinned SID ending `1009`.

The implementation incorrectly compared the task's returned account name literally to the SID in both the start and completed-worker cleanup guards. Both guards now compare resolved SIDs; already canonical SIDs are retained and account names must successfully translate. Unknown/unresolvable or different identities still fail closed. Actual name/SID probes and 13 affected repository/ownership checks passed; typecheck/build/test compilation passed. The task was not started or modified.

Because setup approval binds exact implementation hashes, the corrected compiled coordinator files require a refreshed setup approval. `refresh-unstarted-plan.ps1` checked the unchanged idle worker and no prior attempt, permitted changes only to `dist/execution.js` and `dist/repository-task.js`, preserved original plan/manifest/receipt under protected `authority/history`, and prepared the new plan/hash records. The existing actual approval remains unchanged and intentionally mismatched until the owner explicitly reapproves it. No approval was manufactured by the implementing agent.

From the **normal owner account**, use **PowerShell as administrator** and run once:

```powershell
& "C:\ProgramData\EnterpriseAgentP5-8c874371e3e54421973b4d0bc37d3abc\authority\reapprove-plan.ps1" -ApprovePlan
```

This validates the pinned correction and unchanged idle task, preserves the old approval as `history/approval.revision1.json`, and atomically records the actual administrator's new setup approval. It does **not** register, modify or start a scheduled task. Expected status: `revised-setup-approved-awaiting-application-plan-approval`. Return the JSON output. The subsequent actual coding-plan approval remains a separate, non-elevated interactive UI action.

`inspect-provisioning.ps1` is a repeatable read-only check of the real scheduled task and current approval binding. P5's native execution and remaining lifecycle qualification are still pending; a setup refresh does not complete the phase.
