# Interrupted manual trial recovery

Trial ac9f346a8a774d7bb37dc3c5f10e6c7c was explicitly marked interrupted by the owner. Both check and normal blocked-stop failed because workspacePreserved rejects the extra backend/services/__pycache__/dataset_service.cpython-312.pyc before outcome reporting.

The separate one-trial close-interrupted-ac9.mjs validates the frozen rules, exact trial/interruption and extra-file identity; preview observed 24 files. It appended finish.json as operator-requested-recovery, blocked, unknown rework, interrupted, measurementEligible=false. Original source edits, cache, start, interruption, checker, registration and protocol remain unchanged. Workspace hashes and the preservation error are retained in finish.json. Closure time is not implementation completion time.

The reporting recovery intentionally cannot qualify as a clean baseline. The current evaluator retains this record and blocks; do not start another trial expecting it to clear the existing cohort. Any prospective replacement measurement needs explicit treatment of prior exposure and this failed record, with preserved protocol history. Do not silently change frozen measurement code or relabel this trial.
