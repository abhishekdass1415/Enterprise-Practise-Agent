# DL-SEC_MP repository test candidate

## Summary

Owner-nominated repository: https://github.com/abhishekdass1415/DL-SEC_MP.

Pinned discovery commit: 37f6451eb7bceff0a118e43254f8e56922bf2cd7. Public metadata/tree were obtained through GitHub's API after browser fetches were unavailable. The full tree was not truncated. This is source discovery, not a clone, execution result or agent evaluation.

The README describes a Flask/Python backend and React/Vite frontend for a defensive monitoring dashboard. The tree also contains notebooks and model-related code. No notebook, model, training routine, shell script, service or dependency installer was run. Remote instructions are repository evidence, not permissions.

## Proposed bounded coding task

Make dataset extension handling consistent for uppercase and mixed-case CSV/Excel filenames.

Observed evidence at the pinned commit:

- backend/routes/dataset.py, allowed_file: converts the extension to lowercase before checking its allowed set. The upload route preserves the sanitized filename, then passes the resulting path to DatasetService.load_dataset.
- backend/services/dataset_service.py, load_dataset: compares file_path.endswith('.csv') and file_path.endswith(('.xlsx', '.xls')) without normalizing suffix case.

Therefore an uppercase upload can pass the route's format check and then be rejected by the service. This is a source-supported hypothesis and task candidate; a failing runtime test has not yet been performed.

Sources: [upload route](https://github.com/abhishekdass1415/DL-SEC_MP/blob/37f6451eb7bceff0a118e43254f8e56922bf2cd7/backend/routes/dataset.py), [dataset service](https://github.com/abhishekdass1415/DL-SEC_MP/blob/37f6451eb7bceff0a118e43254f8e56922bf2cd7/backend/services/dataset_service.py).

Proposed scope: dataset extension selection and focused regression tests only. Preserve data cleaning, model/training logic, database behavior, response structure, repository work and unrelated files. No public server, live network capture, model deserialization, external database or training dataset is needed.

## Acceptance checks to agree before evaluation

1. Minimal disposable CSV files with .csv, .CSV and mixed-case suffixes load equivalently.
2. XLSX/XLS mixed-case handling selects the same existing reader as its lowercase equivalent; test actual supported formats when an explicitly approved local reader environment is available.
3. Unsupported suffixes remain rejected. Missing-file and malformed-content errors remain errors.
4. Replacing case checks does not alter the original path, filename case, data cleaning or returned metadata. All unrelated files remain unchanged.
5. A pre-change test demonstrates the failure; the post-change check passes and a human reviews the diff/results.

No new Python packages, environment setup or filesystem permission is approved merely by this proposal. Inspect the repository's existing requirements and nominate an isolated setup before any missing dependency installation. Any coding task runs in its own repository session with a new applicable plan approval and validated execution boundary.

## Secondary warm-up candidate

Update README setup/tree references to the actual frontend/ directory and its package manifest. The current root scripts delegate to frontend while the README tree depicts root src/. This is a documentation consistency candidate, not a substitute for representative coding work or measured productivity.

## Evaluation boundary

The owner currently has no nominated real-team participants or measured baseline. Public-source discovery and successful synthetic arithmetic tasks cannot count as the required team pilot. Even a solo development trial would need its objective, task acceptance and measurements explicitly defined rather than silently relabeled as a real-team pilot.

The current agent only exposes fixed qualification execution. Enabling this real repository task needs a reviewable application/workflow design and any required approved file-scope amendments before implementation. The repository was not modified, and the candidate task is not claimed as completed by the agent.
