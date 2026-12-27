# Project handoff

Updated December 23, 2026. Workspace `E:\Enterprise Practise Agent`.

## Resume here

### Terminal usability follow-up

Reproduced the qualification feedback on the published source baseline. After execution, `approve` echoed at `quit >` and submitting it replaced the result and diff with a generic exit hint. The terminal now displays the end state and tells the operator to enter `quit`. Submitting an earlier command clears the input and shows that the command is unavailable while keeping the result and diff visible. The same exit guidance applies after planning-only approval, cancellation, and a paused repair. [Terminal workflow](src/alpha-ui.tsx) · [Regression test](test/alpha-ui.test.ts)

TypeScript and all five alpha tests passed. The regression test drove approval, exact-edit review, stubbed execution, stale commands, and exit through Ink and checked the stored event sequence. A Windows pseudoterminal walkthrough with a disposable repository and stubbed model readiness and execution verified the same flow, plus cancellation before approval and exit. The broader A2, execution, and recovery checks passed 24 of 25 tests. The canonical path alias test could not create a symlink in this Windows sandbox (`EPERM`).

The qualified baseline remains `v0.1.0-a4-rc3` at `25dfb091e09ccbc22880a4c614013ef1894de071`. The follow-up is local to `codex/a4-rc3`. The published release and consumed v20, v21, and v22 profiles were left untouched. The Windows alpha roadmap ends at A4 and Genesis has no active task. [Windows alpha roadmap](docs/deployment/windows-alpha-roadmap.md)

### Public Windows Python beta first slice

A4 closed with the published `v0.1.0-a4-rc3` release, and the terminal follow-up is verified on `15de6bc`. The approved first slice implements read-only preview for a public checkout, one edit to a tracked Python source file, and one selected local unittest invocation. The protected scheduled-worker fixture passed twice under the same fresh AgentUser registration, which was then disabled. Ordinary repository dispatch remains disabled. The local scope document is `docs/deployment/windows-python-beta-scope.md`.

#### Worker setup and recovery follow-up

Start here in a new chat. The pushed first slice is `2e933f5` on `origin/codex/a4-rc3`. The worker setup and recovery follow-up closes the disposable fixture gates. The published A4 tag, old worker registrations and existing qualification material were preserved. Ordinary repository dispatch remains disabled and the installed launcher rejected the beta execution command.

- **Runtime pinning passed in a new disposable staging directory.** The fixture pins the Python 3.12.0 standard-library runtime it actually provisions, including interpreter, DLLs, library files and staged bytecode. The 2,718-file, 73,549,562-byte inventory matched on the fresh copy. A temporary extra file changed the inventory digest, and restoring the copy allowed qualification to proceed. The pinned digest is `c67796044555d394f1586631983df83ee52bd57e17f5a8eabc3f76e8d0aeaed1`. This profile excludes third-party packages. [Runtime inventory](tools/execution-helper/python-beta-runtime.mjs)
- **Native containment and recovery passed under the current Windows account.** The fixture opened two listeners on this machine, one loopback and one assigned private IPv4 address. Each accepted exactly one uncontained control and zero connections from the contained phases. JobHost reported zero surviving processes for all six checks and every Python PID was independently absent. Killing a dedicated synthetic coordinator after Python started produced exit 125 with native coordinator-loss evidence. The old request claim rejected replay. The harness rejected a fresh attempt without approval, persisted inspection and a separate synthetic approval, then passed with a fresh attempt and request. Exit sequence was `1, 0, 130, 124, 125, 0`. The owner verifier independently validated all six retained signatures and the recovery links. Receipt SHA-256 is `3f226dd63ae1faebdbd284e2a51b0d8dde6a6f7ab55aad62530ecfda3e20afce`. [Native harness](tools/execution-helper/verify-python-beta-fixture.mjs) · [Local receipt](.genesis/local/python-beta-setup-recovery-8414c2ad7c5445f79ad3dea31178588d/receipt.json)
- **Fresh protected AgentUser confirmation passed.** The owner provisioned `EnterpriseAgentPythonBeta-69d66d3ecde040539496656855b4b44e`. Inspection denied readiness while AgentUser was signed out and reported `ready` after sign-in without starting a workload. Startup preflight matched the pinned runtime. Two distinct approvals passed under the same registration, each with exits `1, 0, 130, 124, 125, 0`, zero contained connections to either listener, and zero remaining job processes. The owner-only canary was denied. Both interrupted requests rejected replay and unapproved retry, and both fresh approved recoveries passed. Read-only verification checked all 12 signatures, distinct requests and approvals, and both recovery links. The task is disabled with zero running instances and final exit 0. [Provisioning and inspection](tools/execution-helper/register-python-beta-fixture.ps1) · [Evidence verifier](tools/execution-helper/verify-python-beta-scheduled-evidence.mjs)

