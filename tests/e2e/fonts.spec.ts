import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { RUNTIME_APP_FILES } from '../fixtures/runtimeApp';

const WEB = 'http://localhost:3023';
const SLOVAK = 'áäčďéíĺľňóôŕšťúýž';
const SYMBOLS = '←→↗✓⌘';
const SHOTS = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/verification/google-sans');
const phase = process.env.FONT_SCREENSHOT_PHASE ?? 'after';

declare global {
  interface Window { __forgeStore: typeof import('../../src/stores/useAppStore').useStore }
}

test.beforeAll(() => {
  mkdirSync(resolve(SHOTS, phase), { recursive: true });
});

async function signIn(page: Page, user: string) {
  await page.goto(`${WEB}/api/__test/session/${user}`);
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
}

async function createProject(page: Page) {
  await page.evaluate((files) => {
    const store = window.__forgeStore;
    store.getState().newProject();
    store.getState().stageTemplate({ title: 'Font probe', files, followups: [] } as never);
    store.getState().approveStagedRun();
  }, RUNTIME_APP_FILES);
  await expect(page.locator('#workspaceView')).toBeVisible({ timeout: 30_000 });
}

async function openCode(page: Page) {
  await page.evaluate(() => {
    window.__forgeStore.getState().setMview('canvas');
    window.__forgeStore.getState().setTab('code');
  });
  await expect(page.locator('.cp-source .cm-content')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
}

async function shot(page: Page, name: string, width: number) {
  await page.screenshot({
    path: resolve(SHOTS, phase, `${name}-${width}.png`),
    animations: 'disabled',
  });
}

async function platformFonts(page: Page, selector: string) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const result = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  await cdp.detach();
  return result.fonts;
}

test('self-hosted font contract in Chromium', async ({ page }) => {
  const requests: string[] = [];
  const fontResponses: string[] = [];
  page.on('request', request => requests.push(request.url()));
  page.on('response', response => {
    if (new URL(response.url()).pathname.endsWith('.woff2')) fontResponses.push(response.url());
  });
  await page.goto(WEB);
  await expect(page.getByRole('heading', { name: 'Prihlásenie' })).toBeVisible({ timeout: 30_000 });
  const loaded = await page.evaluate(async (text) => {
    const sans = await document.fonts.load('400 16px "Google Sans Variable"', text);
    const code = await document.fonts.load('400 16px "Google Sans Code Variable"', 'const font = 1;');
    await document.fonts.ready;
    return {
      sans: sans.length,
      code: code.length,
      sansCheck: document.fonts.check('400 16px "Google Sans Variable"', text),
      codeCheck: document.fonts.check('400 16px "Google Sans Code Variable"', 'const font = 1;'),
    };
  }, SLOVAK);
  expect(loaded.sans).toBeGreaterThan(0);
  expect(loaded.code).toBeGreaterThan(0);
  expect(loaded.sansCheck).toBe(true);
  expect(loaded.codeCheck).toBe(true);
  for (const selector of ['#authTitle', '.auth-card button[type="submit"]', '#authEmail']) {
    await expect(page.locator(selector)).toHaveCSS('font-family', /Google Sans Variable/);
  }
  await page.evaluate(({ slovak, symbols }) => {
    const probe = document.createElement('div');
    probe.id = 'font-glyph-probes';
    probe.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;background:#171717;color:#ededed;padding:12px;font-size:20px;line-height:1.5';
    const Slovak = document.createElement('div');
    Slovak.id = 'slovak-font-probe';
    Slovak.style.fontFamily = 'var(--font)';
    Slovak.textContent = slovak;
    const sansSymbols = document.createElement('div');
    sansSymbols.id = 'sans-symbol-probe';
    sansSymbols.style.fontFamily = 'var(--font)';
    sansSymbols.textContent = symbols;
    const code = document.createElement('pre');
    code.id = 'code-font-probe';
    code.style.fontFamily = 'var(--mono)';
    code.textContent = 'const slovak = "áäčď";\n\nconst symbols = "←→↗✓⌘";';
    const monoSymbols = document.createElement('div');
    monoSymbols.id = 'mono-symbol-probe';
    monoSymbols.style.fontFamily = 'var(--mono)';
    monoSymbols.textContent = symbols;
    probe.append(Slovak, sansSymbols, code, monoSymbols);
    document.body.append(probe);
  }, { slovak: SLOVAK, symbols: SYMBOLS });
  await expect(page.locator('#code-font-probe')).toHaveCSS('font-family', /Google Sans Code Variable/);
  await page.evaluate(() => document.fonts.ready);
  const slovakFonts = await platformFonts(page, '#slovak-font-probe');
  expect(slovakFonts.some(font => font.isCustomFont && font.familyName.includes('Google Sans') && font.glyphCount >= SLOVAK.length)).toBe(true);
  for (const selector of ['#sans-symbol-probe', '#mono-symbol-probe']) {
    const fonts = await platformFonts(page, selector);
    expect(fonts.reduce((sum, font) => sum + font.glyphCount, 0)).toBeGreaterThanOrEqual(SYMBOLS.length);
    expect(fonts.every(font => !font.isCustomFont)).toBe(true);
  }
  await signIn(page, 'font-contract');
  await createProject(page);
  await openCode(page);
  await expect(page.locator('.cp-source .cm-content')).toHaveCSS('font-family', /Google Sans Code Variable/);
  expect(requests.filter(url => /fonts\.(googleapis|gstatic)\.com/.test(url))).toEqual([]);
  expect(fontResponses.length).toBeGreaterThan(0);
  for (const url of fontResponses) expect(new URL(url).origin).toBe(new URL(WEB).origin);
  const preload = page.locator('link[rel="preload"][type="font/woff2"]');
  await expect(preload).toHaveCount(1);
  expect(await preload.getAttribute('href')).toContain('google-sans-latin');
});

for (const width of [390, 1280]) {
  test(`font visual capture ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await page.goto(WEB);
    await expect(page.getByRole('heading', { name: 'Prihlásenie' })).toBeVisible({ timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);
    await shot(page, '01-prihlasenie', width);
    await signIn(page, `font-visual-${phase}-${width}`);
    await page.evaluate(() => document.fonts.ready);
    await shot(page, '02-uvod', width);
    await createProject(page);
    await page.evaluate(() => document.fonts.ready);
    await shot(page, '03-pracovna-plocha', width);
    await openCode(page);
    await shot(page, '04-editor-kodu', width);
    await page.locator('#settingsBtn').click();
    await expect(page.locator('#settingsPop.open')).toBeVisible();
    await shot(page, '05-nastavenia', width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
