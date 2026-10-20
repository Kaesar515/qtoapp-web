"""Public documentation must resolve locally without depending on private files."""
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/check-doc-links.py'

class DocumentationLinks(unittest.TestCase):
    def check(self, root):
        return subprocess.run(['python3', str(SCRIPT), '--root', str(root), 'ReadMe.md'],
                              capture_output=True, text=True)

    def test_existing_local_file_and_external_link_pass(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'ReadMe.md').write_text('[Guide](Guide.md) [Web](https://example.invalid)')
            (root / 'Guide.md').write_text('# Guide\n')
            result = self.check(root)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_missing_private_link_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'ReadMe.md').write_text('[Private](private/Notes.md)')
            result = self.check(root)
            self.assertEqual(result.returncode, 1)
            self.assertIn('private/Notes.md', result.stdout)

    def test_path_outside_public_root_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'ReadMe.md').write_text('[Other](../private.md)')
            result = self.check(root)
            self.assertEqual(result.returncode, 1)
            self.assertIn('outside', result.stdout)

if __name__ == '__main__':
    unittest.main()
