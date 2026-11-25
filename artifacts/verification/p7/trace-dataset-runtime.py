"""Public library roundtrips/read inventory only. Never imports repository code."""
import hashlib
import importlib.util
import json
import pathlib
import sys
import tempfile

root = pathlib.Path(sys.executable).resolve().parent
sys.path.insert(0, str(root / "Lib" / "site-packages"))
reads = set()

def audit(event, args):
    if event == "open" and isinstance(args[0], str):
        file = pathlib.Path(args[0]).resolve()
        if file.is_relative_to(root) and file.is_file():
            reads.add(file)

sys.addaudithook(audit)
import pandas as pd
import numpy
import openpyxl
import xlrd
import xlwt
import importlib.metadata
import ast
import copy
import datetime
import logging
import types

versions = {name: importlib.metadata.version(name) for name in ["pandas", "numpy", "openpyxl", "xlrd", "xlwt", "python-dateutil", "pytz", "tzdata", "six", "et-xmlfile"]}
scratch = pathlib.Path(tempfile.mkdtemp(prefix="public-library-roundtrip-", dir=sys.argv[1]))
frame = pd.DataFrame({"name": ["public", "fixture"], "value": [1, 2]})
csv = scratch / "public.CSV"
frame.to_csv(csv, index=False)
assert pd.read_csv(csv).equals(frame)
xlsx = scratch / "public.xlsx"
frame.to_excel(xlsx, index=False, engine="openpyxl")
assert pd.read_excel(xlsx).equals(frame)
xls = scratch / "public.XLS"
book = xlwt.Workbook()
sheet = book.add_sheet("public")
for col, name in enumerate(frame.columns):
    sheet.write(0, col, name)
    for row, value in enumerate(frame[name], 1):
        sheet.write(row, col, value)
book.save(str(xls))
assert pd.read_excel(xls).equals(frame)
cleaned = pd.DataFrame({"proto": ["tcp", "udp"], "service": ["-", "dns"], "state": ["CON", "FIN"], "value": [1, 2], "attack_cat": ["Normal", "Generic"]})
cleaned["service"] = cleaned["service"].replace("-", "unknown")
for name in ["proto", "service", "state"]:
    cleaned[name] = cleaned[name].fillna("unknown")
numeric = cleaned.select_dtypes(include=[numpy.number]).columns
cleaned[numeric] = cleaned[numeric].fillna(0)
cleaned["label"] = (cleaned["attack_cat"] != "Normal").astype(int)
assert cleaned.to_dict(orient="list")["label"] == [0, 1]
assert cleaned.iloc[0].to_dict()["service"] == "unknown"
for module in list(sys.modules.values()):
    file = getattr(module, "__file__", None)
    if file:
        file = pathlib.Path(file).resolve()
        if file.is_relative_to(root) and file.is_file():
            reads.add(file)
            if file.suffix == ".py":
                cached = pathlib.Path(importlib.util.cache_from_source(str(file)))
                if cached.exists():
                    reads.add(cached)
reads.update((root / "Lib" / "encodings").glob("*.py"))
reads.update(file for file in root.glob("*") if file.is_file())
reads.update(file for file in (root / "DLLs").glob("*") if file.is_file())
for folder in (root / "Lib" / "site-packages").glob("*.libs"):
    reads.update(file for file in folder.rglob("*") if file.is_file())
result = {"status": "trusted-public-library-roundtrips-pass", "python": str(root / "python.exe"), "versions": versions,
          "files": {str(file.relative_to(root)): hashlib.sha256(file.read_bytes()).hexdigest() for file in sorted(reads)},
          "scratch": str(scratch), "nativeQualification": False, "repositoryCodeExecuted": False}
pathlib.Path(sys.argv[2]).write_text(json.dumps(result, indent=2), encoding="utf-8")
print(json.dumps({"status": result["status"], "runtimeReadFiles": len(reads), "nativeQualification": False, "repositoryCodeExecuted": False}))
