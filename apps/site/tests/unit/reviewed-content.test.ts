import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, it } from 'vitest';
import { reviewedContentSha256 } from '../../scripts/reviewed-content.mjs';

it('binds approval to changed content/assets/config while ignoring checkout line endings', async () => {
  const root = await mkdtemp(join(tmpdir(), 'qto-reviewed-content-'));
  try {
    for (const directory of ['src', 'public', 'scripts']) await mkdir(join(root, directory));
    for (const path of ['package.json', 'package-lock.json', 'astro.config.mjs', 'vercel.json']) await writeFile(join(root, path), '{}\n');
    await writeFile(join(root, 'src/copy.ts'), 'public copy\nsecond line\n');
    await writeFile(join(root, 'public/image.png'), Buffer.from([0, 1, 2]));
    const original = await reviewedContentSha256(root);
    await writeFile(join(root, 'src/copy.ts'), 'public copy\r\nsecond line\r\n');
    expect(await reviewedContentSha256(root)).toBe(original);
    await writeFile(join(root, 'src/copy.ts'), 'changed public copy\n');
    expect(await reviewedContentSha256(root)).not.toBe(original);
    const changedCopy = await reviewedContentSha256(root);
    await writeFile(join(root, 'public/image.png'), Buffer.from([0, 1, 3]));
    expect(await reviewedContentSha256(root)).not.toBe(changedCopy);
    const changedImage = await reviewedContentSha256(root);
    await writeFile(join(root, 'vercel.json'), '{"headers":[]}\n');
    expect(await reviewedContentSha256(root)).not.toBe(changedImage);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
