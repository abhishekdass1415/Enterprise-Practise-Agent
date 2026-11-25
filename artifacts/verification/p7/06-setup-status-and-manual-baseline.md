# P7 setup status and manual baseline

## Summary

The owner-approved isolated Python environment is installed. Ten exact wheels, installed versions, imports and dependency consistency were checked. No global package/PATH change or native agent task was started. The original final display failed because PowerShell stripped quotes in inline Python; the installation was reconciled without reinstalling. The setup source now uses a Python file for the final inspection. The original log remains preserved.

Type checking, test compilation, and 34 application regressions passed. Two AST boundary tests cover the unchanged public source, both reviewed suffix-normalization forms, and rejection of added effects, unrelated changes and partial fixes. These are component/security tests, not measured pilot results.

All four package/lifecycle tests also passed: readonly inspection/export preservation, tampered or linked state rejection, future-schema protection and revised resume approval, and offline installation/diagnostics/app-only uninstall with evidence preserved. Current archive SHA256: `38b22638a0ae086675adb979735dbee6bd559fafd38394c5d10870dd4a21e979`. This proves the tested development fixture behavior, not enterprise ACL/DLP acceptance.

Measurement preparation is complete; no human timer has started. Protocol SHA256: `3011fe7ec3716795b318c832d98b7e1d3f2bf86d61b0c14c6c5067c6ea35cb61`. Keep the protocol/checker unchanged during trials. This is a solo development trial on a selected-file snapshot with a Config stub, not the full application or a real-team pilot.

## Human baseline

Task: make the selected DatasetService consistently load lower-, upper- and mixed-case CSV/XLSX/XLS extensions. Preserve actual filename/path case, existing metadata/cleaning behavior and unrelated files. Unsupported, missing and malformed input must remain errors. The fixed checker has 13 cases. Do not use this agent or another AI to implement the manual baseline. Disclose interruptions and prior familiarity in the final notes.

From ordinary PowerShell:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7-86ef0c6d54ed4942a3c0c78f554d796b\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This creates a disposable indexed snapshot and prints its file path and trial `id`; the timer starts after setup. Edit only that printed file yourself. Keep this guide available before starting. Run checks with the printed id substituted for `TRIAL_ID`:

```powershell
node artifacts/verification/p7/pilot-records.mjs check TRIAL_ID
```

Every check attempt is retained. Once checks pass and your review is finished, record the actual outcome and rework seconds:

```powershell
node artifacts/verification/p7/pilot-records.mjs stop TRIAL_ID verified ACTUAL_REWORK_SECONDS "Your review notes, interruptions and limitations"
```

Replace both uppercase placeholders. Rework is time spent correcting your first implementation after checking/review, within the overall recorded wall time. Use zero only if none occurred. If blocked or cancelled, use that outcome instead of verified and preserve the attempt. Do not reset or reuse an old trial. Send the resulting stop record after finishing.

## Remaining P7 work

The bounded native public-task coordinator has been implemented but is not native-qualified. Its worker/preparation/provisioning, protected execution proof, recorded agent trial, measured comparison, complete evidence/security validation and final human review remain. Real-team participants are unavailable; solo data cannot close that gate. No P7 completion or productivity claim is made.
