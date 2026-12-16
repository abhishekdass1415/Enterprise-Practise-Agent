"""Check the pinned function excerpts with the same Windows path semantics as upstream."""

from hashlib import sha256
import json
import os
from pathlib import Path, PureWindowsPath
import re
import sys
from typing import cast


class InvalidName(ValueError):
    pass


def check(task, source):
    if task == "packaging":
        scope = {
            "NormalizedName": str,
            "InvalidName": InvalidName,
            "cast": cast,
            "_canonicalize_regex": re.compile(r"[-_.]+"),
            "_validate_regex": re.compile(r"^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$", re.I),
        }
        exec(compile(source, "<pinned packaging excerpt>", "exec"), scope)
        normalize = scope["canonicalize_name"]
        rejected = False
        try:
            normalize("bad name", validate=True)
        except InvalidName:
            rejected = True
        return [normalize("My__Demo.Project") == "my-demo-project",
                normalize("already-normal") == "already-normal", rejected]

    assert task == "click"
    scope = {"os": os, "sys": sys}
    exec(compile(source, "<pinned click excerpt>", "exec"), scope)
    display = scope["format_filename"]
    path = PureWindowsPath(r"folder\sample.txt")
    return [display(path, shorten=True) == "sample.txt",
            display(path) == str(path), display(b"sample.txt") == "sample.txt"]


def main():
    task, before, after, output = sys.argv[1:]
    rows = []
    for phase, filename, expected in (
        ("before", before, [False, True, True]), ("after", after, [True, True, True])
    ):
        source = Path(filename).read_bytes()
        checks = check(task, source)
        assert checks == expected, (phase, checks)
        rows.append({"phase": phase, "sourceSha256": sha256(source).hexdigest(),
                     "checks": checks, "exit": 1 if phase == "before" else 0})
    with Path(output).open("x", encoding="utf-8") as report:
        json.dump(rows, report)


if __name__ == "__main__":
    main()
