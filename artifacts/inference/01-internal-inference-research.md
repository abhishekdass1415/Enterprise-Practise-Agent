---
type: research
repos: []
status: complete-conditional-shortlist
date: 2026-11-14
timezone: Asia/Calcutta
flow: research -> system-design -> plan -> implement
---

# Internal inference options

## Summary

Three serving options merit consideration: vLLM for a shared internal service, Ollama for a straightforward local evaluation, and llama.cpp for local/quantized hardware flexibility. Candidate models are Qwen3-Coder-30B-A3B-Instruct, Qwen3-Coder-Next, gpt-oss-20b and gpt-oss-120b. These are a practical documented shortlist, not a ranking of every current model or a selected architecture.

Deployment decision received after research: inference runs on each developer's machine. Hardware is unknown. This supersedes the provisional shared-server recommendation. Prioritize local serving feasibility and per-device capability validation; keep task tools and policy enforcement in the agent application. No model, server product, purchase or deployment configuration is selected. Preserve shared-server findings as comparison history, not the active pilot direction.

## Research question and method

Which self-hostable model/serving combinations could support the agreed enterprise coding-agent workflow? Compare internal deployment, tool use, hardware implications, licensing metadata and evaluation needs.

Official documentation and publisher model cards were reviewed on 14 November 2026. A read-only research subagent checked models while the main investigation checked serving platforms and reconciled caveats. No new skill was introduced. No models, servers, weights or dependencies were installed; no inference or benchmark was executed. `repos: []` means no pinned repository checkout. Moving documentation/model references need version pinning before reproduction.

The user authorized research; the availability or absence of an existing internal service was not explicitly established. Do not invent enterprise hardware or treat the earlier team size of about 20 as a measured inference concurrency target.

## 1. Model, server and agent have different responsibilities

```text
Developer terminal -> agent application -> internal inference endpoint
                         |
                         -> policy/approval check -> local task tool -> evidence
```

This is an illustrative responsibility split, not an approved deployment topology. The model suggests actions. The application retains the agreed approval and sequential-execution boundaries. Do not silently enable a model server's demo browsing/execution tools or cloud fallback.

A Windows/macOS/Linux agent client can call a shared internal service without requiring that model server to run natively on each client OS. That is a design inference from documented HTTP endpoints, not runtime compatibility verified here.

## 2. Three serving candidates cover different deployment needs

| Candidate | Documented capabilities | Conditional fit and limits |
| --- | --- | --- |
| vLLM | OpenAI-compatible interfaces, tool-calling support with model-specific configuration, and GPU serving documentation. `parallel_tool_calls=false` limits returned calls to zero or one in the documented interface. | First shared-server evaluation candidate if suitable supported hardware exists. Application must still enforce sequential execution and permissions. |
| Ollama | Local serving, tool calls, partial OpenAI API compatibility, and hardware support across common local deployments. Local-only mode can disable cloud models/web search. | Candidate for small local evaluations. Endpoint API compatibility is partial; a local endpoint alone does not prove cloud is disabled or enterprise authentication is present. |
| llama.cpp | GGUF-oriented inference across varied hardware; HTTP server, function-calling templates, API-key and TLS options. | Candidate for local/quantized deployments needing low-level hardware control. Exact model conversion, template and tool-call behavior must be tested. |

