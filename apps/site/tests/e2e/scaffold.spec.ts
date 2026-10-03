import { expect, test } from '@playwright/test';

test('the generated scaffold loads from the existing dist output', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/QtO/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Write it messy');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
});
