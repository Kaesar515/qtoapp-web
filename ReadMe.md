# QtO website

The public website for **QtO — Quick Thought Organizer**, an Android notes, tasks and routines app. This repository contains the product website, support information and legal pages. The Android application is maintained separately.

The site is built with Astro and TypeScript. It generates static pages in English, German, Arabic and Russian, with right-to-left layouts for Arabic, self-hosted fonts and motion that respects reduced-motion preferences. It has no account system, note storage, analytics or AI backend.

## Run locally

Use Node.js **24 LTS** (CI pins 24.14.0), npm and Git. Python 3.10+ is needed only for repository checks.

```sh
git clone https://github.com/Kaesar515/qtoapp-web.git
cd qtoapp-web/apps/site
npm ci
npm run dev
```

Open the local address printed by Astro. The repository currently requires GitHub access while publication is being prepared. For Windows/WSL setup and clean builds, see the [build guide](docs/BuildGuide.md).

## Verify changes

Run these commands from `apps/site`:

```sh
npm run check:content
npm run check
npm test
npm run build
npm run check:output
npx playwright install --with-deps chrome
npm run test:e2e
```

The browser tests use the built artifact. A draft build includes `noindex`; it is intended for development, not deployment. See [source security checks](docs/SecurityPolicy.md#before-a-commit) for the separate history/current-file scan.

## Project layout

```text
apps/site/
  src/         Pages, components, styles, dictionaries and browser scripts
  public/      Self-hosted brand assets, fonts and license notices
  scripts/     Build, output, asset and publication checks
  tests/       Unit and browser tests
scripts/       Repository security checks
tests/         Security-check integration tests
docs/          Build, architecture, contribution and licensing guidance
```

- [Architecture and data flow](docs/Architecture.md)
- [Configuration and production builds](docs/BuildGuide.md#production-builds)
- [Contributing](Contributing.md)
- [Security and private reporting](docs/SecurityPolicy.md)
- [Third-party notices](docs/ThirdPartyNotices.md)

## Deployment and forks

The maintained site targets Vercel with `apps/site` as the project root and `dist` as output. Production builds require explicit content approval bound to the exact source/configuration digest. Do not bypass the guard or reuse QtO's approval for a changed deployment.

Before deploying a fork, replace the canonical origin, contact and operator information, review its privacy notice and asset permissions, then obtain approval for your own configuration. An Android download button must point to a verified release; this repository does not publish or certify the app.

## Reuse and branding

The intended model is **free noncommercial reuse, with commercial reuse requiring separate permission**. First-party website code and documentation are licensed under [PolyForm Noncommercial 1.0.0](LICENSE), with the required attribution in [NOTICE](NOTICE). See the [license decision](docs/licensing/LicenseProposal.md). Dependencies and fonts retain their own terms. See [commercial licensing](CommercialLicensing.md) and [QtO branding](TrademarkPolicy.md).

## Support

For QtO product questions, contact [support@qtoapp.de](mailto:support@qtoapp.de). For code changes, follow the contribution guide. Report suspected vulnerabilities privately; do not post credentials, private notes or device exports in a public issue.