Sources: [vLLM API](https://docs.vllm.ai/en/stable/serving/online_serving/openai_compatible_server/), [vLLM tool calling](https://docs.vllm.ai/en/stable/features/tool_calling/), [Ollama tool calling](https://docs.ollama.com/capabilities/tool-calling), [Ollama API compatibility](https://docs.ollama.com/api/openai-compatibility), [llama.cpp project](https://github.com/ggml-org/llama.cpp), [llama.cpp server](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md), [function calling](https://github.com/ggml-org/llama.cpp/blob/master/docs/function-calling.md).

Current vLLM GPU documentation describes Linux requirements and no native Windows support for that path; it also has backend-specific sections, including Apple Silicon. Do not generalize one installation path to every backend. For a shared service, server OS and client OS are separate choices. [vLLM GPU installation](https://docs.vllm.ai/en/stable/getting_started/installation/gpu/).

NVIDIA NIM documentation pages were attempted but returned no readable content in this research interface. It is not included in the evidence-backed comparison. SGLang is documented in Qwen deployment instructions but was not independently compared; no need to enlarge the initial candidate set without a hardware/capability gap.

## 3. Four models provide a conditional evaluation shortlist

| Model | Publisher-documented facts | Evaluation role, not selection |
| --- | --- | --- |
| Qwen3-Coder-30B-A3B-Instruct | About 30B total parameters; native 262,144-token context; coding/tool-use focus and specialized function-call format; Apache 2.0 metadata. | Smaller coding-specialized candidate. No verified hardware minimum or enterprise performance result here. |
| Qwen3-Coder-Next | 80B total / 3B active parameters, 262,144-token context; Apache 2.0 metadata. Card specifies vLLM >=0.15.0 with the qwen3_coder parser or SGLang >=0.5.8. | Larger coding-focused candidate when weight memory and serving capacity are adequate. Active parameters do not determine total weight storage. |
| gpt-oss-20b | 21B total / 3.6B active; agentic/function calling, reasoning-effort controls and required Harmony format. Publisher documents native MXFP4 within 16GB memory. Apache 2.0 metadata. | Lower-footprint general reasoning baseline. Memory-fit statement is not a multiuser or long-context sizing guarantee. |
| gpt-oss-120b | 117B total / 5.1B active; function calling, Harmony format, reasoning-effort controls and native MXFP4. Publisher documents a single 80GB GPU fit. Apache 2.0 metadata. | Larger reasoning comparison when hardware permits. Published fit does not establish acceptable throughput, context allocation or concurrent sessions. |

Sources: [Qwen 30B card](https://huggingface.co/Qwen/Qwen3-Coder-30B-A3B-Instruct), [Qwen Next card](https://huggingface.co/Qwen/Qwen3-Coder-Next), [gpt-oss-20b card](https://huggingface.co/openai/gpt-oss-20b), [gpt-oss-120b card](https://huggingface.co/openai/gpt-oss-120b).

The Qwen Next card contains inconsistent GPU-count prose versus example tensor-parallel flags. Do not use those examples to determine procurement or fleet size. gpt-oss cards retain launch-era installation snippets; use a verified current serving recipe/version rather than blindly reproducing prerelease commands. [Current vLLM gpt-oss recipe](https://docs.vllm.ai/projects/recipes/en/latest/OpenAI/GPT-OSS.html).

License labels above are source metadata, not a legal conclusion or complete deployment approval. Review the exact model artifact, accompanying license, usage policy where applicable, redistribution conditions and serving software terms through enterprise process before deployment. Quantized variants may have different provenance; pin exact artifacts.

No source inspected establishes that any candidate meets this team's acceptance criteria across Python, Rust, TypeScript, C, C++, C#, Java and SQL. Publisher coding benchmarks do not substitute for representative repository tasks, toolchains and SQL dialects.

## 4. Internal-only deployment requires more than changing a base URL

- vLLM documents usage-statistics collection and opt-out controls. Review and disable unwanted outbound reporting under enterprise policy. [Usage statistics](https://docs.vllm.ai/en/stable/usage/usage_stats/).
- vLLM warns that its API key does not protect every endpoint. Restrict the exposed endpoint surface and internal communication ports through a reviewed access-control design; a configured API key alone is not an enterprise perimeter. [Security](https://docs.vllm.ai/en/stable/usage/security/).
- Ollama documents local-only cloud disabling with `OLLAMA_NO_CLOUD=1` or configuration. Its FAQ also describes model pulls and automatic updates on desktop installs. These are separate from local inference. [Local FAQ](https://docs.ollama.com/faq).
- Ollama's local OpenAI-compatible examples use an API-key value that the local server ignores. Do not mistake client-library configuration for authentication. [API compatibility](https://docs.ollama.com/api/openai-compatibility).
- llama.cpp documents API-key/TLS configuration and optional server tools/proxy routes. Use only the endpoint/features needed for model responses; keep task execution under the application controls. [Server reference](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md).

These are documented controls/caveats, not an audit of an installed service. Model downloads, package registries, image updates, telemetry, request logs, caches and error reports require an actual data-flow inventory. No external model fallback is part of the research recommendation.

## 5. Size for the workload, then evaluate the complete loop

Memory depends on exact weights/precision, runtime overhead and context/concurrency allocations. A large advertised context window is a supported model limit, not free serving capacity or proof of useful long-context behavior. MoE active parameter counts are not total weight-memory figures. Exact hardware/latency sizing remains unmeasured.

Proposed evaluation sequence:

1. Record hardware, exact model artifact/quantization, server version, template/parser, sampling configuration and context settings.
2. Check protocol/tool-call parsing, valid arguments, sequential execution and tool-result replay with harmless fixtures. The application remains responsible for validation and approval.
3. Test a representative coding task per required enterprise language/environment combination, including approved local SQL fixtures. Record correctness, relevant verification and human rework.
4. Exercise cancellation, uncertain execution, stale context, no-progress pauses and refusal of unapproved actions. Keep failed and blocked attempts in the record.
5. Measure time to first response, task completion time, active human effort and actual simultaneous-session capacity. Compare candidates using matched tasks/harness/settings where possible; do not infer employee productivity from token speed alone.
6. Verify internal-only traffic, evidence redaction and fail-closed behavior before handling enterprise source.

These are proposals for a future experiment, not an approved test plan or completed checks. No quality, latency, cost or hardware-purchase claims are made.

## Decisions and missing facts

| Question | Current state |
| --- | --- |
| Shared internal server or each developer machine? | User selected each developer's machine. Shared service is not the pilot direction. |
| Available/planned hardware? | User explicitly answered unknown. Do not assume a GPU or memory capacity. |
| Simultaneous active users and latency needs? | Unknown; team headcount is not concurrency. |
| Enterprise-approved model/license constraints? | Unknown. |
| Existing internal inference service? | Not established. User authorized research. |
| Representative tasks/toolchains/SQL engines? | Still pending from earlier stages. |

Next: narrow to local-on-device serving, collect device capabilities when available, and then select a feasible experiment. No device is presumed able to run the shortlisted models. Do not finalize a stack, install dependencies or produce a cost estimate from unknown hardware. System design and the implementation plan remain subject to review before product implementation.

