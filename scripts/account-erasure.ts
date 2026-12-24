import { parseArgs } from 'node:util';
import { Pool } from 'pg';
import { dbFromPool } from '../server/db/pool';
import { eligibleClosures, eraseAccount } from '../server/auth/accountErasure';

let pool: Pool | undefined;
try {
  const { values } = parseArgs({
    options: { limit: { type: 'string' }, apply: { type: 'boolean' }, help: { type: 'boolean' } },
    allowPositionals: false,
  });
  if (values.help) {
    console.log('Usage: account:erase [--limit <1–100>] [--apply]\n' +
      'Permanently erases accounts whose closure request passed its 30-day grace period.\n' +
      'Dry run is the default. Uses DATABASE_URL and, for published files, PUBLICPUBLISH_ARTIFACT_DIR.\n' +
      'Blocked accounts are reported and left untouched. Delete the returned stripeCustomerId at Stripe.');
  } else {
    const limit = values.limit ?? '20';
    if (!/^[1-9][0-9]{0,2}$/.test(limit) || Number(limit) > 100) throw new Error('invalid_limit');
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString || !['postgres:', 'postgresql:'].includes(new URL(connectionString).protocol))
      throw new Error('database_unavailable');
    pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 5000, statement_timeout: 30_000,
      lock_timeout: 5000, application_name: 'lov-account-erasure' });
    const db = dbFromPool(pool);
    const apply = values.apply === true;
    const results = [];
    let failed = 0;
    for (const request of await eligibleClosures(db, Number(limit))) {
      // One failing account must not stop the others; its transaction is rolled back.
      try { results.push(await eraseAccount(db, request, { apply, artifactDir: process.env.PUBLICPUBLISH_ARTIFACT_DIR || undefined })); }
      catch { failed++; results.push({ ...request, state: 'failed' }); }
    }
    console.log(JSON.stringify({ ok: failed === 0, mode: apply ? 'apply' : 'dry-run', results }));
    if (failed) process.exitCode = 1;
  }
} catch {
  console.log(JSON.stringify({ ok: false, error: 'account_erasure_failed' }));
  process.exitCode = 1;
} finally {
  await pool?.end();
}
