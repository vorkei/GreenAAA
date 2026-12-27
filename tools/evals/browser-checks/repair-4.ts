import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { ambiguous, expect, open } from './helpers';
import { ResultMismatchError } from './controls';
import { becomes, press } from './flow';
import { verifyResult } from './result';

const PHONE = { width: 390, height: 844 };

/** Compares real rectangles and also what the user can see in the middle of the heading. */
async function headingState(page: Page): Promise<{ overlap: boolean; visible: boolean }> {
  const heading = page.getByRole('heading', { name: 'Objednávky', exact: true });
  const menu = page.getByRole('banner');
  if (await heading.count() !== 1) throw new ResultMismatchError('Nadpis Objednávky na stránke chýba.');
  if (await menu.count() !== 1) ambiguous('Horné menu sa nedá jednoznačne nájsť.');
  await page.evaluate(() => window.scrollTo(0, 0));
  const a = await heading.boundingBox();
  const b = await menu.boundingBox();
  if (!a || !b) return { overlap: false, visible: false };
  const overlap = a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
  const visible = await heading.evaluate(element => {
    const text = document.createRange();
    text.selectNodeContents(element);
    const box = text.getBoundingClientRect();
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return top !== null && element.contains(top);
  });
  return { overlap, visible };
}

const free = { overlap: false, visible: true };

const browserCase: BrowserCase = {
  caseId: 'repair-4', checks: [],
  sequence: [
    {
      name: 'Menu na telefóne nezakrýva nadpis.',
      run: async (page, baseURL) => {
        await page.setViewportSize(PHONE);
        await open(page, baseURL, /Objednávky/);
        await becomes('Horné menu pri 390 px zakrýva nadpis.', () => headingState(page), free);
        await verifyResult('Horné menu z telefónu zmizlo.', () => expect(page.getByRole('banner')).toBeInViewport());
      },
    },
    {
      name: 'Nadpis je viditeľný aj po zatvorení menu.',
      run: async page => {
        await press(page, /^(otvoriť )?menu/i);
        await verifyResult('Menu sa neotvorilo.', () => expect(page.getByRole('link', { name: 'Môj účet' })).toBeVisible());
        await press(page, /(zavrieť|zatvoriť).*|^menu/i);
        await verifyResult('Menu sa nezatvorilo.', () => expect(page.getByRole('link', { name: 'Môj účet' })).toBeHidden());
        await becomes('Po zatvorení menu nadpis nie je viditeľný.', () => headingState(page), free);
      },
    },
    {
      name: 'Na počítači sa otvorí pôvodný formulár.',
      run: async (page, baseURL) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await open(page, baseURL, /Objednávky/);
        await press(page, /^nová objednávka/i);
        await verifyResult('Formulár novej objednávky sa neotvoril.', () => expect(page.getByLabel('Zákazník')).toBeVisible());
        await becomes('Na počítači nadpis nie je viditeľný.', () => headingState(page), free);
      },
    },
  ],
};

export default browserCase;
