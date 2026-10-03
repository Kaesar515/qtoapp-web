import { expect, test } from '@playwright/test';

test('mobile menu exposes button state, Escape close and focus return', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/');
  const button = page.locator('[data-menu-toggle]');
  const panel = page.locator('[data-menu-panel]');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await expect(panel.locator('a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
});

test('feedback copies only after click and announces success', async ({ page }) => {
  let writes = 0;
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => { (window as any).__copied = value; (window as any).__writes = ((window as any).__writes ?? 0) + 1; } } });
  });
  await page.goto('/en/beta-feedback/');
  writes = await page.evaluate(() => (window as any).__writes ?? 0);
  expect(writes).toBe(0);
  const template = await page.locator('[data-feedback-template]').getAttribute('data-feedback-text');
  await page.locator('[data-copy-feedback]').click();
  await expect(page.locator('[data-feedback-status]')).toHaveText('Template copied.');
  expect(await page.evaluate(() => (window as any).__copied)).toBe(template);
  expect(await page.evaluate(() => (window as any).__writes)).toBe(1);
});

for (const failure of ['missing', 'denied'] as const) {
  test(`feedback keeps a selectable fallback when Clipboard API is ${failure}`, async ({ page }) => {
    await page.addInitScript((kind) => {
      const value = kind === 'missing' ? undefined : { writeText: async () => { throw new Error('denied'); } };
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
    }, failure);
    await page.goto('/en/beta-feedback/');
    const template = page.locator('[data-feedback-template]');
    await page.locator('[data-copy-feedback]').click();
    await expect(page.locator('[data-feedback-status]')).toContainText('Select and copy');
    await expect(template).toBeFocused();
    await expect(template).not.toBeEmpty();
  });
}

test('feedback mail action contains the decoded static template and no hidden user data', async ({ page }) => {
  await page.goto('/de/beta-feedback/');
  const template = await page.locator('[data-feedback-template]').getAttribute('data-feedback-text');
  const href = await page.getByRole('link', { name: /E-Mail|email/i }).first().getAttribute('href');
  expect(href).toBeTruthy();
  const url = new URL(href!);
  expect(url.protocol).toBe('mailto:');
  expect(url.pathname).toBe('support@qtoapp.de');
  expect(url.searchParams.get('body')).toBe(template);
  expect(url.searchParams.get('subject')).toContain('de');
  expect(url.searchParams.toString()).not.toMatch(/device.?id|attachment|diagnostic/i);
});

test('current Android state remains local and honest', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('.hero-actions .button')).toHaveAttribute('href', '#download');
  await expect(page.locator('.closing .android-status')).toContainText('QtO for Android');
  await expect(page.locator('.closing-actions .text-link')).toHaveAttribute('href', '/en/support/');
  await expect(page.locator('.closing .availability')).toContainText('Capture thoughts. Review suggestions.');
  await expect(page.locator('.closing a.button')).toHaveCount(0);
  await expect(page.locator('a[href*="play.google.com"]')).toHaveCount(0);
});

test('illustrative review starts empty, applies only selected items, and resets', async ({ page }) => {
  await page.goto('/en/');
  await page.locator('[data-demo-step="3"]').click();
  const selections = page.locator('[data-demo-selection]');
  const confirm = page.locator('[data-demo-confirm]');
  await expect(selections.first()).not.toBeChecked();
  await expect(confirm).toBeDisabled();
  await selections.first().check();
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(page.locator('[data-demo-confirmed-items]')).toContainText('dentist');
  await expect(page.locator('[data-demo-confirmed-items]')).not.toContainText('Read before bed');
  await page.locator('[data-demo-reset]').click();
  await expect(page.locator('[data-demo-step="1"]')).toBeFocused();
  await page.locator('[data-demo-step="3"]').click();
  await expect(selections.first()).not.toBeChecked();
  await expect(confirm).toBeDisabled();
});

test('copy and menu interactions make no submission request', async ({ page }) => {
  const mutating: string[] = [];
  page.on('request', (request) => { if (request.method() !== 'GET') mutating.push(`${request.method()} ${request.url()}`); });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => {} } }));
  await page.goto('/en/beta-feedback/');
  await page.locator('[data-copy-feedback]').click();
  expect(mutating).toEqual([]);
});
