import { expect, test, type BrowserContext, type Page } from '@playwright/test';

declare global {
  interface Window { __forgeStore: typeof import('../../src/stores/useAppStore').useStore }
}

/* Vybavená záloha zostane 24 hodín, aby sa text vrátil aj do karty, ktorú prehliadač uspal. */
const URL = 'http://localhost:5174/';
const HOUR = 3_600_000;
const input = (page: Page) => page.locator('#homeInput');
const offer = (page: Page) => page.getByText('Našla sa rozpracovaná verzia.');
const click = (page: Page, name: 'Obnoviť' | 'Zahodiť koncept') => page.getByRole('button', { name, exact: true }).click();
const onDisk = (page: Page, text: string) => page.evaluate(value => Object.values({ ...localStorage }).some(item => item.includes(value)), text);

async function login(context: BrowserContext, id: string) {
  await context.unroute('**/api/auth/me');
  await context.route('**/api/auth/me', route => route.fulfill({ json: {
    user: { id, email: id + '@example.test', plan: 'free' }, quota: { used: 0, limit: 10, remaining: 10, plan: 'free' } } }));
}
async function open(page: Page) {
  await page.goto(URL);
  await expect(input(page)).toBeVisible({ timeout: 20_000 });
}
async function write(page: Page, text: string) {
  await input(page).fill(text);
  await page.waitForTimeout(400);
}
/** Nová karta s hodinami posunutými dopredu. */
async function later(context: BrowserContext, hours: number) {
  const page = await context.newPage();
  await page.addInitScript(ms => { const now = Date.now.bind(Date); Date.now = () => now() + ms; }, hours * HOUR);
  await open(page);
  await page.waitForTimeout(500);
  return page;
}
/** Zaplní localStorage do posledného znaku. */
const fill = (page: Page) => page.evaluate(() => {
  let size = 4_000_000, value = '';
  while (size >= 1) {
    try { localStorage.setItem('test:filler', value + 'x'.repeat(size)); value += 'x'.repeat(size); }
    catch { size = Math.floor(size / 2); }
  }
});
async function oldBrowser(context: BrowserContext) {
  await context.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'locks', { value: undefined, configurable: true });
    Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined, configurable: true });
  });
}
async function offered(page: Page, context: BrowserContext, text: string) {
  await open(page);
  await write(page, text);
  const second = await context.newPage();
  await open(second);
  await expect(offer(second)).toBeVisible();
  return second;
}

for (const action of ['zahodí', 'obnoví a prepíše'] as const) {
  test('T11: uspatá karta dostane text späť, keď ho druhá ' + action, async ({ page, context }) => {
    await login(context, 'keep-sleep');
    const second = await offered(page, context, 'verzia-dva');
    await page.goto('about:blank');
    await click(second, action === 'zahodí' ? 'Zahodiť koncept' : 'Obnoviť');
    if (action !== 'zahodí') await write(second, 'celkom-iny');
    await second.reload();
    await expect(input(second)).toHaveValue(action === 'zahodí' ? '' : 'celkom-iny');
    await expect(offer(second)).toHaveCount(0);
    await open(page);
    await expect(input(page)).toHaveValue('verzia-dva');
  });
}

for (const old of [false, true]) test('karta s uloženým projektom svoj text ponúka, kým o ňom nerozhodneš' + (old ? ', prehliadač bez detekcie kariet' : ''), async ({ page, context }) => {
  if (old) await oldBrowser(context);
  await login(context, 'keep-project');
  await open(page);
  await page.evaluate(async () => {
    const store = window.__forgeStore;
    store.getState().stageTemplate({ title: 'Kaderníctvo', files: [{ path: 'index.html', content: '<p>v1</p>', action: 'create' }], followups: [] } as never);
    store.getState().approveStagedRun();
    await store.getState().persistNow();
    store.getState().newProject();
    store.getState().goHome();
  });
  await write(page, 'verzia-dva');
  const second = await context.newPage();
  await second.goto(URL);
  await expect(offer(second)).toBeVisible({ timeout: 20_000 });
  await click(second, 'Obnoviť');
  await write(second, 'celkom-iny');
  for (let reload = 0; reload < 3; reload++) {
    await page.reload();
    await expect(offer(page)).toBeVisible();
  }
  await click(page, 'Obnoviť');
  await expect(input(page)).toHaveValue('verzia-dva');
});

