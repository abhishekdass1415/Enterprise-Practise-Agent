"""Read-only fixture-path diagnostic; never imports participant/project code."""
import json
import os
import pathlib
import sys

directory = pathlib.Path(sys.argv[1])
rows = []
for extension in ("csv", "CSV", "CsV", "xlsx", "XLSX", "XlSx", "xls", "XLS", "XlS"):
    file = directory / ("public-case." + extension)
    rows.append({"extension": extension, "exists": file.exists(), "inputName": file.name,
                 "resolvedName": file.resolve().name,
                 "metadataEquality": os.path.abspath(str(file)) == str(file.resolve())})
print(json.dumps({"projectCodeExecuted": False, "diagnostic": "case-alias fixture collision", "rows": rows}))
