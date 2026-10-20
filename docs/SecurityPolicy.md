# Security policy

## Report privately

Send suspected vulnerabilities to [support@qtoapp.de](mailto:support@qtoapp.de). Include the affected revision, a minimal reproduction using synthetic data and the likely impact. Do not send passwords, active tokens, private notes, model exports or a full device dump. Do not post those details in a public issue. If sensitive evidence is needed, first agree on a suitable private transfer method.

Maintenance is best effort. There is no guaranteed response time or bug-bounty promise. This policy covers this website repository; installed-app vulnerabilities and third-party services need their own assessment.

## Before a commit

Install the official Gitleaks 8.30.1 release and Python 3.10+. On Linux x64 the repository installer verifies the pinned official archive checksum:

```sh
python3 scripts/install-gitleaks.py --destination /tmp/qto-gitleaks
python3 scripts/check-secrets.py --binary /tmp/qto-gitleaks
GITLEAKS_BIN=/tmp/qto-gitleaks python3 -m unittest discover -s tests -p '*_test.py'
```

Run these from repository root. On another platform, install the matching official release and pass its executable path with `--binary`. The check scans fetched Git history and a disposable snapshot of tracked plus nonignored untracked files. It refuses symlinks and files over 10 MiB for explicit review. Ignored local state is not read. Binary/media privacy, inaccessible refs, retained GitHub objects and other repositories still require separate checks.

Review staged files explicitly before committing. `.gitignore` does not untrack files or remove history. CI uses full checkout history, read-only permissions, no stored credentials and no privileged fork execution. Documentation-only changes trigger source checks too. Do not add broad tests/docs exceptions or a baseline that silently hides unresolved findings.

## If a credential is found

Revoke or rotate it through its provider before relying on source cleanup. Keep its value out of logs/issues/docs. Preserve private recovery, identify every affected ref/path/remote surface and obtain approval for exact destructive changes. Deleting a branch or rewriting history does not erase other clones, old CI logs or retained GitHub objects.

## Website controls

The site has no backend/account system or runtime tracking. Runtime assets are local; navigation destinations and output files are checked; production approval is fail-closed. Do not weaken the guard, CSP or privacy boundaries to pass a build. Assess dependencies using the lockfile and retain upstream notices. A public repository does not certify hosting, DNS, email delivery or Android release safety.
