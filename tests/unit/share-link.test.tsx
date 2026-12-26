import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import 'fake-indexeddb/auto';
import { Hono, type Context, type Next } from 'hono';
import { useStore } from '../../src/stores/useAppStore';
import { shareRouter } from '../../server/share/routes';
import { TopBar } from '../../src/components/TopBar';
import { ShareModal } from '../../src/components/ShareModal';
import * as shareService from '../../src/services/share/shareService';

beforeEach(() => {
  vi.stubEnv('LOV_APP_URL', '');
  useStore.getState().newProject();
  useStore.setState({
    mode: 'work',
    projectTitle: 'Klientský CRM Systém',
    projectId: 'test-crm-123',
    liveHtml: '<!doctype html><html><body><h1>Moje CRM</h1></body></html>',
    shareModalOpen: false,
    lastShareUrl: null,
    lastShareId: null
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('🔗 1-Click Instant Shareable Link (Verejný náhľad pre klientov)', () => {
  describe('1. Backend Share Router (server/share/routes.ts) — P0 hardening', () => {
    /* Router sám kontroluje getUserFromContext; plná middleware+CSRF cesta je
       pokrytá v tests/unit/server/shareSecurity.test.ts. */
    const authAs = (userId: string) => async (c: Context, next: Next) => {
      c.set('authUser', { id: userId, email: `${userId}@example.test`, plan: 'free' });
      await next();
    };
    const buildShareApp = () => {
      const app = new Hono();
      app.use('/api/*', authAs('alice'));
      app.route('/', shareRouter(null, () => true, { enabled: true }));
      return app;
    };

    it('POST /api/share/create úspešne vygeneruje verejný shareId a shareUrl', async () => {
      const app = buildShareApp();

      const res = await app.request('/api/share/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: 'proj-xyz',
          title: 'Kaviareň Web',
          html: '<div>Menu kaviareň</div>'
        })
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.shareId).toMatch(/^sh_[a-z0-9]{10}$/);
      // LOV_APP_URL je v teste prázdne → relatívna URL (žiadny client Host header).
      expect(data.shareUrl).toBe(`/p/${data.shareId}`);
      expect(data.title).toBe('Kaviareň Web');
    });

    it('POST /api/share/create bez prihlásenia vráti 401', async () => {
      const app = new Hono();
      app.route('/', shareRouter(null, () => true, { enabled: true }));

      const res = await app.request('/api/share/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: 'proj-1', html: '<div>x</div>' })
      });

      expect(res.status).toBe(401);
    });

    it('POST /api/share/create odmietne prázdne HTML s kódom 400', async () => {
      const app = buildShareApp();

      const res = await app.request('/api/share/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: 'proj-1', html: '   ' })
      });

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('html_required');
    });

    it('GET /api/share/:shareId vráti uložené HTML a metadáta', async () => {
      const app = buildShareApp();

      // Najprv vytvoríme share
      const createRes = await app.request('/api/share/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: 'proj-read',
          title: 'Portfólio 2026',
          html: '<h1>Moje práce</h1>'
        })
      });
      const { shareId } = await createRes.json();

      // Získame detail
      const getRes = await app.request(`/api/share/${shareId}`);
      expect(getRes.status).toBe(200);
      const data = await getRes.json();
      expect(data.ok).toBe(true);
      expect(data.shareId).toBe(shareId);
      expect(data.title).toBe('Portfólio 2026');
      expect(data.html).toBe('<h1>Moje práce</h1>');
      expect(data.expiresAt).toBeTruthy();
    });

    it('GET /p/:shareId vráti standalone HTML shell s watermarkom, viewport toggle a tvrdeným CSP', async () => {
      const app = buildShareApp();

      const createRes = await app.request('/api/share/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: 'proj-full',
          title: 'E-Shop Nábytok',
          html: '<div id="app">Sedačky a stoly</div>'
        })
      });
      const { shareId } = await createRes.json();

      const pageRes = await app.request(`/p/${shareId}`);
      expect(pageRes.status).toBe(200);
      expect(pageRes.headers.get('Content-Type')).toContain('text/html');
      const csp = pageRes.headers.get('Content-Security-Policy') ?? '';
      expect(csp).toContain("frame-ancestors 'none'");

      const html = await pageRes.text();
      expect(html).toContain('E-Shop Nábytok · VORKEI Client Preview');
      expect(html).toContain('client-preview-frame');
      expect(html).toContain('sandbox="allow-scripts allow-forms"');
      expect(html).not.toContain('allow-same-origin');
      expect(html).toContain('Built with <strong>VORKEI AI</strong>');
      expect(html).toContain('Postav si vlastnú appku →');
      expect(html).toContain('btn-mobile');
      expect(html).toContain('btn-desktop');
    });

    it('GET /p/:shareId vráti 404 pre neexistujúci odkaz', async () => {
      const app = buildShareApp();
      const res = await app.request('/p/sh_nonexistent99');
      expect(res.status).toBe(404);
      const text = await res.text();
      expect(text).toContain('404 · Náhľad nenájdený');
    });
  });

  describe('2. Store integrácia — generateInstantShareLink', () => {
    it('vygeneruje odkaz, uloží do store a skopíruje do schránky', async () => {
      const writeTextSpy = vi.fn().mockResolvedValue(undefined);
      Object.assign(navigator, {
        clipboard: { writeText: writeTextSpy }
      });

      vi.spyOn(shareService, 'createInstantShare').mockResolvedValue({
        ok: true,
        shareId: 'sh_clienttest1',
        shareUrl: 'https://lov.2.29.52.59.sslip.io/p/sh_clienttest1',
        title: 'Klientský CRM Systém'
      });

      let returnedUrl: string | null = null;
      await act(async () => {
        returnedUrl = await useStore.getState().generateInstantShareLink();
      });

      expect(returnedUrl).toBe('https://lov.2.29.52.59.sslip.io/p/sh_clienttest1');
      expect(useStore.getState().lastShareUrl).toBe('https://lov.2.29.52.59.sslip.io/p/sh_clienttest1');
      expect(useStore.getState().lastShareId).toBe('sh_clienttest1');
      expect(useStore.getState().shareModalOpen).toBe(true);
      expect(writeTextSpy).toHaveBeenCalledWith('https://lov.2.29.52.59.sslip.io/p/sh_clienttest1');
    });

    it('newProject resetuje share stav', () => {
      act(() => {
        useStore.setState({
          shareModalOpen: true,
          lastShareUrl: 'https://example.com/p/123',
          lastShareId: '123'
        });
      });

      act(() => {
        useStore.getState().newProject();
      });

      expect(useStore.getState().shareModalOpen).toBe(false);
      expect(useStore.getState().lastShareUrl).toBeNull();
      expect(useStore.getState().lastShareId).toBeNull();
    });
  });

  describe('3. React UI — TopBar tlačidlo Zdieľať a ShareModal', () => {
    it('TopBar obsahuje tlačidlo #shareInstantBtn, ktoré vyvolá generovanie odkazu', async () => {
      const generateSpy = vi.spyOn(useStore.getState(), 'generateInstantShareLink').mockResolvedValue('https://test/p/1');

      render(<TopBar />);

      const shareBtn = document.getElementById('shareInstantBtn');
      expect(shareBtn).not.toBeNull();

      await act(async () => {
        fireEvent.click(shareBtn!);
      });

      expect(generateSpy).toHaveBeenCalledTimes(1);
    });

    it('ShareModal zobrazí verejnú URL, QR kód a tlačidlo na kopírovanie', async () => {
      const writeTextSpy = vi.fn().mockResolvedValue(undefined);
      Object.assign(navigator, {
        clipboard: { writeText: writeTextSpy }
      });

      act(() => {
        useStore.setState({
          shareModalOpen: true,
          lastShareUrl: 'https://lov.2.29.52.59.sslip.io/p/sh_ab12cd34'
        });
      });

      render(<ShareModal />);

      expect(screen.getByText('1-Click Instant Shareable Link')).toBeDefined();
      expect(screen.getByText('Live & Public')).toBeDefined();
      expect(screen.getByText('Nevyžaduje účet ani heslo')).toBeDefined();

      const input = document.getElementById('shareUrlInput') as HTMLInputElement;
      expect(input).not.toBeNull();
      expect(input.value).toBe('https://lov.2.29.52.59.sslip.io/p/sh_ab12cd34');

      const copyBtn = document.getElementById('copyShareUrlBtn')!;
      await act(async () => {
        fireEvent.click(copyBtn);
      });

      expect(writeTextSpy).toHaveBeenCalledWith('https://lov.2.29.52.59.sslip.io/p/sh_ab12cd34');
      expect(copyBtn.textContent).toContain('Skopírované');

      // Tlačidlo zatvorenia
      const closeBtn = document.getElementById('closeShareModalBtn')!;
      act(() => {
        fireEvent.click(closeBtn);
      });
      expect(useStore.getState().shareModalOpen).toBe(false);
    });
  });
});

