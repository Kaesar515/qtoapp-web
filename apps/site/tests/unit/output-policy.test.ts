import { describe, expect, it } from 'vitest';
import { hasUnresolvedPublicationCopy, unexpectedHtmlDestinations } from '../../scripts/output-policy.mjs';

const config = { canonicalOrigin: 'https://qtoapp.de', supportEmail: 'support@qtoapp.de', androidAvailability: { status: 'unavailable' } };
describe('production content policy', () => {
  it.each(['Send the draft on Friday', 'Entwurf senden', 'Отправить черновик', 'أرسل المسودة', 'unresolved task'])('allows legitimate product text: %s', (copy) => {
    expect(hasUnresolvedPublicationCopy(copy)).toBe(false);
  });
  it.each(['preparation draft', 'not approved for publication', 'Vorbereitungsentwurf', 'nicht zur Veröffentlichung', 'подготовительный черновик', 'не одобрена для публикации', 'مسودة تحضيرية', 'غير معتمدة للنشر'])('rejects internal setup wording: %s', (copy) => {
    expect(hasUnresolvedPublicationCopy(copy)).toBe(true);
  });
});
describe('navigation versus resource destinations', () => {
  it.each(['testing', 'public'])('allows only the exact %s navigation URL', (status) => {
    const destination = status === 'public' ? 'https://play.google.com/store/apps/details?id=fixture' : 'https://example.test/invite';
    const current = { ...config, androidAvailability: status === 'public' ? { status, playStoreUrl: destination } : { status, invitationUrl: destination } };
    expect(unexpectedHtmlDestinations(`<a href="${destination}">Download</a>`, current)).toEqual([]);
    for (const html of [`<a href="${destination}&other=1">Other</a>`, `<script src="${destination}"></script>`, `<link href="${destination}">`, `<img src="${destination}">`, '<a href="//evil.test/">Other</a>', '<a href="javascript:alert(1)">Other</a>']) {
      expect(unexpectedHtmlDestinations(html, current)).not.toEqual([]);
    }
  });
  it('keeps unavailable state local and matches the complete mail recipient', () => {
    expect(unexpectedHtmlDestinations('<a href="/en/support/">Help</a><a href="mailto:support@qtoapp.de?subject=Hello%20there">Mail</a><img src="/assets/logo.png">', config)).toEqual([]);
    expect(unexpectedHtmlDestinations('<a href="https://play.google.com/store/apps/details?id=fixture">Play</a>', config)).not.toEqual([]);
    expect(unexpectedHtmlDestinations('<a href="mailto:support@qtoapp.de.evil.test">Mail</a>', config)).not.toEqual([]);
  });
});
