import { expect, test } from '@playwright/test';

/* Kontrola pred zapnutím zdieľania: cudzia appka otvorená v prehliadači PRIHLÁSENÉHO používateľa.
   Server: tests/fixtures/appRuntimeUiServer.ts. */
const WEB = 'http://localhost:3023', API = 'http://localhost:3022';

const PROBE = `<!doctype html><html><body><pre id="out"></pre><script>
(async () => {
  const out = {};
  const attempt = async (name, run) => { try { out[name] = 'UNIK: ' + JSON.stringify(await run() ?? null); } catch (error) { out[name] = 'zablokované'; } };
  await attempt('cookies', () => document.cookie);
  await attempt('localStorage', () => { localStorage.setItem('x', '1'); return localStorage.length; });
  await attempt('sessionStorage', () => sessionStorage.length);
  await attempt('indexedDB', () => { indexedDB.open('forge-builder'); return 'otvorené'; });
  await attempt('api', async () => (await fetch('${API}/api/auth/me', { credentials: 'include' })).status);
  await attempt('apiXhr', () => new Promise((resolve, reject) => { const x = new XMLHttpRequest(); x.open('GET', '${API}/api/auth/me'); x.withCredentials = true; x.onload = () => resolve(x.status); x.onerror = reject; x.send(); }));
  await attempt('parentDocument', () => parent.document.title);
  await attempt('parentData', () => parent.rawHtml);
  await attempt('topNavigation', () => { top.location.href = '${API}/ukradnute'; return 'presmerované'; });
  await attempt('popup', () => { if (!window.open('about:blank')) throw new Error('blocked'); return 'otvorené'; });
  document.getElementById('out').textContent = JSON.stringify(out);
})();
</script></body></html>`;

test('zdieľaná appka sa nedostane k účtu prihláseného používateľa ani nepresmeruje stránku', async ({ page }) => {
  await page.goto(WEB + '/api/__test/session/share-isolation');
  await expect(page.locator('#homeInput')).toBeVisible({ timeout: 30_000 });
  const created = await page.evaluate(async html => {
    const csrf = /lov_csrf=([^;]+)/.exec(document.cookie)![1];
    const response = await fetch('/api/share/create', { method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({ projectId: 'probe', title: 'Sonda', html }) });
    return response.json();
  }, PROBE);
  expect(created.ok).toBe(true);

  const url = `${API}/p/${created.shareId}`;
  await page.goto(url);
  // Kontrola pokusu: samotná stránka má prihlásenie, sonda teda má čo ukradnúť.
  expect(await page.evaluate(() => fetch('/api/auth/me', { credentials: 'include' }).then(r => r.status, () => 'csp'))).toBe('csp');
  expect((await page.request.get(API + '/api/auth/me')).status()).toBe(200);
  expect(await page.evaluate(() => document.cookie)).toContain('lov_csrf');

  const out = page.frameLocator('#client-preview-frame').locator('#out');
  await expect(out).not.toBeEmpty();
  const result = JSON.parse((await out.textContent())!) as Record<string, string>;
  expect(Object.keys(result)).toHaveLength(10);
  expect(Object.entries(result).filter(([, value]) => value !== 'zablokované')).toEqual([]);
  await page.waitForTimeout(300);
  expect(page.url()).toBe(url);
  expect(page.context().pages()).toHaveLength(1);
});
