import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const styles = ['remeselny', 'uctovny', 'zdravie', 'editorial', 'technicky', 'komunitny'];
const TARGETS = 'button, a[href], input:not([type=checkbox]):not([type=radio]), select, textarea, summary, label:has(> input), [role=tab]';

for (const view of ['components', 'demo']) for (const style of styles) for (const theme of ['light', 'dark']) {
  test(`${view} ${style} ${theme}: accessibility, touch size and width`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(`/?view=${view}&style=${style}&theme=${theme}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(report.violations.map(item => `${item.id}: ${item.nodes.map(node => node.target.join(' ') + ' ' + (node.any[0]?.message ?? '')).join(' | ')}`)).toEqual([]);
    const small = await page.locator(TARGETS).evaluateAll(elements => elements.filter(element => {
      const box = element.getBoundingClientRect();
      const inText = element.tagName === 'A' && getComputedStyle(element).display === 'inline';
      return box.width > 1 && box.height > 1 && getComputedStyle(element).clipPath === 'none' && !inText && (box.height < 43.5 || box.width < 43.5);
    }).map(element => `${element.tagName} ${element.textContent?.slice(0, 30)} ${Math.round(element.getBoundingClientRect().width)}×${Math.round(element.getBoundingClientRect().height)}`));
    expect(small).toEqual([]);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `šírka ${width}`).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}
