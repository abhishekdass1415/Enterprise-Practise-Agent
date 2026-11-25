# P7-QUAL protected setup and execution handoff

Summary: implementation/tests/package preparation are ready for the actual controlled public-component agent run. No manual baseline timer is needed. This is bounded development qualification, with productivityQualified=false. Final P7 completion still requires verified native evidence, current source-bound gates and your separate final review.

Review the exact protected plan at `C:\ProgramData\EnterpriseAgentP7-86e0df10c07243158c92c540acd27147\authority\review.md` before setup. It fixes only get_dataset_stats in one disposable public DL-SEC_MP snapshot, requires two initial failing cases to become ten passing cases and an attributable diff, preserves notes/untracked/Git files, pins qwen3:4b/runtime0.40.16 and denies native networking. No download/install/delete/reset/commit/push or general shell command is allowed. Standard AgentUser executes; administrator never executes the coding task. Existing50-second action,20-minute worker and25-minute scheduled-task infrastructure limits are shown. No fixed repair-count cap; no-progress requests direction. Unknown effects remain uncertain without replay/rollback.

1. Keep AgentUser signed in. Switch back to your normal acer account. Open PowerShell as administrator in acer, and run this exact setup command. Windows task registration needs the administrator token. It registers one fixed standard-AgentUser task and binds the reviewed setup; it starts no work and uses no password.

```powershell
& 'C:\ProgramData\EnterpriseAgentP7-86e0df10c07243158c92c540acd27147\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

2. Return to ordinary, non-administrator acer PowerShell. The previously approved local service is not running at the recorded PID. Start that same reviewed runtime with the evidence-preserving wrapper, then inspect it. Stop and send the output if either command fails; do not download or substitute anything.

```powershell
powershell.exe -NoProfile -File 'E:\Enterprise Practise Agent\artifacts\verification\p7\start-approved-development-runtime.ps1'
powershell.exe -NoProfile -File 'E:\Enterprise Practise Agent\artifacts\verification\p5\inspect-runtime.ps1'
```

The inspection must report the approved runtime0.40.16, qwen3:4b digest359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7, loopback127.0.0.1:11434 and cloudDisabledLogConfirmed=true. Existing inspection checks use local public canaries; no enterprise endpoint or credential is needed.

3. In the same ordinary terminal, launch the qualification application:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:development-qualification
```

Review the displayed plan. Type approve only if you agree to the exact application plan. This is separate from administrator provisioning; the script never enters approval for you. Cancel remains available. Wait for the outcome/evidence, then quit normally so the wrapper can run independent read-only verification. Do not modify the disposable source yourself or supply a manual patch to the agent. No final task-report timer or rework declaration is needed for this qualification path.

Send the complete final output. If blocked/cancelled/unverified, preserve it and do not rerun the consumed bundle. The script saves its launch intent and return observation; inspection/reconciliation and a new reviewed bundle may be required. Stale7608 and all old trials stay untouched. Native completion alone is not final P7 approval; current gates and a final review packet follow.
