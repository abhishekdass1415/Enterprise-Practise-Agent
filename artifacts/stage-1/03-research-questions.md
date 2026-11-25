---
type: research-questions
repos: []
flow: research -> Stage 1 problem specification -> later QRSPI stages
---

# Research questions: Stage 1

Scope: descriptive prior-art research to inform the product boundary. No agent architecture selection or implementation. Lead with Python on Windows, Linux, and macOS and enterprise-contained inference.

## Starting sources

Use current official documentation and source code. Resolve moved repositories before citing; record source version or access date and platform limitations.

- Claude Code: https://code.claude.com/docs (permissions, managed settings, sandboxing, model-provider options).
- Codex CLI: https://github.com/openai/codex (policy, sandbox, configuration, project instructions).
- OpenCode: https://opencode.ai/docs and the draft pointer https://github.com/sst/opencode (verify current repository).
- pi: https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent
- oh-my-pi: https://github.com/can1357/oh-my-pi (consult only where it resolves a gap).

The original draft names these products as research pointers, not selected dependencies. Compare only relevant capabilities, not entire feature catalogs.

## Questions

1. **Repository and session boundaries.** How do the referenced agents identify a repository and associate session state with it? How do resume, parallel sessions, nested directories, and non-Git folders behave? Which facts help distinguish separate tasks from cross-repository work?
2. **Enterprise instructions and authority.** What organization, user, repository, and directory instructions exist? Which rules are enforceable policy and which are model instructions? Who can override them, and under what conditions?
3. **Approval and action boundaries.** How do current systems distinguish inspection, edits, command execution, destructive actions, and external effects? What is enforced outside the model, and how does enforcement differ across Windows, Linux, and macOS? What does undo actually restore or leave untouched?
4. **Execution environments.** How do the agents use host shells, virtual environments, containers, and installed toolchains? What Python support is explicit, and what comes from generic shell access? Which documented platform limitations matter to a three-OS pilot?
5. **Enterprise-contained inference and network access.** Which systems document internal model endpoints or self-hosted inference? What supporting services or telemetry can still leave that boundary? How do documentation fetching, shell networking, proxies, and domain restrictions differ? Distinguish documented support from unverified compatibility.
6. **Task control and evidence.** How do agents clarify vague tasks, report missing permissions or unavailable environments, and distinguish verified success from a partial result? What command outputs, diffs, transcripts, and audit exports exist, and what can they prove?
7. **Evaluation evidence.** What primary-source coding-agent evaluation methods measure correctness, elapsed developer time, and human intervention? What limitations affect applying those methods to real internal tasks? Identify options for a small representative pilot without inventing acceptance targets.

## Expected research result

A concise cited findings document, a platform/capability comparison where useful, and a short list of remaining product decisions. Findings do not constitute approvals. Defer detailed connector design, orchestration, memory architecture, and implementation planning.
