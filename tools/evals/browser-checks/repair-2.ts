import type { BrowserCase } from './types';
import { expect, openWithClock, reload } from './helpers';

async function finishAfterSleep(page: import('@playwright/test').Page, baseURL: string) {
  await openWithClock(page, baseURL);
  await page.getByTestId('timer-start').click();
  await page.clock.fastForward(120_000);
}

const browserCase: BrowserCase = {
  caseId: 'repair-2',
  checks: [
    {
      name: 'Spusti 60-sekundový blok a nechaj zariadenie spať 120 sekúnd.',
      run: async (page, baseURL) => {
        await finishAfterSleep(page, baseURL);
        await expect(page.getByTestId('timer-remaining')).toHaveText('Zostáva 0 sekúnd');
        await expect(page.getByTestId('timer-completed')).toHaveText('Dokončené bloky: 1');
      },
    },
    {
      name: 'Obnov stránku po dokončení.',
      run: async (page, baseURL) => {
        await finishAfterSleep(page, baseURL);
        await reload(page);
        await expect(page.getByTestId('timer-completed')).toHaveText('Dokončené bloky: 1');
      },
    },
    {
      name: 'Spusti nový blok a po 10 sekundách ho pozastav.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL);
        await page.getByTestId('timer-start').click();
        await page.clock.runFor(10_000);
        await page.getByTestId('timer-pause').click();
        await expect(page.getByTestId('timer-remaining')).toHaveText('Zostáva 50 sekúnd');
      },
    },
  ],
};

export default browserCase;
