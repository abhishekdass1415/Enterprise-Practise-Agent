# Project handoff

Updated December 23, 2026. Workspace `E:\Enterprise Practise Agent`.

## Resume here

### Terminal usability follow-up

Reproduced the qualification feedback on the published source baseline. After execution, `approve` echoed at `quit >` and submitting it replaced the result and diff with a generic exit hint. The terminal now displays the end state and tells the operator to enter `quit`. Submitting an earlier command clears the input and shows that the command is unavailable while keeping the result and diff visible. The same exit guidance applies after planning-only approval, cancellation, and a paused repair. [Terminal workflow](src/alpha-ui.tsx) · [Regression test](test/alpha-ui.test.ts)

TypeScript and all five alpha tests passed. The regression test drove approval, exact-edit review, stubbed execution, stale commands, and exit through Ink and checked the stored event sequence. A Windows pseudoterminal walkthrough with a disposable repository and stubbed model readiness and execution verified the same flow, plus cancellation before approval and exit. The broader A2, execution, and recovery checks passed 24 of 25 tests. The canonical path alias test could not create a symlink in this Windows sandbox (`EPERM`).

The qualified baseline remains `v0.1.0-a4-rc3` at `25dfb091e09ccbc22880a4c614013ef1894de071`. The follow-up is local to `codex/a4-rc3`. The published release and consumed v20, v21, and v22 profiles were left untouched. The Windows alpha roadmap ends at A4 and Genesis has no active task. [Windows alpha roadmap](docs/deployment/windows-alpha-roadmap.md)

**A3 is complete and this handoff is ready for a new project chat.** Genesis records `A3-POLICY-DIAGNOSTICS`, `A3-EVIDENCE-LIFECYCLE`, and `A3-DOCUMENTATION-SOURCES` as done. It is in `verify/ready` with no active task or blocker. A4 release-candidate qualification is next on the Windows alpha roadmap. Genesis has no queued A4 task yet. [Genesis plan](.genesis/PLAN.md) · [Windows alpha roadmap](docs/deployment/windows-alpha-roadmap.md)

The repository contains the A3 policy diagnostics, evidence lifecycle, and approved documentation implementation and tests. Genesis state, machine-specific provisioning, and live evidence are workspace-local.

## A3 closure

**A3 approved documentation sources is complete in Genesis.** The task passed TypeScript, seven focused tests, four offline package tests, live Windows documentation verification, and independent owner review. The installed CLI retrieved a 2,055-character preview from the single protected `packaging-readme` source and denied an unknown ID and a project-disabled source. The live capture covered preview and denial. The planning flow requires explicit inclusion and revalidates the source before generation and approval. [Local Windows evidence](.genesis/local/a3-windows-documentation.json) · [Independent review](.genesis/evidence/A3-DOCUMENTATION-SOURCES-independent-review-bc2d21fc-dc27-4ccc-b0ac-73c4d06a490c.json)

**A3 evidence lifecycle is complete in Genesis.** `A3-EVIDENCE-LIFECYCLE` passed TypeScript, eight evidence lifecycle tests, four offline package tests, live Windows evidence verification, and independent owner review. The installed CLI enforced inspection and export permissions, denied AgentUser, and preserved source database and artifact hashes. Retention reports preservation or review eligibility. [Local Windows evidence](.genesis/local/a3-windows-evidence.json) · [Independent review record](.genesis/evidence/A3-EVIDENCE-LIFECYCLE-independent-review-e0ab675e-d623-40fd-8071-2d36ea5bff16.json)

**A3 policy diagnostics is complete in Genesis.** `A3-POLICY-DIAGNOSTICS` passed TypeScript, three policy diagnostics tests, four offline package tests, live Windows setup verification, and independent owner review. The installed `--doctor` checks protected organization policy, restrictive project and developer preferences, approved model identity, and worker readiness.

On Windows build `26300.10075`, doctor reported ready with AgentUser signed in and blocked with AgentUser signed out. The project policy denial, model identity mismatch, and AgentUser policy write denial checks passed. The policy hash and v19 worker state matched before and after the checks. The rebuilt package matched the live archive. [Windows development guide](docs/deployment/windows-development.md) · [Local live evidence](.genesis/local/a3-windows-setup.json)

## A2 closure

**A2 is complete in Genesis.** Installed Click v18 task `451498e4-cce5-4703-9a9b-c28b55f39406` requested the repair from the local model using the verified v16 failed check. The model selected the path function, the terminal displayed the exact diff, and fresh approval dispatched the qualified worker. Checks improved from 2/3 to 3/3, JobHost drained to zero, and the original source and staged Git entry were preserved.

Both `A2-PROPOSAL` and `A2-REPAIR` are complete. The repair task passed TypeScript, 12 focused tests, four offline package tests, and independent owner review on December 18. The spent worker is disabled. The verified archive predates the paused-exit fix by two exit guards. [v18 evidence](.genesis/local/a2-public-baselines/click-v18-verified-evidence.json)

## Verified work

- Packaging v10 and Click v11 verified the installed approval, isolated edit, Windows worker, and diff workflow under fixed plans. Both went from 2/3 checks to 3/3 and preserved the original source and staged Git entry.
- Click v14 confirmed cancellation with zero active processes. Click v15 linked back to v14, generated a live plan after one clarification, obtained fresh approval, and passed 3/3 checks.
- Click v16 confirmed the expected basename failure on the incomplete `normpath` candidate. The local model used the worker feedback and proposed the `basename` repair after one rejected reply. Click v17 linked that proposal to the failure, obtained fresh approval, and passed 3/3 checks with zero remaining processes. Workers v16 and v17 were disabled and idle after execution.
- After v17, TypeScript, eight focused A2 tests, and four offline package tests passed. The rebuilt package hash matched the installed v17 archive.

## Where to look

- [A2 evidence review](.genesis/local/a2-public-baselines/closure-review.md) covers the verified runs, task IDs, and limitations.
- [v17 verification evidence](.genesis/local/a2-public-baselines/click-v17-verified-evidence.json) ties the failure report, model proposal, approval, and repaired worker result together.
- [Model repair proposal](.genesis/local/a2-public-baselines/click-live-repair-proposal-v16.json) records the actual failure feedback and accepted repair.
- [Terminal workflow](src/alpha-ui.tsx), [installed worker integration](src/a2-installed-host.ts), [Windows worker observation](src/a2-windows-observer.ts), [fixture profiles](src/a2-public-fixtures.ts), and [CLI entry point](src/cli.tsx) are the main code entry points.
- [Genesis plan](.genesis/PLAN.md) and [Genesis project state](.genesis/project.json) record formal status. The evidence under `.genesis/local` is specific to this workspace.
