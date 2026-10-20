#!/usr/bin/env python3
"""Check relative links in the curated public documentation, without external requests."""
import argparse
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

PUBLIC_DOCS = [
    'ReadMe.md', 'Contributing.md', 'CommercialLicensing.md', 'TrademarkPolicy.md',
    'docs/BuildGuide.md', 'docs/Architecture.md', 'docs/SecurityPolicy.md',
    'docs/ThirdPartyNotices.md', 'docs/ReleaseApproval.md', 'docs/licensing/LicenseProposal.md',
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('files', nargs='*')
    args = parser.parse_args()
    root = args.root.resolve()
    errors = []
    for name in args.files or PUBLIC_DOCS:
        source = root / name
        if not source.is_file():
            errors.append(name + ': document missing')
            continue
        for destination in re.findall(r'\]\(([^)]+)\)', source.read_text()):
            value = destination.strip('<>')
            if value.startswith('#') or urlsplit(value).scheme:
                continue
            target = (source.parent / unquote(value.split('#', 1)[0])).resolve()
            if not target.is_relative_to(root):
                errors.append(name + ': link outside publication root: ' + value)
            elif not target.exists():
                errors.append(name + ': missing link: ' + value)
    if errors:
        print('\n'.join(errors))
        return 1
    print('Public documentation links passed.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
