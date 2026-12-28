import { expect, test } from '@playwright/test';

/* Úvodná obrazovka prihláseného používateľa: texty musia ostať vnútri svojich tlačidiel a kariet. */
const WEB = 'http://localhost:3023';

for (const width of [360, 390, 760, 761, 767, 768, 1024, 1280, 1440, 1920]) test(`úvodné tlačidlá ${width} px`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(WEB + '/api/__test/session/home-buttons');
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
  // Linux a Windows majú širšie písmo než macOS.
  const problems = () => page.evaluate(() => {
    const out: string[] = [];
    const inside = (outer: Element, inner: DOMRect, name: string) => {
      const box = outer.getBoundingClientRect();
      if (inner.left < box.left - .5 || inner.right > box.right + .5 || inner.top < box.top - .5 || inner.bottom > box.bottom + .5) out.push(name);
    };
    const seen = (node: Element) => { const b = node.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const text = (node: Element) => { const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect(); };
    const send = document.querySelector('#homeSend')!, badge = document.querySelector('.hp-speedometer-badge')!;
    for (const child of send.children) if (seen(child)) inside(send, child.getBoundingClientRect(), 'Vytvoriť: ' + child.tagName);
    const a = send.getBoundingClientRect(), b = badge.getBoundingClientRect();
    if (Math.abs(a.top + a.height / 2 - b.top - b.height / 2) > 2) out.push('kredity a Vytvoriť nie sú v jednom riadku');
    if (b.right > a.left - 4) out.push('kredity sa dotýkajú tlačidla Vytvoriť');
    for (const conn of document.querySelectorAll('.conn')) for (const label of conn.querySelectorAll('.conn-name, .conn-status')) inside(conn, text(label), 'konektor: ' + label.textContent);
    for (const panel of document.querySelectorAll('.modules .panel')) for (const conn of panel.querySelectorAll('.conn')) inside(panel, conn.getBoundingClientRect(), 'karta');
    if (innerWidth >= 768) for (const icon of document.querySelectorAll('.workspace-sidebar button, .workspace-sidebar .avatar-chip')) if (seen(icon) && icon.getBoundingClientRect().left < 6) out.push('bočná ikona na okraji');
    const templates = document.querySelector('.projects-empty .panel-link')!.getBoundingClientRect(), empty = document.querySelector('.projects-empty')!.getBoundingClientRect();
    if (Math.abs(templates.left + templates.width / 2 - empty.left - empty.width / 2) > 2) out.push('Preskúmať šablóny mimo stredu');
    if (document.documentElement.scrollWidth > innerWidth) out.push('stránka preteká');
    return out;
  });
  expect(await problems()).toEqual([]);
  await page.screenshot({ path: info.outputPath(`prazdne-${width}.png`) });
  await page.fill('#homeInput', 'Web pre kaderníctvo');
  await expect(page.locator('#homeSend')).toBeEnabled();
  expect((await page.locator('#homeSend').boundingBox())!.height).toBeGreaterThanOrEqual(width <= 760 ? 44 : 40);
  await page.screenshot({ path: info.outputPath(`vyplnene-${width}.png`) });
  await page.addStyleTag({ content: '.landing-canvas *, .lumen-main *{letter-spacing:.6px!important}' });
  expect(await problems()).toEqual([]);
});
