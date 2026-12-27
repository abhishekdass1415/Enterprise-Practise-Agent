"""Run one reviewed unittest method from an isolated phase directory."""

import importlib
from pathlib import Path
import re
import sys
import unittest


def main():
    if len(sys.argv) != 3 or not sys.flags.isolated or not sys.flags.no_site or not sys.dont_write_bytecode:
        return 2
    root, selector = sys.argv[1:]
    if not re.fullmatch(r"(?:[a-z_]\w*\.)+[a-z_]\w*\.test_\w+", selector, re.ASCII | re.IGNORECASE):
        return 2
    phase = Path.cwd().resolve()
    imports = (phase / root).resolve()
    if not imports.is_relative_to(phase) or not imports.is_dir():
        return 2
    module_name, class_name, method = selector.rsplit(".", 2)
    expected = imports.joinpath(*module_name.split(".")).with_suffix(".py")
    try:
        sys.path.insert(0, str(imports))
        module = importlib.import_module(module_name)
        if Path(module.__file__).resolve() != expected or not expected.is_file():
            return 2
        case = getattr(module, class_name)
        if not isinstance(case, type) or not issubclass(case, unittest.TestCase) or case.__module__ != module_name:
            return 2
        test = case(method)
        result = unittest.TextTestRunner(verbosity=2).run(unittest.TestSuite([test]))
    except Exception:
        return 2
    if result.testsRun != 1 or result.skipped or result.errors or result.expectedFailures or result.unexpectedSuccesses:
        return 2
    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    sys.exit(main())
