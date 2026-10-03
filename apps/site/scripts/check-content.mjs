import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const locales = ['en', 'de', 'ar', 'ru'];
const pageKeys = ['home', 'support', 'beta-feedback', 'privacy', 'impressum', 'ai-reporting', 'accessibility'];
const defaultDirectory = fileURLToPath(new URL('../src/i18n/messages', import.meta.url));
const directoryFlag = process.argv.indexOf('--messages-dir');
const messagesDirectory =
  directoryFlag >= 0 && process.argv[directoryFlag + 1]
    ? resolve(process.argv[directoryFlag + 1])
    : defaultDirectory;

function inspectValue(value, path, errors) {
  if (typeof value === 'string') {
    if (!value.trim()) errors.push(`${path} is empty`);
    if (/<\/?[a-z][^>]*>/i.test(value)) errors.push(`${path} contains raw HTML`);
    return;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) errors.push(`${path} is an empty array`);
    value.forEach((item, index) => inspectValue(item, `${path}[${index}]`, errors));
    return;
  }
  if (value && typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 0) errors.push(`${path} is an empty object`);
    for (const key of keys) inspectValue(value[key], `${path}.${key}`, errors);
    return;
  }
  errors.push(`${path} has unsupported type ${value === null ? 'null' : typeof value}`);
}

function compareShape(reference, candidate, path, errors) {
  if (Array.isArray(reference)) {
    if (!Array.isArray(candidate)) {
      errors.push(`${path} must be an array`);
      return;
    }
    if (candidate.length !== reference.length) {
      errors.push(`${path} has ${candidate.length} items; expected ${reference.length}`);
      return;
    }
    reference.forEach((item, index) => compareShape(item, candidate[index], `${path}[${index}]`, errors));
    return;
  }
  if (reference && typeof reference === 'object') {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      errors.push(`${path} must be an object`);
      return;
    }
    const referenceKeys = Object.keys(reference).sort();
    const candidateKeys = Object.keys(candidate).sort();
    const missing = referenceKeys.filter((key) => !candidateKeys.includes(key));
    const extra = candidateKeys.filter((key) => !referenceKeys.includes(key));
    if (missing.length) errors.push(`${path} is missing keys: ${missing.join(', ')}`);
    if (extra.length) errors.push(`${path} has extra keys: ${extra.join(', ')}`);
    for (const key of referenceKeys.filter((key) => candidateKeys.includes(key))) {
      compareShape(reference[key], candidate[key], `${path}.${key}`, errors);
    }
    return;
  }
  if (typeof candidate !== typeof reference) {
    errors.push(`${path} has type ${typeof candidate}; expected ${typeof reference}`);
  }
}

const dictionaries = {};
const errors = [];
for (const locale of locales) {
  const path = resolve(messagesDirectory, `${locale}.json`);
  try {
    dictionaries[locale] = JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    errors.push(`${locale}.json could not be read as JSON: ${error.message}`);
  }
}

if (Object.keys(dictionaries).length === locales.length) {
  const reference = dictionaries.en;
  for (const locale of locales) {
    const dictionary = dictionaries[locale];
    compareShape(reference, dictionary, locale, errors);
    inspectValue(dictionary, locale, errors);
    if (dictionary.locale !== locale) errors.push(`${locale}.locale must equal ${locale}`);
    const navigationKeys = Object.keys(dictionary.navigation ?? {}).sort();
    if (JSON.stringify(navigationKeys) !== JSON.stringify([...pageKeys].sort())) {
      errors.push(`${locale}.navigation must contain exactly the seven PageKey values`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Content validation failed:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

console.log(`Content validation passed: ${locales.length} complete dictionaries with recursive shape parity.`);
