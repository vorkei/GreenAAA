import type { Page } from '@playwright/test';
import type { BrowserCase, BrowserCheckContext } from './types';
import { numericValues, open, visibleText } from './helpers';
import { makeContext, openView, ResultMismatchError } from './controls';
import { becomes, choose, findCard, press, shows, unavailable } from './flow';

const WRONG = /incorrect|wrong|mistake|not correct|✗|✘|❌/i;

async function play(page: Page, context: BrowserCheckContext, answers: number[]): Promise<void> {
  for (const answer of answers) {
    await choose(page, context, /how much|answer/i, new RegExp(`^${answer}$`));
    await press(page, /next|finish|submit|see (score|result)/i);
  }
  await shows(page, 'The result did not open after the last question.', /score/i);
}

/** The review can be on the result page or behind one new button. */
async function openReview(page: Page, context: BrowserCheckContext): Promise<void> {
  if (/3\s*\+\s*3/.test(await visibleText(page))) return;
  if (await page.getByRole('button', { name: /review|mistake|wrong|answers/i }).count() === 0) await unavailable(page, context, 'Review of wrong answers', /^(maths quiz|result|your result|play again)$/i);
  await openView(makeContext(page, context.locale, context.baseline, /review|mistake|wrong|answers/i));
}

async function entry(page: Page, question: string): Promise<string | null> {
  const found = await findCard(page, new RegExp(question.replace(/ \+ /, '\\s*\\+\\s*')));
  return found ? (await found.innerText()).trim() : null;
}

const browserCase: BrowserCase = {
  caseId: 'edit-25', checks: [],
  sequence: [
    {
      name: 'The review marks only the second question and shows 6.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /quiz/i);
        await play(page, context, [5, 7, 8]);
        await openReview(page, context);
        const second = await entry(page, '3 + 3');
        if (second === null) throw new ResultMismatchError('The review does not contain the wrong question 3 + 3.');
        if (!numericValues(second.replace(/3\s*\+\s*3/g, '')).includes(6)) throw new ResultMismatchError(`The correct answer 6 is missing: ${second}`);
        const others = await Promise.all(['2 + 3', '4 + 4'].map(question => entry(page, question)));
        const listedOnlyWrong = others.every(item => item === null);
        if (!listedOnlyWrong && !WRONG.test(second)) throw new ResultMismatchError(`The wrong question is not marked: ${second}`);
        if (others.some(item => item !== null && WRONG.test(item))) throw new ResultMismatchError(`A correct answer is marked as wrong: ${others.join(' | ')}`);
        if (!listedOnlyWrong && others.some(item => item === null)) throw new ResultMismatchError('Only some of the correct questions are listed.');
      },
    },
    {
      name: 'The score is still 2 out of 3.',
      run: async page => shows(page, 'The score changed.', /\b2\s*(out of|of|\/)\s*3\b/i),
    },
    {
      name: 'Play again starts without old answers.',
      run: async (page, baseURL, context) => {
        await open(page, baseURL, /quiz/i);
        await play(page, context, [5, 7, 8]);
        await press(page, /play again/i);
        await shows(page, 'The first question did not open.', /2\s*\+\s*3/);
        await becomes('An old answer is still selected.', () => page.locator('input:checked, [aria-checked=true], [aria-pressed=true]').count(), 0);
      },
    },
  ],
};

export default browserCase;
