# P7 qualification: rejected proposal and exact-line retry

Bundle `42ea270908fe4a1083520c78b1fd10cc` completed its initial fixed failing check and source read. The model's proposed replacement failed the exact unique `before` match, so no edit was dispatched. Its final evidence is unverified; source SHA256 stayed `bc8285f53a42a75b25c375e122714c9f67d2cfeb5b5e719870a958bd828ca1c4`. The worker drained, ownership is empty and the scheduled task is absent. The original one-use bundle remains preserved. A 16-record hash copy is under `.genesis/local/p7/development-qualification-v1/rejected-42ea270908fe4a1083520c78b1fd10cc`.

For the same reviewed public statistics task, the model request now binds `before` to the one exact threat-percentage line found in the current source. The model still has to propose the replacement, and the source hash, unique match, source grammar, plan, policy, runtime, and native boundaries remain enforced. Mock transport and development tests passed (14 sandbox-compatible plus the localhost transport test in owner context); TypeScript build and four offline package checks passed. No real model run has yet qualified this change.

Fresh one-use bundle: `C:\ProgramData\EnterpriseAgentP7-d23ba2d46d1d4baab1d52847fad85a1d`. Manifest SHA256 `1727d2bb7018dd68d765fc513e26f5895db6404786da134f8d42db689d17dd9c`; review SHA256 `9787568d68bcc3a00439f6babb5238018bf23cab8519198469204b879d33e1d2`. It is staged with no registration, approval or execution. The previous active pointer is preserved with the rejected capture.

Keep AgentUser signed in. In acer **administrator PowerShell**, register this exact fresh task:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7-d23ba2d46d1d4baab1d52847fad85a1d\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

In ordinary acer PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:development-qualification
```

Review the displayed plan and enter `approve`. Wait until `State: finished | Outcome: verified` and the saved-evidence message before entering `quit`; the prompt can appear while execution is active. If the task pauses or fails, preserve its output and do not replay this bundle. The approved runtime is already running if its inspection still passes. Final independent human review is required after current native proof; comparative productivity remains unqualified.
