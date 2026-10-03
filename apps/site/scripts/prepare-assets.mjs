import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const projectRoot = resolve(siteRoot, '..', '..');
const brandSource = resolve(projectRoot, 'project-assets', 'brand');
const fontSource = resolve(projectRoot, 'project-assets', 'fonts');
const arabicSource = resolve(projectRoot, 'docs', 'design', 'comparisons', 'assets');
const publicBrand = resolve(siteRoot, 'public', 'assets', 'brand');
const publicLicenses = resolve(siteRoot, 'public', 'licenses');

await mkdir(publicBrand, { recursive: true });
await mkdir(publicLicenses, { recursive: true });

await sharp(resolve(brandSource, 'qto-full-logo.png'))
  .resize({ width: 654, height: 228, fit: 'inside', withoutEnlargement: true })
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(resolve(publicBrand, 'qto-full-logo.png'));

await sharp(resolve(brandSource, 'qto-icon-on-black.png'))
  .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(resolve(publicBrand, 'qto-icon-on-black.png'));

for (const [source, destination] of [
  [resolve(fontSource, 'inter-ofl.txt'), resolve(publicLicenses, 'inter-ofl.txt')],
  [resolve(fontSource, 'space-grotesk-ofl.txt'), resolve(publicLicenses, 'space-grotesk-ofl.txt')],
  [resolve(arabicSource, 'noto-sans-arabic-ofl.txt'), resolve(publicLicenses, 'noto-sans-arabic-ofl.txt')],
]) {
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
}

console.log('Prepared optimized QtO logo/icon derivatives and copied three OFL notices.');
