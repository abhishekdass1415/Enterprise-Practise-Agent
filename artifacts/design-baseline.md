# Design baseline and current review

Updated 15 November 2026.

## Current document

[Consolidated technical design](system-design/10-consolidated-technical-design.md) is the integrated review document. Its System Design section was approved on 15 November 2026. Program Design was also approved on 15 November 2026, with better-sqlite3 selected. The [detailed implementation plan](implementation/01-implementation-plan.md) was approved on 15 November 2026. P0 is in progress; scripts remain prospective until the corresponding product project exists. It reconciles current choices while preserving earlier documents as provenance.

## Confirmed direction

- Windows 11/native PowerShell initially; Windows 10/Linux/macOS outside initial delivery.
- Python primary, plus Rust, TypeScript, C, C++, C#, Java and SQL on actual employee toolchains. SQL uses approved local test databases/fixtures only.
- One local TypeScript/Node.js LTS/Ink-React application; a separately managed local model service on each developer machine.
- Approved, pilot-validated device-specific model configurations; no silent download/substitution. Hardware remains unknown.
- One coordinator, sequential tools, explicit plan-revision-bound approval and one writer per workspace.
- No repair-count cap; pause on no progress, blockers, cancellation or new approval needs.
- Local SQLite via better-sqlite3 for structured state, sanitized artifact files and readable evidence exports.
- Enterprise policy prevails; required controls fail closed. Small OS helpers permitted; IT may provision reviewed administrator-setup helpers. Coding tasks do not get administrator authority by default.

## Inputs and validation still needed

Actual Windows build/hardware, model/runtime qualification, native isolation selection/qualification, concrete enterprise policies and retention/access values, pilot toolchains/repos/tasks/SQL engines, and measured acceptance thresholds. Exact runtime/library/driver versions and code contracts belong to program design. Unknown values are not filled with fictional enterprise defaults.

## Source contracts

1. [Scope](stage-1/07-stage-1-problem-specification.md)
2. [Autonomy](stage-2/03-agency-and-autonomy-contract.md)
3. [Terminal interaction](stage-3/03-terminal-interaction-contract.md)
4. [Agent loop](stage-4/02-agent-loop-contract.md)
5. [Context/memory](stage-5/02-context-and-memory-contract.md)
6. [Tools/environments](stage-6/02-tools-and-environment-contract.md)
7. [Security](stage-7/02-execution-security-contract.md)
8. [Local inference](inference/03-local-inference-contract.md)
9. [Architecture decisions](system-design/02-architecture-decisions.md)
10. [Windows deployment](system-design/09-windows-first-deployment.md)

Earlier topic files may retain superseded open-choice wording. The latest explicit user decisions and the consolidated design identify the current baseline. The original stage numbering is our working organization, not a claim that a complete original curriculum was supplied.

## Next step and approval boundaries

The implementation plan is approved and P0 has begun. SPEC.md has been reviewed and approved; its actual approval is recorded in Genesis. The generated Genesis plan is checked (8 tasks, 25 requirements) and ready for its required execution-plan review. P0 remains incomplete because generated Genesis execution-plan approval and root setup verification are pending. The root Git repository is now initialized on main with the supplied empty origin; no commit or push has occurred. Development candidates passed the isolated dependency probe; fleet/model/isolation qualification remains open. QRSPI remains the overall workflow; Genesis is required later after an agreed plan. No product application code, root package, model downloads or sandbox provisioning has occurred. Workspace-local Genesis state and an isolated dependency probe now exist. See [P0 report](p0/01-setup-and-qualification-report.md).






