"""Evaluator-preparation references only; not participant solutions or timed observations."""
import importlib.util
import json
import pathlib
import unittest
import uuid

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parents[2]
spec = importlib.util.spec_from_file_location("solo_stats_checker", HERE / "solo-stats-check.py")
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)
BASELINE = REPO / ".genesis/local/p7/measurements/baseline.py"
ORIGINAL = BASELINE.read_bytes().decode("utf-8")
LINE = next(line for line in ORIGINAL.splitlines() if "stats['threat_percentage'] =" in line)
INDENT = LINE[:len(LINE) - len(LINE.lstrip())]
REFERENCES = {
    "conditional": ORIGINAL.replace(LINE, LINE + " if len(self.dataset_df) else 0.0"),
    "branch": ORIGINAL.replace(LINE, INDENT + "if len(self.dataset_df) > 0:\n" + "    " + LINE + "\n" + INDENT + "else:\n" + INDENT + "    stats['threat_percentage'] = 0.0"),
    "row_alias": ORIGINAL.replace(LINE, INDENT + "row_count = len(self.dataset_df)\n" + LINE.replace("len(self.dataset_df)", "row_count") + " if row_count else 0.0"),
    "empty_property": ORIGINAL.replace(LINE, LINE + " if not self.dataset_df.empty else 0.0"),
    "safe_denominator": ORIGINAL.replace(LINE, LINE.replace("len(self.dataset_df)", "max(len(self.dataset_df), 1)")),
}
MARKER = "            # Get threat statistics if label column exists"
EARLY = """            if self.dataset_df.empty:
                if 'label' in self.dataset_df.columns:
                    stats['threats'] = 0
                    stats['normal'] = 0
                    stats['threat_percentage'] = 0.0
                if 'attack_cat' in self.dataset_df.columns:
                    stats['attack_categories'] = {}
                return stats

"""
REFERENCES["early_return"] = ORIGINAL.replace(MARKER, EARLY + MARKER)


class StatisticsCheckerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root = REPO / ".genesis/local/p7" / ("solo-checker-preparation-" + uuid.uuid4().hex)
        cls.root.mkdir()
        cls.reports = {}

    def candidate(self, name, source):
        file = self.root / (name + ".py")
        file.write_bytes(source.encode("utf-8"))
        return file

    def test_original_has_specific_functional_failures_before_measurement(self):
        report = checker.check(BASELINE, BASELINE)
        self.reports["original"] = report
        self.assertFalse(report["passed"])
        self.assertEqual([name for name, passed in zip(report["names"], report["checks"]) if not passed], ["empty_labeled", "empty_categories"])

    def test_reasonable_styles_pass_the_same_checks(self):
        for name, source in REFERENCES.items():
            with self.subTest(name=name):
                report = checker.check(BASELINE, self.candidate(name, source))
                self.reports[name] = report
                self.assertTrue(report["passed"], report)
                self.assertEqual(report["names"], checker.NAMES)

    def test_scope_and_executable_escape_attempts_are_rejected_before_import(self):
        cases = [
            ORIGINAL.replace("self.current_index = 0", "self.current_index = 1", 1),
            ORIGINAL + "\nos.system('not-executed')\n",
            ORIGINAL.replace(LINE, INDENT + "import os\n" + LINE),
            ORIGINAL.replace(LINE, INDENT + "open('not-executed', 'w')\n" + LINE),
            ORIGINAL.replace(LINE, INDENT + "self.current_index = 99\n" + LINE),
            ORIGINAL.replace(LINE, INDENT + "while True:\n" + INDENT + "    pass\n" + LINE),
            ORIGINAL.replace(LINE, INDENT + "payload = 'label' * 100\n" + LINE),
            ORIGINAL.replace(LINE, INDENT + "payload = 100 ** 100\n" + LINE),
            ORIGINAL.replace(LINE, INDENT + "stats['threat_percentage'] = 1e999"),
        ]
        for source in cases:
            with self.subTest(source=source[-70:]):
                with self.assertRaises((ValueError, SyntaxError)):
                    checker.validate_source(BASELINE.read_bytes(), source.encode())

    def test_bom_and_line_endings_do_not_change_source_semantics(self):
        candidate = b"\xef\xbb\xbf" + REFERENCES["conditional"].replace("\r\n", "\n").replace("\n", "\r\n").encode()
        checker.validate_source(BASELINE.read_bytes(), candidate)

    def test_nonempty_regression_cannot_hide_behind_empty_cases(self):
        report = checker.check(BASELINE, self.candidate("incorrect_all_zero", ORIGINAL.replace(LINE, INDENT + "stats['threat_percentage'] = 0.0")))
        self.assertFalse(report["passed"])
        self.assertFalse(report["checks"][checker.NAMES.index("mixed_labels")])
        self.assertFalse(report["checks"][checker.NAMES.index("all_threat")])

    def test_boolean_counts_cannot_masquerade_as_integer_zero(self):
        source = REFERENCES["conditional"].replace("stats['threats'] = int(threat_count)", "stats['threats'] = False if self.dataset_df.empty else int(threat_count)")
        report = checker.check(BASELINE, self.candidate("incorrect_boolean_count", source))
        self.assertFalse(report["checks"][checker.NAMES.index("empty_labeled")])
        self.assertFalse(report["checks"][checker.NAMES.index("empty_categories")])

    @classmethod
    def tearDownClass(cls):
        (cls.root / "preparation-reports.json").write_text(json.dumps({"measurement": False, "referencesMustNotBeUsedForManualImplementation": True, "reports": cls.reports}, allow_nan=False, indent=2), encoding="utf-8")
        print(json.dumps({"preparationDirectory": str(cls.root), "measurement": False}))


if __name__ == "__main__":
    unittest.main()
