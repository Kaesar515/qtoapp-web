import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePublicationEvidence } from '../../scripts/publication-evidence.mjs';

const build = { canonicalOrigin: 'https://qtoapp.de', androidAvailability: { status: 'unavailable' }, reviewedContentSha256: '0'.repeat(64) };

function validEvidence() {
  const approved = { approved: true, date: '2026-09-20', evidence: 'review-2026-09-20', reviewedContentSha256: build.reviewedContentSha256 };
  return {
    schemaVersion: 1,
    publicationState: 'prelaunch',
    approval: approved,
    copy: { en: approved, de: approved, ar: approved, ru: approved },
    legal: { ...approved, publicIdentityComplete: true },
    mailbox: { verified: true, date: approved.date, evidence: approved.evidence },
    features: approved,
    assets: approved,
    design: approved,
    host: { ...approved, provider: 'vercel', canonicalOrigin: 'https://qtoapp.de' },
    android: { status: 'unavailable', date: approved.date, evidence: approved.evidence },
  };
}

describe('publication evidence guard', () => {
  it('accepts a complete prelaunch fixture', () => expect(validatePublicationEvidence(validEvidence(), build)).toEqual([]));
  it.each(['2026-02-31', '2025-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '9999-12-31', '2026-1-6'])('rejects invalid or future calendar date %s', (date) => {
    const value = validEvidence(); value.approval.date = date;
    expect(validatePublicationEvidence(value, build)).toContain('publication approval date is invalid');
  });
  it('accepts a real past leap day', () => {
    const value = validEvidence(); value.approval.date = '2024-02-29';
    expect(validatePublicationEvidence(value, build)).toEqual([]);
  });
  it('rejects explicitly synthetic evidence even when every approval field is true', () => {
    expect(validatePublicationEvidence({ ...validEvidence(), syntheticTestOnly: true }, build)).toContain('synthetic test evidence cannot approve publication');
  });
  it.each([
    ['legal approval', (value: any) => { value.legal.approved = false; }, 'legal evidence is not approved'],
    ['translation approval', (value: any) => { value.copy.ar.approved = false; }, 'ar copy approval is missing'],
    ['mailbox proof', (value: any) => { value.mailbox.verified = false; }, 'mailbox evidence is not approved'],
    ['store state', (value: any) => { value.publicationState = 'public'; }, 'Android status does not match publicationState'],
  ])('rejects missing %s', (_name, mutate, message) => {
    const value = validEvidence(); mutate(value);
    expect(validatePublicationEvidence(value, build)).toContain(message);
  });
  it('rejects evidence without the actual build configuration', () => {
    expect(validatePublicationEvidence(validEvidence())).toContain('actual build configuration is required');
  });
  it('rejects approval for different reviewed content', () => {
    const value = validEvidence(); value.approval.reviewedContentSha256 = '1'.repeat(64);
    expect(validatePublicationEvidence(value, build)).toContain('approval does not match reviewed build content');
  });
  it.each(['testing', 'public'] as const)('matches %s destination against the actual build', (status) => {
    const destination = status === 'public' ? 'https://play.google.com/store/apps/details?id=example.fixture' : 'https://example.test/invite';
    const value: any = validEvidence(); value.publicationState = status;
    value.android = { ...value.android, status, destination };
    expect(validatePublicationEvidence(value, build)).toContain('approval does not match configured Android status');
    const matching = { ...build, androidAvailability: status === 'public' ? { status, playStoreUrl: destination } : { status, invitationUrl: destination } };
    expect(validatePublicationEvidence(value, matching)).toEqual([]);
    value.android.destination = destination + '&different=true';
    expect(validatePublicationEvidence(value, matching)).toContain('approval does not match configured Android destination');
  });
  it('rejects an insecure testing invitation', () => {
    const value: any = validEvidence();
    value.publicationState = 'testing';
    value.android = { status: 'testing', destination: 'http://example.test/invite', date: '2026-09-20', evidence: 'test-link' };
    expect(validatePublicationEvidence(value, build)).toContain('Android destination must use HTTPS');
  });
});

const siteRoot = fileURLToPath(new URL('../../', import.meta.url));
const guardPath = join(siteRoot, 'scripts/check-release.mjs');
const acceptedEvidence = JSON.parse(await readFile(join(siteRoot, 'publication-evidence.json'), 'utf8'));

function runGuard(evidencePath = '', cwd = siteRoot, script = guardPath) {
  return spawnSync(process.execPath, [script], {
    cwd, encoding: 'utf8',
    env: { ...process.env, QTO_PUBLICATION_EVIDENCE: evidencePath },
  });
}

describe('release guard file resolution', () => {
  it('uses the approved project record without an environment variable or matching working directory', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'qto-release-default-'));
    try {
      const result = runGuard('', directory);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('complete pre-build guard');
    } finally { await rm(directory, { recursive: true, force: true }); }
  });

  it.each([
    ['missing', null, 'missing or could not be read'],
    ['malformed', '{broken', 'missing or could not be read'],
    ['stale', JSON.stringify({ ...acceptedEvidence, approval: { ...acceptedEvidence.approval, reviewedContentSha256: '0'.repeat(64) } }), 'does not match reviewed build content'],
    ['synthetic', JSON.stringify({ ...acceptedEvidence, syntheticTestOnly: true }), 'synthetic test evidence cannot approve publication'],
  ])('rejects a %s explicit override instead of falling back to the approved record', async (_name, content, message) => {
    const directory = await mkdtemp(join(tmpdir(), 'qto-release-override-'));
    const path = join(directory, 'evidence.json');
    try {
      if (content !== null) await writeFile(path, content);
      const result = runGuard(path);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(message);
    } finally { await rm(directory, { recursive: true, force: true }); }
  });

  it('still blocks a checkout without the default approval record', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'qto-release-absent-'));
    try {
      await mkdir(join(directory, 'scripts'), { recursive: true });
      await mkdir(join(directory, 'src/config'), { recursive: true });
      for (const path of ['scripts/check-release.mjs', 'scripts/publication-evidence.mjs', 'scripts/reviewed-content.mjs', 'src/config/site-config.mjs']) {
        await copyFile(join(siteRoot, path), join(directory, path));
      }
      const result = runGuard('', directory, join(directory, 'scripts/check-release.mjs'));
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('missing or could not be read');
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
});
