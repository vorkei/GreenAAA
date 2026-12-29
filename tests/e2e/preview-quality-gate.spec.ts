import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { RUNTIME_APP_FILES } from '../fixtures/runtimeApp';

const WEB = 'http://localhost:5174';
const ARTIFACTS = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/verification/preview-quality');

declare global {
  interface Window {
    __forgeStore: typeof import('../../src/stores/useAppStore').useStore;
    __qualitySandboxCalls: number;
  }
}

function fixture(css: string, app = '') {
  return {
    title: 'Quality fixture',
    followups: [],
    files: [
      {
        path: 'index.html',
        action: 'create',
        content: '<!doctype html><html lang="sk"><head><meta charset="utf-8"><link rel="stylesheet" href="styles.css"></head><body><header><b>FORMA</b> <button>Menu</button></header><main><h1>Objednávky</h1><button>Nová objednávka</button></main><script src="app.js"></script></body></html>',
      },
      {
        path: 'styles.css',
        action: 'create',
        content: `*{box-sizing:border-box}body{margin:0;font:15px Arial,sans-serif}h1{margin:0;font-size:27px;line-height:34px}button{padding:12px}header{height:60px;background:#123;color:#fff}@media(max-width:480px){header{height:100px}}${css}`,
      },
      { path: 'app.js', action: 'create', content: app },
    ],
  };
}

const covered = fixture('header{position:fixed;inset:0 0 auto}main{padding-top:64px}');
const coveredAll = fixture('header{position:fixed;inset:0 0 auto;height:60px}main{padding-top:50px}');
const runtime = fixture('header{position:sticky;top:0}', 'setTimeout(()=>{throw new Error("boom")},30)');
const functional = fixture('header{position:sticky;top:0}');
const reactCovered = { ...coveredAll, files: [...coveredAll.files, { path: 'src/main.tsx', action: 'create', content: 'export default function App() { return <main />; }' }] };

function fixtureHtml(blueprint: ReturnType<typeof fixture>) {
  const [index, css, app] = blueprint.files;
  return index.content
    .replace('<link rel="stylesheet" href="styles.css">', `<style>${css.content}</style>`)
    .replace('<script src="app.js"></script>', `<script>${app.content}</script>`);
}

async function stage(page: Page, blueprint: unknown) {
  await page.evaluate((template) => {
    const store = window.__forgeStore;
    store.getState().newProject();
    store.getState().stageTemplate(template as never);
    window.__qualitySandboxCalls = 0;
    store.setState({ runSandbox: async () => { window.__qualitySandboxCalls += 1; } });
  }, blueprint);
  await expect(page.locator('.review-panel')).toBeVisible();
}

let aiCalls: string[] = [];

test.beforeAll(() => mkdirSync(ARTIFACTS, { recursive: true }));

test.beforeEach(async ({ page }) => {
  aiCalls = [];
  page.on('request', request => {
    if (request.method() === 'POST' && /\/api\/(agent|ai|generate|jobs)|sandbox\/autofix/.test(request.url())) aiCalls.push(request.url());
  });
  await page.goto(WEB);
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
});

test.afterEach(() => expect(aiCalls).toEqual([]));

test('prekrytý kandidát sa pred schválením zastaví bez snapshotu a bez sandbox spustenia', async ({ page }) => {
  await stage(page, covered);
  await page.getByRole('button', { name: 'Použiť zmeny' }).click();

  await expect(page.locator('#previewQualityIssues')).toContainText('hlavička zakrýva „Objednávky“');
  expect(await page.evaluate(() => window.__forgeStore.getState().snapshots)).toHaveLength(0);
  expect(await page.evaluate(() => window.__forgeStore.getState().pendingReview)).not.toBeNull();
  expect(await page.evaluate(() => window.__qualitySandboxCalls)).toBe(0);
});

test('runtime chyba kandidáta sa pred schválením zastaví', async ({ page }) => {
  await stage(page, runtime);
  await page.getByRole('button', { name: 'Použiť zmeny' }).click();

  await expect(page.locator('#previewQualityIssues')).toContainText('JavaScript chybu');
  expect(await page.evaluate(() => window.__forgeStore.getState().snapshots)).toHaveLength(0);
  expect(await page.evaluate(() => window.__forgeStore.getState().pendingReview)).not.toBeNull();
  expect(await page.evaluate(() => window.__qualitySandboxCalls)).toBe(0);
});

test('funkčný kandidát prejde rovnakou bránou', async ({ page }) => {
  await stage(page, functional);
  await page.getByRole('button', { name: 'Použiť zmeny' }).click();

  await expect(page.locator('.review-panel')).toHaveCount(0);
  expect(await page.evaluate(() => window.__forgeStore.getState().snapshots)).toHaveLength(1);
  expect(await page.evaluate(() => window.__qualitySandboxCalls)).toBe(1);
  await expect(page.locator('#previewQualityIssues')).toHaveCount(0);
});

