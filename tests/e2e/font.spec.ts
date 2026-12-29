import { expect, test, type Page } from '@playwright/test';

/* Písmo appky: Google Sans a Google Sans Code sa musia naozaj načítať z vlastnej domény.
   Predtým CSS uvádzalo „Geist“, ktorý v repe nebol, takže každý videl písmo svojho počítača. */
const WEB = 'http://localhost:3023';
const SANS = 'Google Sans Variable', MONO = 'Google Sans Code Variable';
const SLOVAK = 'áäčďéíĺľňóôŕšťúýžÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽ';

async function openHome(page: Page) {
  const external: string[] = [], fonts: string[] = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (request.resourceType() === 'font') fonts.push(url.href);
    if (/(^|\.)(googleapis|gstatic)\.com$/.test(url.hostname)) external.push(url.href);
  });
  await page.goto(WEB + '/api/__test/session/font');
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  return { external, fonts };
}

/** Písma, ktorými prehliadač text naozaj vykreslil (nie iba to, čo uvádza CSS). */
async function rendered(page: Page, selector: string) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  await cdp.detach();
  return fonts.map(font => ({ custom: font.isCustomFont, name: font.familyName }));
}

/** Viditeľné prvky s textom a polia, ktoré nepoužívajú ani jedno z dvoch písem. */
const wrongFonts = (page: Page) => page.evaluate(([sans, mono]) => [...document.querySelectorAll('body *')]
  .filter(el => /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()))
  .filter(el => !/^(SCRIPT|STYLE)$/.test(el.tagName) && el.getBoundingClientRect().width > 0)
  .map(el => ({ el: `${el.tagName}.${el.getAttribute('class') ?? ''}#${el.id}`, font: getComputedStyle(el).fontFamily }))
  .filter(({ font }) => !font.startsWith(`"${sans}"`) && !font.startsWith(`"${mono}"`)), [SANS, MONO]);

for (const width of [390, 1280]) test(`Google Sans sa použije v celej appke, ${width} px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  const { external, fonts } = await openHome(page);

  // Nadpis, polia aj tlačidlá: žiadny prvok s textom nesmie mať iné písmo než tieto dve.
  expect(await wrongFonts(page)).toEqual([]);

  expect(await page.evaluate(name => [...document.fonts].filter(f => f.family.includes(name) && f.status === 'loaded').length, SANS)).toBe(2);
  expect(external).toEqual([]);
  expect(fonts.length).toBeGreaterThan(0);
  for (const url of fonts) expect(new URL(url).origin).toBe(WEB);
});

test('slovenské znaky sa kreslia z Google Sans a Google Sans Code, nie z náhradného písma', async ({ page }) => {
  await openHome(page);
  await page.evaluate(async text => {
    for (const [id, tag] of [['skuska-text', 'p'], ['skuska-kod', 'code']] as const) {
      const el = document.createElement(tag);
      el.id = id; el.textContent = text;
      document.querySelector('#root')!.append(el);
      el.getBoundingClientRect();
    }
    await document.fonts.ready;
  }, SLOVAK);
  expect(await rendered(page, '#skuska-text')).toEqual([{ custom: true, name: expect.stringMatching(/^Google Sans(?! Code)/) }]);
  expect(await rendered(page, '#skuska-kod')).toEqual([{ custom: true, name: expect.stringMatching(/^Google Sans Code/) }]);
});

test('hrúbky sú iba v rozsahu písma, aby prehliadač nekreslil falošné tučné', async ({ page }) => {
  await openHome(page);
  const heavy = await page.evaluate(() => [...document.styleSheets].flatMap(sheet => {
    const walk = (rules: CSSRuleList): string[] => [...rules].flatMap(rule =>
      rule instanceof CSSFontFaceRule ? []
        : rule instanceof CSSStyleRule ? (Number(rule.style.fontWeight) > 700 ? [rule.selectorText] : [])
        : 'cssRules' in rule ? walk(rule.cssRules as CSSRuleList) : []);
    return walk(sheet.cssRules);
  }));
  expect(heavy).toEqual([]);
});

test('medzery medzi slovami sú rozšírené v texte aj v poliach, v kóde nie', async ({ page }) => {
  await openHome(page);
  const spacing = (selector: string) => page.locator(selector).first().evaluate(el => parseFloat(getComputedStyle(el).wordSpacing));
  expect(await spacing('body')).toBeGreaterThan(.5);
  expect(await spacing('#homeInput')).toBeGreaterThan(.5);
  expect(await spacing('#homeSend')).toBeGreaterThan(.5);
  expect(await spacing('.font-mono')).toBe(0);
});

test('v editore súborov má každý znak rovnakú šírku a písmo Google Sans Code', async ({ page }) => {
  await page.goto('http://localhost:5174/');
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => {
    const store = (window as unknown as { __forgeStore: typeof import('../../src/stores/useAppStore').useStore }).__forgeStore;
    store.getState().newProject();
    store.getState().stageTemplate({ title: 'Kód', files: [{ path: 'src/App.tsx', content: 'const a = 1;', action: 'create' }], followups: [] } as never);
    store.getState().approveStagedRun();
    store.getState().goEditor();
  });
  await page.click('[data-edtab="files"]');
  await page.locator('.ed-fileitem').first().click();
  const code = page.locator('#edCodeTa');
  await expect(code).toHaveCSS('font-family', new RegExp(`^"${MONO}"`));
  await expect(code).toHaveCSS('word-spacing', '0px');
  const widths = await code.evaluate(async el => {
    await document.fonts.ready;
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.font = getComputedStyle(el).font;
    return ['iiii', 'MMMM', '    ', 'ľščť'].map(text => Math.round(ctx.measureText(text).width * 10) / 10);
  });
  expect(new Set(widths).size).toBe(1);
});

test('prihlásenie: aj polia majú Google Sans', async ({ page }) => {
  await page.goto(WEB + '/');
  await expect(page.locator('.auth-card input[type=password]')).toBeVisible({ timeout: 30_000 });
  expect(await wrongFonts(page)).toEqual([]);
});
