import ar from './messages/ar.json';
import de from './messages/de.json';
import en from './messages/en.json';
import ru from './messages/ru.json';
import type { Direction, Locale, LocaleMeta, Messages } from './types';
import { localeCodes } from './types';

export { localeCodes, pageKeys } from './types';
export type { Direction, Locale, LocaleMeta, Messages, PageKey, ReleaseMode } from './types';

export const localeMetadata = {
  en: { code: 'en', nativeLabel: 'English', direction: 'ltr' },
  de: { code: 'de', nativeLabel: 'Deutsch', direction: 'ltr' },
  ar: { code: 'ar', nativeLabel: 'العربية', direction: 'rtl' },
  ru: { code: 'ru', nativeLabel: 'Русский', direction: 'ltr' },
} as const satisfies Record<Locale, LocaleMeta>;

// JSON imports widen literal strings. check-content.mjs validates each file's exact
// locale identity, complete recursive shape, and required content before builds.
const dictionaries: Record<Locale, Messages> = {
  en: en as Messages,
  de: de as Messages,
  ar: ar as Messages,
  ru: ru as Messages,
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && localeCodes.includes(value as Locale);
}

export function getMessages(value: unknown): Messages | undefined {
  return isLocale(value) ? dictionaries[value] : undefined;
}

export function directionFor(value: unknown): Direction | undefined {
  return isLocale(value) ? localeMetadata[value].direction : undefined;
}
