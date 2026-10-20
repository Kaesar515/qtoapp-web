# Architecture

QtO's website is a static Astro/TypeScript application. It explains the Android product and provides support, feedback templates, legal/privacy, AI-reporting information and accessibility pages. It does not store notes, collect reports or run AI inference.

```mermaid
flowchart LR
  Config[Public configuration] --> Build[Astro build]
  Text[Four locale dictionaries] --> Build
  Assets[Local brand assets and fonts] --> Build
  Approval[Content-bound approval] --> Guard[Production guard]
  Guard --> Build
  Build --> Scan[Output checks]
  Scan --> Static[Static HTML, CSS and JS]
  Static --> Visitor[Visitor browser]
  Visitor -->|Explicit mail link| Mail[Visitor email application]
```

## Source responsibilities

- `src/pages`: root, localized routes, aliases, 404, robots and sitemap.
- `src/components` / `src/layouts`: reusable page structure and product illustrations. Illustrative examples use synthetic content.
- `src/i18n`: typed English/German/Arabic/Russian dictionaries and validation. Arabic uses RTL; LTR identifiers and logos retain their intended direction.
- `src/styles`: shared dark palette, responsive layouts and motion rules.
- `src/scripts`: progressive enhancement for navigation, copy actions and demonstrations; no persistence or analytics.
- `src/lib`: localized paths, verified Android actions and encoded email templates.
- `scripts`: build/approval/output policy, asset preparation and inspection runners.
- `tests`: unit contracts and browser checks against the actual built artifact.

The build generates 28 canonical localized pages plus root, English aliases and 404. Fonts and runtime images/scripts are served locally. Provider links and a configured verified Android destination are ordinary navigation links, not permission to load arbitrary external runtime resources.

## Privacy and safety boundaries

Visitors request generated files from the host. Host infrastructure can process access data independently of application code. Clipboard actions require an explicit click; mail links open the visitor's email application. The static site has no database, authentication, form endpoint or report receiver.

The Android app and any future reporting service are outside this repository. Website copy about an app feature must match verified behavior; a source inspection or website test is not installed-app proof.

## Release boundary

Draft output includes noindex. Production requires a real approval object bound to a normalized content digest; the output scan checks mode, Android state, source identity, allowed files and destinations. Approval tests use explicit fixtures only to test the mechanism. Security headers and country-aware root routing live in Vercel configuration and require actual hosted checks before provider behavior can be certified.
