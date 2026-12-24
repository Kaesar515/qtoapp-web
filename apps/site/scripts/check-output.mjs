import { readFile, readdir } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteConfig } from '../src/config/site-config.mjs';
import { hasUnresolvedPublicationCopy, unexpectedHtmlDestinations } from './output-policy.mjs';
import { reviewedContentSha256 } from './reviewed-content.mjs';

const mode = process.argv[2];
if (mode !== 'draft' && mode !== 'production') {
  console.error('Usage: node scripts/check-output.mjs <draft|production>');
  process.exit(2);
}

const root = fileURLToPath(new URL('../dist', import.meta.url));
const forbiddenExtensions = new Set(['.env', '.md', '.ts', '.tsx', '.map']);
const forbiddenNames = new Set(['package.json', 'package-lock.json', 'CODEX.md']);
const allowedExtensions = new Set(['.html', '.css', '.js', '.json', '.png', '.webp', '.woff2', '.svg', '.txt', '.xml']);
const allowedTopLevel = new Set(['_astro', 'assets', 'licenses', 'en', 'de', 'ar', 'ru', '404.html', 'index.html', 'robots.txt', 'sitemap.xml', 'build-metadata.json', 'support', 'beta-feedback', 'privacy', 'impressum', 'ai-reporting', 'accessibility']);
const secretPattern = /(BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|QTO_RELEASE_APPROVAL_REFERENCE=|QTO_AI_CONTENT_REPORT_ENDPOINT=)/;

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else files.push(path);
  }
  return files;
}

let files;
try {
  files = await walk(root);
} catch (error) {
  console.error(`Output check failed: dist is unavailable (${error.message}).`);
  process.exit(1);
}

const relativeFiles = files.map((file) => relative(root, file).replaceAll('\\', '/'));
const violations = relativeFiles.filter(
  (file) => forbiddenExtensions.has(extname(file)) || forbiddenNames.has(file.split('/').at(-1)) || !allowedExtensions.has(extname(file)) || !allowedTopLevel.has(file.split('/')[0]),
);

for (const file of files.filter((path) => ['.html', '.js', '.css', '.json'].includes(extname(path)))) {
  const content = await readFile(file, 'utf8');
  if (secretPattern.test(content)) violations.push(`${relative(root, file)} contains a secret marker`);
  if (mode === 'production' && hasUnresolvedPublicationCopy(content)) violations.push(`${relative(root, file)} contains draft or unresolved publication content`);
  if (extname(file) === '.html') {
    for (const issue of unexpectedHtmlDestinations(content, siteConfig)) violations.push(`${relative(root, file)} contains an ${issue}`);
  }
}

const metadataPath = join(root, 'build-metadata.json');
let metadata;
try { metadata = JSON.parse(await readFile(metadataPath, 'utf8')); } catch { violations.push('build-metadata.json is missing or invalid'); }
if (metadata?.schemaVersion !== 1 || metadata?.mode !== mode) violations.push(`build metadata does not match requested ${mode} scan`);
if (metadata?.syntheticTestOnly === true) violations.push('synthetic test artifact cannot pass publication output checks');
if (JSON.stringify(metadata?.androidAvailability) !== JSON.stringify(siteConfig.androidAvailability)) violations.push('build Android state does not match configuration');
if (metadata?.reviewedContentSha256 !== await reviewedContentSha256()) violations.push('build content identity does not match current source');

const indexPath = join(root, 'index.html');
const index = await readFile(indexPath, 'utf8').catch(() => '');
if (!index) violations.push('index.html is missing or empty');
if (mode === 'draft' && !/noindex,nofollow/.test(index)) violations.push('draft index lacks noindex,nofollow');
if (mode === 'production' && /noindex,nofollow/.test(index)) violations.push('production index contains draft noindex');

if (violations.length > 0) {
  console.error(`Output check failed:\n- ${violations.join('\n- ')}`);
  process.exit(1);
}

console.log(`Output check passed (${mode}): ${relativeFiles.length} files, no forbidden source/secrets.`);
