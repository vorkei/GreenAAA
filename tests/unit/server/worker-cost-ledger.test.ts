// @vitest-environment node
import { newDb } from 'pg-mem';
import { applyMigrations } from '../../../server/db/migrate';
import { dbFromPool } from '../../../server/db/pool';
import { registerProjectByteLength } from '../../helpers/projectMemoryDb';
import { workerCostContract } from '../../helpers/workerCostContract';

workerCostContract(async () => {
  const mem = newDb();
  registerProjectByteLength(mem);
  const pool = new (mem.adapters.createPg().Pool)();
  const db = dbFromPool(pool);
  await applyMigrations(db);
  // pg-mem misreads NULLs in this CHECK and refuses even a valid pending row.
  // The real constraint is covered by the same contract in tests/integration/projectsPostgres.test.ts.
  await db.query('ALTER TABLE ai_call_costs DROP CONSTRAINT ai_call_costs_constraint_2');
  return { db, close: () => pool.end() };
});
