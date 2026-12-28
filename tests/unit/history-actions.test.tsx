import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Workspace } from '../../src/features/workspace/Workspace';
import { useStore } from '../../src/stores/useAppStore';

const originalScrollTo = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollTo');
let first: string, second: string;
beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { value: vi.fn(), configurable: true });
  const store = useStore.getState();
  store.newProject();
  first = store.createSnapshot('manual', 'prvá', '<p>1</p>').id;
  const b = store.createSnapshot('manual', 'druhá', '<p>2</p>');
  second = b.id;
  useStore.setState({ liveId: b.id, liveHtml: b.html, viewing: null, historyExpanded: true });
  render(<Workspace />);
});
afterEach(() => {
  cleanup(); useStore.getState().newProject();
  if (originalScrollTo) Object.defineProperty(HTMLElement.prototype, 'scrollTo', originalScrollTo);
  else delete (HTMLElement.prototype as Partial<HTMLElement>).scrollTo;
});
const card = (id: string) => within(document.querySelector<HTMLElement>(`[data-snap="${id}"]`)!);

it('obnovenie staršej verzie ju nastaví ako aktuálnu a nezostane v prezeraní histórie', () => {
  fireEvent.click(card(first).getByRole('button', { name: /Restore/ }));
  expect(useStore.getState().liveId).toBe(first);
  expect(useStore.getState().viewing).toBeNull();
});

it('pripnutie nezmení zobrazenú verziu', () => {
  fireEvent.click(card(first).getByRole('button', { name: /Pin/ }));
  expect(useStore.getState().snapshots.find(s => s.id === first)?.pinned).toBe(true);
  expect(useStore.getState().viewing).toBeNull();
  expect(useStore.getState().liveId).toBe(second);
});

it.each(['Enter', ' '])('klávesa %j na tlačidle Restore patrí tlačidlu, nie karte', key => {
  // false by znamenalo, že karta zavolala preventDefault a prehliadač tlačidlo nestlačí
  expect(fireEvent.keyDown(card(first).getByRole('button', { name: /Restore/ }), { key })).toBe(true);
  expect(useStore.getState().viewing).toBeNull();
});

it('klik aj klávesnica na karte verziu naďalej zobrazia a tlačidlá nie sú vnorené v tlačidle', () => {
  const open = card(first).getByRole('button', { name: /Zobraziť verziu 1/ });
  fireEvent.click(open);
  expect(useStore.getState().viewing?.id).toBe(first);
  useStore.setState({ viewing: null });
  fireEvent.keyDown(open, { key: 'Enter' });
  expect(useStore.getState().viewing?.id).toBe(first);
  expect(screen.getAllByRole('button').filter(b => b.querySelector('button, [role="button"]'))).toEqual([]);
});
