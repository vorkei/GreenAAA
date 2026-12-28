import { expect, test, type Page } from '@playwright/test';

/* Menu účtu so skutočným serverom: tests/fixtures/appRuntimeUiServer.ts. */
const WEB = 'http://localhost:3023';
async function signIn(page: Page, user: string) {
  await page.goto(WEB + '/api/__test/session/' + user);
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
}

test('počítač: odhlásenie všade odhlási aj druhé zariadenie', async ({ page, browser }, info) => {
  await signIn(page, 'account-all');
  const other = await browser.newContext();
  try {
    const second = await other.newPage();
    await signIn(second, 'account-all');
    await page.getByRole('button', { name: 'Účet account-all@example.test' }).click();
    const all = page.getByRole('button', { name: 'Odhlásiť všade' });
    await expect(all).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath('ucet-1280.png') });
    await all.click();
    await page.getByRole('button', { name: 'Áno, odhlásiť všade' }).click();
    await expect(page.getByRole('heading', { name: 'Prihlásenie' })).toBeVisible();
    await second.reload();
    await expect(second.getByRole('heading', { name: 'Prihlásenie' })).toBeVisible();
  } finally { await other.close(); }
});

for (const width of [360, 390]) test(`mobil ${width} px: účet je v Nastaveniach`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 740 });
  await signIn(page, 'account-mobile-' + width);
  await page.click('#settingsBtn');
  const out = page.locator('#settingsPop').getByRole('button', { name: 'Odhlásiť sa' });
  await out.scrollIntoViewIfNeeded();
  for (const name of ['Zmeniť heslo', 'Odhlásiť sa', 'Odhlásiť všade'])
    expect((await page.locator('#settingsPop').getByRole('button', { name }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath(`ucet-${width}.png`) });
  await page.locator('#settingsPop').getByRole('button', { name: 'Odhlásiť všade' }).click();
  await page.locator('#settingsPop').getByRole('button', { name: 'Zrušiť' }).click();
  await out.click();
  await expect(page.getByRole('heading', { name: 'Prihlásenie' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Prihlásenie' })).toBeVisible();
});

test('odkaz na nové heslo sa ukáže aj prihlásenému a dá sa z neho vrátiť', async ({ page }) => {
  await signIn(page, 'account-reset');
  await page.goto(WEB + '/?reset_token=' + 'a'.repeat(64));
  await expect(page.getByRole('heading', { name: 'Nové heslo' })).toBeVisible();
  await page.getByRole('button', { name: 'Späť do appky' }).click();
  await expect(page.locator('#homeInput')).toBeVisible();
  expect(page.url()).not.toContain('reset_token');
});
