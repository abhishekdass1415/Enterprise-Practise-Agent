# Fresh manual baseline instructions

Read this before starting. Use your normal acer account in PowerShell; no administrator terminal, AgentUser session or model is needed for this manual condition. Set aside uninterrupted time to edit, check and stop in one sitting. Do not wait for another chat response before stopping the timer.

Task: in a new copied DL-SEC_MP file, change only `DatasetService.get_dataset_stats`. A loaded zero-row dataframe with labels must return ordinary metadata, integer zero threat/normal counts and a finite numeric zero threat percentage. Preserve no-dataset errors, nonempty results, category counts, dataframe contents, stream position, other source methods, unrelated files and Git metadata. Packet29 contains the agreed checks. No implementation solution is supplied here.

Complete the implementation yourself without AI coding assistance or evaluator reference solutions. If you have viewed those reference solutions or need implementation assistance, disclose that; do not claim a clean unassisted baseline. Ordinary task/check briefing is disclosed in the protocol.

Run these commands, without copying PowerShell prompt text:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/solo-records.mjs start-manual
```

The script prepares an untouched workspace and displays its exact file path. Type `START` only when ready. This starts the timer and prints a fresh 32-character trial ID. Open and edit that printed file only, within the selected method. Do not edit the project original, checker, protocol or trial records.

After editing, replace the placeholder below with the printed ID and run the checks. Failed checks are preserved; repair within scope and check again as needed.

```powershell
$id = 'PASTE_THE_NEW_TRIAL_ID'
node artifacts/verification/p7/solo-records.mjs check $id
```

When all ten checks pass, review your change and immediately stop. Replace `ACTUAL_REWORK_SECONDS` with a number and the notes with your actual review observations:

```powershell
node artifacts/verification/p7/solo-records.mjs stop $id verified ACTUAL_REWORK_SECONDS "YOUR_ACTUAL_REVIEW_NOTES" --confirm-clean
```

Rework means time spent correcting the first implementation, excluding initial implementation and routine review. Use `0` only if no corrections were needed; never guess unknown time as zero. `--confirm-clean` confirms the condition was unassisted and uninterrupted. Send the final `solo-trial-stopped` record afterwards. A check pass alone does not stop timing.

If interrupted, if implementation assistance/reference exposure occurs, or if you cannot finish, preserve that fact and stop explicitly. These records remain useful but are not eligible as a clean comparison:

```powershell
node artifacts/verification/p7/solo-records.mjs interrupt $id "ACTUAL_REASON"
node artifacts/verification/p7/solo-records.mjs stop $id blocked unknown "ACTUAL_NOTES" --interrupted
```

Do not reset, delete or backdate trial records. If a stop/check is blocked, preserve its output and report it. The later agent condition uses a separate original snapshot, without your manual patch; its native setup and application approval happen separately after this condition is complete.
