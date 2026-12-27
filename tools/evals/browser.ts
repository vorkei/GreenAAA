import { chromium, type Browser, type LaunchOptions } from '@playwright/test';

/** The Playwright browser is the default, so a run gives the same result on every machine. */
export function browserLaunchOptions(env: Record<string, string | undefined> = process.env): LaunchOptions {
  const executablePath = env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  return { headless: true, args: ['--no-sandbox'], ...(executablePath ? { executablePath } : {}) };
}

export function launchBrowser(): Promise<Browser> {
  return chromium.launch(browserLaunchOptions());
}