for (const old of [false, true]) {
  test('zahodený text sa neponúkne ani bez obnovenia stránky' + (old ? ', prehliadač bez detekcie kariet' : ''), async ({ page, context }) => {
    if (old) await oldBrowser(context);
    await login(context, 'keep-same-page');
    await open(page);
    await page.evaluate(async () => {
      const store = window.__forgeStore;
      store.getState().stageTemplate({ title: 'Kaderníctvo', files: [{ path: 'index.html', content: '<p>v1</p>', action: 'create' }], followups: [] } as never);
      store.getState().approveStagedRun();
      await store.getState().persistNow();
      store.getState().newProject();
      store.getState().goHome();
    });
    await write(page, 'verzia-dva');
    await page.reload();
    await expect(offer(page)).toBeVisible({ timeout: 20_000 });
    await click(page, 'Zahodiť koncept');
    const again = () => page.evaluate(async () => { await window.__forgeStore.getState().restoreFromDb(); return window.__forgeStore.getState().recovery?.promptDraft ?? null; });
    expect(await again()).toBeNull();
    await page.reload();
    await expect(page.locator('#sessionTitle')).toHaveText('Kaderníctvo', { timeout: 20_000 });
    expect(await again()).toBeNull();
  });
}

test('zahodený text sa 24 hodín neponúka a potom zmizne z disku', async ({ page, context }) => {
  await login(context, 'keep-ttl');
  const second = await offered(page, context, 'verzia-dva');
  await page.close();
  await click(second, 'Zahodiť koncept');
  await second.reload();
  await expect(input(second)).toHaveValue('');
  await expect(offer(second)).toHaveCount(0);
  await second.close();

  const day = await later(context, 23);
  await expect(input(day)).toHaveValue('');
  await expect(offer(day)).toHaveCount(0);
  expect(await onDisk(day, 'verzia-dva')).toBe(true);
  await day.close();

  const next = await later(context, 25);
  await expect(offer(next)).toHaveCount(0);
  await expect.poll(() => next.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('vorkei:recovery:')))).toEqual([]);
});

test('po 24 hodinách sa nezmaže záloha karty, ktorá je stále otvorená', async ({ page, context }) => {
  await login(context, 'keep-open');
  const second = await offered(page, context, 'verzia-dva');
  await click(second, 'Zahodiť koncept');
  const next = await later(context, 25);
  await expect(offer(next)).toHaveCount(0);
  await page.reload();
  await expect(input(page)).toHaveValue('verzia-dva');
});

test('plné úložisko: zahodenie nezmaže zálohu otvorenej karty a text sa neponúkne znova', async ({ page, context }) => {
  await login(context, 'keep-full');
  const second = await offered(page, context, 'verzia-dva');
  await fill(second);
  await click(second, 'Zahodiť koncept');
  await second.waitForTimeout(500);
  expect(await onDisk(second, 'verzia-dva')).toBe(true);
  await second.reload();
  await expect(input(second)).toHaveValue('');
  await expect(offer(second)).toHaveCount(0);
  await page.reload();
  await expect(input(page)).toHaveValue('verzia-dva');
});

test('plné úložisko: vybavená záloha zatvorenej karty uvoľní miesto novému textu', async ({ page, context }) => {
  await login(context, 'keep-room');
  const second = await offered(page, context, 'starý '.repeat(600));
  await page.close();
  await click(second, 'Zahodiť koncept');
  await second.waitForTimeout(500);
  await fill(second);
  await write(second, 'nový '.repeat(300) + 'koniec');
  await expect.poll(() => onDisk(second, 'nový koniec')).toBe(true);
  await second.reload();
  await expect(input(second)).toHaveValue('nový '.repeat(300) + 'koniec');
});

test('plné úložisko: záloha vybavená až pri plnom úložisku tiež uvoľní miesto', async ({ page, context }) => {
  await login(context, 'keep-room-late');
  const second = await offered(page, context, 'starý '.repeat(600));
  await page.close();
  await fill(second);
  await click(second, 'Zahodiť koncept');
  await second.waitForTimeout(500);
  await write(second, 'nový '.repeat(300) + 'koniec');
  await expect.poll(() => onDisk(second, 'nový koniec')).toBe(true);
});

test('plné úložisko: pri rýchlom písaní sa uloží aj posledný text', async ({ page, context }) => {
  await login(context, 'keep-room-fast');
  const second = await offered(page, context, 'starý '.repeat(600));
  await page.close();
  await click(second, 'Zahodiť koncept');
  await second.waitForTimeout(500);
  await fill(second);
  // Tri zmeny skôr, než stihne dobehnúť uvoľnenie miesta po prvej.
  await second.evaluate(() => {
    const { setPromptDraft } = window.__forgeStore.getState();
    for (const end of ['prvý', 'druhý', 'posledný']) setPromptDraft('nový '.repeat(300) + end);
  });
  await expect.poll(() => onDisk(second, 'nový posledný')).toBe(true);
  await expect(second.getByText('Zálohu konceptu sa nepodarilo uložiť.')).toHaveCount(0);
});

test('značka zo staršej verzie platí ďalej: text sa neponúkne a upratá sa', async ({ page, context }) => {
  await login(context, 'keep-old-mark');
  const second = await offered(page, context, 'verzia-dva');
  await second.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith('vorkei:recovery:') || key.endsWith(':data')) continue;
      localStorage.setItem(key + ':settled', JSON.parse(localStorage.getItem(key)!).rev);
    }
  });
  await second.reload();
  await expect(input(second)).toBeVisible();
  await expect(offer(second)).toHaveCount(0);
  await page.close();
  await second.reload();
  await expect.poll(() => onDisk(second, 'verzia-dva')).toBe(false);
});

