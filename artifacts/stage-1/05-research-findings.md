---
date: 2026-11-14
timezone: Asia/Calcutta
type: research
repos: []
flow: research -> Stage 1 problem specification -> later QRSPI stages
status: complete
topic: Enterprise coding agent Stage 1 prior art
tags: [research, enterprise, scope, evaluation]
---

# Stage 1 research: bounded coding work needs explicit enterprise boundaries

## Scope and method

Answers the seven questions in [03-research-questions.md](03-research-questions.md). This is documentation-led prior-art research, not a runtime certification or a recommendation to adopt a harness. Official documentation, repository documentation, one shell implementation, and primary evaluation studies were reviewed on 14 November 2026. Repositories were not cloned or pinned to commits; `repos: []` indicates no pinned checkout. Links to `main` are moving references. No enterprise code, credentials, model endpoint, or policy was inspected.

Two read-only research investigations covered Claude/OpenCode and pi/evaluation; the main investigation covered Codex and reconciled findings. No additional workflow skill was applied. The HumanLayer research document and review references guided the format. Its final-answer template could not be retrieved.

The only runtime checks were local `codex --help` and `codex --version`: both exited 0, identifying `codex-cli 0.169.0-alpha.11.1`. They emitted access-denied warnings for temporary PATH aliases/cleanup. These checks establish available CLI flags, not security or model compatibility. No agents, inference, product tests, or sandbox tests were run.

## Main findings

The prior art distinguishes repository/session identity, model instructions, approval controls, and execution isolation. These are separate mechanisms. A project directory is not necessarily a filesystem boundary; an instruction file is not immutable policy; a local client is not proof of internal inference.

The evidence supports researching a bounded repository workflow without choosing orchestration, connectors, or memory architecture now. No researched product was shown to satisfy all enterprise requirements merely by installing it.

## 1. Sessions commonly follow working directories, which are not universal repository identities

| Product | Documented behavior | Boundary or uncertainty |
| --- | --- | --- |
| Claude Code CLI | Saved project-directory conversations; continue/resume/branch and JSONL transcripts under `~/.claude/projects/`. | Transcript identity normally follows working-directory paths; auto-memory identity follows Git repositories and shares across worktrees/subdirectories. These are distinct. |
| Codex CLI | Local repository work, resume, fork, an explicit working root, additional directories, and managed worktrees. | Local help confirms flags; exact storage/database identity was not traced. Worktree support does not imply coordinated cross-repository changes. |
| OpenCode V2 | Current/passed project directory, persistent sessions owned by a per-user server, with standalone mode and export. | Exact database project identity and non-Git association were not verified. |
| pi | Sessions record an original cwd; continue uses that directory's sessions; resume normally restores the recorded directory. | A conversation branch does not establish filesystem rollback or repository containment. |

