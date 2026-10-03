export function feedbackSubject(locale: string): string {
  return `[QtO beta feedback] ${locale}`;
}

export function feedbackMailto(email: string, locale: string, template: string): string {
  const subject = feedbackSubject(locale);
  const params = new URLSearchParams({ subject, body: template });
  return `mailto:${email}?${params.toString()}`;
}
