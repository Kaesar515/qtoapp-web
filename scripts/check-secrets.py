#!/usr/bin/env python3
"""Scan Git history and publishable working files without reading ignored local state."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

VERSION = '8.30.1'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--binary', default='gitleaks')
    args = parser.parse_args()
    root = args.repo.resolve()
    try:
        version = subprocess.check_output([args.binary, 'version'], text=True).strip()
        if version.lstrip('v') != VERSION:
            raise ValueError('Use the pinned Gitleaks ' + VERSION + ' release.')
        paths = subprocess.check_output(
            ['git', '-C', str(root), 'ls-files', '--cached', '--others',
             '--exclude-standard', '-z']).split(b'\0')
        common = [args.binary, '--redact=100', '--ignore-gitleaks-allow', '--no-banner']
        history = subprocess.run(common + ['git', '--log-opts=--all --full-history', str(root)])
        if history.returncode:
            return 1
        with tempfile.TemporaryDirectory(prefix='qto-source-scan-') as directory:
            snapshot = Path(directory)
            count = 0
            for raw in sorted(set(paths)):
                if not raw:
                    continue
                relative = Path(raw.decode('utf-8'))
                source = root / relative
                # Fail rather than traverse outside the candidate through a symlink.
                if source.is_symlink() or not source.resolve().is_relative_to(root):
                    raise ValueError('Candidate contains a symlink or escaping path: ' + str(relative))
                if not source.is_file():
                    continue  # Deleted files remain covered by the history scan.
                if source.stat().st_size > 10 * 1024 * 1024:
                    raise ValueError('Candidate file exceeds 10 MiB; review it before publishing: ' + str(relative))
                target = snapshot / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, target)
                count += 1
            current = subprocess.run(common + ['dir', str(snapshot)])
            if current.returncode:
                return 1
            print(f'Source secret checks passed: history plus {count} candidate files.')
        print('Binary/media privacy, ignored files and remote retained objects require separate review.')
        return 0
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print('Source secret checks failed:', error)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
