import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import 'fake-indexeddb/auto';
import { useStore } from '../../src/stores/useAppStore';
import { TopBar } from '../../src/components/TopBar';
import { ShareModal } from '../../src/components/ShareModal';

const GENERIC = 'Odkaz sa nepodarilo vytvoriť. Skús to znova.';
const last = () => useStore.getState().toasts.at(-1)?.msg;
const share = () => act(async () => { await useStore.getState().generateInstantShareLink(); });

beforeEach(() => {
  useStore.getState().newProject();
  useStore.setState({ mode: 'work', projectId: 'p', liveHtml: '<p>x</p>', toasts: [] });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each([
  [404, { error: 'share_disabled' }, 'Zdieľanie zatiaľ nie je zapnuté.'],
  [401, { error: 'unauthenticated' }, 'Najprv sa prihlás.'],
  [413, { error: 'html_too_large' }, 'Appka je na zdieľanie príliš veľká.'],
  [429, { error: 'share_quota_exceeded' }, 'Dosiahol si limit aktívnych odkazov. Niektorý zruš a skús to znova.'],
  [429, { error: 'rate_limit' }, 'Priveľa pokusov, skús to o chvíľu.'],
  [503, { error: 'share_unavailable' }, GENERIC],
  [403, { error: 'csrf_required' }, GENERIC],
  [404, { error: 'not_found' }, GENERIC],
])('server %i %j ukáže zrozumiteľnú hlášku', async (status, body, message) => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(body, { status })));
  await share();
  expect(last()).toBe(message);
  expect(useStore.getState().shareModalOpen).toBe(false);
});

it('413 priamo z nginx nie je JSON a aj tak povie, že appka je veľká', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>413 Request Entity Too Large</html>', { status: 413 })));
  await share();
  expect(last()).toBe('Appka je na zdieľanie príliš veľká.');
});

it('výpadok siete ani poškodená odpoveď neukážu technický text', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
  await share();
  expect(last()).toBe(GENERIC);
  for (const body of ['<html>', '{"ok":true}', '{"ok":false}']) {
    useStore.setState({ toasts: [] });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status: 200 })));
    await share();
    expect(last(), body).toBe(GENERIC);
  }
});

it('tlačidlo má ikonu QR kódu, text Zdieľať a slovenský popis', () => {
  render(<TopBar />);
  const button = screen.getByRole('button', { name: 'Zdieľať cez QR kód' });
  expect(button.id).toBe('shareInstantBtn');
  expect(button.title).toBe('Zdieľať cez QR kód');
  expect(button.querySelector('svg[data-icon="qr"]')).not.toBeNull();
  expect(button.textContent).toBe('Zdieľať');
});

it('okno má ikonu QR kódu a slovenské texty', () => {
  useStore.setState({ shareModalOpen: true, lastShareUrl: 'https://app.example.test/p/sh_a' });
  render(<ShareModal />);
  const dialog = screen.getByRole('dialog', { name: 'Zdieľať cez QR kód' });
  expect(dialog.querySelector('.sm-icon svg[data-icon="qr"]')).not.toBeNull();
  expect(dialog.textContent).not.toMatch(/🔗|Instant|Live|Public|Powered/);
});
