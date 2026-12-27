import type { Page } from '@playwright/test';
import type { ControlSnapshot, Locale } from './controls';

export type BrowserMode = string;

export type BrowserCheckContext = {
  mode: BrowserMode;
  locale: Locale;
  baseline: ControlSnapshot;
};

export type BrowserCheck = {
  name: string;
  run: (page: Page, baseURL: string, context: BrowserCheckContext) => Promise<void>;
  /** Independent non-regression checks also run on a freshly opened app. */
  independent?: boolean;
};

export type BrowserCase = {
  caseId: string;
  checks: BrowserCheck[];
  sequence?: BrowserCheck[];
};
