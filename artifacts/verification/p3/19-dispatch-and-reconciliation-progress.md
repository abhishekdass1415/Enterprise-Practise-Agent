# Application dispatch and explicit reconciliation

## Actual cross-account result

The owner provisioned the fixed task at `2026-11-16T10:43:55.7617945Z`. The normal-account application driver subsequently completed with `status: drained`, primary exit 0, activity `8c2056f6-a822-46dd-a462-714529f60616`. The invoking shell explicitly checked that its token was not elevated before running the driver.

Protected owner verification at `2026-11-16T10:44:54.5724992Z` passed all thirteen checks. The synthetic registry value was removed and removal confirmed. Read-only independent inspection confirmed that the exact temporary task is absent, SQLite has zero current owners, and one archived activity is `exited` with stage `scheduled-owner-verified` and the matching nonce. The executable read-only check is `inspect-application-ownership.mjs`.

Bundle `1d4cfaa4c50a461b82cb64f1f54c2d87` is complete; do not reprovision or replay it. Earlier prepared/pending cross-account statements below are historical and superseded by this result. This proves the fixed application-to-AgentUser qualification path, not a production general-command dispatcher, cross-controller recovery or final P3 qualification.

## Implemented and checked

Five application tests pass, alongside all fifteen existing recovery/ownership regressions, TypeScript typechecking, application/test builds and the updated authoring-identity native suite. The current native report is `C:\Users\acer\AppData\Local\Temp\epa-native-suite-yfm5x5\reports\result.json`.

The legacy trusted-leaf observer now accepts only an untouched leaf intent. It cannot attach an unrelated child to a supervised-job or scheduled activity and clear that activity's uncertainty. A regression test attempts this bypass after cancellation and confirms rejection.

JobHost now accepts the single literal `cancel` message through its controller-only standard-input pipe. The workload inherits no handles. The helper terminates and drains the job, then emits an attributable cancellation/drain result. Application cancellation still leaves ownership pending. `reconcileStoppedJob` explicitly resolves only a drain observation already validated and persisted by the same live controller. It accepts no caller-supplied success boolean or worker report and is single-use. Unknown intents, missing results and unrelated IDs remain blocked. This is not crash recovery by a new controller.

Current helper source SHA256: `EBB01F9D14105BE0657B9A58E6ADFD9AB6DC6063AA754CE8DF13AA14CB14DF72`; executable SHA256: `1A819809AAA807DAE5D8FEB83BE1D20E7B07367C039C3A75BA2C796A870866E5`. Earlier AgentUser reports remain evidence for their historical helper bytes, not this new version.

## Application-to-AgentUser fixture bridge

Implemented `WorkspaceLease.runScheduledFixture` and a normal-owner qualification driver `run-application-dispatch.mjs`. The application acquires the selected disposable Git workspace through its SQLite registry, checks the protected bundle/script pins and fixed task target, persists intent before task start, waits for the worker, invokes the protected owner verifier, cleans up the task and only then resolves its activity. Failures or interrupted effects retain ownership. A preflight failure with no intent can release the empty lease. The bridge accepts only six fixed operations against its own staged bundle/task; it cannot register tasks, elevate, accept command text or handle credentials.

This application path has been built and its invalid-binding preflight is tested. Its actual cross-account happy path is **not yet executed**. No mocked task result is claimed as qualification. The fixture API does not authorize production coding actions or replace the outstanding enterprise-provisioned general dispatcher, effective policy/current-plan checks and cross-account crash/resume reconciliation.

## Reviewable provisioning step

Fresh prepared bundle: `C:\ProgramData\EnterpriseAgentP3-1d4cfaa4c50a461b82cb64f1f54c2d87`.

Its owner-only `authority\launch-agentuser-task.ps1` has SHA256 `C71621E75CB71A69BB323BDBD318C6561EBAD4B913CF1DCEE89C18D8FF9018B6`. The protected receipt additionally pins the staged application bridge and verifier. No task has been registered and no worker has started for this bundle. Its exact synthetic registry canary remains pending verification/cleanup.

The proposed `-ProvisionOnly` operation, run by the normal owner in administrator PowerShell, creates exactly `EnterpriseAgentP3-1d4cfaa4c50a461b82cb64f1f54c2d87`. Its action is the fixed protected Node suite under the non-administrator AgentUser, using an existing signed-in session, no password, no triggers, one instance and a one-minute fixture execution limit. It does not run the suite. The task remains available for the normal-account application to start once; the bridge then disables further starts and removes this exact task only after successful owner verification. No persistent worker service, startup trigger, machine policy, account privilege or arbitrary-command endpoint is added.

After the owner's provisioning result, run `node artifacts/verification/p3/run-application-dispatch.mjs` from the repository in the normal, non-elevated owner context. Do not manually run the worker first; that would consume the one-shot fixture outside the application ownership path. Inspect uncertainty instead of rerunning an attempted launch.

Provisioning is a new explicit mode and has been parsed/previewed, not executed. If provisioning or normal-account task permissions fail, inspect that exact result and preserve the task/intent/canary evidence; do not fall back to running the application elevated or executing tools as the owner.

## P3 status

P3 remains incomplete. This fixed application fixture is the next evidence step. Production approval/policy binding, protected general dispatch and crash/resume reconciliation, acceptance/validation of the proposed baseline, unavailable remote/service-mediated network fixtures, fresh mandatory gate proof and final human review remain open. The user is the designated security/baseline owner. No implementation self-check, administrator provisioning action or request to continue counts as independent final review.
