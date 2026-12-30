import { expect, test, type Page } from '@playwright/test';

const APP = 'http://localhost:5174';

/** Výber modelu je na mobile inde, preto sa volí na širokej obrazovke a až potom sa okno zúži. */
async function startAi(page: Page, width: number) {
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto(APP + '/');
  await page.click('#modelChip');
  await page.getByRole('button', { name: /^AI test/ }).click();
  await page.setViewportSize({ width, height: 844 });
  await page.fill('#homeInput', 'Create a modern CRM dashboard with customers, tasks and a sidebar.');
}

for (const width of [390, 1280]) test(`priebeh AI ukazuje skutočné kroky servera, ${width} px`, async ({ page }, info) => {
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = async (...args) => {
      const response = await original(...args);
      if (response.url.endsWith('/api/agent/generate')) (window as unknown as { __sse: Promise<string> }).__sse = response.clone().text();
      return response;
    };
  });
  await startAi(page, width);
  await page.click('#homeSend');
  await expect(page.locator('.review-panel')).toBeVisible({ timeout: 30_000 });
  const activity = page.locator('.activity');
  const head = activity.locator('.activity-head');
  await expect(head).toHaveAttribute('aria-expanded', 'false');
  await expect(head).toContainText(/\d+ krok/);
  await head.click();
  await expect(activity.locator('li').first()).toContainText('Zadanie: nová appka');
  await expect(activity.locator('li').last()).toContainText('Kód overený');
  await expect(activity.locator('[data-state=running]')).toHaveCount(0);
  // Súbory v chate sa musia zhodovať s tým, čo naozaj poslal server.
  const sse = await page.evaluate(() => (window as unknown as { __sse: Promise<string> }).__sse);
  const paths = sse.split('\n').filter(line => line.startsWith('data:')).map(line => JSON.parse(line.slice(5)) as { type: string; path?: string }).filter(event => event.type === 'file_done').map(event => event.path!);
  expect(paths.length).toBeGreaterThan(0);
  for (const path of paths) await expect(activity.locator('li').filter({ hasText: path })).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect((await head.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: info.outputPath(`hotovo-${width}.png`) });
});

for (const width of [390, 1280]) test(`počas behu sa neukazujú vymyslené údaje, ${width} px`, async ({ page }, info) => {
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  // Beh sa zastaví po prvom súbore: pravé udalosti servera, zvyšok príde až po uvoľnení.
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = async (...args) => {
      const response = await original(...args);
      if (!String(args[0] instanceof Request ? args[0].url : args[0]).endsWith('/api/agent/generate') || !response.body) return response;
      const text = await response.text();
      const at = text.indexOf('data:', text.indexOf('"type":"file_done"'));
      const encoder = new TextEncoder();
      const body = new ReadableStream({ async start(controller) {
        controller.enqueue(encoder.encode(text.slice(0, at)));
        await (window as unknown as { __hold: () => Promise<void> }).__hold();
        controller.enqueue(encoder.encode(text.slice(at)));
        controller.close();
      } });
      return new Response(body, { status: response.status, headers: response.headers });
    };
  });
  await page.exposeFunction('__hold', () => held);
  try {
    await startAi(page, width);
    await page.click('#homeSend');
    const activity = page.locator('.activity[data-live=true]');
    await expect(activity.locator('.activity-head')).toHaveAttribute('aria-expanded', 'true', { timeout: 30_000 });
    await expect(activity.locator('li').filter({ hasText: 'Napísané' }).first()).toBeVisible();
    await expect(page.locator('#workspaceView')).not.toContainText(/tok\/s|AST Map|Synthesizing|Code Synthesis/);
    await expect(page.locator('#cancelBtn')).toBeVisible();
    await page.screenshot({ path: info.outputPath(`beh-${width}.png`) });
    release();
    await expect(page.locator('.review-panel')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.activity')).toHaveAttribute('data-live', 'false');
  } finally { release(); }
});
