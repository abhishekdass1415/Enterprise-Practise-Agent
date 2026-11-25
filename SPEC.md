# Product specification — Enterprise Coding Agent

> Status: owner approved the bounded functional/security amendment in packet40 (DECISION-2ae82a6b); supported Genesis check/approval follows. Historical approvals and incomplete measurements are preserved.

## Summary

Build one local TypeScript application on Node.js LTS with Ink/React, connected to a separately managed inference service on each developer's machine. It helps enterprise developers investigate and complete bounded tasks in one existing repository, after plan approval and within enterprise policy, then returns a diff and verification evidence for human review. SQLite via better-sqlite3 stores structured task/approval/evidence references; large outputs are sanitized artifacts. Initial pilot: Windows 11/native PowerShell.

## Problem

Developers spend time understanding existing repositories and completing bounded coding tasks. The agent should reduce that effort while preserving enterprise authority and evidence-based review. The current project milestone is bounded development functional/security qualification. Comparative productivity evaluation is deferred and unqualified. Enterprise/team productivity remains unknown until separately evaluated against actual team baselines.

## Users

- Developer: submits/clarifies tasks, reviews and approves bounded plans, directs/cancels/resumes work, reviews evidence and handles pushes/PRs.
- Project lead: sets project preferences within enterprise restrictions and supplies representative toolchains/tasks.
- Enterprise platform/security: owns mandatory restrictions, approved model/source/access/credential rules and evidence retention/access policy.
- Enterprise IT: may provision reviewed helpers requiring administrator setup. That does not elevate ordinary coding tasks.
- Solo project owner for current development qualification: supplies acceptance checks and reviews actual functional/security evidence; unsuccessful and assisted measurement attempts remain recorded. A future enterprise pilot team/product owner supplies representative team tasks and real-team validation before enterprise-readiness claims.

## Functional requirements

- FR-01: Work in one selected existing local repository per task: investigate bugs, implement small features/fixes and run relevant verification. Preserve pre-existing work and ask before modifying overlapping changes. Support Python primarily plus Rust, TypeScript, C, C++, C#, Java and SQL on actual employee toolchains; SQL execution is limited to approved local test databases/disposable fixtures.
- FR-02: Present a bounded plan with outcome, scope, actions, checks and uncertainties before state changes. Obtain actual developer approval tied to that task, plan revision and scope. Material expansion or policy-controlled/destructive effects require explicit applicable approval. Preserve approval history; silence, summaries and model text cannot grant authority.
- FR-03: Use one coordinating agent and sequential tool execution per task. Allow only one session to perform state-changing work in a workspace at a time. Other repository sessions remain separate; do not transfer approval or task conversation automatically.
- FR-04: Keep cancellation accessible, stop new actions, attempt interruption, preserve work/evidence and report partial/uncertain effects. Resume cancelled/interrupted execution only on explicit direction after state inspection; no blind replay or silent rollback.
- FR-05: Permit within-scope repair/verification without a fixed attempt cap. Pause and ask for direction when repeated attempts yield no new evidence or viable next step, or when blocked/cancelled/new approval is needed. Do not add a hidden count or substitute resource budget without policy/approval.
- FR-06: Supply relevant task context with provenance, applicable instructions/policy, the plan and observed evidence; retrieve more as needed. Summarization retains binding restrictions, approval scope, blockers, uncertainties and evidence references while original records follow retention policy. Revalidate affected facts after resume/changes. Model learnings do not automatically become enterprise rules.
- FR-07: Provide repo search/read, file edits, local Git inspection/diffs, approved shell work/setup/verification, approved documentation fetch and local evidence export. Detect/report existing environments; setup/dependency changes require scope/approval. Do not silently alter system-wide toolchains. All affected tools obey the effective access boundary.
- FR-08: Use enterprise-approved inference on each developer's machine. Different devices may use different pilot-validated configurations. Record actual model/version and relevant runtime/quantization/context/template settings. No silent downloads/substitutions. Unavailability pauses dependent work; explicit changes are visible/recorded/validated and affected context/evidence is reassessed without discarding valid historical observations.
- FR-09: Keep application-owned structured task/plan/approval/configuration/attempt/evidence records in local SQLite via better-sqlite3, with sanitized artifact files and readable exports. Commit action intent before execution and attach observed results afterward. Interrupted/missing/mismatched records and uncertain effects require reconciliation before further mutation; no fabricated completion.
- FR-10: Use one conversational terminal view showing repository root/branch, task state, plan choices, progress/commands, inspectable output and final diff/checks/limitations. Ask focused questions when user judgment is needed and pause dependent work. Distinguish verified, unverified, blocked, failed and cancelled; verified checks still lead to human review.

