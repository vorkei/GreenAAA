import { expect, test } from '@playwright/test';
import { build, preview, type PreviewServer } from 'vite';
// @ts-expect-error plain script without types
import { config } from '../compare/config.mjs';

const servers: PreviewServer[] = [];
const urls: Record<string, string> = {};
test.describe.configure({ mode: 'serial' });
test.beforeAll(async ({}, info) => {
  for (const variant of ['a', 'b']) {
    const options = config(variant, info.outputPath(variant));
    await build(options);
    const server = await preview({ ...options, preview: { host: '127.0.0.1', port: 0 } });
    servers.push(server);
    urls[variant] = server.resolvedUrls!.local[0];
  }
});
test.afterAll(async () => { for (const server of servers) await server.close(); });

for (const width of [390, 1280]) for (const state of ['page', 'error', 'dialog'] as const) {
  test(`own CSS and Tailwind look the same: ${width} ${state}`, async ({ page }) => {
    const shots: Buffer[] = [];
    for (const variant of ['a', 'b']) {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.setViewportSize({ width, height: 900 });
      await page.goto(urls[variant]);
      if (state === 'dialog') await page.getByLabel('Klient').fill('Pekáreň u Žofie');
      if (state !== 'page') await page.getByRole('button', { name: 'Vytvoriť faktúru' }).click();
      if (state === 'dialog') await expect(page.getByRole('dialog')).toBeVisible();
      if (state === 'error') await expect(page.getByRole('alert')).toBeVisible();
      await page.mouse.move(0, 0);
      shots.push(await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' }));
      expect(errors).toEqual([]);
    }
    const share = await page.evaluate(async sources => {
      const [first, second] = await Promise.all(sources.map(async source => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [image.width, image.height];
        const paint = canvas.getContext('2d')!;
        paint.drawImage(image, 0, 0);
        return paint.getImageData(0, 0, image.width, image.height);
      }));
      if (first.width !== second.width || first.height !== second.height) return `${first.width}×${first.height} / ${second.width}×${second.height}`;
      let different = 0;
      for (let at = 0; at < first.data.length; at += 4) if ([0, 1, 2].some(part => Math.abs(first.data[at + part] - second.data[at + part]) > 3)) different += 1;
      return different / (first.data.length / 4);
    }, shots.map(shot => `data:image/png;base64,${shot.toString('base64')}`));
    expect(share).toBe(0);
  });
}
