# Third-party notices

First-party licensing does not replace upstream permissions. Keep applicable license text, copyright notices and modification obligations when redistributing any component. No model weights, Android native libraries or dependency installation folders belong in this website's public source candidate.

## Fonts

The website self-hosts Inter, Space Grotesk and Noto Sans Arabic WOFF2 subsets. Their SIL Open Font License texts are retained and distributed:

- [Inter notice](../apps/site/public/licenses/inter-ofl.txt)
- [Space Grotesk notice](../apps/site/public/licenses/space-grotesk-ofl.txt)
- [Noto Sans Arabic notice](../apps/site/public/licenses/noto-sans-arabic-ofl.txt)

Original font source files and provenance are maintained privately with the project asset records. Generated web-font files and their notices must remain together. Font licenses are independent of the noncommercial terms for owned website code.

## Build and test dependencies

[DependencyInventory.json](DependencyInventory.json) records all 388 exact package-lock entries, including platform-optional dependencies, their declared licenses and the lockfile SHA-256. Major tools include Astro, TypeScript, Sharp, Vitest, Playwright and axe-core. Some image-processing/platform binaries have LGPL or mixed-license declarations; do not assume that every dependency is MIT or relicense them under the first-party proposal.

This inventory records declarations, not a substitute for upstream terms or a claim that all platform binaries were installed. `npm ci` fetches packages under their own terms; no `node_modules` distribution is included here. If shipping a build tool or native binary separately, review and satisfy its actual redistribution obligations.

## Branding and illustrations

QtO logos were supplied as project brand material; their distribution scope must be approved separately. The product preview uses three owner-supplied QtO Android screenshots with sample content. The separate interactive examples are illustrations. Do not substitute user screenshots without privacy review. See [brand policy](../TrademarkPolicy.md).

## First-party license

The first-party [LICENSE](../LICENSE) reproduces the approved PolyForm Noncommercial standard text, with [source and approval](licensing/LicenseProposal.md). It does not grant rights to third-party code, names, fonts or contributed material outside the licensor's authority.
