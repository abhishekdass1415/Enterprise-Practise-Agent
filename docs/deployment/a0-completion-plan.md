# A0 consolidated completion plan

Owner requested all seven remaining A0 items be planned together before A1. This plan completes the current planning-only milestone. Approval to perform the work does not establish passing evidence or final review approval. A1 requires its own execution design and contract.

## 1. Restart inspection

Add read-only inspection of persisted alpha task history: task identity, repository/model/context binding, revisions, approvals, cancellation and unresolved work. Opening saved state must not create approval, call inference or launch actions. Preserve incompatible schema records and report unsupported versions rather than migrating silently. Explicit task selection is required; another repository cannot inherit approval.

Acceptance: inspection of approved/cancelled/interrupted tasks preserves database bytes; wrong repository, missing state and unsupported schema report actionable errors. Automatic execution remains unavailable.

## 2. Terminal workflow

Test the full task → selected context → model plan → changes/new revision → approval flow. Serialize input and model work; keep cancellation responsive. Prevent late inference results from overwriting cancellation or writing after database closure. Preserve approved/final outcomes on quit. Render concise progress without repeatedly printing the complete plan on every keystroke. Provide clear missing-repository and model-setup directions.

Acceptance: deterministic terminal tests cover each transition, input during inference, Ctrl+C, model failure, revision review and final quit. Questions block approval until a revised plan resolves them.

## 3. Context and policy boundaries

Validate repository identity on each context/review operation. Reject links, protected paths, ignored/untracked files, invalid UTF-8, binary/oversized files and credential material. Keep limits explicit. Recheck current selected-file hashes and actual model identity before approval. Treat source and model instructions as evidence without authority. Review configuration provenance and ensure user-provided context cannot override application restrictions.

Acceptance: adversarial path/link/secret-canary/injection cases and repository/model drift tests pass; denied content never reaches the mock inference server. Existing source files and Git index remain unchanged. Public/nonconfidential scope remains explicit; this does not qualify private-data DLP.

## 4. Installed package

Expose planning and inspection commands through the installed entrypoint, with documented state/configuration locations and prerequisites. Verify these commands do not require development artifact scripts. Use the existing offline package lifecycle harness and preserve unrelated state during uninstall.

Acceptance: clean disposable installation can inspect prerequisites, open a synthetic/public repository, complete mocked planning/review, inspect saved records and uninstall while preserving records. Unsupported runtime/platform fails clearly without downloads or fallback.

## 5. Approved real-model demonstration

Prepare a harmless public repository and separately reviewed alpha model configuration referencing the existing approved runtime/model digest. Check current Windows/runtime identity; report drift before testing. Show exact task, selected content and checks before the owner runs the installed terminal workflow. No helper provisioning, package installation, model download or repository edit is authorized by this demonstration.

Acceptance: actual local model produces a valid QRSPI plan; owner requests a revision and reviews/approves the current plan; saved records bind task/context/model/revision. Repository content and Git metadata are preserved. Retain failed attempts and limitations. Model availability problems require setup direction, not substitution.

## 6. Final executable gates

After code and documentation stabilize, run `npm.cmd run typecheck`, `npm.cmd run test:alpha`, and `npm.cmd run verify:package` through Genesis A0 gates. Include all new tests in the alpha command. Check that receipts bind final sources and package. Re-run only gates made stale by subsequent changes. Record the actual installed-terminal/model observations alongside automated evidence.

Acceptance: all mandatory executable gates pass with current receipts; no missing/skipped/stale proof is counted as passing. Historical P7 evidence remains historical qualification, not evidence for changed A0 code.

## 7. Human review and completion

Create a concise A0 review packet listing implemented behavior, commands, artifact references, test results, preservation evidence and limitations. Request actual owner review after passing checks. Record that approval using the independent-review gate and complete A0 through the supported Genesis CLI, then checkpoint. Do not treat the earlier permission to perform these seven steps as approval of their future results.

Acceptance: Genesis records A0 done only after its current executable and review gates pass. Report any unresolved blocker explicitly.

## Order and dependencies

Implement restart inspection and terminal state handling first. Validate context/policy boundaries before package testing. Complete package integration before the actual model demonstration. Stabilize sources, run final gates, then obtain final review. Tests should be added with each behavior rather than postponed to the final gate run.

Use the existing approved A0 scope; any necessary scope expansion must be documented before dependent changes. No new dependencies are currently proposed. The next milestone is A1's reusable constrained execution design; its implementation starts only after a separately approved contract and generated plan.
