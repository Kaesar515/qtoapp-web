import { expect, test } from '@playwright/test';

const locales = ['en', 'de', 'ar', 'ru'] as const;

test('information-page primary actions keep readable text', async ({ page }) => {
  for (const locale of locales) {
    for (const slug of ['support', 'ai-reporting']) {
      await page.goto(`/${locale}/${slug}/`);
      const action = page.locator('main a.button').first();
      await expect(action).toBeVisible();
      const colors = await action.evaluate((element) => {
        const style = getComputedStyle(element);
        return { color: style.color, background: style.backgroundColor };
      });
      expect(colors.color).not.toBe(colors.background);
    }
  }
});

test('hero motion starts in CSS and enhanced workflow removes duplicate fallback', async ({ page }) => {
  await page.goto('/en/');
  const hero = page.locator('.hero-intro');
  await expect(hero).not.toHaveAttribute('data-reveal', '');
  expect(await hero.evaluate((element) => getComputedStyle(element).animationName)).toContain('qto-entry');
  await expect(page.locator('[data-demo-fallback]')).toBeHidden();
});

test('workflow fallback remains available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('/en/');
  await expect(page.locator('[data-demo-fallback]')).toBeVisible();
  await expect(page.locator('[data-demo-panel="4"]')).toBeHidden();
  await expect(page.locator('.noscript-mobile-nav a')).toHaveCount(4);
  await expect(page.locator('[data-menu-panel]')).toBeHidden();
  const nav = await page.locator('.noscript-mobile-nav').boundingBox();
  const workflow = await page.locator('#workflow').boundingBox();
  expect(nav && workflow && nav.y + nav.height < workflow.y).toBe(true);
  await context.close();
});

test('branching story is replayable and reduced motion stays static', async ({ page, browser }) => {
  await page.goto('/en/');
  const flow = page.locator('[data-branch-flow]');
  await flow.locator('[data-branch-play]').click();
  await expect(flow).toHaveClass(/is-playing/);
  await expect(flow.locator('[data-branch-play]')).toContainText('Replay the flow');
  await expect(flow.locator('[data-branch-card]')).toHaveCount(3);

  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const reducedPage = await context.newPage();
  await reducedPage.goto('/en/');
  const reducedFlow = reducedPage.locator('[data-branch-flow]');
  await expect(reducedFlow.locator('[data-branch-play]')).toBeHidden();
  await expect(reducedFlow).not.toHaveClass(/is-playing/);
  await expect(reducedFlow.locator('[data-branch-card]')).toHaveCount(3);
  await context.close();
});

test('only the long privacy page exposes a section index', async ({ page }) => {
  for (const locale of locales) {
    for (const slug of ['privacy']) {
      await page.goto(`/${locale}/${slug}/`);
      await expect(page.locator('.info-index')).toHaveCount(1);
      const sections = await page.locator('.info-sections section').count();
      await expect(page.locator('.info-index a')).toHaveCount(sections);
    }
    for (const slug of ['support', 'ai-reporting', 'accessibility', 'impressum']) {
      await page.goto(`/${locale}/${slug}/`);
      await expect(page.locator('.info-index')).toHaveCount(0);
    }
  }
});

test('mobile footer, contact, and language controls meet the 44px target', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ar/support/');
  const targets = page.locator('.site-footer nav a, .footer-contact, .language-picker summary');
  const boxes = await targets.evaluateAll((elements) => elements.map((element) => {
    const box = element.getBoundingClientRect();
    return { width: box.width, height: box.height, text: element.textContent?.trim() };
  }));
  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    expect(box.width, box.text).toBeGreaterThanOrEqual(44);
    expect(box.height, box.text).toBeGreaterThanOrEqual(44);
  }
});

test('the local-processing illustration names device, model, review, and optional connections', async ({ page }) => {
  await page.goto('/en/');
  const diagram = page.locator('.local-art');
  await expect(diagram).toContainText('ON THIS DEVICE');
  await expect(diagram).toContainText('Compatible local model');
  await expect(diagram).toContainText('You review');
  await page.locator('.local-qualification').evaluate((element) => { (element as HTMLDetailsElement).open = true; });
  await expect(page.locator('.local-qualification li')).toHaveCount(3);
});
