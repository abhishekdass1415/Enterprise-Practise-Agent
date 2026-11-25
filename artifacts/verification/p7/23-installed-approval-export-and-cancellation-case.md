# P7 installed start/approval/export proof and fresh cancellation case

## Summary

The operator's first installed-terminal run completed successfully at plan revision1 with one human-UI approval and one synthetic passing attempt. It did not follow the planned changes/cancel sequence. This is valid evidence for installed startup/approval/completion, not cancellation or explicit resume. The original record is preserved and will not be reopened or rewritten to match a different scenario.

Read-only validation confirmed plans `[1]`, approval revisions `[1]`, one observed passing attempt, outcome verified, no recovery issues, unchanged installed files and unchanged original workspace files. The inspector retains the original strict cancellation and resume expectations; a separate `approved` mode describes this observed scenario. Its initial cancellation-mode check correctly rejected the finished record.

Installed inspection and export were then executed against the completed synthetic task. The export's source references, schema, no-execution-authority statement and SHA256 were checked, and the source database remained byte-identical. These are actual installed CLI operations, not simulated app approvals.

P7 remains open. Cancellation/revision/explicit-resume interaction still needs its own actual operator sequence. Development security/baseline acceptance, final current-proof review and an eligible measured real-team pilot remain separate requirements.

## Preserved proof

- Installation root: `E:\Enterprise Practise Agent\.genesis\local\p7\interactive-package-d5b99b25-b4e0-4a06-948c-ba99f03b00d5`.
- Completed task: `d6af4ddf-8d2b-4ee8-a147-96f5eb269db9`.
- Original state directory: `state`; do not reuse for another startup or resume this finished task.
- Database SHA256: `1facfc0f1df1a118230d92e68c2c79475ea1f4578157e5af2e20b1aad469dc68`.
- Capture: `approved-start-capture/` contains the original database/reports, installed inspection, export result, intent and proof.
- Export: `approved-export/28765c98-8365-4465-b5ca-77c350a5eb8f.json`, SHA256 `b53f9282d8e4678133422e71f218e35458ba8f31b5f52d6a76d3d061f6b24acd`.
- Source files remain the exact installed archive selected in handoff22; no application source, model, native helper, package or dependency was changed.

## Fresh cancellation case

Use the same installed application and disposable repository, with the **new** `cancellation-state` directory. It was confirmed absent before handoff. No reinstall, state deletion or native task provisioning is needed.

In ordinary acer PowerShell:

```powershell
$trial = 'E:\Enterprise Practise Agent\.genesis\local\p7\interactive-package-d5b99b25-b4e0-4a06-948c-ba99f03b00d5'
Set-Location -LiteralPath "$trial\workspace"
node "$trial\app\node_modules\enterprise-practise-agent\tools\package\launch.mjs" --fixture --state-dir "$trial\cancellation-state"
```

Inside the app, type each line separately and press Enter after each:

```text
P7 cancellation fixture
changes Keep this fixture synthetic and preserve all files
cancel
quit
```

After the task line, wait for plan revision1. After `changes ...`, wait for revision2. After `cancel`, confirm state cancelled and outcome cancelled, then enter `quit`. Return the final screen/output. Approval is not part of this first cancellation sequence.

The assistant can then run `node artifacts/verification/p7/inspect-package-interactive.mjs cancelled --cancellation-case` from the project root. This selects only the fixed new state directory under the already bound installation root and still requires plans1/2, zero approvals and zero attempts, valid reports and preserved original files. It never resumes or repairs state.

Only after that check passes should the operator launch the installed `--resume-fixture` entrypoint against `cancellation-state` and its newly observed task ID. Handoff22's expected paused state, explicit `resume`, new revision3 and separate actual approval still apply. Its resume verification now uses `resumed --cancellation-case`. Never substitute the finished first task ID.

## Cancellation observed; resume ready

The operator completed the new sequence and returned a revision2 cancelled screen. Independent read-only inspection passed: task `ed340781-858c-4d0c-a13b-d6ea79637dfb`, plans `[1,2]`, no approvals, no attempts, valid reports, unchanged installed/original workspace files, outcome cancelled. The source database hash remained `c8a86bafbcf7ce91777da08e7aecb0748b3fe66011527a24832a374e51803d74`. The original database and reports were copied to the new `cancellation-before-resume-capture/` directory with a source-bound observation; source state remains unchanged.

Resume this exact task in ordinary acer PowerShell:

```powershell
$trial = 'E:\Enterprise Practise Agent\.genesis\local\p7\interactive-package-d5b99b25-b4e0-4a06-948c-ba99f03b00d5'
Set-Location -LiteralPath "$trial\workspace"
node "$trial\app\node_modules\enterprise-practise-agent\tools\package\launch.mjs" --resume-fixture --state-dir "$trial\cancellation-state" --task 'ed340781-858c-4d0c-a13b-d6ea79637dfb'
```

Expected initial state is paused/unverified. First enter `approve`: it must be rejected while paused, with no synthetic check started. Then enter `resume`; inspect revision3. If acceptable, enter `approve`, wait for finished/verified, then enter `quit` and return the output. Report whether the first premature approval was rejected, since input keystrokes themselves are not retained in the database.

The assistant will independently verify `resumed --cancellation-case`: plans1/2/3, only revision3 approved, exactly one observed passing synthetic attempt, valid retained reports and unchanged original files. The preserved pre-resume capture prevents later completion from erasing the original cancellation evidence. This procedure is not an automatic replay or approval, and P7's measured-team/security/review gates remain open.

## Resume and recovered export observed

The operator returned finished/verified revision3 and clarified the actual sequence: `approve, resume, approve, approve, quit`. The read-only resumed inspector passed: plans `[1,2,3]`, approval revisions `[3]`, exactly one observed passing attempt, valid reports and unchanged installed/original workspace files. A separate audit also checked that the attempt's planRevision is3 and approvalId matches that sole approval. Premature and duplicate approval inputs produced no extra approval or attempt. The displayed generic rejection is consistent with the extra approval, but exact input/render frames are not independently logged.

Revision3 is created by `resume`, before the next approval. `approve` starts the synthetic check immediately; it does not create another revision or open a second plan screen. The commands prompt remains available until `quit`. The operator's difficulty noticing the revision is retained as a terminal-readability observation; persistence checks are not proof that every intermediate frame was visible or read.

Current source database SHA256: `0575df893b01a72e6c209a9ae0c40ed67f6d954ffc0b7f1855a1fb980b29c34e`. `resumed-completion-capture/` preserves its database/reports, audit, source-bound proof and installed inspection/export records. The pre-resume cancellation capture and first finished task remain unchanged.

Actual installed inspection and export of the recovered task passed. The export retained both cancellation and final artifacts, revision3 verified outcome, a no-execution-authority statement and source references. Export `resumed-export/3dd2d532-4315-4cf7-9f3b-86a831465748.json` has SHA256 `6676a3e322529b8740823a68e332d418a433b28cbdb2ba27d3e2e63874f2a283`; the original database remained byte-identical. No finished/native task was replayed and no application source changed.