test.describe('prehliadač bez detekcie živých kariet', () => {
  test.beforeEach(({ context }) => oldBrowser(context));

  test('appka sa otvorí a po obnovení vráti text iba vlastnému účtu', async ({ page, context }) => {
    await login(context, 'keep-old-a');
    await open(page);
    await write(page, 'verzia-dva');
    await page.reload();
    await expect(input(page)).toHaveValue('verzia-dva');
    await login(context, 'keep-old-b');
    await page.reload();
    await expect(input(page)).toBeVisible();
    await expect(input(page)).toHaveValue('');
    await expect(offer(page)).toHaveCount(0);
  });

  for (const action of ['zahodí', 'obnoví a prepíše'] as const) {
    test('otvorená karta si nechá text, keď ho druhá ' + action, async ({ page, context }) => {
      await login(context, 'keep-old-tabs');
      const second = await offered(page, context, 'verzia-dva');
      await click(second, action === 'zahodí' ? 'Zahodiť koncept' : 'Obnoviť');
      if (action !== 'zahodí') await write(second, 'celkom-iny');
      await second.reload();
      await expect(input(second)).toHaveValue(action === 'zahodí' ? '' : 'celkom-iny');
      await expect(offer(second)).toHaveCount(0);
      await page.reload();
      await expect(input(page)).toHaveValue('verzia-dva');
    });
  }

  test('duplikovaná karta nezničí text pôvodnej', async ({ page, context }) => {
    await login(context, 'keep-old-copy');
    await open(page);
    await write(page, 'verzia-dva');
    const [copy] = await Promise.all([context.waitForEvent('page'), page.evaluate(url => { window.open(url); }, URL)]);
    await expect(input(copy)).toBeVisible({ timeout: 20_000 });
    await write(copy, 'text kópie');
    await write(copy, '');
    await page.reload();
    await expect(input(page)).toHaveValue('verzia-dva');
  });

  test('opustený a zahodený text sa sám nevráti, po 24 hodinách zmizne', async ({ page, context }) => {
    await login(context, 'keep-old-drop');
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    await write(page, 'verzia-dva');
    await page.reload();
    await expect(input(page)).toHaveValue('verzia-dva');
    await page.locator('#mobileNewBtn').click();
    await page.reload();
    await expect(offer(page)).toBeVisible();
    await expect(input(page)).toHaveValue('');
    await click(page, 'Zahodiť koncept');
    await page.reload();
    await expect(input(page)).toHaveValue('');
    await expect(offer(page)).toHaveCount(0);
    await page.close();
    const next = await later(context, 25);
    await expect(offer(next)).toHaveCount(0);
    await expect.poll(() => onDisk(next, 'verzia-dva')).toBe(false);
  });
});

for (const action of ['zahodí', 'obnoví a prepíše'] as const) {
  test('pomalé zariadenie: karta po obnovení nestratí text, keď ho druhá ' + action, async ({ page, context }) => {
    await login(context, 'keep-slow');
    const second = await offered(page, context, 'verzia-dva');
    await click(second, action === 'zahodí' ? 'Zahodiť koncept' : 'Obnoviť');
    if (action !== 'zahodí') await write(second, 'celkom-iny');
    // Hlavné vlákno je hneď po žiadosti o zámok 900 ms zaneprázdnené.
    await page.addInitScript(() => {
      const request = LockManager.prototype.request as (...args: unknown[]) => Promise<unknown>;
      LockManager.prototype.request = function (this: LockManager, ...args: unknown[]) {
        const result = request.apply(this, args);
        const until = performance.now() + 900;
        while (performance.now() < until) { /* zaneprázdnené */ }
        return result;
      } as typeof LockManager.prototype.request;
    });
    const before = await page.evaluate(() => sessionStorage.getItem('vorkei:tab'));
    await page.reload();
    await expect(input(page)).toHaveValue('verzia-dva', { timeout: 20_000 });
    expect(await page.evaluate(() => sessionStorage.getItem('vorkei:tab'))).toBe(before);
  });
}

test('vybavená záloha jedného účtu sa neukáže ani nezmaže pod druhým', async ({ page, context }) => {
  await login(context, 'keep-a');
  const second = await offered(page, context, 'verzia-dva');
  await page.goto('about:blank');
  await click(second, 'Zahodiť koncept');
  await second.close();
  await login(context, 'keep-b');
  const other = await later(context, 25);
  await expect(input(other)).toHaveValue('');
  await expect(offer(other)).toHaveCount(0);
  await open(page);
  await expect(input(page)).toHaveValue('');
  expect(await onDisk(page, 'verzia-dva')).toBe(true);
  await login(context, 'keep-a');
  await page.reload();
  await expect(input(page)).toHaveValue('verzia-dva');
});
