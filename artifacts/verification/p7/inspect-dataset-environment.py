"""Reconcile the exact already-installed development environment; never installs packages."""
import hashlib
import importlib.metadata
import json
import pathlib
import subprocess
import sys

root = pathlib.Path(sys.argv[1]).resolve()
plan = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8-sig"))
assert root.name == "dataset-test-environment" and pathlib.Path(sys.executable).resolve().parent == root / "python"
assert pathlib.Path(sys.prefix).resolve() == root / "python" and sys.version_info[:3] == (3, 12, 0)
assert not (root / "result.json").exists(), "Existing receipt requires inspection, not overwrite"
versions = {}
for package in plan["wheels"]:
    wheel = root / "wheels" / package["filename"]
    assert hashlib.sha256(wheel.read_bytes()).hexdigest() == package["sha256"]
    versions[package["name"]] = importlib.metadata.version(package["name"])
    assert versions[package["name"]] == package["version"]
import pandas
import numpy
import openpyxl
import xlrd
import xlwt

checked = subprocess.run([sys.executable, "-I", "-B", "-m", "pip", "check"], capture_output=True, text=True, timeout=30)
assert checked.returncode == 0, "Installed dependencies are inconsistent"
result = {"status": "isolated-dataset-environment-installed-not-native-qualified", "python": sys.executable,
          "versions": versions, "planSha256": hashlib.sha256(pathlib.Path(sys.argv[2]).read_bytes()).hexdigest(),
          "globalChanges": False, "nativeTaskStarted": False,
          "reconciliation": "Exact wheels and installed metadata/imports/pip check independently verified after the original final display failed; no reinstall"}
(root / "result.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
print(json.dumps(result))
