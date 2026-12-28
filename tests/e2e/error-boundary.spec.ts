import { expect, test } from '@playwright/test';

const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5174';

for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) test.describe(`chybová obrazovka ${size.width} px`, () => {
  test.use({ viewport: size });
  test('tlačidlá majú vzhľad VORKEI a dajú sa pohodlne stlačiť', async ({ page }, info) => {
    await page.goto(APP_URL);
    await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
    // Skutočný pád pri vykresľovaní: zoznam správ nie je pole.
    await page.evaluate(() => (window as unknown as { __forgeStore: { setState(value: object): void } }).__forgeStore.setState({ toasts: null }));
    await expect(page.getByRole('alert')).toContainText('Niečo sa pokazilo');
    const retry = page.getByRole('button', { name: 'Skúsiť znova' }), reload = page.getByRole('button', { name: 'Obnoviť stránku' });
    await page.screenshot({ path: info.outputPath(`chyba-${size.width}.png`) });
    for (const button of [retry, reload]) {
      const box = (await button.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      await expect(button).toHaveCSS('border-radius', '10px');
    }
    await expect(retry).toHaveCSS('background-color', 'rgb(21, 128, 61)');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
    await reload.click();
    await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
  });
});
