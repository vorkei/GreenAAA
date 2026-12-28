import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import 'fake-indexeddb/auto';
import { AccountMenu } from '../../src/components/AccountMenu';
import { AccountContext } from '../../src/components/accountContext';
import { useStore } from '../../src/stores/useAppStore';

const signedOut = vi.fn();
const calls = () => (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map(call => String(call[0]));
const answer = (status: number, body: unknown = { ok: true }) => vi.stubGlobal('fetch', vi.fn(async () => Response.json(body, { status })));
const open = () => {
  render(<AccountContext.Provider value={{ email: 'erik@example.test', onSignedOut: signedOut }}><AccountMenu /></AccountContext.Provider>);
  fireEvent.click(screen.getByRole('button', { name: 'Účet erik@example.test' }));
};
const click = async (name: string) => { const button = await screen.findByRole('button', { name }); await act(async () => { fireEvent.click(button); }); };
const lastToast = () => useStore.getState().toasts.at(-1)?.msg;

beforeEach(() => { signedOut.mockReset(); answer(200); useStore.getState().newProject(); useStore.setState({ toasts: [], codeDraftDirty: false }); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('ukáže e-mail a iniciály účtu, zatvorí sa klávesom Escape a vráti fokus', () => {
  open();
  const button = screen.getByRole('button', { name: 'Účet erik@example.test' });
  expect(button.textContent).toBe('ER');
  expect(screen.getByText('erik@example.test')).toBeDefined();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByText('erik@example.test')).toBeNull();
  expect(document.activeElement).toBe(button);
});

it('Odhlásiť sa odhlási iba toto zariadenie', async () => {
  open(); await click('Odhlásiť sa');
  await waitFor(() => expect(signedOut).toHaveBeenCalledTimes(1));
  expect(calls()).toEqual(['/api/auth/logout']);
});

it('Odhlásiť všade sa najprv spýta', async () => {
  open(); await click('Odhlásiť všade');
  expect(calls()).toEqual([]);
  await click('Zrušiť');
  expect(calls()).toEqual([]);
  await click('Odhlásiť všade'); await click('Áno, odhlásiť všade');
  await waitFor(() => expect(signedOut).toHaveBeenCalledTimes(1));
  expect(calls()).toEqual(['/api/auth/logout-all']);
});

it('pri rozpísanom kóde upozorní a bez súhlasu neodhlási', async () => {
  useStore.setState({ codeDraftDirty: true });
  open(); await click('Odhlásiť sa');
  expect(await screen.findByText(/Neuložený kód sa zmaže/)).toBeDefined();
  expect(calls()).toEqual([]);
  await click('Zahodiť a odhlásiť');
  await waitFor(() => expect(signedOut).toHaveBeenCalledTimes(1));
});

it('neschválený návrh od AI sa bez súhlasu nezahodí', async () => {
  useStore.setState({ pendingReview: { files: [] } as never });
  open(); await click('Odhlásiť sa');
  expect(await screen.findByText('Neschválený návrh od AI sa zahodí.')).toBeDefined();
  expect(calls()).toEqual([]);
  await click('Zrušiť');
  expect(useStore.getState().pendingReview).not.toBeNull();
});

it('rozhovor bez verzie sa pred odhlásením uloží, a keď to nejde, appka upozorní', async () => {
  const persistNow = vi.fn(async () => false), original = useStore.getState().persistNow;
  useStore.setState({ messages: [{ id: 'm', role: 'user', text: 'ahoj' }] as never, saveStatus: 'dirty', persistNow });
  open(); await click('Odhlásiť sa');
  expect(await screen.findByText('Posledné zmeny projektu sa nepodarilo uložiť.')).toBeDefined();
  expect(persistNow).toHaveBeenCalledTimes(1);
  expect(calls()).toEqual([]);
  useStore.setState({ persistNow: original });
});

it('keď odhlásenie zlyhá, používateľ zostane a dozvie sa to', async () => {
  answer(503, { error: 'x' });
  open(); await click('Odhlásiť sa');
  await waitFor(() => expect(lastToast()).toBe('Odhlásenie sa nepodarilo. Skontroluj pripojenie a skús to znova.'));
  expect(signedOut).not.toHaveBeenCalled();
});

it.each([
  [200, {}, 'Odkaz na zmenu hesla sme poslali na erik@example.test. Platí 30 minút.'],
  [503, { error: 'email_not_configured' }, 'Odosielanie e-mailov teraz nie je dostupné. Skús to neskôr.'],
  [429, { error: 'rate_limit' }, 'Priveľa pokusov, skús to o chvíľu.'],
  [500, {}, 'Odkaz sa nepodarilo odoslať. Skús to znova.'],
])('Zmeniť heslo, odpoveď %i', async (status, body, message) => {
  answer(status, body);
  open(); await click('Zmeniť heslo');
  await waitFor(() => expect(lastToast()).toBe(message));
  expect(JSON.parse((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1].body)).toEqual({ email: 'erik@example.test' });
  expect(signedOut).not.toHaveBeenCalled();
});