describe('Klient zdieľania', () => {
  const stubFetch = (status: number, body: unknown) => {
    const fetcher = vi.fn(async (_url: string, _init?: RequestInit) => Response.json(body, { status }));
    vi.stubGlobal('fetch', fetcher);
    return fetcher;
  };
  afterEach(() => vi.unstubAllGlobals());

  it('relatívnu adresu zo servera doplní na úplnú', async () => {
    stubFetch(200, { ok: true, shareId: 'sh_a', shareUrl: '/p/sh_a', title: 'T' });
    expect((await shareService.createInstantShare('p', 'T', '<p>x</p>')).shareUrl).toBe(window.location.origin + '/p/sh_a');
  });

  it('Zrušiť odkaz zavolá server a zatvorí dialóg; pri chybe odkaz ponechá', async () => {
    const open = () => useStore.setState({ shareModalOpen: true, lastShareUrl: 'https://app.example.test/p/sh_a', lastShareId: 'sh_a' });
    open();
    stubFetch(503, { error: 'share_unavailable' });
    render(<ShareModal />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Zrušiť odkaz' })); });
    expect(useStore.getState().lastShareId).toBe('sh_a');
    const fetcher = stubFetch(200, { ok: true });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Zrušiť odkaz' })); });
    expect(fetcher.mock.calls[0][0]).toBe('/api/share/sh_a/revoke');
    expect(useStore.getState()).toMatchObject({ shareModalOpen: false, lastShareId: null, lastShareUrl: null });
  });
});
