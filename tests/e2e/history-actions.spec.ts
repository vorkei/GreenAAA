import { test, expect } from '@playwright/test';

const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5174';

test('história verzií: Restore cez klávesnicu aj myšou nezostane v prezeraní', async ({ page }, info) => {
  await page.goto(APP_URL);
  await page.fill('#homeInput', 'vygeneruj mi SaaS landing page');
  await page.click('#homeSend');
  await expect(page.locator('#snapCount')).toHaveText('1', { timeout: 15_000 });
  await page.keyboard.press('Control+s');
  await expect(page.locator('#snapCount')).toHaveText('2', { timeout: 5_000 });
  await page.click('#histToggle');
  const older = page.locator('.hist-list .snap').last();

  await older.getByRole('button', { name: /Restore/ }).focus();
  await page.keyboard.press('Enter');
  await expect(older).toHaveClass(/current/);
  await expect(page.locator('#histBanner.show')).toHaveCount(0);

  const newer = page.locator('.hist-list .snap').first();
  await newer.getByRole('button', { name: /Restore/ }).click();
  await expect(newer).toHaveClass(/current/);
  await expect(page.locator('#histBanner.show')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('historia-1280.png') });

  await newer.locator('.snap-open').click();
  await expect(page.locator('#histBanner.show')).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('.mtabs [data-view="canvas"]');
  await expect(newer.getByRole('button', { name: /Restore/ })).toBeVisible();
  await page.screenshot({ path: info.outputPath('historia-390.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
