// @vitest-environment node
/* Nálezy z auditu AI Studia, každý overený na main 5f9dc00. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import { newDb } from 'pg-mem';
import { createApp, makeMockProvider } from '../../../server/index';
import { dbFromPool, type DbLike } from '../../../server/db/pool';
import { applyMigrations } from '../../../server/db/migrate';
import { PostgresAgentJobStore } from '../../../server/agent/jobs';
import { parseCookie } from '../../../server/auth/routes';
import { buildProject } from '../../../server/sandbox/builder';
import { InMemoryQuotaStore } from '../../../server/security/quotaStore';
import { registerProjectByteLength } from '../../helpers/projectMemoryDb';

// jsdom nemá v projekte typy; stačí nám toto.
const { JSDOM, VirtualConsole } = createRequire(import.meta.url)('jsdom') as {
  JSDOM: new (html: string, options: object) => { window: Window & typeof globalThis };
  VirtualConsole: new () => object;
};
const secret = 'a'.repeat(48);
const pools: Array<{ end(): Promise<void> }> = [];
afterEach(async () => { vi.restoreAllMocks(); while (pools.length) await pools.pop()!.end(); });

async function makeDb(): Promise<DbLike> {
  const mem = newDb();
  registerProjectByteLength(mem);
  const pool = new (mem.adapters.createPg().Pool)();
  pools.push(pool);
  const db = dbFromPool(pool);
  await applyMigrations(db);
  return db;
}
const appWith = (db: DbLike) => createApp({}, makeMockProvider(), { rateLimit: () => true, auth: { db, jwtSecret: secret, quota: new InMemoryQuotaStore() } });
const post = (app: ReturnType<typeof appWith>, path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const credentials = { email: 'audit@example.test', password: 'heslo1234' };
const cookiesOf = (res: Response) => res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
const csrfOf = (cookies: string) => /lov_csrf=([^;]+)/.exec(cookies)![1];

describe('CORS', () => {
  it('preflight povolí DELETE, ktorým sa odoberá vlastná doména', async () => {
    const res = await createApp({}, makeMockProvider()).request('/api/publish/project/p/domains/example.test', {
      method: 'OPTIONS', headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'DELETE' },
    });
    expect((res.headers.get('Access-Control-Allow-Methods') ?? '').split(',').map(m => m.trim())).toContain('DELETE');
  });
});

describe('poškodená cookie', () => {
  it('parseCookie vráti surovú hodnotu namiesto výnimky', () => {
    expect(parseCookie('zla=%E0%A4%A; lov_token=%', 'lov_token')).toBe('%');
    expect(parseCookie('lov_token=a%20b', 'lov_token')).toBe('a b');
  });
  it('cudzia poškodená cookie nezhodí zápis prihláseného používateľa', async () => {
    const app = appWith(await makeDb());
    const cookies = cookiesOf(await post(app, '/api/auth/register', credentials));
    const headers = { Cookie: 'analytika=100%; ' + cookies, 'X-CSRF-Token': csrfOf(cookies) };
    const clean = await post(app, '/api/projects/x/delete', {}, { ...headers, Cookie: cookies });
    const broken = await post(app, '/api/projects/x/delete', {}, headers);
    expect(clean.status).toBeLessThan(500);
    expect(broken.status).toBe(clean.status);
  });
  it('poškodená prihlasovacia cookie znamená neprihlásený, nie chybu servera', async () => {
    const res = await appWith(await makeDb()).request('/api/auth/me', { headers: { Cookie: 'lov_token=%' } });
    expect(res.status).toBe(401);
  });
});

describe('súbežná registrácia', () => {
  it('druhá registrácia rovnakého e-mailu dostane 409, aj keď prvá vznikla až po kontrole', async () => {
    const real = await makeDb();
    const app = appWith(real);
    expect((await post(app, '/api/auth/register', credentials)).status).toBe(200);
    // Presne okno medzi SELECT a INSERT: kontrola účet ešte nevidí.
    const raced: DbLike = { ...real, query: async (sql: string, params?: unknown[]) =>
      sql.startsWith('SELECT id FROM users WHERE email') ? { rows: [] } as never : real.query(sql, params as never) };
    const res = await post(appWith(raced), '/api/auth/register', credentials);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'email_taken' });
    expect((await real.query('SELECT id FROM users', [])).rows).toHaveLength(1);
  });
});

describe('CSRF pri prihlásených zmenách pod /api/auth/', () => {
  it.each([
    ['/api/auth/verify-email', { token: 'a'.repeat(64) }, 400],
    ['/api/auth/resend-verification', {}, 503],
  ])('%s bez tokenu odmietne, s tokenom pustí ďalej', async (path, body, passed) => {
    vi.stubEnv('RESEND_API_KEY', '');
    const app = appWith(await makeDb());
    const cookies = cookiesOf(await post(app, '/api/auth/register', credentials));
    const without = await post(app, path, body, { Cookie: cookies });
    expect(without.status).toBe(403);
    expect(await without.json()).toEqual({ error: 'csrf_required' });
    expect((await post(app, path, body, { Cookie: cookies, 'X-CSRF-Token': csrfOf(cookies) })).status).toBe(passed);
    expect((await post(app, path, body)).status).toBe(401);
    vi.unstubAllEnvs();
  });
  it('prihlásenie a registrácia token naďalej nepotrebujú', async () => {
    const app = appWith(await makeDb());
    expect((await post(app, '/api/auth/register', credentials)).status).toBe(200);
    expect((await post(app, '/api/auth/login', credentials)).status).toBe(200);
  });
});

describe('staré udalosti úloh', () => {
  it('neznáma uložená udalosť nezablokuje čítanie úlohy a zvyšok ostane v poradí', async () => {
    const db = await makeDb();
    await db.query(`INSERT INTO users (id, email, password_hash) VALUES ('alice', 'alice@example.test', 'x')`, []);
    const store = new PostgresAgentJobStore(db);
    const id = '11111111-1111-4111-8111-111111111111';
    await store.create({ id, ownerId: 'alice', idempotencyKey: 'key-audit-0001', request: null });
    const known = [{ type: 'run_started', runId: id, model: 'test' }, { type: 'error', code: 'x', message: 'y', retriable: false }];
    await db.query('UPDATE agent_jobs SET events=$2::jsonb WHERE id=$1', [id, JSON.stringify([known[0], { type: 'udalost_zo_starej_verzie', x: 1 }, known[1]])]);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const record = await store.findByIdempotency('alice', 'key-audit-0001');
    expect(record?.events.map(e => e.type)).toEqual(['run_started', 'error']);
    expect(log.mock.calls.flat().join('')).toContain('unknown_event');
    expect(log.mock.calls.flat().join('')).not.toContain('udalost_zo_starej_verzie');
  });
});

describe('chyba appky v náhľade', () => {
  const files = (code: string, pkg: Record<string, string> = {}) => [
    { path: 'package.json', content: JSON.stringify({ name: 'x', private: true, dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1', ...pkg } }) },
    { path: 'index.html', content: '<!doctype html><html><body><div id="root"></div></body></html>' },
    { path: 'src/main.tsx', content: code },
  ];
  it('text chyby sa zobrazí ako text, nie ako HTML', async () => {
    const built = await buildProject(files(`throw new Error('Čakal som <b id="vlozene">text</b>');`));
    expect(built.ok).toBe(true);
    const dom = new JSDOM(built.html!, { runScripts: 'dangerously', virtualConsole: new VirtualConsole() });
    expect(dom.window.document.getElementById('vlozene')).toBeNull();
    expect(dom.window.document.querySelector('pre')?.textContent).toBe('Chyba runtime: Čakal som <b id="vlozene">text</b>');
  });
  it('platí to aj pre appky s balíkmi z CDN', async () => {
    const built = await buildProject(files(`import confetti from 'canvas-confetti'; confetti();`, { 'canvas-confetti': '^1.9.3' }));
    expect(built.html).toContain('importmap');
    const dom = new JSDOM(built.html!, { runScripts: 'dangerously', virtualConsole: new VirtualConsole() });
    dom.window.dispatchEvent(new dom.window.ErrorEvent('error', { message: '<b id="vlozene">x</b>' }));
    expect(dom.window.document.getElementById('vlozene')).toBeNull();
    expect(dom.window.document.querySelector('pre')?.textContent).toBe('Chyba runtime: <b id="vlozene">x</b>');
  });
});
