import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window { __forgeStore: typeof import('../../src/stores/useAppStore').useStore }
}

/* Text rozpísaný na úvodnej stránke patrí účtu a karte, v ktorej vznikol. */
const URL = 'http://localhost:5174/';
const TEXT = 'Web pre kaderníctvo s rezerváciou';
const LEGACY = 'vorkei_prompt_draft';
const input = (page: Page) => page.locator('#homeInput');
const offer = (page: Page) => page.getByText('Našla sa rozpracovaná verzia.');

async function login(page: Page, id: string) {
  await page.unroute('**/api/auth/me');
  await page.route('**/api/auth/me', route => route.fulfill({ json: {
    user: { id, email: id + '@example.test', plan: 'free' }, quota: { used: 0, limit: 10, remaining: 10, plan: 'free' } } }));
}
async function open(page: Page, id: string) {
  await login(page, id);
  await page.goto(URL);
  await expect(input(page)).toBeVisible({ timeout: 30_000 });
}
/** Longer than the 300 ms delay the old shared copy was written with. */
async function write(page: Page, text: string) {
  await input(page).fill(text);
  await page.waitForTimeout(500);
}

for (const width of [390, 1280]) {
  test('text sa neukáže inému účtu v tej istej karte ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page, 'draft-a');
    await write(page, TEXT);
    await login(page, 'draft-b');
    await page.reload();
    await expect(input(page)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(input(page)).toHaveValue('');
    await expect(offer(page)).toHaveCount(0);
    await page.screenshot({ path: info.outputPath('other-account-' + width + '.png') });

    await login(page, 'draft-a');
    await page.reload();
    await expect(input(page)).toHaveValue(TEXT);
    await expect(offer(page)).toHaveCount(0);
    await page.screenshot({ path: info.outputPath('own-account-' + width + '.png') });
  });
}

test('po výmene účtu bez obnovenia stránky je pole prázdne', async ({ page }) => {
  await open(page, 'draft-a');
  await write(page, TEXT);
  for (const [user, value] of [['draft-b', ''], ['draft-a', TEXT]]) {
    await login(page, user);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(input(page)).toHaveValue(value);
    await page.waitForTimeout(500);
    await expect(input(page)).toHaveValue(value);
    await expect(offer(page)).toHaveCount(0);
  }
});

test('starý spoločný text sa zmaže a nikomu neukáže', async ({ page }) => {
  await page.addInitScript(([key, text]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); sessionStorage.setItem(key, text); } }, [LEGACY, 'Cudzí text']);
  await open(page, 'draft-legacy');
  await page.waitForTimeout(500);
  await expect(input(page)).toHaveValue('');
  expect(await page.evaluate(key => sessionStorage.getItem(key), LEGACY)).toBeNull();
});

test('zmazaný text sa po obnovení nevráti', async ({ page }) => {
  await open(page, 'draft-clear');
  await write(page, TEXT);
  await write(page, '');
  await page.reload();
  await expect(input(page)).toBeVisible();
  await expect(input(page)).toHaveValue('');
  await expect(offer(page)).toHaveCount(0);
});

for (const how of ['nová', 'duplikovaná'] as const) {
  test(how + ' karta nevezme text otvorenej karte', async ({ page, context }) => {
    await open(page, 'draft-tabs');
    await write(page, TEXT);
    let second: Page;
    if (how === 'nová') { second = await context.newPage(); await open(second, 'draft-tabs'); }
    else {
      await context.route('**/api/auth/me', route => route.fulfill({ json: {
        user: { id: 'draft-tabs', email: 'draft-tabs@example.test', plan: 'free' }, quota: { used: 0, limit: 10, remaining: 10, plan: 'free' } } }));
      // window.open copies sessionStorage, exactly like "Duplicate tab"
      [second] = await Promise.all([context.waitForEvent('page'), page.evaluate(url => { window.open(url); }, URL)]);
    }
    await expect(input(second)).toBeVisible({ timeout: 30_000 });
    await expect(offer(second)).toBeVisible();
    await expect(input(second)).toHaveValue('');
    const ids = await Promise.all([page, second].map(p => p.evaluate(() => window.__forgeStore.getState().projectId)));
    expect(ids[0]).not.toBe(ids[1]);

    // Druhá karta píše vlastný text; prvá po obnovení dostane späť ten svoj.
    await write(second, 'Iný nápad');
    await page.reload();
    await expect(input(page)).toHaveValue(TEXT);
    await second.reload();
    await expect(input(second)).toHaveValue('Iný nápad');
  });
}

