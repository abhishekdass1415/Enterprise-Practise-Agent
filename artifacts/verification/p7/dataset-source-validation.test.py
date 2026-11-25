"""AST-only boundary tests; never imports or executes the nominated project."""
import importlib.util
import pathlib
import unittest

here = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("checker", here / "dataset-check.py")
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)
source = (here.parents[2] / ".genesis/local/p7-candidate-sources/backend--services--dataset_service.py").read_bytes().decode("utf-8")


class SourceBoundary(unittest.TestCase):
    def normalized(self, expression):
        return source.replace("file_path.endswith('.csv')", expression + " == '.csv'").replace("file_path.endswith(('.xlsx', '.xls'))", expression + " in ('.xlsx', '.xls')")

    def test_original_and_two_reviewed_normalizations(self):
        for candidate in (source, self.normalized("Path(file_path).suffix.lower()"), self.normalized("os.path.splitext(file_path)[1].lower()")):
            with self.subTest(candidate=candidate[:20]):
                checker.validate_source(source, candidate)

    def test_denies_additional_effects_and_incomplete_fixes(self):
        good = self.normalized("Path(file_path).suffix.lower()")
        for candidate in (good + "\nimport subprocess\n", good + "\nopen('notes.txt', 'w').write('changed')\n", source.replace("file_path.endswith('.csv')", "Path(file_path).suffix.lower() == '.csv'"), self.normalized("file_path.lower()"), good.replace("self.current_index = 0", "self.current_index = 1")):
            with self.subTest(candidate=candidate[-40:]):
                with self.assertRaises((ValueError, StopIteration)):
                    checker.validate_source(source, candidate)


if __name__ == "__main__":
    unittest.main()
