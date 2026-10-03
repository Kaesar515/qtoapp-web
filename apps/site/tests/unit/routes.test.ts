import { describe, expect, test } from 'vitest';
import { localeCodes, pageKeys } from '../../src/i18n';
import { bareEnglishAliases, canonicalRoutes } from '../../src/lib/routes';

describe('canonical route manifest', () => {
  test('contains exactly four locales by seven page keys', () => {
    expect(canonicalRoutes).toHaveLength(28);
    expect(new Set(canonicalRoutes.map((route) => route.path)).size).toBe(28);
    for (const locale of localeCodes) {
      expect(canonicalRoutes.filter((route) => route.locale === locale).map((route) => route.pageKey)).toEqual(pageKeys);
    }
  });

  test('maps home and information slugs deterministically', () => {
    expect(canonicalRoutes.find((route) => route.locale === 'en' && route.pageKey === 'home')).toEqual({ locale: 'en', pageKey: 'home', path: '/en/', slug: undefined });
    expect(canonicalRoutes.find((route) => route.locale === 'ar' && route.pageKey === 'ai-reporting')).toEqual({ locale: 'ar', pageKey: 'ai-reporting', path: '/ar/ai-reporting/', slug: 'ai-reporting' });
  });

  test('defines six bare aliases to equivalent English information pages', () => {
    expect(bareEnglishAliases).toHaveLength(6);
    expect(bareEnglishAliases).not.toContainEqual(expect.objectContaining({ alias: 'home' }));
    expect(bareEnglishAliases.find((route) => route.alias === 'privacy')?.target).toBe('/en/privacy/');
  });
});
