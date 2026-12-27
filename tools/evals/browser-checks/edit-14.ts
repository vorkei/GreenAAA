import type { BrowserCase } from './types';
import { expect, openWithClock, reload } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-14',
  checks: [
    {
      name: 'Vypni zvuk a spusť desetiminutovou přestávku.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL);
        await page.getByTestId('sound-toggle').click();
        await page.getByTestId('break-start').click();
        await expect(page.getByTestId('sound-toggle')).toContainText(/vypnutý/i);
        await expect(page.getByTestId('break-state')).toHaveText('Probíhá');
      },
    },
    {
      name: 'Posuň čas o 11 minut.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL);
        await page.getByTestId('sound-toggle').click();
        await page.getByTestId('break-start').click();
        await page.clock.fastForward(11 * 60_000);
        await expect(page.getByTestId('break-notification')).toHaveCount(1);
        await expect(page.getByTestId('break-notification')).toHaveText('Přestávka skončila.');
        await expect(page.getByTestId('sound-toggle')).toContainText(/vypnutý/i);
      },
    },
    {
      name: 'Obnov stránku po dokončení.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL);
        await page.getByTestId('break-start').click();
        await page.clock.fastForward(11 * 60_000);
        await expect(page.getByTestId('break-notification')).toHaveCount(1);
        await expect(page.getByTestId('break-notification')).toHaveText('Přestávka skončila.');
        await expect(page.getByTestId('break-state')).toHaveText('Dokončená');
        await expect(page.getByTestId('break-remaining')).toHaveText('Zbývá 0 minut');
        await reload(page);
        await expect(page.getByTestId('break-notification')).toHaveCount(1);
        await expect(page.getByTestId('break-notification')).toHaveText('Přestávka skončila.');
        await expect(page.getByTestId('break-state')).toHaveText('Dokončená');
        await expect(page.getByTestId('break-remaining')).toHaveText('Zbývá 0 minut');
      },
    },
  ],
};

export default browserCase;
