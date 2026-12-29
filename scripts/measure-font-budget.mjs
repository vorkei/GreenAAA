import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const outputIndex = process.argv.indexOf('--output');
const output = outputIndex >= 0 ? process.argv[outputIndex + 1] : undefined;
const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } });
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.route('**/api/auth/me', route => route.fulfill({
    status: 401,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'unauthenticated' }),
  }));
  await page.route('**/api/auth/google/status', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ configured: false }),
  }));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Prihlásenie' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const result = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const bytes = entries => entries.reduce((sum, entry) => sum + entry.transferSize, 0);
    const fonts = resources.filter(entry => new URL(entry.name).pathname.endsWith('.woff2'));
    return {
      navigationBytes: navigation?.transferSize ?? 0,
      resourceBytes: bytes(resources),
      totalBytes: (navigation?.transferSize ?? 0) + bytes(resources),
      fontBytes: bytes(fonts),
      fonts: fonts.map(entry => ({ name: entry.name, transferSize: entry.transferSize, decodedBodySize: entry.decodedBodySize })),
      resources: resources.map(entry => ({ name: entry.name, transferSize: entry.transferSize })),
    };
  });
  const report = { browser: browser.version(), url: page.url(), ...result };
  console.log(JSON.stringify(report, null, 2));
  if (output) writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  await context.close();
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  await new Promise(resolve => server.httpServer.close(resolve));
}
