# Actual AgentUser interruption test preparation

## Actual result

The owner provisioned the task at `2026-11-16T11:52:17.1787941Z`. The interruption driver ran with an explicitly checked non-elevated token and returned `interruption-test-pass` for `controller-loss`. Protected observation recorded worker stop and retained uncertain ownership in 5,893 ms after injection, before the twenty-second helper and thirty-second leaf limits. Competing acquisition and recovery of unknown effects were rejected by the driver.

Protected reconciliation at `2026-11-16T11:52:58.1558807Z` passed all seven interruption checks: unchanged manifest/code/private file, initial boundary pass, descendant absent, heartbeat stopped and exact synthetic canary removal. The exact task was independently confirmed absent. Original ownership/effects remain uncertain; cleanup did not mark the interrupted task verified or release its workspace.

Bundle `e21cfba3cfe44cb884d584e83d95ebdc` is complete as an interruption experiment; do not reprovision or replay it. Earlier prepared/pending statements below are historical and superseded by this result. Policy-revocation qualification, remaining backend/current mandatory proof and final human review remain open, with off-machine fixtures unavailable.

## Scope and current state

The next run tests controller loss, not another unchanged success path. The driver starts the normal non-elevated application, waits for a live contained AgentUser descendant and growing heartbeat, then kills only its own spawned application controller. It must observe the worker stop within fifteen seconds, before the fixture helper's twenty-second timeout or leaf's thirty-second emergency completion. It independently checks an absent descendant PID and stopped writes.

SQLite must retain one owner and one pending intent. A competing acquisition and a new-controller recovery inspection must both reject the unknown effects. No test-result file or worker prose is permitted to clear that ownership.

The protected reconciliation script separately validates the unchanged manifest/code/private canary and the initial boundary observation, rechecks descendant absence and stopped writes, removes only the exact unchanged synthetic registry value and writes an **interruption-test** verification. Cleanup removes the exact stopped test task only after that verification. It does not fabricate a normal successful worker result, mark a coding task verified, release uncertain ownership or discard edits/evidence.

The same driver also supports a separately prepared policy-revocation case; that case is not executed or claimed by this controller-loss preparation. Future preparation recognizes either normal verification or an actual protected interruption verification for canary reconciliation, preserving both kinds as distinct history.

## Checks completed before handoff

JavaScript and PowerShell parsing passed; the application built successfully. Both local dispatch-control tests passed, including termination of an actual job tree. All eight existing focused policy/ownership/recovery tests passed. These are prerequisites, not an actual cross-account interruption pass.

Prepared bundle: `C:\ProgramData\EnterpriseAgentP3-e21cfba3cfe44cb884d584e83d95ebdc`. Manifest scenario is `controller-loss`. No task has been registered or started. Its nonce-specific synthetic registry value remains pending this test's reconciliation.

The owner-only provisioning script `authority\launch-agentuser-task.ps1` has SHA256 `C89A127AE8B7341C73495146375367F5CD7B6269D2627C983EAF3295A10567B7`. The protected receipt pins the staged application bridge, normal verifier and interruption reconciler.

## Required administrator step

With AgentUser still signed in, the normal owner runs the staged provisioning script with `-ProvisionOnly` from administrator PowerShell. It registers only the fixed nonce-named non-administrator worker task with no trigger, no password and a one-minute limit; it launches nothing. This is required because the normal-account application cannot register a task for the other account.

After provisioning, the agent runs `node artifacts/verification/p3/run-interruption-dispatch.mjs` in the normal non-elevated owner context. Do not consume this one-shot bundle using the ordinary worker or success-path driver. If readiness, timing, task stop, PID inspection or reconciliation fails, preserve the exact failure and inspect; do not repeat or erase the uncertainty.

P3 remains incomplete pending the actual cross-account negative-path results, remaining backend qualification/current mandatory proof and final human review. Off-machine network fixtures remain explicitly unavailable; local IP evidence is not remote qualification.
