# Contributing

Thanks for helping improve the QtO website. Start with the [build guide](docs/BuildGuide.md) and [architecture](docs/Architecture.md). The Android app and its native/model toolchains are separate projects.

## Before opening a change

Describe the problem, expected behavior and proposed scope. Keep fixes small, preserve the current QtO design, and discuss substantial visual or architectural changes first. Use synthetic notes and screenshots; never include private app data, account information or credentials.

Contributions are made under the project’s PolyForm Noncommercial terms unless separately agreed in writing. Copyright remains with the contributor. A contribution does not automatically grant the maintainer commercial relicensing rights; those require separate written permission. A copyright sign-off alone is not such a grant.

## Development

1. Create a branch and install with `npm ci` in `apps/site`.
2. Change the smallest responsible component or script. Prefer existing platform features to new dependencies.
3. Keep English, German, Arabic and Russian content structures in sync. Verify Arabic direction and mixed-script identifiers.
4. Preserve keyboard focus, no-JavaScript fallbacks and reduced-motion behavior. Check the changed experience at phone and desktop widths.
5. Add a regression test for a behavior fix. Comments should explain a decision or invariant, not repeat the next line.
6. Run the documented content, type, unit, build/output and relevant browser checks. Run the repository secret check before committing.

## Pull requests

Explain the concrete problem, resulting behavior and validation. State meaningful limits; do not claim a deployment, device result or legal review that was not performed. Keep formatting-only changes separate from behavior fixes. Retain upstream license notices and record new assets/dependencies with their source and terms.

Do not commit `node_modules`, `dist`, local approvals from another project, `.env`, tokens, keys, logs, browser traces or private recovery data. Review the staged diff explicitly; ignore patterns do not remove already tracked files or earlier history.

Product support belongs at support@qtoapp.de. Use the [private security process](docs/SecurityPolicy.md) for vulnerabilities. Maintenance is best effort; no response-time guarantee is offered.