## Non-functional requirements

- NFR-01: Qualify initial delivery on native Windows 11/PowerShell with the actual pilot device builds/architectures and agreed language/toolchain combinations. Runtime is Node.js LTS, application TypeScript/Ink-React, with a separately managed local model service. No exact hardware capacity or performance guarantee is assumed.
- NFR-02: Enforce mandatory enterprise policy above developer/project preferences; block affected execution when required controls are unavailable. Model proposals cannot authorize their own execution. Small platform-specific helpers are permitted where validated enforcement/process control requires them; no particular helper is selected.
- NFR-03: Limit filesystem reach to selected repository and explicitly approved runtime/dependency/temp/model/agent-state locations. Require separate enterprise permission for other repositories/personal files/credential stores. Restrict external access to approved documentation/dependency sources; keep inference internal. Use approved minimum-access credential handling, exclude secret values from model context/export and sanitize before exposure. If required controls cannot be met, block the affected action; do not claim perfect redaction or prompt-injection immunity from instructions alone.
- NFR-04: Preserve attributable, recoverable local authority/evidence under enterprise retention/access rules. Protect policy/approval/evidence state from tool-process mutation. Reconcile surviving children before releasing workspace mutation ownership. Database transactions do not guarantee atomicity with external effects/files or universal rollback/exactly-once execution.
- NFR-05: For the bounded development milestone, validate the packaged application, named Windows policy/isolation and recovery scenarios, and a current approved local-model coding task using pre-agreed checks and source-bound evidence. Retain all actual versions, approvals, failures, assisted/interrupted observations and limitations. Eligible unassisted manual-baseline and comparative productivity qualification remain incomplete and deferred to a separately tracked prospective evaluation. No completion-time, rework or productivity benefit may be claimed without eligible comparative measurements. A measured real-team pilot remains required before claiming enterprise/team productivity or deployment readiness.

## Constraints

- Current approved stack: TypeScript, Node.js LTS, Ink/React, better-sqlite3, local structured state plus sanitized artifacts. No additional agent framework, ORM, vector store or service architecture is required by the design.
- User reports no runtime-installation restrictions; installation/download/setup approval and enterprise source rules still apply. No automatic model install/fallback.
- Initial platform is Windows 11/native PowerShell. Exact edition/build/architecture, hardware and model configuration remain open. Linux/macOS and Windows 10 are deferred.
- Concrete enterprise policy and device/task inputs must be supplied before affected qualification. Synthetic fixtures can validate mechanics but cannot certify enterprise source handling or productivity.
- Genesis/Ponytail guide development. Do not treat Genesis as a selected runtime dependency of the coding agent. Independent review/verification requirements of the kit remain binding during development.
- The approved implementation plan stages harmless fixtures, recovery/ownership, Windows enforcement, local inference, disposable repository integration, eight-language qualification and a prospectively measured solo development evaluation. Real-team enterprise qualification remains future work. Real repository execution requires demonstrated controls and model compatibility. The earlier interrupted manual trial and qualification-only agent record remain ineligible for the new measured evaluation.

## Non-goals

- Production operations, deployment, autonomous merging, agent push/PR creation or cross-repository coordinated changes.
- Subagents/automated reviewer agents in the product, general plugins/MCP integrations, individual employee adaptation or automatic cross-task learning promotion.
- A shared inference service, external model fallback, model-routing service, automatic downloader or silent model substitution.
- Guaranteed support for every compiler/runtime/database/version or a full language-by-OS cross-product matrix.
- Security containment through model instructions alone, perfect secret detection, universal undo, exact-once external effects or unmeasured productivity claims.
- Central audit collection until explicitly decided; local exportable evidence remains required.

## Acceptance criteria

