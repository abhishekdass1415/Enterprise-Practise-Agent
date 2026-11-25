# Password-free cross-account launch fixture

## Current result

Update: the user ran the protected staged launcher from an administrator PowerShell in the normal owner account. The actual launch record at `2026-11-16T08:10:00.2011996Z` reports registration successful, `passwordUsed: false`, task exit 0, worker result observed and temporary task removed. Normal-owner verification at `2026-11-16T08:14:50.7429093Z` returned `owner-verified-local-trial-pass`: all eleven checks passed, including both code-write denials, unchanged protected files and exact synthetic registry value removal. This bundle is complete and must not be replayed. The preparation and permission-failure details below are historical; their pending instructions are superseded by this result.

P3 remains incomplete. A fixed Task Scheduler launcher is implemented in `launch-agentuser-task.ps1`; default invocation only previews. The actual non-elevated registration probe returned Windows `0x80070005 E_ACCESSDENIED`, registered no task and started no workload. This was an OS permission failure, not an automatic approval-review rejection. No password was used or saved.

PowerShell parsing, preview and completed-bundle replay rejection were checked. These do not establish a native launch pass. The probe record is preserved in the completed bundle `41e5f207fc7f43dc80e83f7a10bf8623`, under `authority\scheduler-probe.json`; the earlier completed workload was not replayed.

## Prepared administrator action

A new protected fixture exists at `C:\ProgramData\EnterpriseAgentP3-0ac82a4af4e946d8b9bef21213a3020a`. It has not executed. The owner-only copy `authority\launch-agentuser-task.ps1` has SHA256 `77871E63570B4F7B003A5CB6A61426B6B37088F52F3EB3DB736AF3D97B760D5A`. This avoids asking an administrator to execute code from the broadly writable development repository.

Keep AgentUser signed in using Switch user, then run the staged script with `-Run` in an administrator PowerShell opened under the normal owner account. Do not run it as AgentUser or a different administrator identity. No password parameter exists.

The script validates the protected receipt, owner, nonce, manifest, fixed code hashes and current non-administrator worker SID. It registers only the fresh nonce-named task, with no triggers, interactive-token logon, least-privilege worker execution, no fallback and no parallel instances. Its action is the fixed system Node executable and the protected fixed trial launcher. Task permissions grant the worker read/execute, not modification. It cannot launch arbitrary agent-generated commands.

The registration and result are recorded in owner-only `authority\scheduled-launch.json`. After task instances end, the script disables and deletes only its newly created task. If an instance remains running after the observation deadline, it leaves the task disabled and records uncertainty; no ownership release, automatic retry or blind deletion is inferred. A parent timeout is not proof descendants are stopped. Administrator/controller death cleanup remains unqualified. The scheduled action has a one-minute limit, which is only a fixture bound, not the agent repair-attempt policy.

After a real run, normal-owner verification must inspect the worker result and remove only this bundle's unchanged synthetic registry value. That value currently remains pending; preparation must not be replayed or abandoned without reconciliation. A failed registration is not permission to rerun an uncertain launch record.

## Boundary and remaining work

This is a disposable launch experiment, not an enterprise broker or production tool integration. AgentUser must already have an interactive Windows session. Administrator task registration does not elevate the worker. Actual agent read/search/edit/Git/shell execution, identity-specific cancellation and coordinator death, durable ownership integration, protected application provisioning, remote/DNS fixtures, fleet policy/baseline and independent human review remain open. The production readiness guard remains blocked.

Microsoft documents InteractiveToken logon as requiring an existing signed-in session, create-only registration, principal ACE control and task security descriptors in [TaskFolder.RegisterTaskDefinition](https://learn.microsoft.com/en-us/windows/win32/taskschd/taskfolder-registertaskdefinition). The launcher uses those mechanisms without password logon or account changes.