test('React kandidát použije build a chybný vykreslený výstup zastaví', async ({ page }) => {
  let builds = 0;
  await page.route('**/api/sandbox/build', async route => {
    builds += 1;
    await route.fulfill({ json: { ok: true, html: fixtureHtml(coveredAll), errors: [] } });
  });
  await stage(page, reactCovered);
  await page.getByRole('button', { name: 'Použiť zmeny' }).click();

  await expect(page.locator('#previewQualityIssues')).toContainText('hlavička zakrýva „Objednávky“');
  expect(builds).toBe(1);
  expect(await page.evaluate(() => window.__forgeStore.getState().snapshots)).toHaveLength(0);
  expect(await page.evaluate(() => window.__qualitySandboxCalls)).toBe(0);
});

test('všetky Instant Draft varianty prejdú rovnakou kontrolou bez overflow', async ({ page }) => {
  const results = await page.evaluate(async () => {
    const templatesPath = '/src/lib/templates/index.ts';
    const checkPath = '/src/features/workspace/previewCheck.ts';
    const templates = await import(/* @vite-ignore */ templatesPath);
    const { checkPreview } = await import(/* @vite-ignore */ checkPath);
    const output: Record<string, unknown> = {};
    for (const [name, build] of [['saas', templates.buildSaas], ['kanban', templates.buildKanban], ['settings', templates.buildSettings], ['dashboard', templates.buildDashboard]] as const) {
      output[name] = await checkPreview(build('Quality fixture'), { settleMs: 300 });
    }
    return output;
  });
  expect(results).toEqual({
    saas: { status: 'ok', issues: [] },
    kanban: { status: 'ok', issues: [] },
    settings: { status: 'ok', issues: [] },
    dashboard: { status: 'ok', issues: [] },
  });
});

test('odmeria réžiu piatich kontrol funkčného kandidáta', async ({ page }) => {
  const files = functional.files.map(file => ({ name: file.path, content: file.content, modified: false }));
  const measured = await page.evaluate(async (input) => {
    const qualityPath = '/src/features/workspace/previewQuality.ts';
    const checkPath = '/src/features/workspace/previewCheck.ts';
    const quality = await import(/* @vite-ignore */ qualityPath);
    const check = await import(/* @vite-ignore */ checkPath);
    const runs = [];
    for (let index = 0; index < 5; index += 1) {
      const started = performance.now();
      const outcome = await quality.checkGeneratedFiles(input, 'overhead-fixture');
      runs.push({ durationMs: Math.round((performance.now() - started) * 1000) / 1000, status: outcome.status, issues: outcome.issues.length });
    }
    return { widths: check.PREVIEW_CHECK_WIDTHS, runs };
  }, files);
  const durations = measured.runs.map(run => run.durationMs).sort((a, b) => a - b);
  const summary = {
    minMs: durations[0],
    medianMs: durations[Math.floor(durations.length / 2)],
    maxMs: durations[durations.length - 1],
  };
  expect(measured.runs.every(run => run.status === 'ok' && run.issues === 0)).toBe(true);
  expect(summary.maxMs).toBeLessThan(20_000);
  writeFileSync(resolve(ARTIFACTS, 'overhead.json'), JSON.stringify({ ...measured, summary }, null, 2) + '\n');
  console.log('PREVIEW_QUALITY_OVERHEAD ' + JSON.stringify(summary));
});

test('odmeria skutočný React build a kontrolu pri 390 a 1280 px', async ({ page }) => {
  await page.goto('http://localhost:3023/api/__test/session/preview-quality-overhead');
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
  const files = RUNTIME_APP_FILES.map(file => ({ name: file.path, content: file.content, modified: false }));
  const measured = await page.evaluate(async (input) => {
    const path = '/src/features/workspace/previewQuality.ts';
    const quality = await import(/* @vite-ignore */ path);
    const started = performance.now();
    const outcome = await quality.checkGeneratedFiles(input, 'overhead-react', { widths: [390, 1280], settleMs: 300 });
    return { durationMs: Math.round((performance.now() - started) * 1000) / 1000, status: outcome.status, issues: outcome.issues };
  }, files);
  expect(measured.status).toBe('ok');
  expect(measured.issues).toEqual([]);
  writeFileSync(resolve(ARTIFACTS, 'overhead-react.json'), JSON.stringify({ widths: [390, 1280], ...measured }, null, 2) + '\n');
  console.log('PREVIEW_QUALITY_REACT_OVERHEAD ' + JSON.stringify(measured));
});

for (const width of [390, 1280]) {
  test(`screenshots chybného a funkčného fixture pri ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    for (const [name, blueprint] of [['chybny', coveredAll], ['funkcny', functional]] as const) {
      await stage(page, blueprint);
      const html = fixtureHtml(blueprint);
      await page.evaluate((documentHtml) => {
        const store = window.__forgeStore;
        store.setState({
          pendingReview: null,
          sandboxHtml: documentHtml,
          sandboxBuilding: false,
          sandboxErrors: [],
          runtimeCrash: null,
        });
        store.getState().setMview('canvas');
        store.getState().setTab('preview');
      }, html);
      const frame = page.locator('#previewFrame');
      await expect(frame).toBeVisible();
      await expect(page.frameLocator('#previewFrame').locator('h1')).toBeVisible();
      await frame.screenshot({ path: resolve(ARTIFACTS, `${name}-${width}.png`) });
    }
  });
}
