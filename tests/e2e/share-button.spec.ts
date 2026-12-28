import { expect, test } from '@playwright/test';
import { RUNTIME_APP_FILES } from '../fixtures/runtimeApp';

/* Tlačidlo a okno zdieľania. Server: tests/fixtures/appRuntimeUiServer.ts. */
const WEB = 'http://localhost:3023';
declare global {
  interface Window { __forgeStore: typeof import('../../src/stores/useAppStore').useStore }
}

for (const size of [{ width: 360, height: 740 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) test(`tlačidlo zdieľania ${size.width} px`, async ({ page }, info) => {
  await page.setViewportSize(size);
  await page.goto(WEB + '/api/__test/session/share-button-' + size.width);
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(files => {
    const store = window.__forgeStore;
    store.getState().newProject();
    store.getState().stageTemplate({ title: 'Rezervačný systém pre kaderníctvo', files, followups: [] } as never);
    store.getState().approveStagedRun();
  }, RUNTIME_APP_FILES);
  const button = page.getByRole('button', { name: 'Zdieľať cez QR kód' });
  await expect(button).toBeVisible();
  await expect(button.locator('svg[data-icon="qr"]')).toBeVisible();
  const mobile = size.width < 768;
  await expect(page.locator('#shareBtnTxt')).toBeVisible({ visible: !mobile });

  // Lišta sa zmestí a tlačidlá sa neprekrývajú.
  const bar = await page.evaluate(() => {
    const top = document.querySelector('.topbar')!;
    const boxes = [...top.querySelectorAll('button')].map(node => ({ id: node.id, box: node.getBoundingClientRect() })).filter(({ box }) => box.width > 0 && box.height > 0);
    const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1).filter(b => a.box.left < b.box.right - .5 && b.box.left < a.box.right - .5 && a.box.top < b.box.bottom && b.box.top < a.box.bottom).map(b => a.id + '×' + b.id));
    return { overflow: top.scrollWidth - top.clientWidth, page: document.documentElement.scrollWidth - innerWidth, outside: boxes.filter(({ box }) => box.right > innerWidth + .5 || box.left < -.5).map(({ id }) => id), overlaps };
  });
  expect(bar).toEqual({ overflow: 0, page: 0, outside: [], overlaps: [] });
  if (mobile) {
    // Dotyk 22 px od stredu na každú stranu musí patriť tlačidlu.
    const missed = await button.evaluate(node => {
      const box = node.getBoundingClientRect(), x = box.x + box.width / 2, y = box.y + box.height / 2;
      return [[0, 0], [-21.5, 0], [21.5, 0], [0, -21.5], [0, 21.5], [-21.5, -21.5], [21.5, 21.5]].filter(([dx, dy]) => !node.contains(document.elementFromPoint(x + dx, y + dy)));
    });
    expect(missed).toEqual([]);
  }
  await page.screenshot({ path: info.outputPath(`tlacidlo-${size.width}.png`) });

  await button.click();
  const dialog = page.getByRole('dialog', { name: 'Zdieľať cez QR kód' });
  await expect(dialog).toBeInViewport({ ratio: 1 });
  const overflow = () => dialog.evaluate(node => node.scrollWidth - node.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  // Úzky telefón a širšie písmo nesmú okno rozbiť.
  await page.setViewportSize({ width: 320, height: size.height });
  await dialog.evaluate(node => { node.style.letterSpacing = '0.6px'; });
  expect(await overflow()).toBeLessThanOrEqual(0);
  await dialog.evaluate(node => { node.style.letterSpacing = ''; });
  await page.setViewportSize(size);
  // Zelený akcent: nikde v okne nezostala pôvodná modrá.
  const blue = await dialog.evaluate(node => [node, ...node.querySelectorAll('*')].filter(item => {
    const style = getComputedStyle(item);
    return [style.color, style.backgroundColor, style.borderTopColor, style.boxShadow].some(value => value.includes('56, 189, 248'));
  }).map(item => item.className || item.tagName));
  expect(blue).toEqual([]);
  await page.screenshot({ path: info.outputPath(`okno-${size.width}.png`) });
});
