import { expect, test } from '@playwright/test';
import { artifactState } from '../artifact';
import { localeCodes } from '../../src/i18n/types';
import { readFileSync } from 'node:fs';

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
  expect(url.searchParams.get('body')).toBe(template?.replace(/\r\n|\r|\n/g, '\r\n'));
  expect(href).toContain('%20');
  expect(href).toContain('%0D%0A');
  expect(href).not.toContain('+');
  expect(url.searchParams.get('subject')).toContain('de');
  expect(url.searchParams.toString()).not.toMatch(/device.?id|attachment|diagnostic/i);
});

test('Android actions match the exact built availability in every locale', async ({ page, request }) => {
  const { androidAvailability: android } = await artifactState(request);
  for (const locale of localeCodes) {
    await page.goto(`/${locale}/`);
    const dictionary = JSON.parse(readFileSync(new URL(`../../src/i18n/messages/${locale}.json`, import.meta.url), 'utf8'));
    const copy = dictionary.download[android.status];
    await expect(page.locator('.closing-actions .text-link')).toHaveAttribute('href', `/${locale}/support/`);
    await expect(page.locator('.closing .availability')).toContainText(copy.status);
    if (android.status === 'unavailable') {
      await expect(page.locator('.hero-actions .button')).toHaveAttribute('href', '#download');
      await expect(page.locator('.closing .android-status')).toContainText(copy.label);
      await expect(page.locator('.closing a.button')).toHaveCount(0);
      await expect(page.locator('a[href*="play.google.com"]')).toHaveCount(0);
    } else {
      const destination = new URL(android.status === 'testing' ? android.invitationUrl : android.playStoreUrl).href;
      expect(new URL(destination).protocol).toBe('https:');
      if (android.status === 'public') expect(new URL(destination).hostname).toBe('play.google.com');
      for (const selector of ['.hero-actions .button:not(.github-action)', '.closing a.button:not(.github-action)']) {
        await expect(page.locator(selector)).toHaveAttribute('href', destination);
        await expect(page.locator(selector)).toContainText(copy.label);
        await expect(page.locator(selector)).toHaveAttribute('rel', 'noopener noreferrer');
      }
      await expect(page.locator('.closing .android-status')).toHaveCount(0);
    }
  }
});

test('phone menu selection closes and focuses the destination in every locale', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const locale of localeCodes) {
    await page.goto(`/${locale}/`);
    for (const [index, hash] of ['workflow', 'features', 'download'].entries()) {
      await page.locator('[data-menu-toggle]').click();
      const link = page.locator(`[data-menu-panel] a[href="/${locale}/#${hash}"]`);
      if (index % 2) { await link.focus(); await page.keyboard.press('Enter'); }
      else await link.click();
      await expect(page.locator('[data-menu-panel]')).toBeHidden();
      await expect(page.locator('[data-menu-toggle]')).toHaveAttribute('aria-expanded', 'false');
      await expect(page).toHaveURL(new RegExp(`#${hash}$`));
      await expect(page.locator(`#${hash}`)).toBeFocused();
    }
  }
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
