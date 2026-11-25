# P7 qualification: cancelled a2 run and fresh attempt

The application record for `a2d339d2786546648be0ccd9c100549d` shows a human-approved plan followed by `quit` during its first `verify` action. The final outcome is `cancelled`, and the native action exited 130 before the checker entered. The process tree drained, ownership has zero active entries, the scheduled task is absent, and `dataset_service.py` retained its original SHA256 `bc8285f53a42a75b25c375e122714c9f67d2cfeb5b5e719870a958bd828ca1c4`. No qualification or model edit was established. Its original bundle remains untouched; a 16-record copy and hash manifest are in `.genesis/local/p7/development-qualification-v1/cancelled-a2d339d2786546648be0ccd9c100549d`.

Fresh one-use bundle: `C:\ProgramData\EnterpriseAgentP7-42ea270908fe4a1083520c78b1fd10cc`. Manifest SHA256 `963590e99dd60857516519817ff80a1c8f81c12397cb6f3f86fe0397817aeee2`; review SHA256 `c960775fcf59bfeb3691fade434f9c47490536b06a7730b89e2d95a5174a8602`. It is staged but has no administrator registration, application approval or execution record. The old pointer was preserved with the cancelled capture before selecting the fresh pointer.

Keep AgentUser signed in. In acer **administrator PowerShell**, register only the fresh task:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7-42ea270908fe4a1083520c78b1fd10cc\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

Then, in ordinary acer PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:development-qualification
```

Review the displayed plan and enter `approve`. **Wait until the screen reports `State: finished | Outcome: verified` and says evidence was saved before entering `quit`.** The command prompt can appear while the task is still executing; `quit` during execution cancels it. A model call can take time. If it pauses, blocks, or fails, preserve the result and send its output; do not replay the one-use bundle. The runtime is already approved and running, so do not restart it if available. This is development functional/security qualification only; productivity remains unqualified, and final human review is still required.
