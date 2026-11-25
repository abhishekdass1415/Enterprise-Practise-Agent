# P7 native worker and measured trial handoff

## Summary

The bounded public-file execution path, worker, provisioning script, independent proof checker and measurement recorder are implemented. The prepared runner is not yet provisioned or native-qualified. The user reports the manual baseline is unfinished; no agent trial has been started. P7 remains active.

Fresh checks passed: TypeScript type checking/build; 37 application/protocol/boundary tests; two Python AST boundary tests; four offline package/lifecycle tests; PowerShell syntax checks and the staged provisioner preview. The synthetic tests are not pilot observations. Current package SHA256: `abde4973f700eaf63c0f3b1fa24d33a2f6d8ccc92f1d1f432d40b77a8dc49ccc`.

## Protected execution plan

- Bundle: `C:\ProgramData\EnterpriseAgentP7-86ef0c6d54ed4942a3c0c78f554d796b`.
- Source: DL-SEC_MP commit `37f6451eb7bceff0a118e43254f8e56922bf2cd7`, selected `backend/services/dataset_service.py` only. No full application/server execution.
- Manifest SHA256: `230a70850ab8b3b88d33419a21aa75b888ef6290daf289fc9e05cebaf846ce46`.
- Review SHA256: `4bd5923da7bf96afad760bb49a1c07e210de1118a5f0ffcb2736217748a91c4f`.
- 1,063 copied/hash-inventoried local Python/library files and 167 readonly Git files. No downloads or installations during staging. Runtime inventory version 2 adds checker stdlib dependencies without importing project code.
- Existing pinned MXC/JobHost; standard AgentUser; exact approved local Qwen3:4b configuration. A fresh pinned observer and model identity check precede execution. No substitution or automatic startup/download.
- Only the selected file can be edited. Each candidate must pass AST validation before writing. Python component checks use disposable public CSV/XLSX/XLS files and a Config stub. The agreed 13-case checker/protocol remain unchanged.
- Employee notes, untracked file and Git metadata must remain unchanged. Native networking is denied; all check outputs go to scratch. Per-action policy records are stored outside workload access so the workload cannot rewrite the verifier's policy evidence.
- Current protected policy, scope and lease are checked before dispatch. Cancellation/control loss interrupts the helper job, stops new work and preserves uncertain effects. Ownership release requires attributable reports, actual job drain, worker stop and scheduled-task cleanup. No automatic replay or rollback.

## Required operator steps

Keep AgentUser signed in. In the normal **acer** account, open PowerShell **as administrator**, review the bundle's `authority/review.md`, then run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7-86ef0c6d54ed4942a3c0c78f554d796b\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This registers the fixed task without running it or using a password. Do not run this from AgentUser. A previously approved/attempted bundle must be inspected rather than replayed.

Finish the manual baseline using guide 06 and retain its actual check/stop records. Once the verified baseline is recorded and protected provisioning succeeds, ordinary PowerShell in the project can run:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:pilot
```

The recorder refuses to start while another trial is unfinished or the manual baseline lacks valid evidence. It prints a trial ID and starts the agent-condition timer. Review the full application plan, enter `approve` only if acceptable, then review final evidence/diff and enter `quit`. Cancellation preserves evidence. Do not repeatedly launch a consumed runner.

Record the actual outcome, human rework seconds and review notes using the printed trial ID:

```powershell
node artifacts/verification/p7/pilot-records.mjs stop TRIAL_ID verified ACTUAL_REWORK_SECONDS "Actual review notes and limitations"
```

Use a non-verified outcome when appropriate. Verified agent records require independent validation of the protected native proof; operator prose alone cannot establish verification. No rework value or time is fabricated. Failed/cancelled/blocked trials and all checks remain in the measurement store.

## Evidence and remaining gates

`node artifacts/verification/p7/verify-public-task.mjs` checks current implementation/dependency hashes, both approvals, model-attributed edits, exact check names/environment/source hashes, initial six failures and final 13 passes, drain lifecycle, protected deny-network policies, preserved files/Git metadata, empty ownership and removed task.

`npm.cmd run verify:pilot` runs local boundary tests then requires actual native proof and measurement consistency. Missing proof or measurements fail closed. Even valid solo-development records leave the real-team pilot gate blocked. Enterprise retention/access, real-data sanitization and fleet acceptance are not established by these public fixtures; final independent human review is still required. No P7 completion or productivity improvement is claimed.
