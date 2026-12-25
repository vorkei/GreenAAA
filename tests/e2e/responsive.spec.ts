import { test, expect, type Page } from '@playwright/test';

const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5174';

async function openWorkspace(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto(APP_URL);
  await page.fill('#homeInput', 'Web pre štúdio s ponukou služieb');
  await page.click('#homeSend');
  await expect(page.locator('.plan-step.done').first()).toBeVisible({ timeout: 10_000 });
}

/** Vráti selektory prvkov, ktorých okraj je mimo okna bez akéhokoľvek posúvania. */
const outside = (page: Page, selectors: string[]) => page.evaluate(list => list.flatMap(selector => {
  const el = document.querySelector(selector);
  if (!el) return [`${selector}: chýba`];
  const box = el.getBoundingClientRect();
  return box.width > 0 && box.left >= 0 && box.right <= window.innerWidth
    ? [] : [`${selector}: ${Math.round(box.left)}–${Math.round(box.right)} z ${window.innerWidth}`];
}), selectors);

for (const width of [360, 390]) {
  test(`mobil ${width}px: Odoslať aj stavový riadok sú celé na obrazovke`, async ({ page }) => {
    await openWorkspace(page, width, 844);
    expect(await outside(page, ['#sendBtn', '#workspaceModelChip', '.status-quota', '.status-bell'])).toEqual([]);
    const overlap = await page.evaluate(() =>
      document.querySelector('.status-bar-right')!.getBoundingClientRect().left
        - document.querySelector('.status-bar-left')!.getBoundingClientRect().right);
    expect(overlap).toBeGreaterThanOrEqual(0);
  });
}

for (const width of [1024, 1280, 1440]) {
  test(`horná lišta ${width}px: všetky akcie sú celé na obrazovke`, async ({ page }) => {
    await openWorkspace(page, width, 800);
    expect(await outside(page, ['#editorBtn', '#modelChip', '#exportBtn', '#githubConnectBtn', '#githubExportBtn',
      '#shareInstantBtn', '#publishBtn', '#settingsBtn', '.topbar .avatar-chip'])).toEqual([]);
    for (const name of ['Export ZIP', 'Pripojiť GitHub', 'Export GH'])
      await expect(page.getByRole('banner').getByRole('button', { name, exact: true })).toBeVisible();
  });
}

/** Prvok je naozaj viditeľný, iba ak ho v jeho rohoch a strede nič neodreže ani neprekryje. */
const hitTest = (page: Page, selector: string) => page.evaluate(sel => {
  const el = document.querySelector(sel)!;
  const b = el.getBoundingClientRect();
  const points = [[b.left + 12, b.top + 12], [b.left + b.width / 2, b.top + b.height / 2], [b.right - 12, b.bottom - 12]];
  return points.every(([x, y]) => el.contains(document.elementFromPoint(x, y)));
}, selector);

for (const width of [360, 390, 768, 1024, 1280, 1440]) {
  test(`rozbaľovacie okná ${width}px: lišta ich neodreže`, async ({ page }) => {
    await openWorkspace(page, width, 844);
    await page.click('#settingsBtn');
    await expect.poll(() => hitTest(page, '#settingsPop')).toBe(true);
    expect(await outside(page, ['#settingsPop', '#settingsBtn', '#publishBtn'])).toEqual([]);
    if (width < 1024) return;
    await page.click('#settingsBtn');
    await page.click('#modelChip');
    await expect.poll(() => hitTest(page, '#modelMenu')).toBe(true);
  });
}
