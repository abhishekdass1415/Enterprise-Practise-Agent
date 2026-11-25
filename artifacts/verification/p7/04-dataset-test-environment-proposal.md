# Isolated dataset-test environment setup proposal

The selected public repository pins Python 3.12.0 and permits pandas>=2.0, numpy>=1.24 and openpyxl>=3.1. Its dataset service can be tested without Flask, TensorFlow, model files or a live database/server. The existing copied Python runtime has no pandas/Excel-reader packages.

Proposed setup: copy the already approved isolated CPython 3.12.0 runtime/stdlib into project-local .genesis/local/p7/dataset-test-environment/python, bootstrap only its bundled pip, download the ten compatible official PyPI wheels listed in 04-dataset-test-environment-plan.json, verify their exact SHA256 values, and install the locked set offline with --no-index --require-hashes --no-deps --only-binary --no-cache-dir. Run pip check and fixed public import/CSV/Excel roundtrip diagnostics. No global Python/PATH/settings change or automatic pip upgrade.

Exact package versions: pandas 2.3.3; numpy 2.3.5; openpyxl 3.1.5; xlrd 2.0.2; xlwt 1.3.0; python-dateutil 2.9.0.post0; pytz 2025.2; tzdata 2026.5; six 1.17.0; et-xmlfile 2.0.0. xlrd/xlwt serve only legacy XLS reading/public fixture generation. All files/URLs/hashes come from version-specific official PyPI metadata and are recorded before download. This is a development test candidate, not enterprise package approval or a vulnerability audit.

Only this project's ignored local state directory receives downloads, runtime copies, generated pip entrypoints and packages. Original runtimes and system-wide packages remain unchanged. A partial setup is retained and blocks blind rerun. The resulting environment is inventoried and must be separately copied/pinned into a new protected native-runner plan before AgentUser execution.

This approval would not clone/modify the GitHub repository, run its application, load a model, train anything, connect to a shared/production database, provision a task or start inference/native actions. The checker will use public disposable data and a fixture Config stub; full application integration is not being claimed. Manual-baseline and agent trials must use the same accepted test environment and pre-agreed checks.
