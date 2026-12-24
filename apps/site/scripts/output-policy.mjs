const unresolved = /(preparation draft|not approved for publication|unresolved publication|vorbereitungsentwurf|nicht zur veröffentlichung|подготовительный черновик|не одобрена? для публикации|مسودة تحضيرية|غير معتمد(?:ة)? للنشر)/i;

export function hasUnresolvedPublicationCopy(content) {
  return unresolved.test(content);
}

export function androidDestination(availability) {
  const value = availability.status === 'testing' ? availability.invitationUrl
    : availability.status === 'public' ? availability.playStoreUrl : undefined;
  if (!value) {
    if (availability.status !== 'unavailable') throw new Error('Android destination is missing.');
    return undefined;
  }
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password
    || (availability.status === 'public' && url.hostname !== 'play.google.com')) {
    throw new Error('Android destination is not a permitted HTTPS URL.');
  }
  return url.href;
}

export function unexpectedHtmlDestinations(content, config) {
  const violations = [];
  const projectLinks = new Set(config.appRepository === 'https://github.com/Kaesar515/QtO'
    ? [config.appRepository, config.appRepository + '/releases'] : []);
  const android = androidDestination(config.androidAvailability);
  const providerNotices = new Set((config.privacyNoticeLinks ?? []).map(({ url: value }) => {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Provider notice must be a credential-free HTTPS URL.');
    return url.href;
  }));
  for (const [, tag, attributes] of content.matchAll(/<([a-z][\w-]*)\b([^<>]*?)>/gi)) {
    for (const [, name, , raw] of attributes.matchAll(/\b(href|src|content)\s*=\s*(["'])(.*?)\2/gi)) {
      const destination = raw.replaceAll('&amp;', '&').replace(/&#(?:x([\da-f]+)|(\d+));/gi,
        (_, hex, decimal) => String.fromCodePoint(parseInt(hex ?? decimal, hex ? 16 : 10)));
      if (name.toLowerCase() === 'content' && !/^(?:https?:|\/\/|mailto:)/i.test(destination)) continue;
      let url;
      try { url = new URL(destination, config.canonicalOrigin); } catch {
        violations.push('invalid destination'); continue;
      }
      if (url.protocol === 'mailto:') {
        if (tag.toLowerCase() !== 'a' || name.toLowerCase() !== 'href' || url.pathname !== config.supportEmail) {
          violations.push('unexpected mail destination');
        }
      } else if (url.origin !== config.canonicalOrigin || url.username || url.password) {
        if (!(tag.toLowerCase() === 'a' && name.toLowerCase() === 'href'
          && ((android && url.href === android) || projectLinks.has(url.href) || providerNotices.has(url.href)))) {
          violations.push('unexpected external destination');
        }
      }
    }
  }
  return violations;
}
