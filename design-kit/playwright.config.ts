import { defineConfig, devices } from '@playwright/test';

const { defaultBrowserType: _browser, ...iphone } = devices['iPhone 14'];

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4179' },
  webServer: { command: 'npx vite build && npx vite preview --host 127.0.0.1 --port 4179 --strictPort', url: 'http://127.0.0.1:4179', reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', viewport: { width: 1280, height: 900 } } },
    { name: 'webkit-iphone', use: { ...iphone, browserName: 'webkit' } },
  ],
});
