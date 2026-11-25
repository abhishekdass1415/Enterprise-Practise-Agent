---
type: request
repos: []
flow: question -> research -> system-design -> plan -> implement
---

# Stage 1: Enterprise coding agent

Status: curated working requirements; prior-art research completed in 05-research-findings.md. Research review decisions recorded in 06-research-review.md; remaining judgments are below.

## Request and scope

Turn the team transcript into a minimal, concrete Stage 1 problem specification: why the agent exists, where it operates, what is in scope, and what counts as success. Separate confirmed decisions from suggestions and unknowns. Later stages own detailed security, orchestration, context, tools, and implementation architecture.

Use QRSPI: Question, Research, System design, Plan, Implement. HumanLayer RPI supports the workflow. Genesis is required only after the plan is agreed; its source has not been supplied. Ask before using additional skills. Do not implement the agent yet.

## Working objective

Help enterprise developers understand an existing repository and complete bounded coding tasks faster, following enterprise standards and permissions and presenting verification evidence for human review.

## Confirmed requirements

| Area | Confirmed boundary |
| --- | --- |
| Users | Employees of software enterprises; initial task user is a developer. |
| Interface | Terminal UI is the intended direction in the original request. Detailed interaction design is deferred. |
| Tasks | Investigate bugs, implement small features or fixes, run relevant tests. |
| Personalization | Enterprise coding standards, repository instructions, approved tools, access policies, and approved internal documentation and workflows. Individual adaptation is deferred. |
| Projects | One selected repository per task; separate sessions can use different repositories. Coordinated cross-repository changes are deferred. |
| Human control | Investigate and propose a plan; get approval before editing or running commands that change state; execute approved bounded work and verification within enterprise policy. |
| Languages | Python primary; Rust, TypeScript, C, C++, C#, Java and SQL also require tested pilot support. Validate actual enterprise language/OS combinations. Specific toolchains/versions, combinations and SQL execution permissions remain open. |
| Operating systems | Initial pilot: native Windows 11/PowerShell only. Linux and macOS deferred by the latest user scope change. Windows 11 is confirmed; edition/feature release/build and any WSL need remain unspecified. |
| Inference | Must remain inside enterprise infrastructure. Hosting topology, models, and hardware are not selected. |
| External access | Only enterprise-approved documentation and dependency sources. Employees cannot override enterprise denials. |
| Remote Git | First pilot works in an existing local checkout and returns a diff plus verification evidence. Employees handle pushes and PRs; no remote Git connector is required for this pilot. |
| Policy ownership | Enterprise platform/security owns mandatory restrictions. Project leads set preferences only within those restrictions. |
| Evidence | Local, exportable record of task, approved plan, changes, commands, verification results, and unresolved limitations. Retention and access follow enterprise policy; central collection is undecided. |
| Completion | Present changed work and verification evidence for human review; report blocked or unverified work explicitly. |
| Exclusions | Deployment, production operations, autonomous merging, coordinated cross-repository changes. |
| Evaluation | Team nominates representative tasks and repositories for the agreed languages, with Python primary. Agree acceptance checks before evaluation; measure a human baseline before setting numerical improvement targets. Track completion time, correctness, and human rework. No task count is fixed. |

## Research exit

Produce cited findings that inform Stage 1 boundaries, then return unresolved product choices to the user. Research must distinguish documented capability, observed behavior, and inference. Do not infer an MVP feature from a competitor's feature list.

## Source record

- Original request and transcript: 00-original-transcript.txt (unaltered copy).
- Earlier research-question draft: 01-earlier-draft.txt (unaltered copy; recommendations are not approvals).
- Subsequent explicit user answers in this chat take precedence over both.
- https://github.com/humanlayer/skills
- https://github.com/mattpocock/skills/tree/main

## Outstanding judgments

- Pilot task set, repositories, supported Python toolchains, and acceptance thresholds.
- Who owns approved external sources and may authorize changes within enterprise policy; employee exceptions cannot override denials.
- Concrete enterprise policy contacts and approved policy values; authority and precedence are confirmed.
- Concrete retention/access policy values and whether central evidence collection is required; local exportable evidence contents are confirmed.
- Whether a review agent is needed; no multi-agent product feature is approved.
- What 'inside enterprise' permits for supporting services and telemetry; documentation/dependency access is restricted to enterprise-approved sources.

These are pending decisions, not missing permission to conduct descriptive research.








