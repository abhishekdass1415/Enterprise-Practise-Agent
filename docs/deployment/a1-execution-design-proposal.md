# A1 reusable constrained execution — design proposal

Status: design begun at owner request. A0 completion and validation remain pending. This proposal does not enable execution or broaden historical qualification permissions.

## Outcome

Replace bespoke per-task qualification bundles with a reusable reviewed execution path for bounded public Python repository tasks on the supported Windows development baseline. A developer approves an exact plan; the application dispatches only actions permitted by that plan and current enterprise policy, then returns changes and evidence.

## Reuse and boundaries

Reuse the existing standard AgentUser identity, pinned native helpers, process-job termination, workspace ownership and durable action/evidence concepts. Review the actual implementations before extracting shared components. Keep the coordinator's local inference connection separate from native tool networking, which defaults to deny. No model proposal can register tasks, approve actions or change policy.

## Proposed execution contract

1. IT/owner provisions a reviewed worker installation once, including immutable worker/helper code and protected policy/state locations. Ordinary tasks do not request administrator execution. Define installation identity, ACL checks, update/rollback and removal before implementing provisioning.
2. Each task receives a unique protected manifest binding repository identity, approved plan revision, model configuration, policy revision, allowed read/write paths, exact executable/arguments/working directory, environment and verification checks. No arbitrary shell interpolation. Changes outside that scope require a new reviewed revision.
3. The application validates the manifest and current policy before dispatch. Acquire exclusive workspace ownership before writes. Inspect existing work and require explicit authorization for overlaps. Reject linked/ambiguous paths and recheck file identity/hash immediately before writes.
4. Keep a durable action intent before dispatch; attach independently observed results. A timeout/disconnect is uncertain until worker/process/filesystem state is reconciled. Never replay uncertain effects automatically.
5. Cancellation and revocation prevent new actions, expire the worker lease, interrupt the active job, drain descendants and preserve changes/evidence. Keep ownership until actual drain. Resume requires explicit direction, inspected current state and still-valid scope/policy.
6. Tools initially comprise bounded search/read, exact file replacements, local Git inspection/diff and explicitly approved test commands. Test execution is a state-changing capability: it requires isolated scratch/dependency/temp locations and can run untrusted repository code. Qualify it separately from read-only intake.
7. Runtime/dependency paths are readonly and inventoried; scratch writes are explicit. Secret handling and sanitized outputs must fail closed when required controls are unavailable. Public/nonconfidential repository scope remains in force until private-data controls are separately qualified.

## Required design decisions before implementation

- Protected installation and per-task protocol: authenticate the coordinator/worker records and prevent standard worker modification of approvals, policy, executable code and evidence authority.
- Repository access: validate a direct-workspace boundary that protects employee files and Git metadata while supporting task edits, without copying arbitrary credentials or trusting repository instructions.
- Supported test commands: define executable resolution, argument parsing, environment filtering, working directories, dependency inventory and network behavior without general shell execution.
- Recovery: define exact state transitions for uncertain launch, worker/coordinator loss, partial edit, policy revocation, interrupted verification and cleanup failure.
- Platform support: bind the actual supported Windows/helper/runtime baseline and specify how drift blocks or triggers requalification.

## Acceptance scenarios

Positive bounded edit/test/diff; unauthorized path or command; path/link race; staged/unstaged overlap; concurrent session; malicious repository instruction; policy denial/revocation; lost worker/coordinator; cancellation/timeout and descendant termination; stale approval/model/runtime; partial writes; uncertain result reconciliation; evidence tampering; setup/update/uninstall preservation. Each requires observable evidence and a matching executable gate where feasible. Actual Windows tests and independent human review are mandatory before claiming reusable native execution.

## Sequencing

Complete A0's approved completion plan. In parallel, review this design and resolve the decisions above through code inspection and narrowly scoped experiments. Then generate a bounded A1 implementation plan with precise files, requirements and gates for owner approval. Do not activate A1 execution implementation merely from this design draft.
