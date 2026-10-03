import { describe, expect, it } from 'vitest';
import { validatePublicationEvidence } from '../../scripts/publication-evidence.mjs';

function validEvidence() {
  const approved = { approved: true, date: '2026-09-20', evidence: 'review-2026-09-20' };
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
  it('accepts a complete prelaunch fixture', () => expect(validatePublicationEvidence(validEvidence())).toEqual([]));
  it.each([
    ['legal approval', (value: any) => { value.legal.approved = false; }, 'legal evidence is not approved'],
    ['translation approval', (value: any) => { value.copy.ar.approved = false; }, 'ar copy approval is missing'],
    ['mailbox proof', (value: any) => { value.mailbox.verified = false; }, 'mailbox evidence is not approved'],
    ['store state', (value: any) => { value.publicationState = 'public'; }, 'Android status does not match publicationState'],
  ])('rejects missing %s', (_name, mutate, message) => {
    const value = validEvidence(); mutate(value);
    expect(validatePublicationEvidence(value)).toContain(message);
  });
  it('rejects an insecure testing invitation', () => {
    const value: any = validEvidence();
    value.publicationState = 'testing';
    value.android = { status: 'testing', destination: 'http://example.test/invite', date: '2026-09-20', evidence: 'test-link' };
    expect(validatePublicationEvidence(value)).toContain('Android destination must use HTTPS');
  });
});
