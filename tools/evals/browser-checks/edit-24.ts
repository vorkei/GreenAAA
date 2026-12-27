import type { Page } from '@playwright/test';
import type { BrowserCase } from './types';
import { numericValues, openWithClock, visibleText } from './helpers';
import { becomes, choose, fillField, press } from './flow';

async function line(page: Page, label: RegExp): Promise<string> {
  return (await visibleText(page)).split('\n').find(item => label.test(item)) ?? '';
}
const completed = async (page: Page) => numericValues(await line(page, /rounds? completed|completed rounds?/i))[0];
const phase = async (page: Page) => (await line(page, /^phase/i)).replace(/^phase:?\s*/i, '');

/** The header is read on its own, because an open list of options also contains the text "2". */
async function headerRounds(page: Page): Promise<number | undefined> {
  const header = page.locator('header').first();
  const lines = (await header.innerText()).split('\n').filter(item => /round/i.test(item));
  return numericValues(lines[0] ?? '')[0];
}

const browserCase: BrowserCase = {
  caseId: 'edit-24', checks: [],
  sequence: [
    {
      name: 'Two rounds can be set before the start.',
      run: async (page, baseURL, context) => {
        await openWithClock(page, baseURL, undefined, /Interval workout/);
        await becomes('The workout does not start with 3 rounds.', () => headerRounds(page), 3);
        if (await page.getByRole('combobox', { name: /round/i }).count() === 1) await choose(page, context, /round/i, /^2( rounds?)?$/i);
        else await fillField(page, context, /round/i, 2);
        await becomes('The header does not show 2 rounds.', () => headerRounds(page), 2);
      },
    },
    {
      name: 'Exactly two rounds run.',
      run: async page => {
        await press(page, /^start/i);
        await page.clock.fastForward(79_000);
        await becomes('The workout did not reach its last second.', () => completed(page), 1);
        await page.clock.fastForward(1_500);
        await becomes('Two rounds were not completed after 80 seconds.', () => completed(page), 2);
        await page.clock.fastForward(60_000);
        await becomes('More than two rounds were counted.', () => completed(page), 2);
      },
    },
    {
      name: 'Exercise and rest keep their durations after a reset.',
      run: async (page, baseURL) => {
        await openWithClock(page, baseURL, undefined, /Interval workout/);
        await press(page, /^start/i);
        await page.clock.fastForward(5_000);
        await press(page, /^reset/i);
        await press(page, /^start/i);
        await page.clock.fastForward(28_500);
        await becomes('Exercise ended before 30 seconds.', () => phase(page), 'Exercise');
        await page.clock.fastForward(3_000);
        await becomes('Rest did not follow after 30 seconds.', () => phase(page), 'Rest');
        await page.clock.fastForward(7_000);
        await becomes('Rest ended before 10 seconds.', () => phase(page), 'Rest');
        await page.clock.fastForward(3_000);
        await becomes('The second round did not start after 40 seconds.', () => phase(page), 'Exercise');
      },
    },
  ],
};

export default browserCase;