for (const action of ['Obnoviť', 'Zahodiť koncept'] as const) {
  test('stará ponuka nezničí novší text: ' + action, async ({ page, context }) => {
    await open(page, 'draft-stale');
    await write(page, TEXT);
    const second = await context.newPage();
    await open(second, 'draft-stale');
    await expect(offer(second)).toBeVisible();
    await write(page, TEXT + ' a galériou');
    await page.close();

    const button = (name: string) => second.getByRole('button', { name, exact: true });
    await button(action).click();
    if (action === 'Zahodiť koncept') {
      // Zahodenie platilo staršej verzii; novšia sa ponúkne znova.
      await expect(offer(second)).toBeVisible();
      await expect(second.getByText('Text sa medzitým zmenil')).toBeVisible();
      await button('Obnoviť').click();
    }
    await expect(input(second)).toHaveValue(TEXT + ' a galériou');
    await second.reload();
    await expect(input(second)).toHaveValue(TEXT + ' a galériou');
  });
}

for (const action of ['Obnoviť', 'Zahodiť koncept'] as const) {
  test('zápis v okamihu kliknutia sa nestratí: ' + action, async ({ page, context }) => {
    await open(page, 'draft-race');
    await write(page, TEXT);
    const second = await context.newPage();
    await open(second, 'draft-race');
    await expect(offer(second)).toBeVisible();
    await page.close();
    // Druhá karta prečíta starú verziu a ešte pred jej použitím pribudne v úložisku novšia.
    await second.evaluate(newer => {
      const read = Storage.prototype.getItem;
      Storage.prototype.getItem = function (key) {
        const value = read.call(this, key);
        if (this === localStorage && key.startsWith('vorkei:recovery:') && value?.includes('"promptDraft"') && !key.endsWith(':data')) {
          Storage.prototype.getItem = read;
          this.setItem(key, JSON.stringify({ ...JSON.parse(value), promptDraft: newer, rev: 'novšia', time: Date.now() + 1 }));
        }
        return value;
      };
    }, TEXT + ' a galériou');
    await second.getByRole('button', { name: action, exact: true }).click();
    await second.waitForTimeout(500);
    const kept = await second.evaluate(text => Object.keys(localStorage).some(key => localStorage.getItem(key)?.includes(text)), TEXT + ' a galériou');
    expect(kept).toBe(true);
    if (action === 'Zahodiť koncept') {
      await second.reload();
      await expect(offer(second)).toBeVisible();
      await second.getByRole('button', { name: 'Obnoviť', exact: true }).click();
      await expect(input(second)).toHaveValue(TEXT + ' a galériou');
    }
  });
}

test('dve verzie s rovnakým časom sa rozlíšia', async ({ page, context }) => {
  await open(page, 'draft-same-time');
  await page.evaluate(() => { const now = Date.now(); Date.now = () => now; });
  await write(page, TEXT);
  const second = await context.newPage();
  await open(second, 'draft-same-time');
  await expect(offer(second)).toBeVisible();
  await write(page, TEXT + ' a galériou');
  await page.close();
  await second.getByRole('button', { name: 'Zahodiť koncept' }).click();
  await expect(second.getByText('Text sa medzitým zmenil')).toBeVisible();
  await second.getByRole('button', { name: 'Obnoviť', exact: true }).click();
  await expect(input(second)).toHaveValue(TEXT + ' a galériou');
});

