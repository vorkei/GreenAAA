import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Hono } from 'hono';
import { expect, vi } from 'vitest';
import type { DbLike } from '../../server/db/pool';
import { applyMigrations } from '../../server/db/migrate';
import { PublishService } from '../../server/publish/service';
import { ArtifactStore } from '../../server/publish/artifacts';
import { FilesystemGate } from '../../server/publish/storageGate';
import type { PublishConfig } from '../../server/publish/config';
import type { BuildResult } from '../../server/sandbox/policy';
import type { SandboxExecutor } from '../../server/sandbox/executor';
import { authRouter } from '../../server/auth/routes';
import { PostgresQuotaStore } from '../../server/security/quotaStore';
import { signToken } from '../../server/auth/tokens';
import type { PublishSelection } from '../../shared/publish';

export const compiled: BuildResult = { ok: true, html: '<main>durable phase fixture</main>', errors: [], durationMs: 1, moduleCount: 1 };
const secret = 'publish-phase-local-jwt-secret-01234567890123456789';
export interface PublishStorageConnection {
  db: DbLike; close: () => Promise<void>;
  poolState?: () => { total: number; idle: number; waiting: number };
}
interface Owned {
  connection?: PublishStorageConnection;
  directory?: string;
  gate?: FilesystemGate;
  releases: Array<() => void>;
  initialized: boolean;
  fetchSpy?: ReturnType<typeof vi.fn>;
}

async function initialize(connect: () => Promise<PublishStorageConnection>, signal: AbortSignal, owned: Owned) {
  const raw = await connect(); owned.connection = raw;
  signal.throwIfAborted();
  const insideTransaction = new AsyncLocalStorage<boolean>();
  const checkSetup = () => { if (!owned.initialized) signal.throwIfAborted(); };
  const db: DbLike = {
    query: async (sql, params) => {
      checkSetup(); const result = await raw.db.query(sql, params); checkSetup(); return result;
    },
    transaction: work => raw.db.transaction!(tx => insideTransaction.run(true, () => work(tx))),
  };
  await applyMigrations(db);
  for (const id of ['alice', 'bob']) await db.query('INSERT INTO users(id,email,password_hash) VALUES($1,$2,$3)', [id, id + '@publish-phase.example.test', 'unused']);
  const files = [{ name: 'src/main.tsx', content: 'export const phase = true;' }];
  const workspace = { title: 'Durable phase', isPublic: false, liveId: 'snapshot-one', files, snapshots: [{ id: 'snapshot-one', v: 1, prompt: '', kind: 'manual', time: '', html: '<main/>', sourceFiles: JSON.stringify(files) }] };
  await db.query('INSERT INTO builder_projects(owner_id,project_id,title,revision,workspace) VALUES($1,$2,$3,1,$4::jsonb)', ['alice', 'project-one', workspace.title, JSON.stringify(workspace)]);
  const directory = await mkdtemp(path.join(tmpdir(), 'lov-publish-phase-')); owned.directory = directory;
  signal.throwIfAborted();
  const config: PublishConfig = { baseUrl: 'http://127.0.0.1:8791/', appUrl: 'http://localhost:5176/', artifactDir: directory, bind: '127.0.0.1', port: 8791, maxArtifacts: 20, maxArtifactBytes: 1000, maxOwnerBytes: 10000, minFreeBytes: 0, allowHostTest: true };
  const selection: PublishSelection = { requestId: randomUUID(), projectId: 'project-one', expectedRevision: 1, snapshotId: 'snapshot-one', publicConsent: true };
  const gate = new FilesystemGate(2, 8, 1000); owned.gate = gate;
  const store = new ArtifactStore(directory, 1000, 0, gate);
  const compiler = vi.fn<SandboxExecutor['execute']>(async () => compiled);
  const service = new PublishService(db, config, { ready: async () => ({ ready: true, mode: 'isolated' }), execute: compiler }, { artifacts: store });
  const bobToken = await signToken({ sub: 'bob', email: 'bob@publish-phase.example.test', plan: 'free' }, secret);
  signal.throwIfAborted();
  const auth = new Hono(); auth.route('/', authRouter({ db, jwtSecret: secret, quota: new PostgresQuotaStore(db) }));
  const prototype = Object.getPrototypeOf(store);
  const physicalPut = prototype.physicalPut as (this: ArtifactStore, id: string, html: string) => Promise<{ sha256: string; bytes: number }>;
  // Install shared spies only after the last asynchronous setup step and abort check.
  for (const method of ['physicalReady', 'physicalPut', 'physicalRead', 'physicalRetainedBytes']) {
    const original = prototype[method];
    vi.spyOn(prototype, method).mockImplementation(function(this: ArtifactStore, ...args: unknown[]) {
      expect(insideTransaction.getStore(), method + ' must not run with a pinned transaction').not.toBe(true);
      return original.apply(this, args);
    });
  }
  owned.fetchSpy = vi.fn(async () => { throw new Error('External HTTP forbidden'); });
  vi.stubGlobal('fetch', owned.fetchSpy);
  owned.initialized = true;
  return {
    db, config, selection, gate, store, service, compiler, physicalPut, insideTransaction, releases: owned.releases,
    next: () => ({ ...selection, requestId: randomUUID() }),
    row: async (id = selection.requestId) => (await db.query("SELECT state,storage_phase,artifact_bytes,error_code FROM publish_jobs WHERE owner_id='alice' AND request_id=$1", [id])).rows[0],
    releaseCompile: () => {
      let release!: () => void;
      const promise = new Promise<BuildResult>(resolve => { release = () => resolve(compiled); });
      owned.releases.push(release); return { promise, release };
    },
    assertDatabaseResponsive: async () => {
      const started = Date.now();
      expect((await auth.request('/api/auth/me', { headers: { Cookie: 'lov_token=' + bobToken } })).status).toBe(200);
      expect((await db.query("SELECT id FROM users WHERE id='bob'")).rows).toEqual([{ id: 'bob' }]);
      expect(Date.now() - started).toBeLessThan(1500);
      if (raw.poolState) await vi.waitFor(() => { const state = raw.poolState!(); expect(state.waiting).toBe(0); expect(state.idle).toBe(state.total); });
    },
  };
}

/** Each test owns its initialization and cleanup, including setup that outlives a hook timeout. */
export function createPublishStorageFixture(connect: () => Promise<PublishStorageConnection>) {
  const abort = new AbortController();
  const owned: Owned = { releases: [], initialized: false };
  const ready = initialize(connect, abort.signal, owned);
  let disposing: Promise<void> | undefined;
  const dispose = () => disposing ??= (async () => {
    abort.abort();
    // beforeEach timing out does not cancel its Promise. Fence it, then drain it before
    // closing the connection, so no late migrations/spies can affect the next test.
    const fixture = await ready.catch(() => undefined);
    try {
      for (const release of owned.releases) release();
      await owned.gate?.idle(); await fixture?.service.settled();
      if (owned.connection) await owned.connection.db.query('SELECT 1');
      if (owned.fetchSpy) {
        expect(fetch).toBe(owned.fetchSpy);
        expect(owned.fetchSpy).not.toHaveBeenCalled();
      }
    } finally {
      vi.unstubAllGlobals(); vi.restoreAllMocks();
      try { await owned.connection?.close(); }
      finally { if (owned.directory) await rm(owned.directory, { recursive: true, force: true }); }
    }
  })();
  return { ready, dispose };
}
