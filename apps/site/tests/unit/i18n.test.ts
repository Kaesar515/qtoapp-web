import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import {
  directionFor,
  getMessages,
  isLocale,
  localeCodes,
  localeMetadata,
  pageKeys,
} from '../../src/i18n';
import { isPageKey, localizedPath } from '../../src/lib/paths';

const temporaryDirectories: string[] = [];
const testDirectory = dirname(fileURLToPath(import.meta.url));
const siteRoot = join(testDirectory, '..', '..');

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { force: true, recursive: true });
  }
});

describe('locale metadata and dictionary selection', () => {
  test('defines exactly the four app locales and expected directions', () => {
    expect(localeCodes).toEqual(['en', 'de', 'ar', 'ru']);
    expect(localeMetadata).toEqual({
      en: { code: 'en', nativeLabel: 'English', direction: 'ltr' },
      de: { code: 'de', nativeLabel: 'Deutsch', direction: 'ltr' },
      ar: { code: 'ar', nativeLabel: 'العربية', direction: 'rtl' },
      ru: { code: 'ru', nativeLabel: 'Русский', direction: 'ltr' },
    });
    expect(directionFor('ar')).toBe('rtl');
    expect(directionFor('de')).toBe('ltr');
  });

  test.each(localeCodes)('selects a complete %s dictionary without fallback', (locale) => {
    const messages = getMessages(locale);
    expect(messages?.locale).toBe(locale);
    expect(messages?.navigation).toHaveProperty('ai-reporting');
    expect(messages?.home.workflow).toHaveLength(4);
    expect(messages?.home.localFlow.connections).toHaveLength(3);
    expect(messages?.home.branching.destinations).toHaveLength(3);
    expect(messages?.common.onThisPage).toBeTruthy();
    expect(messages?.home.faq).toHaveLength(4);
    expect(messages?.support.topics).toHaveLength(5);
    expect(messages?.privacy.sections).toHaveLength(8);
  });

  test('rejects unknown and malformed locale input instead of falling back to English', () => {
    for (const value of ['fr', 'EN', '', '../en', null, 4]) {
      expect(isLocale(value)).toBe(false);
      expect(getMessages(value)).toBeUndefined();
      expect(directionFor(value)).toBeUndefined();
    }
  });

  test('retains mixed-direction identifiers and localized text without reversal', () => {
    const arabic = getMessages('ar');
    expect(arabic?.common.emailAddress).toBe('support@qtoapp.de');
    expect(arabic?.common.brandName).toContain('QtO');
    expect(arabic?.home.heading).toContain('QtO');
    expect(arabic?.home.heading).toContain('واضحة');
  });
});

describe('localizedPath', () => {
  test('maps all four locales and seven PageKey values deterministically', () => {
    expect(pageKeys).toHaveLength(7);
    for (const locale of localeCodes) {
      for (const pageKey of pageKeys) {
        const path = localizedPath(locale, pageKey);
        expect(path).toMatch(new RegExp(`^/${locale}/`));
        expect(path?.endsWith('/')).toBe(true);
      }
    }
    expect(localizedPath('en', 'home')).toBe('/en/');
    expect(localizedPath('ar', 'support')).toBe('/ar/support/');
  });

  test('preserves only recognized shared anchors and drops arbitrary fragments', () => {
    expect(localizedPath('de', 'home', 'workflow')).toBe('/de/#workflow');
    expect(localizedPath('ar', 'support', 'support')).toBe('/ar/support/#support');
    expect(localizedPath('ru', 'privacy', 'private-text')).toBe('/ru/privacy/');
  });

  test('rejects unknown locale and page input', () => {
    expect(isPageKey('home')).toBe(true);
    expect(isPageKey('settings')).toBe(false);
    expect(localizedPath('fr', 'home')).toBeUndefined();
    expect(localizedPath('en', 'settings')).toBeUndefined();
    expect(localizedPath('../en', 'home')).toBeUndefined();
  });
});

describe('content validator', () => {
  test('passes the production dictionaries', () => {
    const result = spawnSync(process.execPath, ['scripts/check-content.mjs'], {
      cwd: siteRoot,
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('4 complete dictionaries');
  });

  test('fails when a nested translation key is deliberately removed', () => {
    const directory = mkdtempSync(join(tmpdir(), 'qto-i18n-'));
    temporaryDirectories.push(directory);
    const source = join(siteRoot, 'src', 'i18n', 'messages');
    cpSync(source, directory, { recursive: true });
    const germanPath = join(directory, 'de.json');
    const german = JSON.parse(readFileSync(germanPath, 'utf8'));
    delete german.home.demo.confirmed;
    writeFileSync(germanPath, `${JSON.stringify(german, null, 2)}\n`);

    const result = spawnSync(
      process.execPath,
      ['scripts/check-content.mjs', '--messages-dir', directory],
      { cwd: siteRoot, encoding: 'utf8' },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('de.home.demo is missing keys: confirmed');
  });
});
