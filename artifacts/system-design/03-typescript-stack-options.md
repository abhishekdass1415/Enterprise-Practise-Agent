---
type: research-and-design-options
repos: []
status: node-lts-and-ink-react-confirmed
date: 2026-11-14
---

# TypeScript application stack options

## Summary

TypeScript is confirmed and employee runtime installation has no additional restrictions. Recommend Node.js on a supported LTS line for the local application, and consider Ink for the conversational terminal interface. The user subsequently selected Node.js LTS; the user also selected Ink/React. Neither selection has been installed as a project dependency. Keep orchestration in ordinary application code initially; do not add an agent framework without a demonstrated need.

## Runtime

Node's official release policy recommends Active or Maintenance LTS for production. At review time its release table lists Node 26, 24 and 22 as LTS. The recommendation is a supported LTS line, with an exact version pinned and compatibility checked before implementation; no claim is made that the user's currently installed runtime matches it. [Node releases](https://nodejs.org/en/about/previous-releases).

TypeScript module/compiler configuration must match the selected JavaScript runtime and packaging approach. Choosing TypeScript does not determine CommonJS/ESM, the package manager or distribution format. [TypeScript module guidance](https://www.typescriptlang.org/docs/handbook/modules/theory.html).

Proposal: use Node.js LTS; compile/type-check TypeScript as part of the build. Do not require an alternative runtime merely because it can run TypeScript directly. Exact compiler/build tool versions remain open.

## Terminal interface

| Option | Documented capability | Design implication |
| --- | --- | --- |
| Node readline | Built-in input interfaces, prompts, line handling, signals and terminal controls. | Few dependencies. The application would own coordination of asynchronous output, prompts and interactive state. |
| Ink | React renderer for interactive command-line applications with component/state-based terminal rendering. | Candidate fit for the agreed conversational view, streaming progress and approval controls; introduces React/Ink dependencies and terminal-specific validation work. |

Sources: [Node readline](https://nodejs.org/api/readline.html), [Ink project](https://github.com/vadimdemedes/ink).

Recommendation: Ink if the intended first version includes the agreed interactive progress and controls. Retain readline as a simpler option if a line-oriented prompt is sufficient. This is a design judgment, not a tested comparison or a claim of guaranteed accessibility/Windows behavior. Test rendering, input, resizing, cancellation and output inspection on actual pilot terminals before promising parity.

No plugins or additional workflow skills are needed to make this choice. Selecting a UI library is separate from authorizing a new skill.

## Existing constraints still apply

The terminal must make repository identity, approval choices, cancellation, outcome and evidence clear. UI rendering never grants execution authority. Tool execution remains sequential and policy-controlled. The local inference service stays separately managed; its model/runtime is not selected by choosing Node or Ink.

No-runtime-installation restrictions means installation is feasible, not blanket authorization for silent setup, system changes, dependency downloads or model installs. Use the approved setup workflow and enterprise sources.

## Open decisions

1. Node.js LTS is confirmed; exact version remains to be pinned.
2. Ink/React is confirmed for the terminal UI; readline remains comparison history, not the chosen interface.

After these: define the minimum action/result, approval and task/evidence contracts and choose persistence/process supervision from actual requirements. Hardware and OS security mechanisms remain unresolved. Do not treat UI selection as approval of the entire system design or implementation plan.

## Validation performed

Official documentation reviewed on 14 November 2026. No package installation, product scaffolding, runtime changes or UI tests were performed. Links reference current moving documentation; pin versions before implementation.


