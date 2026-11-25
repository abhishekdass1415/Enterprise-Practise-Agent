# Reconciliation of the earlier draft

The user's explicit chat confirmations govern. Part B of 01-earlier-draft.txt is an earlier draft, not a set of approvals.

| Draft item | Current disposition |
| --- | --- |
| B1 objective | Retain bounded task, permissions, verification, evidence; approved plan precedes changes. |
| B2 three actors | Developer confirmed; project-owner and platform/security responsibilities remain to be agreed. |
| B3 default/protected-branch push ban | Autonomous merging excluded. Exact commit, push, and protected-branch rules remain open. |
| B4 local core / remote connector | Implementation proposal, deferred. |
| B5 GitHub reference connector | Not approved; first establish whether remote integration is needed. |
| B6 ask / auto-edit modes | Not approved as named modes; use the confirmed plan-approval boundary. |
| B7 irreversible-action list | Proposed policy, not confirmed. Overwriting an existing source file is not automatically irreversible. Git does not reverse every shell effect. |
| B8 allowlisted fetch, no search | Not approved. Product network boundary remains open; inference containment alone does not answer it. |
| B9 one repo and state path | One repo per task confirmed; name tern, state path, project file conventions, and cwd inference are unconfirmed. |
| B10 no review agent | Not confirmed; defer orchestration rather than assume a feature. Human review is confirmed. |
| B11 macOS + Linux | Superseded: Windows, Linux, and macOS are initially required. |
| B12 local-only evidence log | Evidence required; storage, central collection, retention, and format are undecided. |
| B13 clarification rule | Consistent with the request to ask about uncertainty; exact product rule awaits agreement. |
| B14 about ten mixed-language tasks | Representative task evaluation confirmed; count and language mix not approved. Python is primary. |
| B15 transcript copy | Preserved alongside this document following approval to save Stage 1 artifacts. |

## Workflow correction

QRSPI means Question -> Research -> System design -> Plan -> Implement. Genesis follows an agreed plan and requires its actual instructions. The draft's research -> Genesis shortcut is not adopted.

## Claims to correct

- Precise prompts reduce ambiguity but do not guarantee that a model will be correct.
- A Python virtual environment isolates dependencies; it is not a general security sandbox.
- Unpushed work can still cause irreversible filesystem, credential, database, or network effects.
- Repository instructions describe desired behavior; deterministic enforcement requires mechanisms beyond asking the model to comply.
