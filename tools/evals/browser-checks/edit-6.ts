import type { BrowserCase } from './types';
import { expect, openWithClock } from './helpers';

const browserCase: BrowserCase = {
  caseId: 'edit-6',
  checks: [
    {
      name: 'Spusti blok, po 5 minútach ho pozastav.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL);
        await page.getByTestId('pomodoro-start').click();
        await page.clock.fastForward(5 * 60_000);
        await page.getByTestId('pomodoro-pause').click();
        await page.clock.fastForward(2 * 60_000);
        await expect(page.getByTestId('pomodoro-remaining')).toHaveText('Zostáva 20 minút');
        await expect(page.getByTestId('pomodoro-completed')).toHaveText('Dokončené bloky: 0');
      },
    },
    {
      name: 'Po 10 minútach pauzy pokračuj.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL);
        await page.getByTestId('pomodoro-start').click();
        await page.clock.fastForward(5 * 60_000);
        await page.getByTestId('pomodoro-pause').click();
        await page.clock.fastForward(10 * 60_000);
        await page.getByTestId('pomodoro-resume').click();
        await expect(page.getByTestId('pomodoro-remaining')).toHaveText('Zostáva 20 minút');
        await expect(page.getByTestId('pomodoro-completed')).toHaveText('Dokončené bloky: 0');
      },
    },
    {
      name: 'Nechaj aktívny blok dobehnúť.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL);
        await expect(page.getByTestId('pomodoro-completed')).toHaveText('Dokončené bloky: 0');
        await page.getByTestId('pomodoro-start').click();
        await page.clock.fastForward(26 * 60_000);
        await expect(page.getByTestId('pomodoro-completed')).toHaveText('Dokončené bloky: 1');
        await expect(page.getByTestId('history-entry')).toHaveCount(1);
      },
    },
  ],
};

export default browserCase;
