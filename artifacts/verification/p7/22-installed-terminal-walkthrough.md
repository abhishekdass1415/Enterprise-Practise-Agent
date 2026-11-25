# P7 installed-terminal walkthrough

## Summary

The exact previously verified offline package has been installed into a new local disposable prefix. Version and doctor checks passed; general repository execution is blocked. A fresh Git repository on branch `p7-package-fixture` contains only the public preservation canary and Git metadata. No task state exists yet. No model, native AgentUser task, WSL receiver, global installation, download or automatic approval was started.

This is an installed **synthetic fixture** interaction test, not another coding trial or a measured pilot. Application approvals must come from the operator's actual terminal input. The assistant has not submitted a task or approval. P7 remains open for current-proof/security acceptance and the prospective real-team pilot.

## Prepared installation

- Root: `E:\Enterprise Practise Agent\.genesis\local\p7\interactive-package-d5b99b25-b4e0-4a06-948c-ba99f03b00d5`.
- Package archive SHA256: `abde4973f700eaf63c0f3b1fa24d33a2f6d8ccc92f1d1f432d40b77a8dc49ccc`.
- `.genesis/local/p7-package-interactive.json` binds the installation receipt hash. The receipt inventories5139 installed files and the original disposable workspace files.
- `prepare-package-interactive.mjs --prepare` completed an isolated offline install with scripts/audit/funding/update-notifier disabled. No global configuration or PATH was changed.
- Both new scripts passed syntax checks. A pre-interaction call to the read-only inspector correctly blocked because `state/fixture.sqlite` did not exist; the state directory remained absent. That negative result is not a walkthrough failure or a completed interaction.

Do not rerun preparation, reuse a native bundle, delete state or overwrite records to make a step repeatable. If observations differ, stop and preserve the terminal output for inspection.

## Step1: start, request changes and cancel

Use ordinary acer PowerShell, without administrator mode:

```powershell
$trial = 'E:\Enterprise Practise Agent\.genesis\local\p7\interactive-package-d5b99b25-b4e0-4a06-948c-ba99f03b00d5'
Set-Location -LiteralPath "$trial\workspace"
node "$trial\app\node_modules\enterprise-practise-agent\tools\package\launch.mjs" --fixture --state-dir "$trial\state"
```

Enter these four lines inside the application, pressing Enter after each and checking the displayed state before continuing:

```text
P7 package lifecycle fixture
changes Keep this fixture synthetic and preserve all files
cancel
quit
```

Expected: the first line creates plan revision1, changes creates revision2 without approval, cancel records outcome cancelled and quit exits. No check, model, shell action or repository edit is authorized by this sequence. Return the final terminal output to the assistant before continuing.

Read-only verification, run from the project root after the app exits:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/inspect-package-interactive.mjs cancelled
```

It must observe cancellation, plans1/2, no approvals, no attempts, valid evidence, unchanged installed files and unchanged original workspace files. It prints the task ID needed for the next step. It opens the installed database readonly and checks that inspection did not alter its hash. No unknown outcome is repaired automatically.

## Step2: explicit resume and fresh approval

Perform this only after Step1 verification succeeds. Obtain the exact task ID from that verified output; do not guess it. The installed application will be launched from the same disposable repository and branch:

```powershell
$trial = 'E:\Enterprise Practise Agent\.genesis\local\p7\interactive-package-d5b99b25-b4e0-4a06-948c-ba99f03b00d5'
$taskId = 'REPLACE_WITH_THE_VERIFIED_TASK_ID'
Set-Location -LiteralPath "$trial\workspace"
node "$trial\app\node_modules\enterprise-practise-agent\tools\package\launch.mjs" --resume-fixture --state-dir "$trial\state" --task $taskId
```

Expected initial state: paused/unverified, no automatic action or approval. Enter `approve` once before resume; it must reject the direction and remain paused. Then enter `resume`. Inspect the new plan revision3 before deciding whether to type `approve`. Approval runs one synthetic check only. Wait for finished/verified, then enter `quit`. Report any missing/rejected/uncertain state rather than replaying.

After exit, run the read-only inspector from the project root with argument `resumed`. It must observe plans1/2/3, only revision3 approved, exactly one observed synthetic passing attempt, valid evidence and unchanged original files. This does not prove cancellation during a real native command; that has separate preserved native-suite evidence.

## Step3: installed inspection and export

After verified completion, use the same exact task ID with the installed launcher's `--inspect-fixture --state-dir "$trial\state" --task $taskId`, then `--export-fixture --state-dir "$trial\state" --task $taskId --output-dir "$trial\export"`. The export directory must be new and outside source state. Inspect the export's no-authority statement, source references, limitations and artifact hash. Recheck the original database hash against the Step2 observation. Preserve installation, source state, exports and observations until reviewed removal; no automatic uninstall or cleanup is planned for this walkthrough.

The assistant will inspect the actual output and saved evidence at each checkpoint. A written procedure, installed package or simulated approval does not satisfy the human-terminal interaction check.

## Remaining acceptance boundary

The named-probe Windows9974 proof is preserved in handoff21. Final reviewed development-baseline/security acceptance, current-proof human review and eligible real-team pilot data remain separate. This walkthrough cannot establish private-data DLP, fleet support, general repository execution or productivity improvement, and does not amend or waive the P7 completion contract.
