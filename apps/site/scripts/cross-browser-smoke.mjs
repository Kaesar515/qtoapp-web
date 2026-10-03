import { firefox, webkit } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const baseURL = process.env.QTO_PREVIEW_URL ?? 'http://127.0.0.1:4322';
const results = [];

for (const [name, engine] of [['firefox', firefox], ['webkit', webkit]]) {
  const item = { name, version: '', checks: [], errors: [] };
  let browser;
  try {
    const cachedFirefox = fileURLToPath(new URL('../node_modules/.cache/qto-firefox/firefox.exe', import.meta.url));
    browser = await engine.launch(name === 'firefox' && existsSync(cachedFirefox) ? { executablePath: cachedFirefox } : {});
    item.version = browser.version();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    for (const path of ['/en/', '/ar/', '/en/beta-feedback/']) {
      const response = await page.goto(`${baseURL}${path}`);
      if (response?.status() !== 200) throw new Error(`${path} returned ${response?.status()}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 1) throw new Error(`${path} overflowed by ${overflow}px`);
      item.checks.push(`${path} loads without overflow`);
    }
    await page.goto(`${baseURL}/en/`);
    const menu = page.locator('[data-menu-toggle]');
    await menu.click();
    if (await menu.getAttribute('aria-expanded') !== 'true') throw new Error('menu did not open');
    await page.keyboard.press('Escape');
    if (await menu.getAttribute('aria-expanded') !== 'false') throw new Error('menu did not close with Escape');
    item.checks.push('menu opens and closes with Escape');
    await menu.click();
    await page.locator('[data-menu-panel] a[href$="#download"]').click();
    if (await menu.getAttribute('aria-expanded') !== 'false' || await page.locator('[data-menu-panel]').isVisible()) throw new Error('menu stayed open after section selection');
    if (!(await page.locator('#download').evaluate((element) => document.activeElement === element))) throw new Error('section selection lost focus');
    item.checks.push('menu section selection closes and focuses the destination');
    await page.goto(`${baseURL}/en/beta-feedback/`);
    if (!(await page.locator('[data-feedback-template]').isVisible())) throw new Error('feedback fallback is missing');
    item.checks.push('feedback fallback is visible');
    await context.close();
  } catch (error) {
    item.errors.push(error instanceof Error ? error.message : String(error));
  } finally {
    await browser?.close();
  }
  results.push(item);
}

const output = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../../../test-results/t14-cross-browser.json', import.meta.url));
await writeFile(output, `${JSON.stringify({ date: new Date().toISOString(), baseURL, results }, null, 2)}\n`, 'utf8');
for (const item of results) console.log(`${item.name} ${item.version}: ${item.checks.length} checks, ${item.errors.length} errors`);
if (results.some((item) => item.errors.length > 0)) process.exit(1);
