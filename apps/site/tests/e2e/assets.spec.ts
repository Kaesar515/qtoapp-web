import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

const evidenceDirectory = resolve(process.cwd(), '..', '..', 'output', 'playwright', 'assets');

test('English brand assets and Latin display font load locally', async ({ page, request }) => {
  await page.goto('/en/');
  await page.evaluate(() => document.fonts.ready);

  await expect(page.locator('.site-header .brand img')).toHaveJSProperty('complete', true);
  expect(await page.locator('.site-header .brand img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(654);
  await expect(page.locator('.thought-board')).toBeVisible();
  const illustration = await request.get('/assets/illustrations/thought-path.svg');
  expect(illustration.status()).toBe(200);
  expect(await illustration.text()).toContain('viewBox="0 0 1200 660"');

  const loadedFaces = await page.evaluate(async () => ({
    display: (await document.fonts.load('600 32px "QtO Space Grotesk"', 'Write it messy')).length,
    body: (await document.fonts.load('400 18px "QtO Inter"', 'A clearer next step')).length,
  }));
  expect(loadedFaces.display).toBeGreaterThan(0);
  expect(loadedFaces.body).toBeGreaterThan(0);

  const remoteResources = await page.evaluate(() =>
    performance.getEntriesByType('resource')
      .map((entry) => entry.name)
      .filter((url) => !url.startsWith(location.origin)),
  );
  expect(remoteResources).toEqual([]);

  await page.screenshot({ path: resolve(evidenceDirectory, 'english-font-and-assets.png'), fullPage: true });
});

test('Russian uses the Cyrillic-capable Inter display fallback', async ({ page }) => {
  await page.goto('/ru/');
  await page.evaluate(() => document.fonts.ready);

  const result = await page.evaluate(async () => ({
    loaded: (await document.fonts.load('600 32px "QtO Inter"', 'Запишите мысль')).length,
    headingFamily: getComputedStyle(document.querySelector('h1')!).fontFamily,
  }));
  expect(result.loaded).toBeGreaterThan(0);
  expect(result.headingFamily).toContain('QtO Inter');

  await page.screenshot({ path: resolve(evidenceDirectory, 'russian-cyrillic-font.png'), fullPage: true });
});

test('Arabic shapes in its local font with RTL layout and isolated LTR email', async ({ page }) => {
  await page.goto('/ar/support/');
  await page.evaluate(() => document.fonts.ready);

  const result = await page.evaluate(async () => {
    const heading = document.querySelector('h1')!;
    const email = document.querySelector('bdi')!;
    return {
      loaded: (await document.fonts.load('600 32px "QtO Noto Sans Arabic"', 'اكتب الفكرة')).length,
      headingFamily: getComputedStyle(heading).fontFamily,
      headingWidth: heading.getBoundingClientRect().width,
      emailDirection: getComputedStyle(email).direction,
    };
  });
  expect(result.loaded).toBeGreaterThan(0);
  expect(result.headingFamily).toContain('QtO Noto Sans Arabic');
  expect(result.headingWidth).toBeGreaterThan(0);
  expect(result.emailDirection).toBe('ltr');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.screenshot({ path: resolve(evidenceDirectory, 'arabic-rtl-font.png'), fullPage: true });
});

test('QtO screenshots open at full size and app links target the Android project', async ({ page }) => {
  for (const locale of ['en', 'de', 'ar', 'ru']) {
    await page.goto('/' + locale + '/');
    const gallery = page.locator('.preview-gallery');
    await gallery.scrollIntoViewIfNeeded();
    await expect(gallery.locator('img')).toHaveCount(7);
    await expect(page.locator('footer a[href="https://github.com/Kaesar515/QtO"]')).toHaveCount(1);
    await expect(page.locator('footer a[href="https://github.com/Kaesar515/QtO/releases"]')).toHaveCount(1);
    for (const image of await gallery.locator('img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveJSProperty('naturalWidth', 830);
      await expect(image).toHaveAttribute('alt', /.+/);
    }
    await gallery.locator('a').last().click();
    const viewer = page.getByRole('dialog');
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('img')).toHaveAttribute('src', '/assets/screenshots/chat.webp');
    await viewer.locator('.viewer-controls button').last().click();
    await expect(viewer.locator('img')).toHaveAttribute('src', '/assets/screenshots/capture.webp');
    await page.keyboard.press(locale === 'ar' ? 'ArrowLeft' : 'ArrowRight');
    await expect(viewer.locator('img')).toHaveAttribute('src', '/assets/screenshots/refined.webp');
    await viewer.locator('.viewer-controls button').first().click();
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(gallery.locator('a').first()).toBeFocused();
    await gallery.locator('a').first().click();
    await viewer.locator('.viewer-close').click();
    await expect(viewer).toBeHidden();
  }
});

test('gallery controls and project buttons work on desktop and RTL phones', async ({ page }) => {
  for (const [locale, width] of [['en', 1280], ['ar', 390]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/' + locale + '/');
    const buttons = page.locator('.gallery-controls button');
    const position = page.locator('.gallery-controls output');
    await expect(buttons.first()).toBeDisabled();
    const screen = page.locator('#screens a').first();
    await screen.scrollIntoViewIfNeeded();
    await expect(page.locator('#screens')).toHaveCSS('scrollbar-width', 'none');
    for (const button of await buttons.all()) {
      await expect.poll(async () => {
        const image = (await screen.boundingBox())!;
        const box = (await button.boundingBox())!;
        return Math.abs(box.y + box.height / 2 - image.y - image.height / 2);
      }).toBeLessThan(2);
    }
    await buttons.last().click();
    await expect(position).toHaveText(width === 390 ? '2 / 7' : '2–4 / 7');
    await buttons.first().focus();
    await page.keyboard.press('Enter');
    await expect(buttons.first()).toBeDisabled();
    for (const area of ['.hero-actions', '.closing-actions']) {
      const link = page.locator(area + ' .github-action');
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', 'https://github.com/Kaesar515/QtO');
    }
  }
});
