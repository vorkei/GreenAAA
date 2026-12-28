import { devices, expect, test, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import { RUNTIME_APP_FILES } from '../fixtures/runtimeApp';

/* Smoke test zdieľania: odkaz vytvorí prihlásený vlastník na počítači, adresa sa prečíta iba z obrázka QR kódu
   a otvorí ju telefón bez prihlásenia. Server: tests/fixtures/appRuntimeUiServer.ts. */
const WEB = 'http://localhost:3023';
declare global {
  interface Window { __forgeStore: typeof import('../../src/stores/useAppStore').useStore }
}

/** Prečíta QR kód z pixelov snímky obrazovky, nie z DOM. */
async function scan(page: Page) {
  await expect(page.locator('.sm-qr-wrapper')).toBeInViewport({ ratio: 1 });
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
  return jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data ?? null;
}

test('smoke: QR kód otvorí appku na telefóne bez prihlásenia a po zrušení odkazu už nie', async ({ page, browser }, info) => {
  await page.goto(WEB + '/api/__test/session/share-smoke');
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(files => {
    const store = window.__forgeStore;
    store.getState().newProject();
    store.getState().stageTemplate({ title: 'Rezervácie', files, followups: [] } as never);
    store.getState().approveStagedRun();
  }, RUNTIME_APP_FILES);
  await page.getByRole('button', { name: 'Spustiť náhľad' }).click();
  await expect(page.frameLocator('#previewFrame').getByRole('heading', { name: 'Rezervácie' })).toBeVisible({ timeout: 30_000 });

  await page.click('#shareInstantBtn');
  await expect(page.getByRole('dialog')).toBeVisible();
  const scanned = await scan(page);
  await page.screenshot({ path: info.outputPath('smoke-pocitac.png') });
  expect(scanned).toMatch(/\/p\/sh_[a-z0-9]{10}$/);
  expect(scanned).toBe(await page.locator('#shareUrlInput').inputValue());

  const { defaultBrowserType: _engine, ...iPhone } = devices['iPhone 14'];
  const context = await browser.newContext(iPhone);
  try {
    const phone = await context.newPage();
    const errors: string[] = [];
    phone.on('pageerror', error => errors.push(error.message));
    expect((await phone.goto(scanned!))!.status()).toBe(200);
    const app = phone.frameLocator('#client-preview-frame');
    await expect(app.getByRole('heading', { name: 'Rezervácie' })).toBeVisible({ timeout: 30_000 });
    await app.getByLabel('Meno').fill('Eva');
    await app.getByRole('button', { name: 'Rezervovať' }).tap();
    await expect(app.getByRole('list', { name: 'Zoznam rezervácií' }).getByRole('listitem')).toHaveText(['Eva']);
    expect(await app.locator('html').evaluate(html => html.scrollWidth <= html.clientWidth)).toBe(true);
    expect((await context.cookies()).map(cookie => cookie.name)).not.toContain('lov_token');
    expect(errors).toEqual([]);
    await phone.screenshot({ path: info.outputPath('smoke-telefon.png') });

    await page.click('#revokeShareBtn');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect((await phone.reload())!.status()).toBe(404);
    await expect(phone.getByRole('heading', { name: /Náhľad nenájdený/ })).toBeVisible();
    await expect(phone.locator('#client-preview-frame')).toHaveCount(0);
  } finally { await context.close(); }
});
