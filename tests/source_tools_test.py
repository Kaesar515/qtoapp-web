"""End-to-end publication checks using synthetic credentials in disposable Git repos."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCANNER = ROOT / 'scripts/check-secrets.py'
BINARY = os.environ.get('GITLEAKS_BIN', 'gitleaks')
# Assemble the fake value so this test itself contains no credential-shaped literal.
FAKE = 'ghp_' + 'Ab3Cd4Ef5Gh6Ij7Kl8Mn9Op0Qr1St2Uv3Wx4'

class SourceSecretChecks(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = Path(self.tmp.name)
        self.git('init', '-q')
        self.git('config', 'user.name', 'Fixture')
        self.git('config', 'user.email', 'fixture@example.invalid')
        (self.repo / 'ReadMe.md').write_text('Safe fixture.\n')
        self.commit()

    def tearDown(self):
        self.tmp.cleanup()

    def git(self, *args):
        return subprocess.run(['git', '-C', str(self.repo), *args], check=True,
                              capture_output=True, text=True)

    def commit(self):
        self.git('add', '.')
        self.git('commit', '-qm', 'Fixture update')

    def scan(self):
        return subprocess.run(['python3', str(SCANNER), '--repo', str(self.repo),
                               '--binary', BINARY], capture_output=True, text=True)

    def assert_rejected_without_echo(self, result):
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertNotIn(FAKE, result.stdout + result.stderr)

    def test_safe_source_and_ignored_local_environment_pass(self):
        (self.repo / '.gitignore').write_text('.env\n')
        (self.repo / '.env').write_text('TOKEN=' + FAKE)
        result = self.scan()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_uncommitted_tracked_document_secret_is_rejected(self):
        (self.repo / 'ReadMe.md').write_text('token=' + FAKE)
        self.assert_rejected_without_echo(self.scan())

    def test_untracked_document_secret_is_rejected(self):
        (self.repo / 'Notes.md').write_text('token=' + FAKE)
        self.assert_rejected_without_echo(self.scan())

    def test_staged_secret_with_safe_working_copy_is_rejected(self):
        (self.repo / 'Notes.md').write_text('token=' + FAKE)
        self.git('add', 'Notes.md')
        (self.repo / 'Notes.md').write_text('Safe working copy.\n')
        self.assert_rejected_without_echo(self.scan())

    def test_staged_secret_with_missing_working_copy_is_rejected(self):
        (self.repo / 'Notes.md').write_text('token=' + FAKE)
        self.git('add', 'Notes.md')
        (self.repo / 'Notes.md').unlink()
        self.assert_rejected_without_echo(self.scan())

    def test_secret_in_commit_message_is_rejected(self):
        (self.repo / 'ReadMe.md').write_text('Another safe fixture.\n')
        self.git('add', 'ReadMe.md')
        self.git('commit', '-qm', 'Synthetic token=' + FAKE)
        self.assert_rejected_without_echo(self.scan())

    def test_deleted_secret_is_still_found_in_history(self):
        (self.repo / 'Notes.md').write_text('token=' + FAKE)
        self.commit()
        self.git('rm', 'Notes.md')
        self.git('commit', '-qm', 'Remove fixture')
        self.assert_rejected_without_echo(self.scan())

if __name__ == '__main__':
    unittest.main()
