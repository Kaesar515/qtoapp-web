import { spawnSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { siteConfig } from '../src/config/site-config.mjs';
import { reviewedContentSha256 } from './reviewed-content.mjs';

const mode = process.argv[2];
if (mode !== 'draft' && mode !== 'production') {
  console.error('Usage: node scripts/build.mjs <draft|production>');
  process.exit(2);
}

if (mode === 'production') {
  const guard = spawnSync(process.execPath, ['scripts/check-release.mjs'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdio: 'inherit',
    env: process.env,
  });
  if (guard.status !== 0) process.exit(guard.status ?? 1);
}

const astroCli = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url));
const result = spawnSync(process.execPath, [astroCli, 'build'], {
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  stdio: 'inherit',
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', PUBLIC_RELEASE_MODE: mode },
});
if (result.status !== 0) process.exit(result.status ?? 1);
await writeFile(
  fileURLToPath(new URL('../dist/build-metadata.json', import.meta.url)),
  `${JSON.stringify({ schemaVersion: 1, mode, androidAvailability: siteConfig.androidAvailability, reviewedContentSha256: await reviewedContentSha256() })}\n`,
  'utf8',
);