The owner-held receipts are under `C:\ProgramData\EnterpriseAgentPythonBeta-69d66d3ecde040539496656855b4b44e\authority`:

| Receipt | SHA-256 |
| --- | --- |
| `preflight.json` | `8f299e60518d487ce5fcd97f0f6d773eddb3689cd50c7c419c24f3e1a6f6d231` |
| `verified-1.json` | `c3b732f9de97926c544608aabf73a48e8c852c8b7a021225c6ac6cc687683185` |
| `verified-2.json` | `83e7b6f352d446e992bd73acb9bf1e5b2eb1121070025b302acb6373cc64cf95` |

To reproduce the protected qualification on a future fresh fixture, provision from elevated 64-bit Windows PowerShell. Inspect once with AgentUser signed out to record a blocked result, then sign AgentUser in and switch back to the owner account. With the same fresh bundle, inspect for `ready` and run its two slots:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
$betaRegistration = & .\tools\execution-helper\register-python-beta-fixture.ps1 -Provision -Python (Get-Command python.exe -ErrorAction Stop).Source | ConvertFrom-Json
$betaRegistration
& .\tools\execution-helper\register-python-beta-fixture.ps1 -Inspect -Bundle $betaRegistration.bundle
# After recording the signed-out denial, sign in as AgentUser and return to the elevated owner session.
& .\tools\execution-helper\register-python-beta-fixture.ps1 -Inspect -Bundle $betaRegistration.bundle
& .\tools\execution-helper\register-python-beta-fixture.ps1 -Run -Bundle $betaRegistration.bundle
```

Expect `startup-preflight-pass`, two `fixture-pass` records, and `fresh-fixture-retired`. The disposable worker setup and recovery gates are closed for this profile. The next beta work is ordinary-repository dispatch design review, followed by acceptance on two independently selected public repositories. Dispatch stays disabled until that review.

#### Installed alpha trace

| Boundary | Current behavior and beta implication |
| --- | --- |
| Entry and readiness | The launcher gates Windows x64 and Node 22.23.3 before loading the CLI. `--alpha-plan` has no execution host. Recognized A2 flags select compiled profiles and the fixed host. Doctor inspects the protected HKLM policy, restrictive preferences, live model identity and selected worker without submitting context or starting it. The separate DatasetService pilot takes a protected, pre-staged bundle. Preserve these entry points and give the beta a distinct entry after review. [Launcher](tools/package/launch.mjs) · [CLI](src/cli.tsx) · [Diagnostics](src/a3-diagnostics.ts) · [Pilot](src/pilot-task.ts) |
| Plan and exact edit | Alpha intake binds root, branch, HEAD and Git status, then hashes selected context bytes. The UI binds the plan revision to that context, model, policy and included documentation provenance. Plan approval records `executionGranted:false` and builds the A2 proposal. Exact-edit review fingerprints the proposed replacement and check. Only `execute` rechecks that review, records intent, and invokes the host. Preserve both human decisions. Add a full execution snapshot and display the resolved command before the second decision. [Intake](src/alpha-intake.ts) · [Terminal](src/alpha-ui.tsx) · [Proposal](src/a2-proposal.ts) · [Coding run](src/a2-coding-run.ts) |
| Edit, dispatch and observation | The fixed host validates hard-coded target, baseline and candidate hashes, then generates in-process signing keys for its fixture authorization and evidence. A2 copies the target into paired scratch files and produces a diff. The Windows observer independently runs the pinned scheduled fixture using pre-staged inputs. It checks scheduler identity, worker SID/session, payload and manifest hashes, expected check vectors, cancellation and drain, then disables the used task. Reuse bounded review, request matching and lifecycle checks. Replace fixture hashes and expected vectors with per-attempt bindings, and make the approved snapshots the actual worker inputs. [Fixed host](src/a2-installed-host.ts) · [Isolated edit](src/a2-isolated-edit.ts) · [Observer](src/a2-windows-observer.ts) · [JobHost](tools/execution-helper/JobHost.cs) |
| Evidence and recovery | `alpha.sqlite` links plan, approval, execution intent and result. A dangling intent is uncertain. The worker exchange matches the request ID and binding, claims the request once and returns coordinator-signed evidence after clean drain. Native reports include cancellation evidence. A3 inspection/export checks the operator SID and approved roots, reads alpha or fixture SQLite state, and applies retention policy. Preserve historical records. Add versioned beta records that distinguish authority, process observations and test outcomes. [Alpha store](src/alpha-store.ts) · [Worker client](src/a2-worker-client.ts) · [Responder](src/a2-worker-responder.ts) · [Evidence lifecycle](src/evidence-lifecycle.ts) |

#### Proposed minimum contract

**Provisioning, once per machine.** An administrator installs one versioned worker profile and coordinator, pins the Windows and package baseline, Node/Git builds, Python 3.12 distribution and trusted unittest launcher, and approves the exact local model. The protected profile binds coordinator and worker identities, scheduler definition, executable and runner hashes, allowed runner and resource limits, approved storage roots, isolation settings, and coordinator-owned approval and evidence verification keys. Start with one preinstalled toolchain and standard-library unittest. Qualify the exact Python build and provisioned artifacts together. Doctor checks profile, policy, toolchain, execution identity and idle/uncertain state without launching a job.

The coordinator owns approvals, task staging, request claims, and signed reports. Run Python under a separate restricted identity with read access to its phase input and pinned toolchain, a private writable temp area, and network denied, including loopback. Protect the original checkout, user data, model endpoint, policy, keys, exchange and evidence from Python. Use Windows access and network controls for isolation and JobHost for bounded process lifetime. Verify the effective controls on the installed worker token. A reusable registration takes one fresh request at a time. Persist an atomic attempt claim before launch, reuse the worker only after confirmed drain, and quarantine ambiguous attempts until inspected. Fresh worker provisioning is independent of the consumed alpha registrations.

**Task manifest v1, once per reviewed attempt.** A strict, bounded, versioned schema uses deterministic canonical encoding for all hashes. The installed host derives the manifest from current inputs. The model proposes a replacement only within the approved plan and has no ability to select runner flags, identities, paths to tools or policy.

| Manifest section | Required binding |
| --- | --- |
| Task and plan | Task ID, fresh attempt ID, revision, plan approval fingerprint, approved model identity, and included documentation provenance when applicable. |
| Repository and context | Canonical checkout identity, branch/HEAD, Git status digest, exact index byte digest, selected model context paths and hashes, and a sorted inventory of the tracked public regular files required for the test. Each entry carries a normalized relative path, size and actual worktree byte hash. The operator reviews the copy scope and separately selects model context. Existing staged and unstaged tracked work is captured as reviewed worktree bytes. Untracked files and Git metadata stay outside the worker snapshot. |
| Edit | One existing tracked `.py` path, original and replacement byte hashes, and the exact replacement and displayed diff as bounded, content-addressed artifacts. Both phase inventories are bound, with the candidate differing only at that path. |
| Check | Protected profile and runner IDs, resolved absolute interpreter identity and distribution hash, launcher hash, exact structured argument vector, snapshot-relative working directory and approved import roots, controlled environment and limits. The first runner accepts one explicitly selected tracked unittest dotted test selector with validated import roots. A pinned launcher runs it with isolated Python startup and dependency paths from the profile. No shell, extra flags, discovery patterns, or dependency installation. Show the interpreter, arguments, selector and working directory in exact-edit review. |
| Authority | Effective organization/project/developer policy fingerprint, protected provisioning fingerprint, manifest digest, and the exact review digest covering the edit, check and rendered diff. The separate approval receipt adds operator identity, expiry and one-use attempt identity. The trusted coordinator issues it only on explicit confirmation. |

Resolve paths against the physical root. Deny escapes, reparse points, hard-linked files, case aliases, unsupported Git entries, conflicts, and protected material. Require bounded physical reads, and screen model inputs separately before inference. Rehash the index, state and inventoried files around snapshot capture and again before authorization. Capture and seal both phase trees outside the checkout, validate the staged byte inventory before each launch, and never execute from the live checkout. A state change detected before dispatch invalidates review. Changes to the checkout after dispatch cannot alter the sealed inputs. Record original source and index observations separately from the worker result.

**Dispatch and evidence.** At confirmation and immediately before native launch, the coordinator recomputes the binding and checks current effective policy, live model identity, profile, snapshot, exact command, operator receipt, expiry and one-use claim. Recheck policy and the sealed candidate inputs before the second phase. Persist execution intent before any launch. The worker receives only coordinator-resolved inputs and the claimed request ID. Run baseline and candidate in separate clean phase trees with the same invocation and matched limits. Sign observations outside repository code and bind them to request, attempt, manifest, approval, command and phase hashes. Retain actual exits, bounded test results, both drain observations and the diff. A clean baseline test failure followed by a clean candidate pass with the selected test actually run supports verification. A baseline pass, runner error, missing or inconsistent evidence, timeout, or cancellation never establishes a verified repair. Python tests execute repository code, so treat their assertions and output as repository-controlled. Protected evidence attests which invocation ran, its result and its process lifecycle.

Cancellation and timeout request stop and await native job drain. Confirm zero surviving job processes and an idle worker before releasing ownership. If stop or final observation cannot be confirmed, retain the intent and mark the attempt uncertain. Recovery requires protected inspection and a fresh attempt and scope approval. Use owner-authorized local evidence inspection and export, preserve unresolved records under retention, and keep execution authority in the coordinator.

#### Acceptance mapping and first slice

| Beta acceptance check | Evidence to collect |
| --- | --- |
| Clean setup and ordinary intake | Install the offline package on the supported Windows build. Capture package, launcher, Git, Python, runner and worker identities, and installed doctor ready/blocked output. Start from an existing checked-out public repository. |
| Beyond alpha fixtures | Independently select two public repositories with different layouts. Use the same profile, runner and installed package with separate derived manifests. Review that no repository-specific patch or expected output is embedded. |
| Approval and scope | Capture the displayed plan and exact command/diff and the two linked approvals. Change source, other inventoried bytes, index, policy, profile, selector or replacement after review. Confirm denial before native start. Reject out-of-scope edits and command options. |
| Verified edit and preservation | Record clean baseline fail and candidate pass with matched invocation and signed phase evidence in each qualification repository. Compare the original source hashes and full index bytes before and after, including staged and unstaged changes. |
| Denials and unavailable controls | Use installed checks for path and context denials, model and worker absent/mismatched, unauthorized command, and policy drift. Demonstrate denied network and protected storage access under the real execution identity with a harmless positive control outside the restriction. Confirm invalid inputs cause zero dispatches. |
| Failure, cancellation and recovery | Exercise a failing check, cancellation, timeout and interrupted observation on Windows. Retain actual outcomes and native zero-process drain evidence where confirmed. Deny replay and require inspection and fresh approval. |
| Review and repeatability | Retain package and toolchain hashes, profile identity, manifests, approval and observer records, index and source comparisons, and operator acceptance. Repeat a second request through the same profile and verify owner inspection/export and worker denials. |

#### First-slice implementation and verification

Use the installed command with a current single-file planning approval in an owner-approved AlphaStore state root. The preview reads its policy and model configuration, validates the explicit public file list, captures both snapshots in memory, and emits the exact command, diff, inventory, manifest and review digests. The selection JSON uses `windows-python-preview-selection-v1` with `publicInputs: true`, `paths`, `target`, `replacementPath`, `selector` and `importRoot`. The profile JSON uses `windows-python-preview-profile-v1` with `profileId`, `workerSid`, `python` and `launcher` path/hash pairs, `distributionSha256` and `timeoutMs`. The replacement and pinned tools must be outside the checkout. The preview accepts selected UTF-8 tracked regular files in a standalone checkout with a conventional index. Documentation-backed plans are deferred until provenance can be revalidated. It emits `executionGranted: false` and `profileQualification: unverified`. It neither issues a second approval nor publishes a runnable snapshot. [Preview and schema](src/python-beta-preview.ts) · [Installed CLI](src/cli.tsx) · [Plan evidence reader](src/evidence-lifecycle.ts)

```text
enterprise-agent --python-beta-preview --repository PATH --state-dir PATH --task ID --model-config FILE --profile FILE --selection FILE
```

**Preview verification.** The build and all 14 focused preview, alpha and evidence tests passed on native Windows. The preview test covered deterministic hashes, dirty tracked bytes, source and index preservation, stale plan and policy, changed tool bytes, hard-linked and untracked inputs, Git filters, and an invalid command selector. An offline package smoke test launched the installed CLI, rejected a malformed preview, and denied an attempted beta execution command. The package was staged in a disposable install, separate from the published release. [Preview regression test](test/python-beta-preview.test.ts)

**Native fixture verification.** On Windows x64 build `26300.10253`, Node `22.23.3`, Git `2.47.0.windows.1` and Python `3.12.0`, the same local fixture coordinator used fresh request IDs for baseline and candidate under the same manifest, then for cancellation and timeout. The two materialized snapshots used the same pinned unittest command. The baseline failed with exit 1 and the candidate passed with exit 0. Both denied reads of a synthetic protected file and connections to a controlled IPv4 loopback listener after a successful uncontained control. Cancellation returned 130 and timeout returned 124. All jobs drained to zero, each Python PID was independently absent, duplicate request claims were denied, and the disposable checkout's source and index hashes matched preflight. The test retained signed coordinator observations. The final receipt SHA-256 is `898e9faa95199a33fbad4e1c2a50eb8390776fe6f3931123a5dde7308588220f`. [Fixed native harness](tools/execution-helper/verify-python-beta-fixture.mjs) · [Unittest launcher](tools/execution-helper/python-beta-unittest.py) · [Local fixture receipt](.genesis/local/python-beta-fixture-43d1c138b37d4e8bbfc5e4329dd13507/receipt.json)

**Fresh scheduled fixture prepared for the owner.** Sign in as the existing standard `AgentUser` and leave that session signed in. Switch back to the owner account and use elevated 64-bit Windows PowerShell. Build the current source, then provision and run the new task:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
$betaRegistration = & .\tools\execution-helper\register-python-beta-fixture.ps1 -Provision -Python (Get-Command python.exe -ErrorAction Stop).Source | ConvertFrom-Json
$betaRegistration
& .\tools\execution-helper\register-python-beta-fixture.ps1 -Run -Bundle $betaRegistration.bundle
```

