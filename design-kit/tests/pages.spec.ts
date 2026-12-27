import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const styles = ['remeselny', 'uctovny', 'zdravie', 'editorial', 'technicky', 'komunitny'];

async function overlap(page: Page): Promise<boolean> {
  const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  const header = (await page.getByRole('banner').boundingBox())!;
  return heading.x < header.x + header.width && header.x < heading.x + heading.width && heading.y < header.y + header.height && header.y < heading.y + heading.height;
}

for (const style of styles) {
  test(`${style}: the header never covers the heading and the phone menu works`, async ({ page }) => {
    await page.goto(`/?style=${style}`);
    for (const width of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await overlap(page), `šírka ${width}`).toBe(false);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const menu = page.getByRole('button', { name: 'Menu' });
    await menu.click();
    const drawer = page.getByRole('dialog', { name: 'Menu' });
    await expect(drawer.locator('a[aria-current=page]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(menu).toBeFocused();
    await page.setViewportSize({ width: 1280, height: 844 });
    await expect(page.getByRole('banner').locator('a[aria-current=page]')).toBeVisible();
    await expect(menu).toBeHidden();
  });

  test(`${style}: open dialogs are accessible too`, async ({ page }) => {
    await page.goto(`/?view=components&style=${style}&theme=dark`);
    await page.getByRole('button', { name: 'Otvoriť filter' }).click();
    await expect(page.getByRole('dialog', { name: 'Filter' })).toBeVisible();
    expect((await new AxeBuilder({ page }).include('dialog[open]').analyze()).violations.map(item => item.id)).toEqual([]);
  });
}

test('the skip link is the first stop and leads to the content', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari does not focus links with Tab unless the user turns it on.');
  await page.goto('/?style=uctovny');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Preskočiť na obsah' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('focus is visible on every stop', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari does not focus links with Tab unless the user turns it on.');
  await page.goto('/?style=technicky&theme=dark');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press('Tab');
    const outline = await page.evaluate(() => { const style = getComputedStyle(document.activeElement!); return `${style.outlineStyle} ${style.outlineWidth}`; });
    expect(outline).toBe('solid 3px');
  }
});

test('reduced motion stops every animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?view=components');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('the booking page works from start to end', async ({ page }) => {
  await page.goto('/?style=zdravie');
  await page.getByLabel('13.30').check();
  await page.getByRole('button', { name: 'Pokračovať' }).click();
  await expect(page.getByRole('dialog')).toContainText('štvrtok 14. januára 2027 o 13.30');
  await page.getByRole('button', { name: 'Potvrdiť' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Termín je rezervovaný' })).toBeVisible();
});

test('a wide table shows that it continues', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?style=technicky');
  const region = page.getByRole('region', { name: 'Služby a odozva' });
  await region.evaluate(element => { element.scrollLeft = element.scrollWidth; });
  await expect(region.getByRole('columnheader', { name: /Odozva/ })).toBeInViewport({ ratio: 0.9 });
});
