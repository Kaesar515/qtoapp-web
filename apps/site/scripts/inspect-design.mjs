import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Local T08 visual review. Start the built Astro preview on port 4322 first.
const root = resolve(import.meta.dirname, '../../..');
const directory = resolve(root, 'test-results/screenshots/t08');
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const result = { date: new Date().toISOString(), browser: browser.version(), layouts: [], checks: [], errors: [] };
const check = (name, pass, details = '') => {
  result.checks.push({ name, pass, details });
  if (!pass) result.errors.push(name + ': ' + details);
};
async function inspectLayout(page, name) {
  const metrics = await page.evaluate(() => ({
    viewport: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    overflow: [...document.querySelectorAll('main *, header *')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width && (r.right > innerWidth + 2 || r.left < -2);
    }).map((el) => el.tagName + '.' + el.className).slice(0, 8),
    brokenImages: [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src),
  }));
  result.layouts.push({ name, ...metrics });
  check(name + ' no overflow', metrics.scrollWidth <= metrics.viewport + 1 && metrics.overflow.length === 0, JSON.stringify(metrics));
  check(name + ' images', metrics.brokenImages.length === 0);
}
try {
  for (const locale of ['en', 'de', 'ar', 'ru']) {
    for (const width of [320, 390, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 } });
      page.on('pageerror', (error) => result.errors.push(error.message));
      const response = await page.goto('http://127.0.0.1:4322/' + locale + '/');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1050);
      check(locale + '/' + width + ' status', response.status() === 200);
      await inspectLayout(page, locale + '-' + width);
      if (width === 390 || width === 1440) {
        await page.screenshot({ path: resolve(directory, locale + '-' + width + '-hero.png') });
        // Trigger every one-shot section reveal before taking the full-page reference.
        for (const section of await page.locator('[data-reveal]').all()) await section.scrollIntoViewIfNeeded();
        await page.waitForTimeout(650);
        await page.screenshot({ path: resolve(directory, locale + '-' + width + '-full.png'), fullPage: true });
      }
      if (width === 390) {
        await page.locator('.mobile-menu summary').click();
        check(locale + ' mobile disclosure', await page.locator('[data-menu-panel]').isVisible());
        await inspectLayout(page, locale + '-mobile-menu');
        await page.locator('.mobile-menu summary').click();
      }
      await page.locator('.language-picker summary').click();
      check(locale + '/' + width + ' language links', await page.locator('.language-nav a:visible').count() === 4);
      await inspectLayout(page, locale + '-' + width + '-languages');
      await page.close();
    }
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto('http://127.0.0.1:4322/en/');
  await page.keyboard.press('Tab');
  check('skip link first', await page.locator('.skip-link').evaluate((el) => el === document.activeElement));
  await page.keyboard.press('Enter');
  check('skip focuses main', await page.locator('main').evaluate((el) => el === document.activeElement));
  await page.locator('[data-demo-step="3"]').click();
  check('review visual state', await page.locator('[data-demo-panel="3"]').isVisible());
  check('confirmation not automatic', !(await page.locator('[data-demo-panel="4"]').isVisible()));
  for (const box of await page.locator('[data-demo-selection]').all()) await box.uncheck();
  check('nothing selected disables confirm', await page.locator('[data-demo-confirm]').isDisabled());
  await page.locator('[data-demo-selection]').first().check();
  await page.locator('[data-demo-confirm]').click();
  check('confirmation and focus', await page.locator('[data-demo-panel="4"]').evaluate((el) => !el.hidden && el === document.activeElement));
  await page.locator('[data-demo-reset]').click();
  check('reset focus and state', await page.locator('[data-demo-step="1"]').evaluate((el) => el === document.activeElement && el.getAttribute('aria-pressed') === 'true'));
  await page.locator('#faq summary').first().click();
  check('native FAQ opens', await page.locator('#faq details').first().evaluate((el) => el.open));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('[data-demo-step="2"]').click();
  check('changed motion preference cancels motion', await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length === 0));
  await page.close();
  for (const locale of ['en', 'de', 'ar', 'ru']) {
    const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true });
    await reduced.goto('http://127.0.0.1:4322/' + locale + '/');
    await reduced.evaluate(() => document.fonts.ready);
    await reduced.locator('[data-demo-step="3"]').tap();
    check(locale + ' reduced motion touch', await reduced.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length === 0));
    await reduced.screenshot({ path: resolve(directory, locale + '-reduced-review.png') });
    await reduced.close();
    const nojs = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    await nojs.goto('http://127.0.0.1:4322/' + locale + '/');
    check(locale + ' no JS all stages', await nojs.locator('[data-demo-panel]:visible').count() === 4);
    check(locale + ' no JS inactive actions hidden', await nojs.locator('.demo-action:visible').count() === 0);
    await inspectLayout(nojs, locale + '-nojs');
    await nojs.close();
    const zoom = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await zoom.goto('http://127.0.0.1:4322/' + locale + '/support/');
    await zoom.evaluate(() => { document.documentElement.style.zoom = '2'; });
    check(locale + ' 200% CSS zoom info no horizontal overflow', await zoom.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await zoom.screenshot({ path: resolve(directory, locale + '-support-200-percent.png'), fullPage: true });
    await zoom.goto('http://127.0.0.1:4322/' + locale + '/');
    await zoom.evaluate(() => { document.documentElement.style.zoom = '2'; });
    check(locale + ' 200% CSS zoom home no horizontal overflow', await zoom.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await zoom.close();
  }
  const failedObserver = await browser.newPage();
  await failedObserver.addInitScript(() => { delete window.IntersectionObserver; });
  await failedObserver.goto('http://127.0.0.1:4322/en/');
  check('missing IntersectionObserver content stays visible', await failedObserver.locator('h1').isVisible());
  await failedObserver.close();
} finally {
  await browser.close();
  await writeFile(resolve(root, 'test-results/t08-design-checks.json'), JSON.stringify(result, null, 2) + '\n');
}
console.log(JSON.stringify({ checks: result.checks.length, layouts: result.layouts.length, errors: result.errors }, null, 2));
if (result.errors.length) process.exitCode = 1;
