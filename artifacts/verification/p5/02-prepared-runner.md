# P5 prepared runner: setup handoff

## Summary

The owner approved the isolated existing Python 3.12 copy in `DECISION-5895e5ca`. Preparation and independent copy/permission checks passed. **No P5 scheduled task, execution approval, task database or native model-driven edit has been created/run.** P5 remains incomplete.

Protected bundle: `C:\ProgramData\EnterpriseAgentP5-8c874371e3e54421973b4d0bc37d3abc`.

- Manifest SHA256: `11e18b40e22978b2038a39d9eb0f7498c7979fe0cb660ed6deda066f15ca16d4`.
- Provisioner SHA256: `fefd44e55554865eebee67efe5b0d177eba5a695b05e50fd0b6627bdd5ae5249`.
- Python **3.12.0** resolves its prefix and standard library inside the protected bundle. All **2,363 copied files** independently matched checksums; excluded site-packages/caches count was zero. Original installation and machine settings were not changed.
- Five P5 author test groups passed against the isolated copy. The earlier affected author/regression suite had 38 passes. These are not native end-to-end evidence.
- AgentUser remains the pinned standard-account SID ending `1009`; normal owner SID ends `1001`. ACL inspection showed no worker access to authority, read-only code/control/requests/unrelated files, target-file Modify, and Modify only for scratch/reports directories. Coordinator implementation pins match current compiled files.

Review the [protected plan](C:/ProgramData/EnterpriseAgentP5-8c874371e3e54421973b4d0bc37d3abc/authority/plan.json) before provisioning. It authorizes one disposable addition-function task: edit only `calc.py`, preserve employee fixture files, run fixed Python checks and read-only Git inspection, deny native network, and use the recorded model/runtime. It does not permit arbitrary repositories, general shell tools, deletion/reset/stash/commit/push or package installation. The 20-minute worker lifetime is a disposable qualification boundary, not a repair-attempt cap.

## Administrator step

Keep **AgentUser signed in**. Return to the **normal owner account** and open **PowerShell as administrator** there. Run once:

```powershell
& "C:\ProgramData\EnterpriseAgentP5-8c874371e3e54421973b4d0bc37d3abc\authority\provision-task.ps1" -ProvisionOnly -ApprovePlan
```

This explicitly approves the protected setup plan and creates only the fixed, least-privileged InteractiveToken task. It uses no password and **does not start the worker or coding task**. Expected status: `provisioned-awaiting-application-plan-approval`. Return the JSON output for inspection; do not rerun a previously attempted provisioner without reconciling its records.

After provisioning is verified, launch the explicit demo from a **non-elevated** normal-account terminal. The Ink view must receive actual human plan approval before execution. No automatic UI approval or model-generated permission is accepted. Those execution instructions follow the provisioning result.

## Preparation incident history

The first readiness probe failed because Windows PowerShell stripped nested quotation marks in a Python print expression. It failed before creating any preparation intent/bundle. After confirming both intent and pointer were absent, the probe was corrected to imports/assertions without nested quotation marks. The second preparation completed and recorded the bundle above. Git emitted line-ending warnings while indexing synthetic baseline files; their actual hashes remain recorded, and no employee repository was touched.

Automatic approval review rejected a combined audit/preview command because it invoked a provisioner capable of registering a scheduled task and the review could not establish preview-only behavior. That command did not run. A separate read-only audit completed without invoking the provisioner; its protected script text was inspected. No automatic task registration was attempted.

Remaining P5 work includes actual native execution/permission checks, full lifecycle qualification (including cancellation/recovery/material revision), current mandatory gates and final human review. The Python copy approval and administrator setup approval do not complete P5.