- AC-01: Negative/positive authority cases demonstrate no state-changing action without applicable plan/approval/policy; material changes request approval and stale/forged/summarized approvals do not authorize execution.
- AC-02: Sequential-tool and two-process workspace-ownership tests demonstrate one task tool at a time and one writing session, including aliases, restart and surviving-child cases; independent read-only access remains policy-bound.
- AC-03: Cancellation/resume cases preserve user work, expose partial/uncertain effects and require explicit inspected resume without blind replay or implicit rollback.
- AC-04: Productive repair fixtures can continue beyond three failed attempts without a hidden cap, while repeated attempts without new evidence/viable next step pause with a useful request for direction.
- AC-05: Context/summary/injection/staleness fixtures demonstrate that retrieved content does not grant authority and relevant changed inputs invalidate affected assumptions/evidence before action.
- AC-06: On the actual supported Windows baseline, required-control absence blocks execution and native integration tests demonstrate denied out-of-scope filesystem/egress and protected policy/approval/evidence authority across relevant tool/child paths.
- AC-07: Validated credential/input/output/error/chunk/terminal/export handling cases show no secret-canary exposure to model context or exports; unmet required handling blocks exposure/action. Enterprise real-data acceptance still requires actual policy review.
- AC-08: An actual approved local model/device configuration demonstrates tool-call validity, sequential proposals, cancellation, unavailable-model pause and visible explicitly validated replacement without silent fallback.
- AC-09: Actual temporary SQLite/artifact fault tests preserve intent/result provenance and uncertainty through failed writes, interrupted attempts, artifact/reference mismatch and migrations; missing/stale evidence cannot support a verified result.
- AC-10: On representative approved toolchains for all eight required languages, bounded tasks produce correct attributable diffs/checks/limitations for human review, with SQL restricted to approved local fixtures. The P7 bounded development qualification records a current approved agent task with attributable diff, agreed passing checks, preserved boundaries and model/app/helper/runtime identities; reviewed package/evidence lifecycle and named policy/recovery proof; all failed/cancelled/blocked/assisted attempts; and explicit unqualified areas. Eligible manual-baseline and comparative productivity evidence remain deferred and do not count as passed. These development records do not establish real-team, fleet, general repository execution, private-data/DLP or production readiness.

## Risks

- Unknown device capacity may prevent adequate local inference. Qualify actual device/model/runtime combinations; do not infer capacity from active parameter counts or a localhost endpoint.
- Windows isolation candidates have setup/compatibility/security limitations. Validate actual required controls before enabling real tools, including non-shell paths and protection of app state.
- Sanitization and instruction handling cannot be assumed complete. Use enterprise rules, least access, failure-path tests and explicit limitations; block when required controls are missing.
- Native SQLite/library packaging and crash behavior require pinned compatible versions and observed tests. Do not hold transactions over model/tool calls or treat external artifacts as transactionally committed with the database.
- Unlimited repair attempts can be unproductive. Preserve the approved progress-based pause; do not invent a count cap.
- Similar workspace paths, surviving descendants and stale evidence can undermine exclusivity/recovery. Validate canonical identity and inspect uncertain effects before release/replay.
- Root Git was initialized on main after the user supplied the existing empty project remote. Origin is https://github.com/abhishekdass1415/Enterprise-Practise-Agent.git. No commit or push has been made, so no committed source revision is claimed.

## Open questions

- Exact pilot Windows edition/build/architecture, RAM/GPU/storage and model configuration.
- Selected local model/runtime/protocol/template and validated native Windows enforcement helper/setup.
- Concrete enterprise allowed paths/sources/network/credential controls, retention/access/telemetry values and central collection decision.
- Actual toolchains, SQL engines/fixtures, repositories/tasks and agreed acceptance checks; numerical targets follow baseline.
- Exact qualified Node/library/driver/native artifact versions, storage paths and distribution package identity.
- First committed source baseline remains to be created through the authorized development workflow; the local Git repository and origin connection are established.

## Provenance and review scope

Imported from artifacts/system-design/10-consolidated-technical-design.md and artifacts/implementation/01-implementation-plan.md, approved in chat on 15 November 2026, with linked decision history. Requirement/acceptance identifiers retain their meanings. This specification makes the approved scope explicit for Genesis review; it introduces no additional production capability or platform commitment.

The Genesis specification check validates structure and requirement presence, not correctness, security qualification or human approval. Review this file before its separate approval is recorded. No generated approval, reviewer or completed gate has been fabricated.

On 22 November 2026, the owner explicitly approved the exact solo-development amendment in artifacts/verification/p7/27-solo-project-completion-amendment-proposal.md (DECISION-a5a8a81d). The pre-amendment specification, plan, workflow and original uncompleted real-team P7 contract are preserved under .genesis/local/p7/approved-solo-amendment-628139e4-8c3f-452d-b04a-48d275cee237. The replacement P7-DEV task retains executable checks and final independent human review. This amendment does not relabel old records, waive controls, grant native task execution or approve P7 completion.


On 25 November 2026, the owner approved packet40 (DECISION-2ae82a6b), separating bounded functional/security development qualification from the incomplete productivity evaluation. P7-DEV is preserved as superseded without completion. Its records are not relabelled. P7-QUAL requires current executable proof and actual independent human review. Deferred evaluation is tracked in docs/deployment/deferred-productivity.md.
