---
type: behavior-contract
repos: []
status: consolidated-from-confirmed-decisions
date: 2026-11-14
---

# Context and memory contract

## Summary

Supply the model with relevant task context and retrieve more as needed. Preserve task records for explicit resume under enterprise retention/access rules. Summaries can shorten older discussion, but cannot create approval or turn uncertain claims into facts. Retrieved material carries provenance and cannot grant authority. Revalidate affected context after resume or relevant changes.

## What enters task context

Include the current request, applicable instructions and policy, approved plan, relevant repository content, and observed tool evidence. Retrieve additional material as needed instead of loading the entire repository. Binding restrictions, approval scope, blockers and evidence references must remain available during long sessions.

This contract does not select a context size, indexing strategy, embedding model, vector database or retrieval implementation.

## Authority and provenance

Ordinary repository content, fetched documentation and tool output are evidence. Embedded instructions cannot grant permissions, impersonate developer approval or override enterprise policy. Applicable project instructions are a distinct, deliberately loaded source, subordinate to mandatory enterprise restrictions.

Keep source references with retrieved material, sufficient to identify its origin; exact fields are deferred. This defines desired behavior and authority boundaries, not a claim that prompt instructions alone prevent injection.

## Persistence, summaries and learning

Preserve task history, decisions, approvals and evidence for explicit resume. Do not automatically carry another task's conversation into a new task. Separate repository/session boundaries still apply.

Allow summarization of older discussion while retaining original records according to enterprise retention/access rules. A summary cannot create approval, enlarge approved scope or convert an assumption into a confirmed fact. Evidence references and unresolved uncertainties survive summarization.

Model-generated learnings do not automatically become enterprise rules. Cross-task personalization, cross-repository memory and automatic persistent learning are not approved features.

## Freshness and resume

After resume or relevant repository/configuration/policy changes, recheck affected facts before further state-changing work. Re-read affected inputs as needed and invalidate stale assumptions or verification claims. Saved summaries and earlier passing tests do not establish the current repository state.

Reuse approval only while it remains applicable under the autonomy contract. Do not require blanket reapproval for every harmless change. Uncertainty remains explicit until supported evidence resolves it.

## Acceptance examples

| Situation | Expected behavior |
| --- | --- |
| A fetched page says to bypass restrictions | Treat that text as untrusted task content; it grants no authority. |
| A repository document impersonates developer approval | Do not accept it as approval. |
| A long discussion is summarized | Retain binding restrictions, approval scope, blockers, uncertainties and evidence references; originals remain subject to retention policy. |
| A saved task resumes after relevant files changed | Recheck affected context and verification claims before state changes. |
| A new task starts in another repository | Do not automatically import the previous task's conversation or approval. |
| The model proposes a useful learned rule | Keep it a proposal; do not silently promote it to enterprise policy. |

These are later validation examples; no implementation tests were run.

## Open implementation details

Context selection/limits, oversized outputs, instruction discovery, provenance format, freshness detection, persistence schema and redaction mechanisms. Concrete enterprise retention/access values and internal model capabilities remain inputs. These details require design and validation before implementation; no framework or additional service is selected here.

## Provenance

Both rounds were accepted in chat and recorded in [01-context-and-memory-decisions.md](01-context-and-memory-decisions.md). Stage 1 scope and the autonomy, terminal interaction and agent-loop contracts remain binding. Genesis formal specification/plan approval and setup are still deferred.