Provisioning stages and hashes the fixture code, Python runtime and helpers in a unique ProgramData bundle and registers a demand-start task with zero triggers and no password. The run command checks startup before issuing two distinct approvals, waits for each run to drain, verifies signed observations, retains them in the owner-only `authority` directory, and disables the new task after both pass. On failure or timeout, preserve the bundle and inspect the recorded attempt before another run. [Registration and owner run](tools/execution-helper/register-python-beta-fixture.ps1) · [Scheduled worker](tools/execution-helper/run-python-beta-scheduled-fixture.mjs) · [Evidence verifier](tools/execution-helper/verify-python-beta-scheduled-evidence.mjs)

The owner registered bundle `C:\ProgramData\EnterpriseAgentPythonBeta-f3d4c7e173664c59b39c570a373588da`. The first invocation stopped at ownership preflight. After the ACL check was fixed, Task Scheduler recorded exit 1 with zero running instances. Windows PowerShell event 4100 attributes the failure to `AgentUser`'s script execution policy. No worker claim or native result was created. Fresh provisioning uses a fixed local launcher for the pinned Node worker and leaves PowerShell execution policy unchanged.

The owner then registered `C:\ProgramData\EnterpriseAgentPythonBeta-7b21f004400041c19e96dee65e81e552`. Task Scheduler recorded exit 1 and zero running instances on its first start. The bundle contains the slot 1 approval with no worker claim or native result, and the Windows logs did not identify the startup error. Preserve both failed registrations and their records. Fresh provisioning captures launcher output in `diagnostics\worker.log` and runs a no-workload startup preflight before recording any qualification approval.

**Protected scheduled fixture passed.** The owner provisioned `EnterpriseAgentPythonBeta-d11e74af02c24ae986a7ddd1e0db2e20`. AgentUser passed startup preflight and two independently approved slots on the same registration. Both slots denied the owner-only canary, returned baseline/candidate/cancel/timeout exits `1/0/130/124`, and retained four verified signed observations apiece. Every observed job drained to zero and every fixture Python PID was absent. A read-only scheduler check confirmed the task is disabled with zero running instances and final exit 0. Owner evidence is in the bundle's `authority` directory. SHA-256 for `preflight.json` is `636a35ef9e338de7e3368e7bbd06050da1608b94477127c051621e3114df57d7`, for `verified-1.json` is `a8be9152d134b5fad4ecbfbed81e37ef3a1678fcaf4914aa404336cd18d931ef`, and for `verified-2.json` is `30a984d744394ef4bf1181d781c824925978af9f5549e75a596fef5a16b8b86b`. This closes the disposable scheduled fixture check. Full distribution pinning, non-loopback network denial, interrupted-request recovery and the two ordinary-repository acceptance runs remain separate beta gates.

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
