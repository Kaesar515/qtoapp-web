import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Bind approval to source/assets/configuration, independent of Git checkout and
// Windows CRLF conversion. Dependencies/build output/private evidence are excluded.
export async function reviewedContentSha256(root = fileURLToPath(new URL('..', import.meta.url))) {
  async function walk(directory) {
    const entries = await readdir(join(root, directory), { withFileTypes: true });
    const lists = await Promise.all(entries.map((entry) => entry.isDirectory()
      ? walk(`${directory}/${entry.name}`)
      : [`${directory}/${entry.name}`]));
    return lists.flat();
  }
  const paths = [...await walk('src'), ...await walk('public'), ...await walk('scripts'),
    'package.json', 'package-lock.json', 'astro.config.mjs', 'vercel.json'].sort();
  const hash = createHash('sha256');
  for (const path of paths) {
    const bytes = await readFile(join(root, path));
    const content = /\.(?:ts|mjs|astro|css|json|svg|txt)$/.test(path)
      ? Buffer.from(bytes.toString('utf8').replaceAll('\r\n', '\n')) : bytes;
    hash.update(`${path}\0${content.length}\0`);
    hash.update(content);
  }
  return hash.digest('hex');
}
