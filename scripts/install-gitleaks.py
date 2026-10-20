#!/usr/bin/env python3
"""Download the exact official Linux x64 scanner and verify its pinned SHA-256."""
import argparse
import hashlib
from io import BytesIO
from pathlib import Path
import platform
import tarfile
from urllib.request import urlopen

VERSION = '8.30.1'
SHA256 = '551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb'
URL = f'https://github.com/gitleaks/gitleaks/releases/download/v{VERSION}/gitleaks_{VERSION}_linux_x64.tar.gz'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--destination', required=True, type=Path)
    args = parser.parse_args()
    if platform.system() != 'Linux' or platform.machine() not in ('x86_64', 'AMD64'):
        parser.error('This installer is for Linux x64; install the official matching release manually.')
    with urlopen(URL, timeout=60) as response:
        archive = response.read(32 * 1024 * 1024)
    if hashlib.sha256(archive).hexdigest() != SHA256:
        raise SystemExit('Scanner checksum mismatch; nothing was installed.')
    with tarfile.open(fileobj=BytesIO(archive), mode='r:gz') as source:
        member = source.getmember('gitleaks')
        if not member.isfile():
            raise SystemExit('Unexpected scanner archive member.')
        binary = source.extractfile(member).read()
    args.destination.parent.mkdir(parents=True, exist_ok=True)
    args.destination.write_bytes(binary)
    args.destination.chmod(0o700)
    print(args.destination)


if __name__ == '__main__':
    main()
