# P6 narrow model-adapter scope proposal

## Summary

The approved P6 task's file list includes selected context/execution/contracts/policy/evidence modules, fixtures/tests and P6 artifacts, but **not `src/model.ts`**. The existing adapter's repository method binds every proposal to `calc.py`. All eight language environments are now available for author diagnostics; the next integration requires a narrow shared-adapter extension.

Proposed scope addition: **`src/model.ts` only**. Existing P6 test scope already covers `test/languages.integration.test.ts` and `test/support`, so no additional test-file scope is requested.

The concrete proposed patch is [model-language-protocol.patch](model-language-protocol.patch). It has not been applied to the out-of-scope file.

## Proposed behavior

- Add an explicitly selected `ollama-json-language-v1` protocol and a `proposeLanguageEdit` method. Existing fixture/repository APIs retain their protocol checks and behavior.
- Accept only one application-selected target from the fixed P6 list: `python/add.py`, `rust/add.rs`, `typescript/add.ts`, `c/add.c`, `cpp/add.cpp`, `csharp/Add.cs`, `java/Add.java`, `sql/fix.sql`.
- Bind the JSON schema and returned proposal to that exact target and current SHA256. Additional keys, commands, other paths and stale hashes are rejected.
- Reuse existing loopback-only transport, model/runtime digest checks before/after generation, cancellation, sequential calls, bounded context/response and configuration-approval binding.
- Keep the same approved runtime, model digest and sampling. There is no download/substitution, general shell permission, SQL permission or native execution authorization in this change.
- Show/record the new protocol explicitly in the eventual protected P6 plan and actual application approval. No model calls under it occur merely because source-file scope is extended.

## Remaining qualification work

Implement native language fixtures against the named toolchain matrix, pin their runtime/source inventories, and validate actual fixed commands/results and denial cases. Reuse existing ownership/evidence controls rather than duplicate transport or reinterpret a `calc.py` edit as a different file. Native setup and task approvals remain separate from this source-scope decision. Eight-language executable proof and final human review are still required before P6 completion.
