import { localeCodes, pageKeys, type Locale, type PageKey } from '../i18n/types';
import { localizedPath } from './paths';

export interface CanonicalRoute {
  locale: Locale;
  pageKey: PageKey;
  path: string;
  slug: string | undefined;
}

export const canonicalRoutes: CanonicalRoute[] = localeCodes.flatMap((locale) =>
  pageKeys.map((pageKey) => {
    const path = localizedPath(locale, pageKey);
    if (!path) throw new Error(`Cannot build path for ${locale}/${pageKey}`);
    const slug = pageKey === 'home' ? undefined : pageKey;
    return { locale, pageKey, path, slug };
  }),
);

export const informationPageKeys = pageKeys.filter((pageKey) => pageKey !== 'home');

export const bareEnglishAliases = informationPageKeys.map((pageKey) => {
  const target = localizedPath('en', pageKey);
  if (!target) throw new Error(`Cannot build English alias for ${pageKey}`);
  return { alias: pageKey, pageKey, target };
});
