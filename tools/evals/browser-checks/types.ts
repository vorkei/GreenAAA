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
  /** Only for steps that install or build something; the default is 15 seconds. */
  timeoutMs?: number;
};

export type BrowserCase = {
  caseId: string;
  checks: BrowserCheck[];
  sequence?: BrowserCheck[];
};
