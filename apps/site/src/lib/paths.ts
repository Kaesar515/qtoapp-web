import { isLocale } from '../i18n';
import { pageKeys, type Locale, type PageKey } from '../i18n/types';

const pageSlugs: Record<PageKey, string> = {
  home: '',
  support: 'support',
  'beta-feedback': 'beta-feedback',
  privacy: 'privacy',
  impressum: 'impressum',
  'ai-reporting': 'ai-reporting',
  accessibility: 'accessibility',
};

export const sharedAnchorIds = ['workflow', 'features', 'faq', 'download', 'support'] as const;
export type SharedAnchorId = (typeof sharedAnchorIds)[number];

export function isPageKey(value: unknown): value is PageKey {
  return typeof value === 'string' && pageKeys.includes(value as PageKey);
}

export function isSharedAnchor(value: unknown): value is SharedAnchorId {
  return typeof value === 'string' && sharedAnchorIds.includes(value as SharedAnchorId);
}

export function localizedPath(
  locale: unknown,
  pageKey: unknown,
  fragment?: unknown,
): string | undefined {
  if (!isLocale(locale) || !isPageKey(pageKey)) return undefined;
  const slug = pageSlugs[pageKey];
  const base = slug ? `/${locale}/${slug}/` : `/${locale}/`;
  return isSharedAnchor(fragment) ? `${base}#${fragment}` : base;
}

export function localeHome(locale: Locale): string {
  return `/${locale}/`;
}
