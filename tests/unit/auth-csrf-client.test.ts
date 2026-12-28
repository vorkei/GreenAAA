import { afterEach, expect, it, vi } from 'vitest';
import { getCsrfToken } from '../../src/lib/csrf';
import { authApi } from '../../src/services/auth';

afterEach(() => { vi.unstubAllGlobals(); document.cookie = 'lov_csrf=; Max-Age=0'; });

it('overenie e-mailu pošle CSRF token z cookie', async () => {
  document.cookie = 'lov_csrf=token-123';
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response('{"ok":true}', { status: 200 }));
  vi.stubGlobal('fetch', fetch);
  expect(await authApi.verifyEmail('a'.repeat(64))).toEqual({ ok: true });
  expect(fetch.mock.calls[0][1].headers).toMatchObject({ 'Content-Type': 'application/json', 'X-CSRF-Token': 'token-123' });
});

it('poškodená CSRF cookie nezhodí odoslanie', () => {
  document.cookie = 'lov_csrf=%E0%A4%A';
  expect(getCsrfToken()).toBe('%E0%A4%A');
});
