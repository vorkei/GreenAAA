import type { Page } from '@playwright/test';

export type BrowserCheck = {
  name: string;
  run: (page: Page, baseURL: string) => Promise<void>;
};

export type BrowserCase = {
  caseId: string;
  checks: BrowserCheck[];
  sequence?: BrowserCheck[];
};

export type BrowserMode = 'project' | 'reference' | 'reference-alt' | 'broken';
