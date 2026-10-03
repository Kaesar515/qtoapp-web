import { describe, expect, it } from 'vitest';
import { resolveAndroidAction } from '../../src/lib/download';
import { feedbackMailto, feedbackSubject } from '../../src/lib/feedback';

const copy = {
  unavailable: { label: 'Support', status: 'Unavailable' },
  testing: { label: 'Test', status: 'Testing' },
  public: { label: 'Play', status: 'Public' },
};

describe('Android actions', () => {
  it('keeps unavailable state local', () => expect(resolveAndroidAction({ status: 'unavailable' }, copy, '/en/support/')).toEqual({ label: 'Support', status: 'Unavailable', href: '/en/support/', external: false }));
  it('accepts a secure testing invitation', () => expect(resolveAndroidAction({ status: 'testing', invitationUrl: 'https://example.test/invite' }, copy, '/support/').external).toBe(true));
  it('accepts an official public Play destination', () => expect(resolveAndroidAction({ status: 'public', playStoreUrl: 'https://play.google.com/store/apps/details?id=de.qto' }, copy, '/support/').label).toBe('Play'));
  it('rejects insecure and non-Play public destinations', () => {
    expect(() => resolveAndroidAction({ status: 'testing', invitationUrl: 'http://example.test' as `https://${string}` }, copy, '/support/')).toThrow(/HTTPS/);
    expect(() => resolveAndroidAction({ status: 'public', playStoreUrl: 'https://example.test/app' }, copy, '/support/')).toThrow(/play.google.com/);
  });
});

describe('feedback mail action', () => {
  it('encodes only the selected static template and locale subject', () => {
    const template = 'Line one\nLine & two';
    const href = feedbackMailto('support@qtoapp.de', 'ar', template);
    const parsed = new URL(href);
    expect(parsed.pathname).toBe('support@qtoapp.de');
    expect(parsed.searchParams.get('subject')).toBe(feedbackSubject('ar'));
    expect(parsed.searchParams.get('body')).toBe(template);
  });
});
