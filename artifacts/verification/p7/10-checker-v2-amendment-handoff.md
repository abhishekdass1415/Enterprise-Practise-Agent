# Approved checker-v2 amendment: status and next steps

## Summary

The owner approved proposal 08. The amendment is implemented in a new `dataset-check-v2.py`; the original checker and protocol are unchanged. All 13 functional cases and the functional check implementation are unchanged. Four AST tests pass, including exact functional-check/name equality and rejection of partial fixes, reader-path changes and unrelated effects. The four JavaScript boundary/model tests pass. No participant code was edited and no functional outcome has been assumed.

New protocol: `09-pilot-protocol-v2.json`, SHA256 `978ebe1880efca7906b2e11dd592c46d9de406d45cd237840611edfdbc1375cd`. New checker SHA256: `e0920fc505283d9e7c82a8e00634e65fc07db34a28c1f0e1aa80a6a3d4b82ab0`.

The original registration, trial start and checks 1–3 remain byte-identical. Append-only `registration-v2.json` and the trial's `protocol-amendment-v2.json` explicitly bind the affected manual trial to the new protocol. Later passing results must match v2; previous failures/blocked results remain evidence. Timing retains the original start and raw elapsed time, including interruptions and evaluator delay. This is not an uncontaminated productivity baseline.

The prior bundle `86ef0c6d54ed4942a3c0c78f554d796b` was inspected: no application state, no requests, no ready record, no running task instances, and no changed workspace/staged code. Its registered task remains enabled and unchanged; nothing was launched, disabled, removed or replayed. It must not be used for the amended task.

## Manual check

In ordinary PowerShell in the normal acer account:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/pilot-records.mjs check af049d797f6748008131476c5637473a
```

This uses the amended checker and appends check 4 (or the next unused check). Review the result before recording outcome/rework. Do not invent timing or silently subtract setup delays. The existing start record will not be rewritten.

## Fresh native plan

Prepared but not provisioned or started: `C:\ProgramData\EnterpriseAgentP7-fd00f11e4c4444a7acd9f5d49a5f5702`.

Manifest SHA256: `73816060c23082114a3187494ffec21e3f4d7ff0e2543f08a14cbea2992990c1`. Review SHA256: `3c5032d33ff73da6d5cb7b3cab615ea7bcb73945b60e419d164fd1f5cd556dfb`. Existing pinned dependencies were copied; no downloads/installs/native task execution occurred.

Keep AgentUser signed in. From the normal acer account, open PowerShell as administrator, review the new bundle's `authority/review.md`, and run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7-fd00f11e4c4444a7acd9f5d49a5f5702\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This new setup approval is necessary because the earlier approval binds the original checker. It registers one fixed standard-user task without running it or using a password. Native execution still requires separate application plan approval and a completed, validated manual trial. `demo:pilot` now selects this amended plan's pointer. Do not repeat the earlier provisioning command.

P7 remains open: actual functional results, honest human review/rework recording, native qualification and agent trial, remaining enterprise acceptance and final independent review are pending. Solo development data cannot close the real-team pilot gate.
