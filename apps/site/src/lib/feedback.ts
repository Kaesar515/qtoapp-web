export function feedbackSubject(locale: string): string {
  return `[QtO beta feedback] ${locale}`;
}

export function feedbackMailto(email: string, locale: string, template: string): string {
  const subject = feedbackSubject(locale);
  const body = template.replace(/\r\n|\r|\n/g, '\r\n');
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
