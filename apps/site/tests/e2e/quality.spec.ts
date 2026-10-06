import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { artifactState } from '../artifact';

const locales = ['en', 'de', 'ar', 'ru'] as const;
const pages = ['', 'support', 'beta-feedback', 'privacy', 'impressum', 'ai-reporting', 'accessibility'] as const;
const routes = locales.flatMap((locale) => pages.map((slug) => `/${locale}/${slug ? `${slug}/` : ''}`));

for (const route of routes) {
  test(`quality matrix ${route}`, async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"]')).toHaveCount(5);
      const currentLocale = await page.locator('meta[property="og:locale"]').getAttribute('content');
      expect(currentLocale).toMatch(/^[a-z]{2}_[A-Z]{2}$/);
      const otherLocales = await page.locator('meta[property="og:locale:alternate"]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('content')));
      expect(new Set(otherLocales).size).toBe(3);
      expect(otherLocales).not.toContain(currentLocale);
      await expect(page.locator('footer a')).not.toHaveCount(0);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations.filter((item) => item.impact === 'serious' || item.impact === 'critical')).toEqual([]);
  });
}

for (const slug of pages) {
  test(`English ${slug || 'home'} page fits 320px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(`/en/${slug ? `${slug}/` : ''}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
}

for (const locale of locales) {
  for (const slug of ['', 'privacy'] as const) {
    test(`${locale} ${slug || 'home'} survives 200% magnification`, async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 900 });
      await page.goto(`/${locale}/${slug ? `${slug}/` : ''}`);
      await page.locator('html').evaluate((element) => { element.style.zoom = '2'; });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    });
  }
}

test('all information page structures render their complete localized arrays', async ({ page }) => {
  for (const locale of locales) {
    const expected = { support: 5, privacy: 8, 'ai-reporting': 2, accessibility: 4 } as const;
    for (const [slug, count] of Object.entries(expected)) {
      await page.goto(`/${locale}/${slug}/`);
      await expect(page.locator('.info-sections section')).toHaveCount(count);
      if (slug === 'privacy') {
        const address = page.locator('main address bdi');
        await expect(address).toHaveAttribute('dir', 'ltr');
        expect((await address.innerText()).trim().split('\n')).toEqual(['Ali Ajib', 'c/o Federsitz', 'Marcel Schütte', 'Graefenhainweg 7A', '30519 Hannover']);
        await expect(page.locator('#section-4')).toContainText('Gmail');
        for (const url of ['https://vercel.com/legal/privacy-notice', 'https://porkbun.com/legal/agreement/privacy_policy', 'https://policies.google.com/privacy']) {
          await expect(page.locator(`main a[href="${url}"]`)).toHaveAttribute('rel', 'noreferrer');
        }
      }
    }
    await page.goto(`/${locale}/beta-feedback/`);
    await expect(page.locator('[data-feedback-template]')).not.toBeEmpty();
    await page.goto(`/${locale}/impressum/`);
    await expect(page.locator('main a[href="mailto:support@qtoapp.de"] bdi')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('main a[href="mailto:support@qtoapp.de"]')).toHaveText('support@qtoapp.de');
    const address = page.locator('main address bdi');
    await expect(address).toHaveAttribute('dir', 'ltr');
    expect((await address.innerText()).trim().split('\n')).toEqual(['Ali Ajib', 'c/o Federsitz', 'Marcel Schütte', 'Graefenhainweg 7A', '30519 Hannover']);
    await expect(page.locator('main')).not.toContainText('Dein Name');
  }
});

test('sitemap and robots match the exact built release mode', async ({ request, page }) => {
  const state = await artifactState(request);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect((sitemap.match(/<url>/g) ?? [])).toHaveLength(28);
  for (const route of routes) expect(sitemap).toContain(`https://qtoapp.de${route}`);
  expect(sitemap).not.toContain('/beta-feedback</loc>');
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toBe(state.mode === 'draft' ? 'User-agent: *\nDisallow: /\n'
    : 'User-agent: *\nAllow: /\nSitemap: https://qtoapp.de/sitemap.xml\n');
  for (const route of routes) {
    await page.goto(route);
    if (state.mode === 'draft') await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
    else await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  }
});

test('titles, descriptions and canonicals are unique across canonical routes', async ({ page }) => {
  const titles: string[] = []; const descriptions: string[] = []; const canonicals: string[] = [];
  for (const route of routes) {
    await page.goto(route);
    titles.push(await page.title());
    descriptions.push((await page.locator('meta[name="description"]').getAttribute('content'))!);
    canonicals.push((await page.locator('link[rel="canonical"]').getAttribute('href'))!);
  }
  expect(new Set(titles).size).toBe(28);
  expect(new Set(descriptions).size).toBe(28);
  expect(new Set(canonicals).size).toBe(28);
});

test('essential content remains usable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  for (const locale of locales) {
    await page.goto(`/${locale}/`);
    await expect(page.locator('[data-demo-panel]')).toHaveCount(4);
    await expect(page.locator('.noscript-mobile-nav a')).toHaveCount(4);
    await expect(page.locator('[data-menu-panel]')).toBeHidden();
    await page.goto(`/${locale}/beta-feedback/`);
    await expect(page.locator('[data-feedback-template]')).toBeVisible();
    await expect(page.locator('a[href^="mailto:"]')).not.toHaveCount(0);
  }
  await context.close();
});

test('Arabic retains RTL shaping and isolates the support address', async ({ page }) => {
  await page.goto('/ar/support/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('main bdi[dir="ltr"]').first()).toContainText('support@qtoapp.de');
  expect(await page.locator('h1').evaluate((node) => getComputedStyle(node).fontFamily)).toContain('Noto Sans Arabic');
});

test('runtime request inventory stays first-party', async ({ page }) => {
  const external = new Set<string>();
  page.on('request', (request) => { const url = new URL(request.url()); if (url.origin !== 'http://127.0.0.1:4321') external.add(url.origin); });
  for (const locale of locales) await page.goto(`/${locale}/`);
  expect([...external]).toEqual([]);
});