for (const action of ['zahodí', 'obnoví a prepíše'] as const) {
  test((action === 'zahodí' ? 'T3' : 'T4') + ': otvorená karta si nechá text, keď ho druhá ' + action, async ({ page, context }) => {
    await open(page, 'draft-live');
    await write(page, 'verzia-jeden');
    const second = await context.newPage();
    await open(second, 'draft-live');
    await expect(offer(second)).toBeVisible();
    await write(page, 'verzia-dva');
    if (action === 'zahodí') {
      const drop = second.getByRole('button', { name: 'Zahodiť koncept' });
      await drop.click();
      await expect(second.getByText('Text sa medzitým zmenil')).toBeVisible();
      await drop.click();
      await expect(offer(second)).toHaveCount(0);
      await second.reload();
      await expect(input(second)).toHaveValue('');
      await expect(offer(second)).toHaveCount(0);
    } else {
      await second.getByRole('button', { name: 'Obnoviť', exact: true }).click();
      await expect(input(second)).toHaveValue('verzia-dva');
      await write(second, 'celkom-iny');
    }
    await page.reload();
    await expect(input(page)).toHaveValue('verzia-dva');
    if (action !== 'zahodí') {
      await second.reload();
      await expect(input(second)).toHaveValue('celkom-iny');
    }
  });
}

test('zahodený text zatvorenej karty nezostane v úložisku', async ({ page, context }) => {
  await open(page, 'draft-gone');
  await write(page, TEXT);
  await page.close();
  const next = await context.newPage();
  await open(next, 'draft-gone');
  await next.getByRole('button', { name: 'Zahodiť koncept' }).click();
  await expect.poll(() => next.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('vorkei:recovery:')))).toEqual([]);
});

test('nezmenený text po zahodení novšej ponuky zmizne natrvalo', async ({ page, context }) => {
  await open(page, 'draft-stale-drop');
  await write(page, TEXT);
  const second = await context.newPage();
  await open(second, 'draft-stale-drop');
  await expect(offer(second)).toBeVisible();
  await write(page, TEXT + ' 2');
  await page.close();
  const drop = second.getByRole('button', { name: 'Zahodiť koncept' });
  await drop.click();
  await expect(second.getByText('Text sa medzitým zmenil')).toBeVisible();
  await drop.click();
  await expect(offer(second)).toHaveCount(0);
  await second.reload();
  await expect(input(second)).toHaveValue('');
  await expect(offer(second)).toHaveCount(0);
});

test('po zatvorení karty sa text ponúkne, dá sa obnoviť aj natrvalo zahodiť', async ({ page, context }) => {
  await open(page, 'draft-closed');
  await write(page, TEXT);
  await page.close();
  const next = await context.newPage();
  await open(next, 'draft-closed');
  await expect(offer(next)).toBeVisible();
  await next.getByRole('button', { name: 'Zahodiť koncept' }).click();
  await expect(input(next)).toHaveValue('');
  await next.reload();
  await expect(input(next)).toBeVisible();
  await expect(input(next)).toHaveValue('');
  await expect(offer(next)).toHaveCount(0);
});

test('text opustený cez Nový projekt sa iba ponúkne, sám sa nevráti', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'draft-new');
  await write(page, TEXT);
  await page.locator('#mobileNewBtn').click();
  await expect(input(page)).toHaveValue('');
  await page.reload();
  await expect(offer(page)).toBeVisible();
  await expect(input(page)).toHaveValue('');
  await page.getByRole('button', { name: 'Obnoviť', exact: true }).click();
  await expect(input(page)).toHaveValue(TEXT);
});

test('obnovenie konceptu z otvoreného projektu vráti úvodnú stránku', async ({ page }) => {
  await open(page, 'draft-project');
  await page.evaluate(async () => {
    const store = window.__forgeStore;
    store.getState().stageTemplate({ title: 'Kaderníctvo', files: [{ path: 'index.html', content: '<p>v1</p>', action: 'create' }], followups: [] } as never);
    store.getState().approveStagedRun();
    await store.getState().persistNow();
    store.getState().newProject();
    store.getState().goHome();
  });
  await write(page, TEXT);
  await page.reload();
  await expect(page.locator('#sessionTitle')).toHaveText('Kaderníctvo');
  await expect(offer(page)).toBeVisible();
  await page.getByRole('button', { name: 'Obnoviť', exact: true }).click();
  await expect(input(page)).toHaveValue(TEXT);
  await expect(page.locator('#sessionTitle')).toHaveText('Nový projekt');
});
