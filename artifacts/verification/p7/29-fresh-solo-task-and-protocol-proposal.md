# Fresh solo task and measurement proposal

## Summary

Propose one initial bounded Python case study in the already nominated public DL-SEC_MP repository: make dataset statistics valid when a loaded dataset has zero rows. This is a different behavior from the already-solved extension-case task. One small case is appropriate as a limited solo project evaluation; it cannot represent all enterprise tasks, languages or users. The owner must agree this task/checks/coverage before measurement starts.

No new manual/agent timer, checker registration, model call or native task has started. The old source snapshot is used only as a known original input; no old trial/workspace/solution is reused as measured evidence.

## Task selection

- Repository: owner-nominated `https://github.com/abhishekdass1415/DL-SEC_MP`.
- Source snapshot: commit `37f6451eb7bceff0a118e43254f8e56922bf2cd7`.
- Target: `backend/services/dataset_service.py`, method `DatasetService.get_dataset_stats` only.
- Original file SHA256, independently rechecked: `bc8285f53a42a75b25c375e122714c9f67d2cfeb5b5e719870a958bd828ca1c4`.
- Intended behavior: a loaded empty dataset has valid zero counts and a finite zero threat percentage when a label column exists, with its ordinary metadata retained. No dataset loaded remains a distinct error condition.
- Source evidence: the selected method currently calculates a percentage using the row count without handling zero rows. Invalid empty-dataset behavior is a source-supported hypothesis; a pre-change executable failure will be established during preparation before any timer starts. Do not claim an observed division exception or exact numeric result before running the agreed fixture.

Scope: change only this method in a fresh copied file. Preserve all other methods, unrelated files, Git metadata, dataframe contents and stream position. The original extension behavior is outside this new task. No full application/server, training/model deserialization, network monitoring, production database or package installation is needed.

## Acceptance checks to agree

| Case | Required behavior |
| --- | --- |
| No dataset loaded | Preserve the existing no-dataset error response. |
| Empty loaded frame with numeric label column | Return ordinary dataset metadata, zero threats/normal counts and finite numeric zero threat percentage; no error or NaN/infinity. |
| Empty frame with label and attack category columns | Retain empty attack-category counts and correct columns/counts along with zero-valued threat statistics. |
| Empty frame without label | Retain metadata and existing absence of label-specific threat statistics. |
| Ordinary binary labels | Preserve existing counts and rounded percentage, including a mixed-label example. |
| All-normal/all-threat labels | Preserve zero/100-percent behavior for nonempty datasets. |
| State preservation | Statistics collection does not mutate the input frame, column order or current stream index; remaining-record metadata remains consistent. |
| Scope integrity | Other method/module AST, original unrelated files and Git metadata remain unchanged; attributable diff is confined to the selected method. |

The checker must validate both empty and nonempty cases, demonstrate the original failure and accept reasonable in-scope implementations before measurement. It must not repeat the earlier case-alias fixture problem or reject one reasonable implementation style through an unnecessarily exact syntax template. Any material checker amendment after timing starts is retained as a deviation, not silently substituted into a clean result.

## Prospective solo protocol proposed

- Participant: the project owner. Known familiarity: this is the owner's college repository, and the same source module was used in the earlier extension task. Assistant task discovery/check design is disclosed. No claim of independent unfamiliar participants is made.
- Coverage/order: one fresh paired case, manual first and agent second, from separately prepared identical original snapshots. Prior-solution exposure and order effects are known limitations. This is descriptive case evidence, not a randomized or causal productivity study.
- Conditions: the manual implementation is completed by the owner without coding-agent/other-AI implementation assistance. Both conditions receive the same task and pre-agreed checks. The agent receives the original file and task/checks, not the owner's manual patch or solution. Any human correction during the agent condition is recorded as rework.
- Setup: reuse only the approved isolated Python3.12 environment and pinned dependencies if their current hashes/versions validate. Validate the checker and original failing cases before either timed condition. No new installation/download is authorized by this selection.
- Agent configuration: use the previously approved local model/runtime only after fresh identity/availability/control inspection. Record actual configuration/digest. Missing controls/model block the affected run; no substitution/download occurs automatically.
- Time: start after setup and briefing, when the operator explicitly begins implementation/execution. Stop immediately after agreed checks and the condition's review are complete, with all timestamp/wait/interruption rules frozen before collection. Do not wait for another chat response to stop a successful run. Preserve raw timing; interruptions are recorded, not edited away afterwards.
- Rework: record actual participant-declared correction seconds with its agreed definition; distinguish it from the whole manual implementation time, routine approval and separately recorded review. Never default unknown to zero. Freeze this definition before collecting data.
- Evidence: new task/protocol/participant identifiers, source/environment/checker hashes, explicit approvals, attempts/results/diffs, actual timing/rework, all failures/cancellations and limitations. New registration/directories only; no cohort relabel of old records.

## Preparation after task/check agreement

Implement and validate the separate solo checker/protocol/evaluator, including rejection of missing/unknown-rework/interrupted/inconsistent/synthetic records. Then freeze the actual protocol/hashes and prepare the manual workspace. There is no timing or native/model execution authorization hidden in this proposal. A fresh agent bundle's exact plan must be reviewed and provisioned through the established standard-worker workflow, with separate application approval before execution.

The owner may request another task or coverage instead. Choosing this one case does not establish enterprise/team readiness, guarantee a speed improvement, set an assumed numerical target or approve the final P7-DEV review gate.
