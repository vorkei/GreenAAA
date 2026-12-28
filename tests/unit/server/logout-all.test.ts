// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { newDb } from 'pg-mem';
import { createApp } from '../../../server/index';
import { dbFromPool, type DbLike } from '../../../server/db/pool';
import { applyMigrations } from '../../../server/db/migrate';
import { PostgresQuotaStore } from '../../../server/security/quotaStore';
import { hashPassword } from '../../../server/auth/passwords';

const secret = 'logout-all-test-secret-0123456789012345678';
describe('odhlásenie všade', () => {
  let db: DbLike, close: () => Promise<void>, app: ReturnType<typeof createApp>;
  beforeEach(async () => {
    const pool = new (newDb().adapters.createPg().Pool)();
    db = dbFromPool(pool); close = () => pool.end();
    await applyMigrations(db);
    for (const id of ['alice', 'bob'])
      await db.query('INSERT INTO users(id,email,password_hash) VALUES($1,$2,$3)', [id, id + '@example.test', await hashPassword('heslo-' + id + '-1')]);
    app = createApp({}, null, { auth: { db, jwtSecret: secret, quota: new PostgresQuotaStore(db) } });
  });
  afterEach(() => close());
  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const login = async (id: string) => {
    const res = await post('/api/auth/login', { email: id + '@example.test', password: 'heslo-' + id + '-1' });
    expect(res.status).toBe(200);
    return res.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  };
  const csrf = (cookie: string) => ({ Cookie: cookie, 'X-CSRF-Token': /lov_csrf=([^;]+)/.exec(cookie)![1] });
  const me = async (cookie: string) => (await app.request('/api/auth/me', { headers: { Cookie: cookie } })).status;

  it('zneplatní všetky prihlásenia účtu, cudzie nie, a dá sa znova prihlásiť', async () => {
    const [mac, phone, bob] = [await login('alice'), await login('alice'), await login('bob')];
    const res = await post('/api/auth/logout-all', {}, csrf(mac));
    expect(res.status).toBe(200);
    expect(res.headers.getSetCookie().filter(value => value.includes('Max-Age=0')).map(value => value.split('=')[0]).sort()).toEqual(['lov_csrf', 'lov_token']);
    expect([await me(mac), await me(phone), await me(bob)]).toEqual([401, 401, 200]);
    expect(await me(await login('alice'))).toBe(200);
    expect((await db.query("SELECT user_id FROM auth_log WHERE action='logout'")).rows).toEqual([{ user_id: 'alice' }]);
  });

  it('obyčajné odhlásenie nechá ostatné zariadenia prihlásené', async () => {
    const [mac, phone] = [await login('alice'), await login('alice')];
    expect((await post('/api/auth/logout', {}, csrf(mac))).status).toBe(200);
    expect(await me(phone)).toBe(200);
  });

  it('bez prihlásenia 401, bez CSRF alebo s cudzím 403, a nič sa nezmení', async () => {
    const cookie = await login('alice');
    expect((await post('/api/auth/logout-all', {})).status).toBe(401);
    expect((await post('/api/auth/logout-all', {}, { Cookie: cookie })).status).toBe(403);
    expect((await post('/api/auth/logout-all', {}, { Cookie: cookie, 'X-CSRF-Token': 'cudzi' })).status).toBe(403);
    expect(await me(cookie)).toBe(200);
  });
});
