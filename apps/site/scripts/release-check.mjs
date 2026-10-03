import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const npmCli = process.env.npm_execpath;
if (!npmCli) {
  console.error('release:check must be run through npm.');
  process.exit(1);
}

const steps = [
  ['run', 'check:content'],
  ['run', 'check'],
  ['run', 'test'],
  ['run', 'build:release'],
  ['run', 'check:output:release'],
  ['run', 'test:e2e'],
];

for (const args of steps) {
  const result = spawnSync(process.execPath, [npmCli, ...args], {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
