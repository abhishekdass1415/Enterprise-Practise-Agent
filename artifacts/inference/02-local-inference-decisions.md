---
type: deployment-decisions
repos: []
status: behavior-decisions-confirmed-hardware-open
date: 2026-11-14
---

# Per-developer local inference

## Summary

Each developer's machine hosts its inference workload. Hardware is explicitly unknown. This replaces the earlier provisional recommendation for a shared internal server. It does not select a model, serving product or hardware baseline, and it does not promise that every employee device is capable of acceptable inference.

## Confirmed decisions

| Area | Decision |
| --- | --- |
| Inference placement | Each developer's machine. |
| Hardware | Unknown; no GPU, RAM or storage capacity assumed. |
| Existing boundaries | Enterprise-contained inference, approved sources, fail-closed required controls, sequential task tools and all prior scope limits remain binding. |

Provenance: user's answers to the asynchronous inference questions in this chat. No shared inference fallback or external model fallback is authorized by these answers.

## Design consequences

These are deductions to validate in the system design, not additional feature approvals:

- Device eligibility depends on actual OS, CPU/RAM, accelerator/memory, drivers, available storage and the selected model/runtime.
- The terminal, coordinator, policy checks, task tools and evidence store can retain their responsibilities; placement affects the inference connection and local resource constraints.
- Cross-platform local serving must be evaluated on actual enterprise language/OS/device combinations. vLLM shared-Linux findings do not demonstrate native local serving across all client operating systems.
- Local Ollama or llama.cpp paths from the research deserve evaluation once hardware is known. Neither is selected. Weight formats, tool templates, quantization and versions require testing.
- Large model context limits and published fit claims do not establish usable performance on unknown laptops.

## Hardware-independent component view

```text
Developer machine
  Terminal interface
       -> task coordinator + context selection
            -> approved local model endpoint
            -> application approval/policy checks
                 -> sequential repository/environment tools
            -> local task/evidence records
```

This conceptual view locates existing responsibilities. It does not decide whether model serving is embedded or a separate process, nor select implementation languages, ports, libraries or operating-system enforcement mechanisms.

## Confirmed: model variation across devices

The user approved different enterprise-approved local models on different devices, provided each configuration passes pilot checks. Record the actual model/version/quantization/context settings in evidence. Do not silently swap to an unapproved or weaker model when resources are insufficient. A single uniform model is not required. Hardware eligibility still needs to be established for each supported configuration.

The user explicitly confirmed this choice, including no silent model substitutions. Do not build a routing engine, model catalog, automatic downloader, multi-model fallback or optimizer merely because profiles are proposed. Start with the minimum validated configuration once actual devices are known.

## Inputs before a runnable inference experiment

Collect device OS/architecture, system RAM, accelerator model/memory if any, free storage and enterprise runtime-installation constraints. Then measure one actual model/runtime combination for tool-call validity, representative task correctness, memory and latency. Preserve internal-only/credential boundaries. No procurement or cost estimate is justified by the current unknowns.

No product code, package/model downloads, runtime installation, hardware inspection or inference benchmark was performed for this decision update.


## Confirmed model lifecycle behavior

The user explicitly accepted both lifecycle recommendations in chat.

1. **Unavailable/incompatible configured model.** Show the model identity and why it cannot run; pause model-dependent task work. Do not automatically download, install or substitute another model. Offer an explicit choice among enterprise-approved configurations known to fit the device, or ask for setup input when compatibility is unknown. Model installation/setup follows existing source restrictions and approval scope.
2. **Configuration changes during a task.** Treat a model/version/quantization or relevant runtime change as a visible configuration change. Record it, check enterprise approval and pilot-validation status, and reassess the current plan/evidence before resuming. Do not blindly continue an active generation or label historical checks as performed by the new configuration. Current code may be rechecked as needed; switching models does not necessarily invalidate every prior tool result.

Both requirements inherit the rule that developer approval cannot override enterprise denial. No model manager, automatic hardware profiler, routing service or multi-model execution is selected.

