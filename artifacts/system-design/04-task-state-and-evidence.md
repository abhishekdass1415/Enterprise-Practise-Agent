---
type: system-design
repos: []
status: behavior-decisions-confirmed-storage-open
date: 2026-11-14
---

# Task state, approvals and evidence: confirmed design

## Summary

The application stack is confirmed: TypeScript, Node.js LTS and Ink/React, in one local agent application connected to a separately managed local inference service. Next, define how task state, approval and evidence remain distinct. The user accepted all three state/approval/evidence decisions in chat. They do not select a database or storage format.

## Q1. Application-owned structured state

Keep a structured task record with repository identity, task/plan identity, execution phase, current approval reference, model configuration, stop reason and evidence references. The application controls transitions; model prose and conversation summaries cannot change authority or independently mark a task verified.

The UI renders this record and observed events. It does not become a second authority. Task outcome labels already agreed remain unchanged; exact running/paused state names and schema are open.

## Q2. Bind approval to a specific plan

An approval references the reviewed task, plan revision and scope, with its source and time recorded. A material revision requires renewed approval. Retain the previous plan and approval as history rather than rewriting them to appear as though the developer approved the new plan. Current enterprise policy is checked independently at execution.

This does not force reapproval for harmless changes or historical results that remain valid. The exact definition of a material revision, authorization expiry and enforcement mechanisms remain to be designed. A stored approval does not override enterprise denials or automatically authorize cancelled-task resume.

## Q3. Separate observed evidence from model claims

Record an intended tool action before starting it, then attach observed results and any uncertainty. Keep command/tool identity, timing/status, source/configuration references and approved scope sufficiently attributable to reconstruct what happened. Model interpretations are separate from observed output. Secret sanitization applies before model/log exposure and retention/access policy still governs records.

On restart, an action recorded as started without an established result is uncertain until reconciled. Do not infer success/failure from absence of a result or blindly replay it. This is a crash-recovery contract, not a claim of exactly-once effects or a selected logging implementation.

## What remains open

Storage format/database, atomic writes and crash consistency, schema details, retention/deletion, source freshness, policy/version binding, evidence integrity and cross-session concurrency. These choices need actual requirements and validation. No new service or event-processing framework is proposed.

## Provenance

Earlier behavior contracts establish explicit approval, no fabricated approval through summaries, uncertain-execution checks and evidence-based completion. These decisions operationalize those requirements and were explicitly accepted by the user. See 02-architecture-decisions.md for confirmed stack choices. No product code, dependencies or Genesis state were created.

