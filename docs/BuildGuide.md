# Build guide

## Requirements

Use Node.js 24 LTS and npm. CI uses Node 24.14.0; the isolated source-preparation checkout was tested with Node 24.22.0. Exact dependency versions are committed in `apps/site/package-lock.json`. Use `npm ci` for repeatable installation.

All application commands run from `apps/site`. On Windows, run them in PowerShell with Windows Node. In WSL, use a Linux Node installation and keep its dependencies separate from Windows `node_modules`; native packages are platform-specific. Do not copy an old dependency folder into a clean checkout.

```sh
cd apps/site
npm ci
npm run dev
```

The development server prints its address. `npm run build` creates a draft under `dist`; `npm run preview -- --host 127.0.0.1` serves the existing output. Never serve the entire repository directory.

## Validation

```sh
npm run check:content
npm run check
npm test
npm run build
npm run check:output
npx playwright install --with-deps chrome
npm run test:e2e
```

The browser suite starts its own preview on port 4321. Stop another preview for the same project first if Astro refuses to start it. Additional commands are `test:cross-browser` (Firefox/WebKit) and `test:performance` (local lab measurements); install the corresponding browser binaries before running them. A lab result is not field performance or complete accessibility certification.

`prepare:assets` recreates optimized logo derivatives from `project-assets/brand` and copies retained font notices. Do not replace source artwork or add private screenshots. Fonts are already self-hosted in `public/assets/fonts`.

## Configuration

`src/config/site-config.mjs` defines the canonical origin, public support/operator information, provider notice links and Android state. `src/config/site.ts` supplies the TypeScript contract. Locale dictionaries are under `src/i18n`; all four must retain matching structure. Paths and allowed section anchors are defined in `src/lib/paths.ts`.

This static site needs no API key for normal development. `QTO_PUBLICATION_EVIDENCE` optionally names an explicit release-approval JSON; it is a file path, not a secret. `PUBLIC_RELEASE_MODE` is set by the build script. Do not invent environment variables, copy historic `.env` files or add analytics.

## Production builds

```sh
npm run build:release
npm run check:output:release
```

The first command checks the complete owner-approved `publication-evidence.json` inside the app root unless an explicit evidence path is supplied. Approval is bound to the exact source, public assets, scripts, package files and deployment configuration. Missing, invalid, synthetic or stale evidence must fail. `release:check` runs the integrated content/type/unit/production/output/browser chain.

Documentation and repository-tooling changes outside that digest do not approve a changed website. A fork must provide its own truthful operator/configuration and approval; do not reuse QtO's owner acceptance. The Vercel target is root `apps/site`, output `dist`, build `npm run build:release && npm run check:output:release`. Creating a public repository does not authorize deployment or DNS changes.

Keep raw logs, traces, screenshots and recovery archives local. Source publication and installed Android/Google Play certification are separate workflows.

## December 2026 dependency update

The site pins Astro 7.5.3 and Vitest 5.1.2. SVGO 4.1.0 uses scoped npm overrides for css-select 7.0.0 and css-what 8.1.0 to resolve audit findings. These exceed the ranges declared by SVGO. When updating SVGO, check whether the overrides are still needed, test CSS selector handling in SVG optimization, run the full site tests and refresh the dependency inventory and production digest.