Sources: [Claude sessions](https://code.claude.com/docs/en/sessions), [Claude memory](https://code.claude.com/docs/en/memory), [Codex CLI](https://learn.chatgpt.com/docs/codex/cli), [OpenCode CLI](https://opencode.ai/docs/cli/), [OpenCode commands](https://opencode.ai/docs/cli/commands/), [pi sessions](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sessions.md).

**Inference:** the agreed one-selected-repository-per-task boundary must be a product contract. It cannot be inferred from choosing a cwd-based session store. Nested folders, worktrees, resume, and non-Git locations need later acceptance cases.

## 2. Project instructions guide a model; enterprise policy constrains supported operations

Codex loads global instructions followed by project-root-to-cwd instruction files. `AGENTS.override.md` takes priority over `AGENTS.md` within a directory; without a detected project root it checks the current directory. This describes prompt assembly. Admin requirements separately constrain supported configuration, including execution permissions, approval choices and integrations. Managed defaults and mandatory requirements are different. [Codex instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [managed configuration](https://learn.chatgpt.com/docs/enterprise/managed-configuration).

Claude documents both `CLAUDE.md` and current `AGENTS.md` support. Its memory documentation explicitly distinguishes instruction context from guaranteed compliance. Managed permissions and sandbox settings are separate controls. [Claude memory](https://code.claude.com/docs/en/memory), [permissions](https://code.claude.com/docs/en/permissions).

OpenCode V2 reads instruction files and offers managed configuration. Its policy layer can restrict providers and integrations independently of per-agent permissions. Policies are allow/deny decisions that tighten what would otherwise be permitted; unmatched policy actions allow. Unmatched tool permissions instead ask. These defaults must not be conflated. [Instructions](https://opencode.ai/docs/instructions/), [configuration](https://opencode.ai/docs/config/), [policies](https://opencode.ai/docs/policies/), [permissions](https://opencode.ai/docs/permissions/).

Pi loads user/project instructions and has project trust controls. Its security documentation says the process runs with the launching account's permissions and does not ask for every tool call. Project trust gates executable project resources, not all tool effects. No immutable enterprise-policy tier was established. [Pi configuration](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/configuration.md), [pi security](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/security.md).

**Inference:** standards in a repository file and mandatory enterprise restrictions need different acceptance criteria. Naming a platform/security policy owner is still a product decision.

## 3. Three-OS availability does not establish three-OS enforcement parity

| Product | Documented execution/isolation | What remains unproven |
| --- | --- | --- |
| Codex | macOS Seatbelt; Linux/WSL bubblewrap or a bundled helper requiring suitable user namespaces; native Windows sandbox options. Spawned command descendants inherit boundaries. | Effective guarantees on pilot devices; fallback configuration; tool and network behavior under enterprise restrictions. |
| Claude Code | Built-in shell sandbox on macOS, Linux and WSL2. Native Windows shell execution lacks that built-in sandbox. File tools, hooks and MCP are outside its shell sandbox. | Equivalent containment of all tool paths; native Windows suitability for the agreed requirement. |
| OpenCode | Windows/macOS/Linux availability and harness permission rules. | A general OS-enforced sandbox across all three was not verified. |
| pi | Windows/macOS/Linux installation and local shell tooling; explicitly runs with account permissions. | Built-in enterprise isolation was not established. External containment would be a later design decision. |

Sources: [Codex sandbox](https://learn.chatgpt.com/docs/sandboxing), [Codex Windows sandbox](https://learn.chatgpt.com/docs/windows/windows-sandbox), [Claude sandbox](https://code.claude.com/docs/en/sandboxing), [OpenCode documentation](https://opencode.ai/docs/), [pi README](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/README.md), [pi security](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/security.md).

Current Codex Windows documentation distinguishes MXC, elevated fallback, and unelevated fallback. The latter has weaker network isolation and lacks deny-read paths. Device capabilities and policy affect availability. This is a documented limitation, not a tested result here.

An approval grants permission to attempt an operation. It does not make the operation reversible or safe by itself. OpenCode's current shell scanner can split compound commands for permission checks; this is harness behavior, not proof that every possible program effect is contained. [OpenCode permissions](https://opencode.ai/docs/permissions/).

## 4. Undo restores a defined subset of state

Claude checkpoints cover its supported file-edit paths; shell changes to files not already tracked are outside restoration coverage. OpenCode snapshots are best effort and scoped to the active directory in a Git worktree; exclusions include ignored files, some large untracked files, Git metadata, database changes and process effects. Non-Git undo can restore conversation history without restoring files. Pi conversation branching preserves history, without establishing universal file rollback. [Claude checkpointing](https://code.claude.com/docs/en/checkpointing), [OpenCode snapshots](https://opencode.ai/docs/snapshots/), [pi sessions](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sessions.md).

**Inference:** neither 'not pushed' nor 'has undo' establishes reversibility. File edits, external writes, remote operations and database effects need separate treatment in later policy design. The earlier draft's blanket irreversible-overwrite category should not be adopted without refinement.

## 5. Python work generally uses the available execution environment

Codex documents running locally installed developer tools. Pi's shell implementation spawns a child with a cwd/environment and reports exit code, duration and output, including truncation information. Its current tools include PowerShell as well as Bash; old Bash-only descriptions are stale. These sources do not establish automatic Python toolchain selection or virtualenv creation. [Codex CLI](https://learn.chatgpt.com/docs/codex/cli), [pi settings](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/settings.md), [pi shell implementation](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/tools/bash.ts).

Python's own documentation describes `venv` as an interpreter/package environment. **Inference:** dependency separation is a different concern from restricting filesystem and network effects. [Python venv](https://docs.python.org/3/library/venv.html).

The draft's language-agnostic direction is plausible at the shell interface, but it does not demonstrate equal task quality or supported toolchains across languages. Python versions, environment managers, dependency sources and test commands for the pilot remain unspecified.

## 6. Internal model endpoints are documented, but endpoint choice alone does not prove containment

| Product | Documented model routing | Limits of this finding |
| --- | --- | --- |
| Codex CLI | Local OSS provider options include Ollama and LM Studio; custom provider/base-URL configuration exists. | Does not prove every internal model supports the required protocol or coding behavior. |
| OpenCode | Local model discovery and compatible endpoints, including Ollama, LM Studio and vLLM. | Discovery and tool capability are separate; model-specific compatibility needs verification. |
| pi | Configurable compatible local model endpoints, including llama.cpp and other local servers. | Its docs warn compatibility cannot be assumed from an API label alone. |
| Claude Code | Enterprise gateway and cloud-provider routing. | The reviewed sources do not establish arbitrary internally hosted open-weight inference. A gateway may forward to an external provider. |

Sources: [Codex configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference), [OpenCode models](https://opencode.ai/docs/models/), [OpenCode providers](https://opencode.ai/docs/providers/), [pi models](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/models.md), [Claude gateways](https://code.claude.com/docs/en/llm-gateway), [Claude model configuration](https://code.claude.com/docs/en/model-config).

Separate paths can include model traffic, telemetry, web tools, catalogs, updates, extensions and uploads. Codex exposes distinct log/trace/metrics exporters and content controls. Claude documents telemetry and WebFetch hostname preflight traffic independently of model routing. Pi documents catalog fetching and explicit session-sharing upload paths. No exhaustive zero-egress certification was performed. [Codex reference](https://learn.chatgpt.com/docs/config-file/config-reference), [Claude data usage](https://code.claude.com/docs/en/data-usage), [pi models](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/models.md), [pi sessions](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sessions.md).

Codex documents command network enforcement separately from web search and client/model traffic. Enabling network access and enabling destination enforcement are distinct controls. Corporate proxy/certificate support in Claude and OpenCode establishes routing compatibility, not a universal shell domain allowlist. [Codex approvals/network](https://learn.chatgpt.com/docs/agent-approvals-security), [Claude networking](https://code.claude.com/docs/en/network-config), [OpenCode networking](https://opencode.ai/docs/network/).

**Inference:** 'inference inside enterprise' is a confirmed requirement; permitted external documentation fetching or updates remain separate user decisions. Internal endpoint support is a feasibility signal, not evidence of acceptable quality, hardware fit, or complete privacy.

## 7. Logs provide evidence, but the final claim still needs an acceptance check

Codex non-interactive JSONL events include turns, items, failures and errors. Claude saves local transcripts; OpenCode documents export; pi JSONL records include model choices and tool results, with local export options. None of these formats proves by itself that a task met its requirements or captured every external effect. [Codex JSON output](https://learn.chatgpt.com/docs/non-interactive-mode), [Claude sessions](https://code.claude.com/docs/en/sessions), [OpenCode commands](https://opencode.ai/docs/cli/commands/), [pi session format](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/session-format.md).

Question/plan interactions exist in prior art, but the reviewed material does not establish a universal deterministic rule for recognizing every vague request or reporting every blocker. That behavior needs product examples and later evaluation. Missing credentials, unsupported toolchains, failed verification, and incomplete tasks should remain distinguishable outcomes rather than being silently filtered out of a pilot. This is a research synthesis, not a newly approved logging specification.

## 8. Correct patches and developer productivity require separate measurements

SWE-bench presents a repository and issue and evaluates proposed patches with repository tests. Its evaluation guide distinguishes a completed evaluation run from a resolved task and records patches, execution output and reports. This is a useful reproducible task format; its resolved rate is not an employee-time metric. [SWE-bench overview](https://www.swebench.com/SWE-bench/), [evaluation guide](https://www.swebench.com/SWE-bench/guides/evaluation/).

METR's July 2025 randomized study involved 16 experienced contributors and 246 tasks in familiar repositories. In that setting AI access increased completion time by 19%, despite perceived speedup. The authors explicitly caution against broad generalization. Its February 2026 update calls newer estimates unreliable because of selection effects and difficulties measuring concurrent-agent work. Neither result establishes this enterprise agent's future productivity. [2025 study](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/), [2026 update](https://metr.org/blog/2026-02-24-uplift-update/).

**Measurement options for later agreement:** record task/repository snapshot, OS/toolchain, model/harness version, permissions, acceptance criteria, human active time, wall-clock time, agent waiting time, corrections/review rounds, and final correctness. Include prompt preparation, review, rework and verification in human time. Compare balanced or randomized representative tasks to reduce selection bias; repeating the identical task with the same person introduces learning effects. Report blocked and failed attempts separately. A small feasibility pilot cannot substantiate broad enterprise productivity claims. These are proposals; task counts and targets remain unapproved.

## Source versions and evidence limits

- OpenCode's old `sst/opencode` pointer now redirects to [anomalyco/opencode](https://github.com/anomalyco/opencode). Current docs describe V2; V1 permission examples are not interchangeable.
- pi's old `badlogic/pi-mono` pointer now redirects to [earendil-works/pi](https://github.com/earendil-works/pi). Current docs have PowerShell, MCP and trust features; older minimal-core descriptions require checking.
- OpenAI documentation URLs redirected to ChatGPT Learn. The old `/codex/security/` URL now describes the separate Codex Security product; this research uses agent-approval and sandbox pages instead.
- No code test suite was reviewed or executed. The single pi shell file was inspected as supporting implementation evidence; its associated test coverage was not traced. All broader capabilities remain documentation claims.
- Exact OpenCode project IDs/storage, Python environment discovery, exhaustive outbound inventories, model/hardware performance and platform enforcement under enterprise policy remain unverified.
- oh-my-pi was not needed to resolve a Stage 1 gap; extending the catalog would not settle the remaining product decisions.

## Stage 1 decisions that research cannot make

1. Whether enterprise-owned machines may fetch approved public documentation/dependencies/updates, and who can grant exceptions.
2. Whether the initial agent is local-repository-only or must create remote branches/PRs.
3. Who owns mandatory policy, and how project preferences relate to it.
4. Whether Windows means native PowerShell, WSL2, or both; which OS versions and Python toolchains the pilot covers.
5. What evidence must be retained, by whom, for how long, and whether central collection is necessary.
6. Pilot task set, representative coverage and numerical success thresholds.

The next deliverable is a reviewed Stage 1 problem specification using confirmed requirements and explicit pending choices. Detailed security mechanisms, model selection, orchestration and Genesis remain in later stages. Research does not approve the earlier draft's connector, autonomy modes, storage layout, product name or review-agent choices.
