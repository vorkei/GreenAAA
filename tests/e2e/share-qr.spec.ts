import { expect, test } from '@playwright/test';
import jsQR from 'jsqr';

declare global {
  interface Window { __forgeStore: typeof import('../../src/stores/useAppStore').useStore }
}

for (const width of [390, 1280]) {
  test('QR kód v okne zdieľania sa dá z obrazovky prečítať, šírka ' + width, async ({ page }) => {
    const url = 'https://vorkei.example.test/p/sh_8Kq2mZx41LtPw9RbYc7DnE3f';
    await page.setViewportSize({ width, height: 844 });
    await page.goto('http://localhost:5174/');
    await page.waitForFunction(() => !!window.__forgeStore);
    await page.evaluate(shareUrl => window.__forgeStore.setState({ shareModalOpen: true, lastShareUrl: shareUrl, lastShareId: 'sh_8Kq2mZx41LtPw9RbYc7DnE3f' }), url);
    const code = page.getByLabel('QR kód pre odkaz');
    await expect(code).toBeInViewport({ ratio: 1 });
    const shot = (await page.locator('.sm-qr-wrapper').screenshot({ animations: 'disabled' })).toString('base64');
    const image = await page.evaluate(async data => {
      const picture = new Image();
      picture.src = 'data:image/png;base64,' + data;
      await picture.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height });
      const context = canvas.getContext('2d')!;
      context.drawImage(picture, 0, 0);
      return { data: [...context.getImageData(0, 0, canvas.width, canvas.height).data], width: canvas.width, height: canvas.height };
    }, shot);
    expect(jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data).toBe(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`share-qr-${width}.png`) });
  });
}
