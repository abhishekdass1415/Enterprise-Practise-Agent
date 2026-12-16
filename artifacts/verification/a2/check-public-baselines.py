"""Check public upstream controls and deliberately seeded regressions offline."""

import importlib
import json
from pathlib import Path, PureWindowsPath
import shutil
import subprocess
import sys
import tempfile


def check(task, source):
    sys.path.insert(0, str(source))
    if task == "packaging":
        module = importlib.import_module("packaging.utils")
        rejected = False
        try:
            module.canonicalize_name("bad name", validate=True)
        except module.InvalidName:
            rejected = True
        return {
            "separator_and_case": module.canonicalize_name("My__Demo.Project") == "my-demo-project",
            "normalized": module.canonicalize_name("already-normal") == "already-normal",
            "strict_rejection": rejected,
        }

    module = importlib.import_module("click.utils")
    path = PureWindowsPath(r"folder\sample.txt")
    return {
        "short_pathlike": module.format_filename(path, shorten=True) == "sample.txt",
        "default_pathlike": module.format_filename(path) == str(path),
        "bytes": module.format_filename(b"sample.txt") == "sample.txt",
    }


def run(root):
    cases = {
        "packaging": ("_canonicalize_regex.sub(\"-\", name).lower()", "_canonicalize_regex.sub(\"-\", name)", "separator_and_case"),
        "click": ("filename = os.path.basename(filename)", "filename = os.fspath(filename)", "short_pathlike"),
    }
    for task, (original, mutant, expected_failure) in cases.items():
        upstream = root / task / "src" / task
        for seeded in (False, True):
            with tempfile.TemporaryDirectory() as directory:
                source = Path(directory)
                shutil.copytree(upstream, source / task)
                if seeded:
                    target = source / task / "utils.py"
                    raw = target.read_bytes()
                    assert raw.count(original.encode()) == 1
                    target.write_bytes(raw.replace(original.encode(), mutant.encode(), 1))
                result = subprocess.check_output(
                    [sys.executable, "-I", "-S", "-B", __file__, task, str(source)], text=True
                )
                checks = json.loads(result)
                assert {name for name, passed in checks.items() if not passed} == (
                    {expected_failure} if seeded else set()
                ), checks
                print(json.dumps({"task": task, "seeded": seeded, "checks": checks}))


if __name__ == "__main__":
    if len(sys.argv) == 3:
        print(json.dumps(check(sys.argv[1], Path(sys.argv[2]))))
    else:
        run(Path(sys.argv[1]))
