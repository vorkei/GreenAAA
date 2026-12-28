import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/* Bez Web Locks má každé načítanie stránky novú identitu a pamätá si predchodcov v tej istej karte. */
const JOURNAL = 'vorkei:recovery:"forge-account-a":"p1":x';
const chain = () => JSON.parse(sessionStorage.getItem('vorkei:page')!) as string[];
/** Nové načítanie stránky v tej istej karte. */
async function load() {
  vi.resetModules();
  const { ownWriters, writerId } = await import('../../src/services/editor/tabId');
  return { own: writerId()!, writers: ownWriters() };
}
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { localStorage.clear(); sessionStorage.clear(); });

it('keeps the writer of a stored draft over any number of reloads', async () => {
  const { own } = await load();
  localStorage.setItem(JOURNAL, JSON.stringify({ tab: own, promptDraft: 'text' }));
  for (let i = 0; i < 120; i++) expect((await load()).writers).toContain(own);
  expect(chain()).toHaveLength(2);
});

it('keeps the page that settled a stored draft, wherever its mark is', async () => {
  for (const storage of [localStorage, sessionStorage]) {
    const { own } = await load();
    localStorage.setItem(JOURNAL, JSON.stringify({ tab: 'other', promptDraft: 'text' }));
    storage.setItem(JOURNAL + ':settled', JSON.stringify({ rev: 'r', at: 1, by: own }));
    for (let i = 0; i < 60; i++) expect((await load()).writers).toContain(own);
    storage.removeItem(JOURNAL + ':settled');
  }
});

it('keeps a draft of another account until that account returns to the tab', async () => {
  const { own } = await load();
  localStorage.setItem('vorkei:recovery:"forge-account-b":"p1":x', JSON.stringify({ tab: own, promptDraft: 'text' }));
  for (let i = 0; i < 60; i++) await load();
  expect((await load()).writers).toContain(own);
});

it('forgets pages without a stored draft, so the list cannot grow', async () => {
  const { own } = await load();
  localStorage.setItem(JOURNAL, JSON.stringify({ tab: own, promptDraft: 'text' }));
  await load();
  localStorage.removeItem(JOURNAL);
  for (let i = 0; i < 60; i++) await load();
  expect((await load()).writers).not.toContain(own);
  expect(chain()).toHaveLength(1);
});
