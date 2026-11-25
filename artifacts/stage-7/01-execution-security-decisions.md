---
type: design-decisions
repos: []
status: decisions-confirmed
date: 2026-11-14
---

# Execution and security boundaries

## Summary

Required enterprise isolation and policy controls are prerequisites for execution. If unavailable, block execution and explain the missing requirement instead of silently falling back to unrestricted operation. Filesystem access is limited to the selected repository and explicitly approved runtime, dependency, temporary and agent-state locations. Exact mechanisms and path permissions remain unselected.

## Confirmed by the user

| Area | Agreed requirement |
| --- | --- |
| Unavailable controls | Block execution and explain what is missing when required enterprise isolation or policy controls cannot run. No silent unrestricted fallback. |
| Filesystem scope | Limit access to the selected repository and explicitly approved runtime/dependency/temp/agent-state locations. Other repositories, personal files and credential stores require separate enterprise permission. |

Provenance: user accepted both recommendations in chat. These requirements govern read as well as write reach; exact read/write/deny rules require later specification. Approval of a location does not authorize every action there. Existing plan scope, preservation of user work, enterprise denials and task-tool restrictions still apply.

Blocking execution does not silently authorize a weaker mode. Whether a constrained read-only discussion remains available when a control fails is a later interaction decision; it must not be reported as executed verification.

## Existing related requirements

- Inference remains inside enterprise infrastructure.
- External access is restricted to enterprise-approved documentation and dependency sources; employee approval cannot override enterprise denials.
- Ordinary retrieved/tool content cannot grant authority; project preferences remain subordinate to enterprise restrictions.
- SQL validation uses approved local test databases or disposable fixtures. Shared database access is undecided; production operations are excluded.
- Cancellation, uncertain effects and no-progress stopping rules remain binding.
- Required OS families are native Windows/PowerShell, Linux and macOS; test actual enterprise language/OS combinations.

## Second decision round: approved

### Q3. Credentials and sensitive content

Approved requirement: where a tool needs credentials, use enterprise-approved credential handling and the minimum permitted access. Do not place credential values in model context, conversation, generated code or exported evidence. Sanitize outputs before exposing them to the model or user-facing logs; do not rely solely on asking the model not to print a secret. If required secret-handling controls cannot be met, block the affected action and report the limitation.

This is a desired security boundary, not an achieved guarantee of perfect secret detection. How to handle code that legitimately contains sensitive data, credentials already present in repository files, and residual redaction risks needs later threat-model and implementation work. Credential access is not granted by approving this behavior.

### Q4. Destructive effects require explicit scope

Approved requirement: never infer authorization to delete pre-existing files, discard uncommitted work, rewrite Git history, destroy a database/fixture or perform similarly destructive changes from a broad instruction such as 'fix' or 'clean up'. Explain the target and effect and obtain explicit approval, within enterprise policy, before acting.

A reviewed plan can satisfy this requirement if it explicitly names the destructive action and affected scope; avoid redundant prompts for the same valid authorization. Enterprise-denied actions remain blocked. Pre-approved cleanup of agent-created temporary artifacts may be allowed by policy; the specific lifecycle is not yet selected. No generic recursive deletion or broad cleanup command is approved by this question.

## Open technical work

Required-control definitions, OS isolation technologies, path permissions, subprocess/network enforcement, sensitive-output handling, credential mediation, approval binding, and failure modes require research/design and tests against actual pilot environments. Do not treat these behavioral requirements as proof of containment or prompt-injection immunity.

## Sources

User confirmations in this chat and Stage 1-6 contracts. Both rounds were accepted by the user in chat. These are product requirements, not achieved guarantees or new claims about a library or platform. No new skill, product code, sandbox configuration or Genesis initialization was applied.

