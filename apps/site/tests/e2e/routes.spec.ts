import { expect, test } from '@playwright/test';

const locales = {
  en: { nativeLabel: 'English', direction: 'ltr' },
  de: { nativeLabel: 'Deutsch', direction: 'ltr' },
  ar: { nativeLabel: 'العربية', direction: 'rtl' },
  ru: { nativeLabel: 'Русский', direction: 'ltr' },
} as const;

const pages = [
  { pageKey: 'home', slug: '' },
  { pageKey: 'support', slug: 'support' },
  { pageKey: 'beta-feedback', slug: 'beta-feedback' },
  { pageKey: 'privacy', slug: 'privacy' },
  { pageKey: 'impressum', slug: 'impressum' },
  { pageKey: 'ai-reporting', slug: 'ai-reporting' },
  { pageKey: 'accessibility', slug: 'accessibility' },
] as const;

const canonicalRoutes = Object.keys(locales).flatMap((locale) =>
  pages.map((page) => ({
    ...page,
    locale: locale as keyof typeof locales,
    path: `/${locale}/${page.slug ? `${page.slug}/` : ''}`,
  })),
);

const bareEnglishAliases = pages
  .filter((page) => page.pageKey !== 'home')
  .map((page) => ({ alias: page.slug, target: `/en/${page.slug}/` }));

for (const route of canonicalRoutes) {
  test(`${route.path} renders its localized semantic page`, async ({ page }) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', route.locale);
    await expect(page.locator('html')).toHaveAttribute('dir', locales[route.locale].direction);
    await expect(page.locator('html')).toHaveAttribute('data-page-key', route.pageKey);
    await expect(page.locator('.skip-link')).toHaveCount(1);
    await expect(page.locator('header.site-header')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('footer.site-footer')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.locator('html')).not.toContainText('[object Object]');
    // Check visitor copy and metadata without rejecting legitimate email/demo drafts.
    const copy = await page.locator('body').innerText();
    const metadata = await page.locator('meta[name="description"], meta[property="og:description"], title').evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('content') ?? node.textContent).join(' '),
    );
    expect(`${copy} ${metadata}`).not.toMatch(/preparation draft|not approved for publication|will be added here|coming soon|still require approval|vorbereitungsentwurf|nicht zur veröffentlichung|müssen noch freigegeben|подготовительный черновик|не одобрена? для публикации|требуют утверждения|مسودة تحضيرية|غير معتمدة للنشر|بحاجة إلى اعتماد/i);
    await expect(page.locator('.draft-notice')).toHaveCount(0);

    const primaryPaths = await page.locator('.primary-nav a').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    );
    expect(primaryPaths).toHaveLength(4);
    expect(primaryPaths).toContain(`/${route.locale}/#download`);
    expect(primaryPaths.every((path) => path?.startsWith(`/${route.locale}/`))).toBe(true);

    const languageLinks = page.locator('.language-nav a');
    await expect(languageLinks).toHaveCount(4);
    for (const [locale, metadata] of Object.entries(locales)) {
      const link = languageLinks.filter({ hasText: metadata.nativeLabel });
      const equivalentPath = `/${locale}/${route.slug ? `${route.slug}/` : ''}`;
      await expect(link).toHaveAttribute('href', equivalentPath);
    }
  });
}

test('home keeps stable shared anchors', async ({ page }) => {
  await page.goto('/de/');
  for (const id of ['workflow', 'features', 'faq', 'download']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
});

test('six bare aliases identify and link to the equivalent English page', async ({ request }) => {
  for (const alias of bareEnglishAliases) {
    const response = await request.get(`/${alias.alias}/`, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain(`data-alias-target="${alias.target}"`);
    expect(body).toContain(`href="${alias.target}"`);
  }
});

test('unknown locale and page paths return the real preview 404', async ({ request }) => {
  for (const path of ['/fr/', '/en/not-a-page/', '/ar/not-a-page/']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    expect(await response.text()).toContain('Page not found');
  }
});
