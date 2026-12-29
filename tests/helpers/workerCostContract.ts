import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentWorker } from '../../server/agent/worker';
import { eraseAccount } from '../../server/auth/accountErasure';
import { signToken } from '../../server/auth/tokens';
import { PostgresAgentJobStore } from '../../server/agent/jobs';
import type { DbLike } from '../../server/db/pool';
import { createApp, makeMockProvider } from '../../server/index';
import { ProviderRegistry } from '../../server/providers/registry';
import type { AIProvider } from '../../server/providers/types';
import { PostgresQuotaStore } from '../../server/security/quotaStore';
import { aiCostReport } from '../../server/usage/costReport';
import { parsePricePolicy } from '../../server/usage/pricing';
import { PostgresAiUsageStore } from '../../server/usage/store';
import { agentRunAbort } from '../../server/agent/abortRegistry';
import { passSandbox } from './passSandbox';
import { passingBuild } from './passingBuild';

const policy = parsePricePolicy(JSON.stringify({ schemaVersion: 1, version: 'synthetic-v1', currency: 'USD', basis: 'uncached-text-tokens',
  rates: [{ provider: 'mistral', model: 'actual-2026', validFrom: '2026-11-01T00:00:00Z', validUntil: '2026-12-01T00:00:00Z', inputUsdPerMillion: '2', outputUsdPerMillion: '6' }] }));
const now = () => new Date('2026-11-06T12:00:00Z');
/* Runs of this suite start at now(); a server that started earlier never owns them, one that restarted later does. */
const serverStarted = () => new Date(now().getTime() - 1000);
const afterRestart = () => new Date(now().getTime() + 1000);

/** Every call reports 1000 input and 100 output tokens, which the policy above prices at 0.0026 USD. */
function pricedProvider(): AIProvider {
  const mock = makeMockProvider(), usage = { promptTokens: 1000, completionTokens: 100 };
  return {
    name: 'mistral', model: 'alias',
    async complete(messages, opts) { return { ...await mock.complete(messages, opts), model: 'actual-2026', usage }; },
    async *stream(messages, opts) {
      for await (const chunk of mock.stream(messages, opts)) yield chunk.finishReason ? { ...chunk, model: 'actual-2026', usage } : chunk;
    },
  };
}

/** `connect` returns a migrated database. */
export function workerCostContract(connect: () => Promise<{ db: DbLike; close: () => Promise<void> }>) {
  describe('background jobs record AI costs without changing user credits', () => {
    let db: DbLike, close: () => Promise<void>, jobs: PostgresAgentJobStore, usage: PostgresAiUsageStore, quota: PostgresQuotaStore;
    beforeEach(async () => {
      ({ db, close } = await connect());
      await db.query("INSERT INTO users(id,email,password_hash) VALUES('alice','alice@example.test','unused')");
      jobs = new PostgresAgentJobStore(db, now); usage = new PostgresAiUsageStore(db, now, policy); quota = new PostgresQuotaStore(db, now);
    });
    afterEach(async () => { await close?.(); });

    const worker = (provider = pricedProvider(), over: Partial<ConstructorParameters<typeof AgentWorker>[0]> = {}) => new AgentWorker({
      store: jobs, usage, quota, providers: new ProviderRegistry([{ id: 'default', label: 'test', provider }]),
      resilience: { sleep: async () => {} }, verifyBuild: passingBuild, ...over });
    const enqueue = async () => {
      const id = randomUUID();
      await jobs.create({ id, ownerId: 'alice', idempotencyKey: 'key-' + id, request: { projectId: 'p', prompt: 'Build a small dashboard', mode: 'create' } });
      return id;
    };
    const runs = async () => (await db.query('SELECT id,kind,plan,status,call_count,finished_at FROM ai_runs')).rows;
    const calls = async () => (await db.query('SELECT status FROM ai_calls ORDER BY call_no')).rows.map(row => row.status);
    const totals = async () => (await aiCostReport(db, { month: '2026-11' }, now)).totals;
    const credits = async () => ({ used: (await quota.usage('alice')).used, debits: (await db.query('SELECT job_id FROM agent_job_ledger')).rows.length });

    it('prices every call of a finished job and debits exactly one credit', async () => {
      const id = await enqueue();
      await worker().drain();
      expect((await jobs.get('alice', id))!.state).toBe('succeeded');
      const made = await calls();
      expect(made.length).toBeGreaterThan(0);
      expect(made.every(status => status === 'completed')).toBe(true);
      expect(await runs()).toEqual([{ id, kind: 'generation', plan: 'free', status: 'succeeded', call_count: made.length, finished_at: now() }]);
      expect(await totals()).toMatchObject({ calls: String(made.length), pricedCalls: String(made.length), pendingCalls: '0',
        estimatedRecordedCostUsd: (made.length * 0.0026).toFixed(6) });
      expect(await credits()).toEqual({ used: 1, debits: 1 });
    });

    it('records the calls of a failed job but debits nothing', async () => {
      const provider = pricedProvider();
      provider.complete = async () => { throw new Error('synthetic failure'); };
      provider.stream = async function* () { throw new Error('synthetic failure'); };
      const id = await enqueue();
      await worker(provider).drain();
      expect((await jobs.get('alice', id))!.state).toBe('failed');
      expect((await calls()).length).toBeGreaterThan(0);
      expect(await runs()).toMatchObject([{ id, status: 'failed' }]);
      expect(await credits()).toEqual({ used: 0, debits: 0 });
    });

    it('closes the record of a job cancelled during the run', async () => {
      const provider = pricedProvider();
      const id = await enqueue();
      const complete = provider.complete.bind(provider);
      provider.complete = async (messages, opts) => { await jobs.finish(id, 'cancelled', 'cancelled'); return complete(messages, opts); };
      await worker(provider).drain();
      expect((await jobs.get('alice', id))!.state).toBe('cancelled');
      expect(await runs()).toMatchObject([{ id, status: 'cancelled' }]);
      expect(await credits()).toEqual({ used: 0, debits: 0 });
    });

    it('keeps the lost call of an interrupted attempt and adds the retry to the same record', async () => {
      const id = await enqueue(), run = { userId: 'alice', id, kind: 'generation' as const };
      await jobs.claimNext();
      await usage.begin(run);
      await usage.startCall(run, 'mistral', 'alias'); // the server stops here
      expect(await jobs.recoverInterrupted(2)).toEqual({ requeued: 1, failed: 0 });
      await usage.closeAbandonedJobs(afterRestart());
      expect(await runs()).toMatchObject([{ id, status: 'incomplete' }]);
      await worker().drain();
      expect((await jobs.get('alice', id))!.state).toBe('succeeded');
      const made = await calls();
      expect(made[0]).toBe('prepared');
      expect(made.slice(1).every(status => status === 'completed')).toBe(true);
      expect(made.length).toBeGreaterThan(1);
      // One call has an unknown cost, so the record must not claim to be complete.
      expect(await runs()).toMatchObject([{ id, status: 'incomplete', call_count: made.length }]);
      expect(await totals()).toMatchObject({ pendingCalls: '1', estimatedRecordedCostUsd: null });
      expect(await credits()).toEqual({ used: 1, debits: 1 });
    });

    it('closes records left open by a job that will not run again, so they cannot block account erasure', async () => {
      const lost = await enqueue(), run = { userId: 'alice', id: lost, kind: 'generation' as const };
      await jobs.claimNext();
      await usage.begin(run);
      const active = { userId: 'alice', id: randomUUID(), kind: 'generation' as const };
      await usage.begin(active);
      const recovering = worker(pricedProvider(), { maxAttempts: 1 });
      await recovering.start();
      recovering.stop();
      expect((await jobs.get('alice', lost))!.state).toBe('failed');
      const byId = Object.fromEntries((await runs()).map(row => [row.id, row.status]));
      expect(byId).toEqual({ [lost]: 'incomplete', [active.id]: 'running' });
    });

    it.each(['fails before the retry starts', 'is cancelled while queued'])('leaves no open record when a requeued job %s', async how => {
      const id = await enqueue(), run = { userId: 'alice', id, kind: 'generation' as const };
      await jobs.claimNext();
      await usage.begin(run);
      await usage.startCall(run, 'mistral', 'alias'); // the server stops here
      const fails = how.startsWith('fails');
      // Without a free budget slot the restarted worker leaves the job in the queue.
      const restarted = worker(pricedProvider(), fails ? { aiAllowed: () => false } : { admit: () => ({ ok: false }) });
      await restarted.start();
      restarted.stop();
      if (fails) await vi.waitFor(async () => expect((await jobs.get('alice', id))!.state).toBe('failed'));
      else await jobs.finish(id, 'cancelled', 'cancelled');
      expect(await runs()).toMatchObject([{ id, status: 'incomplete', call_count: 1 }]);
      expect(await calls()).toEqual(['prepared']);
      expect(await credits()).toEqual({ used: 0, debits: 0 });
    });

    const erasure = async () => {
      const requestId = randomUUID();
      await db.query('INSERT INTO account_closure_requests(user_id,request_id,requested_at,eligible_at) VALUES($1,$2,$3,$4)',
        ['alice', requestId, '2026-01-01T00:00:00Z', '2026-01-31T00:00:00Z']);
      const { state, blockers } = await eraseAccount(db, { userId: 'alice', requestId }, { apply: false });
      return { state, blockers };
    };

    it('closes the record without another restart when the write after the restart fails', async () => {
      await db.query("INSERT INTO user_quotas(user_id,period_start,generations) VALUES('alice','2026-11-01',$1)", [(await quota.usage('alice')).remaining]);
      const id = await enqueue(), run = { userId: 'alice', id, kind: 'generation' as const };
      await jobs.claimNext();
      await usage.begin(run);
      await usage.startCall(run, 'mistral', 'alias'); // the server stops here
      const before = await credits();
      // Two failures in a row: at the start and in the first pass over the queue.
      vi.spyOn(usage, 'closeAbandonedJobs').mockRejectedValueOnce(new Error('synthetic')).mockRejectedValueOnce(new Error('synthetic'));
      const restarted = worker();
      await restarted.start();
      restarted.stop();
      await vi.waitFor(async () => expect((await jobs.get('alice', id))!).toMatchObject({ state: 'failed', errorPayload: { code: 'quota_exceeded' } }));
      expect(await runs()).toMatchObject([{ id, status: 'running' }]);
      await vi.waitFor(async () => { await restarted.drain(); expect(await runs()).toMatchObject([{ id, status: 'incomplete', call_count: 1 }]); });
      expect(await calls()).toEqual(['prepared']);
      expect(await totals()).toMatchObject({ pendingCalls: '1', estimatedRecordedCostUsd: null });
      expect(await erasure()).toEqual({ state: 'ready', blockers: [] });
      expect(await credits()).toEqual(before);
    });

    it('closes the record without a restart when the write at the end of a job fails', async () => {
      const id = await enqueue(), running = worker();
      const finish = vi.spyOn(usage, 'finishRun').mockRejectedValue(new Error('synthetic'));
      await running.drain();
      finish.mockRestore();
      await running.drain();
      expect((await jobs.get('alice', id))!.state).toBe('succeeded');
      expect(await runs()).toMatchObject([{ id, status: 'incomplete' }]);
      expect((await calls()).every(status => status === 'completed')).toBe(true);
      expect(await erasure()).toEqual({ state: 'ready', blockers: [] });
      expect(await credits()).toEqual({ used: 1, debits: 1 });
    });

    it('makes no provider call and no debit when the record cannot be opened', async () => {
      const provider = pricedProvider(), complete = vi.spyOn(provider, 'complete'), stream = vi.spyOn(provider, 'stream');
      vi.spyOn(usage, 'begin').mockRejectedValue(new Error('synthetic-db-secret'));
      const id = await enqueue();
      await worker(provider).drain();
      expect(complete).not.toHaveBeenCalled();
      expect(stream).not.toHaveBeenCalled();
      const job = (await jobs.get('alice', id))!;
      expect(job).toMatchObject({ state: 'failed', errorPayload: { code: 'quota_unavailable', retriable: true } });
      expect(JSON.stringify(job)).not.toContain('synthetic-db-secret');
      expect(await credits()).toEqual({ used: 0, debits: 0 });
    });

    /* The chat keeps its job row 'queued' until markRunning succeeds, and that error is ignored. */
    it.each(['markRunning fails', 'markRunning is slow'])('the worker never closes the record of a running chat when %s', async how => {
      const provider = pricedProvider(), secret = 'worker-cost-test-secret-0123456789012345678';
      let outage = true, closed = () => {};
      const sweep = new Promise<void>(resolve => { closed = resolve; });
      const close = usage.closeAbandonedJobs.bind(usage), markRunning = jobs.markRunning.bind(jobs);
      vi.spyOn(usage, 'closeAbandonedJobs').mockImplementation(async startedBefore => { if (outage) throw new Error('synthetic'); await close(startedBefore); closed(); });
      const recover = async () => { outage = false; await sweep; };
      vi.spyOn(jobs, 'markRunning').mockImplementation(async id => {
        if (how === 'markRunning fails') throw new Error('synthetic');
        await recover();
        await markRunning(id);
      });
      if (how === 'markRunning fails') {
        const complete = provider.complete.bind(provider), stream = provider.stream.bind(provider);
        provider.complete = async (messages, opts) => { await recover(); return complete(messages, opts); };
        provider.stream = async function* (messages, opts) { await recover(); yield* stream(messages, opts); };
      }
      const app = createApp({}, provider, { sandbox: passSandbox, rateLimit: () => true, jobs, resilience: { sleep: async () => {} },
        auth: { db, jwtSecret: secret, quota, usage }, agentJobs: { workerEnabled: true } });
      const token = await signToken({ sub: 'alice', email: 'alice@example.test', plan: 'free' }, secret);
      const response = await app.request(new Request('http://localhost/api/agent/generate', { method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: `lov_token=${token}; lov_csrf=t`, 'X-CSRF-Token': 't', 'Idempotency-Key': 'chat-key-1' },
        body: JSON.stringify({ projectId: 'p', prompt: 'Build a small dashboard', mode: 'create' }) }));
      expect(response.status).toBe(200);
      const body = await response.text();
      await sweep; // the worker really did its closing pass during the chat
      expect(body).toContain('"type":"done"');
      expect(body).not.toContain('"type":"error"');
      expect(await runs()).toMatchObject([{ status: 'succeeded' }]);
      expect((await calls()).every(status => status === 'completed')).toBe(true);
      expect((await credits()).used).toBe(1);
    }, 20_000);

    it('keeps the record of a cancelled chat open until its provider call has stopped', async () => {
      const provider = pricedProvider(), secret = 'worker-cost-test-secret-0123456789012345678';
      const token = await signToken({ sub: 'alice', email: 'alice@example.test', plan: 'free' }, secret);
      const headers = { Cookie: `lov_token=${token}; lov_csrf=t`, 'X-CSRF-Token': 't' };
      let during: { status: string }[] | null = null;
      let cancelled = false;
      /* The owner cancels while the provider is still answering, then the cost record is swept. */
      const cancelOnce = async () => {
        if (cancelled) return;
        cancelled = true;
        const [job] = await jobs.list('alice', 1);
        const response = await app.request(new Request(`http://localhost/api/agent/jobs/${job!.id}/cancel`, { method: 'POST', headers }));
        expect(response.status).toBe(200);
        await usage.closeAbandonedJobs(serverStarted());
        during = await runs();
      };
      const complete = provider.complete.bind(provider), stream = provider.stream.bind(provider);
      provider.complete = async (messages, opts) => { await cancelOnce(); return complete(messages, opts); };
      provider.stream = async function* (messages, opts) { await cancelOnce(); yield* stream(messages, opts); };
      const app = createApp({}, provider, { sandbox: passSandbox, rateLimit: () => true, jobs, resilience: { sleep: async () => {} },
        auth: { db, jwtSecret: secret, quota, usage }, agentJobs: { workerEnabled: false } });
      const response = await app.request(new Request('http://localhost/api/agent/generate', { method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': 'chat-cancel-1' },
        body: JSON.stringify({ projectId: 'p', prompt: 'Build a small dashboard', mode: 'create' }) }));
      expect(response.status).toBe(200);
      await response.text();
      expect(cancelled).toBe(true);
      expect(during).toMatchObject([{ status: 'running' }]);
      expect(await runs()).toMatchObject([{ status: 'cancelled' }]);
    }, 20_000);

    it('a chat cancelled while its quota is being admitted never reaches the provider', async () => {
      const provider = pricedProvider(), secret = 'worker-cost-test-secret-0123456789012345678';
      const token = await signToken({ sub: 'alice', email: 'alice@example.test', plan: 'free' }, secret);
      const headers = { Cookie: `lov_token=${token}; lov_csrf=t`, 'X-CSRF-Token': 't' };
      let providerCalls = 0, cancelled = false;
      const complete = provider.complete.bind(provider), stream = provider.stream.bind(provider);
      provider.complete = async (messages, opts) => { providerCalls++; return complete(messages, opts); };
      provider.stream = async function* (messages, opts) { providerCalls++; yield* stream(messages, opts); };
      const admit = usage.admit.bind(usage);
      /* The job row exists and the credit is about to be taken: the owner cancels in that window. */
      vi.spyOn(usage, 'admit').mockImplementation(async (run, quota) => {
        if (!cancelled) {
          cancelled = true;
          const [job] = await jobs.list('alice', 1);
          const response = await app.request(new Request(`http://localhost/api/agent/jobs/${job!.id}/cancel`, { method: 'POST', headers }));
          expect(response.status).toBe(200);
        }
        return admit(run, quota);
      });
      const app = createApp({}, provider, { sandbox: passSandbox, rateLimit: () => true, jobs, resilience: { sleep: async () => {} },
        auth: { db, jwtSecret: secret, quota, usage }, agentJobs: { workerEnabled: false } });
      const response = await app.request(new Request('http://localhost/api/agent/generate', { method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': 'chat-cancel-2' },
        body: JSON.stringify({ projectId: 'p', prompt: 'Build a small dashboard', mode: 'create' }) }));
      expect(response.status).toBe(200);
      await response.text();
      expect(cancelled).toBe(true);
      expect(providerCalls).toBe(0);
      expect((await jobs.list('alice', 1))[0]!.state).toBe('cancelled');
    }, 20_000);

    it('a chat cancelled right after its job row is created never reaches the provider or takes a credit', async () => {
      const provider = pricedProvider(), secret = 'worker-cost-test-secret-0123456789012345678';
      const token = await signToken({ sub: 'alice', email: 'alice@example.test', plan: 'free' }, secret);
      const headers = { Cookie: `lov_token=${token}; lov_csrf=t`, 'X-CSRF-Token': 't' };
      let providerCalls = 0, cancelled = false;
      const complete = provider.complete.bind(provider), stream = provider.stream.bind(provider);
      provider.complete = async (messages, opts) => { providerCalls++; return complete(messages, opts); };
      provider.stream = async function* (messages, opts) { providerCalls++; yield* stream(messages, opts); };
      const create = jobs.create.bind(jobs);
      vi.spyOn(jobs, 'create').mockImplementation(async job => {
        const row = await create(job);
        if (!cancelled) {
          cancelled = true;
          const response = await app.request(new Request(`http://localhost/api/agent/jobs/${row!.id}/cancel`, { method: 'POST', headers }));
          expect(response.status).toBe(200);
        }
        return row;
      });
      const app = createApp({}, provider, { sandbox: passSandbox, rateLimit: () => true, jobs, resilience: { sleep: async () => {} },
        auth: { db, jwtSecret: secret, quota, usage }, agentJobs: { workerEnabled: false } });
      const response = await app.request(new Request('http://localhost/api/agent/generate', { method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': 'chat-cancel-3' },
        body: JSON.stringify({ projectId: 'p', prompt: 'Build a small dashboard', mode: 'create' }) }));
      await response.text();
      expect(cancelled).toBe(true);
      expect(providerCalls).toBe(0);
      expect(await credits()).toEqual({ used: 0, debits: 0 });
      expect((await jobs.list('alice', 1))[0]!.state).toBe('cancelled');
    }, 20_000);

    it('a cleanup that runs after the owner cancelled does not close the record of a call still in progress', async () => {
      const provider = pricedProvider(), secret = 'worker-cost-test-secret-0123456789012345678';
      const token = await signToken({ sub: 'alice', email: 'alice@example.test', plan: 'free' }, secret);
      const headers = { Cookie: `lov_token=${token}; lov_csrf=t`, 'X-CSRF-Token': 't' };
      let during: { status: string }[] | null = null, cancelled = false;
      /* The cleanup runs later, after the owner cancelled and the registry no longer holds the run. */
      const cancelAndSweep = async () => {
        if (cancelled) return;
        cancelled = true;
        const [job] = await jobs.list('alice', 1);
        const response = await app.request(new Request(`http://localhost/api/agent/jobs/${job!.id}/cancel`, { method: 'POST', headers }));
        expect(response.status).toBe(200);
        agentRunAbort.clear();
        await usage.closeAbandonedJobs(serverStarted());
        during = await runs();
      };
      const complete = provider.complete.bind(provider), stream = provider.stream.bind(provider);
      provider.complete = async (messages, opts) => { await cancelAndSweep(); return complete(messages, opts); };
      provider.stream = async function* (messages, opts) { await cancelAndSweep(); yield* stream(messages, opts); };
      const app = createApp({}, provider, { sandbox: passSandbox, rateLimit: () => true, jobs, resilience: { sleep: async () => {} },
        auth: { db, jwtSecret: secret, quota, usage }, agentJobs: { workerEnabled: false } });
      const response = await app.request(new Request('http://localhost/api/agent/generate', { method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': 'chat-cancel-4' },
        body: JSON.stringify({ projectId: 'p', prompt: 'Build a small dashboard', mode: 'create' }) }));
      await response.text();
      expect(cancelled).toBe(true);
      expect(during).toMatchObject([{ status: 'running' }]);
    }, 20_000);

    it('a chat that begins while the server is still recovering is not swept as abandoned', async () => {
      let clock = new Date('2026-11-06T12:00:00Z');
      const clocked = new PostgresAiUsageStore(db, () => clock, policy);
      const recover = jobs.recoverInterrupted.bind(jobs);
      const id = randomUUID();
      vi.spyOn(jobs, 'recoverInterrupted').mockImplementation(async max => {
        /* A chat starts, the owner cancels it, and the provider is still answering while recovery runs. */
        await jobs.create({ id, ownerId: 'alice', idempotencyKey: 'chat-race' });
        clock = new Date(clock.getTime() + 1000);
        await clocked.begin({ userId: 'alice', id, kind: 'generation' });
        await jobs.finish(id, 'cancelled', 'cancelled by owner');
        clock = new Date(clock.getTime() + 1000);
        return recover(max);
      });
      const restarted = worker(undefined, { usage: clocked, now: () => clock });
      await restarted.start();
      restarted.stop();
      expect(await runs()).toMatchObject([{ id, status: 'running' }]);
    }, 20_000);

    it('a job whose success was committed but not confirmed keeps its record succeeded', async () => {
      const id = await enqueue();
      const complete = jobs.completeSucceeded.bind(jobs);
      let lost = false;
      vi.spyOn(jobs, 'completeSucceeded').mockImplementation(async (jobId, result) => {
        const outcome = await complete(jobId, result);
        if (!lost) { lost = true; throw new Error('synthetic: confirmation lost'); }
        return outcome;
      });
      await worker().drain();
      expect(lost).toBe(true);
      expect((await jobs.get('alice', id))!.state).toBe('succeeded');
      expect(await runs()).toMatchObject([{ id, status: 'succeeded' }]);
      expect(await credits()).toEqual({ used: 1, debits: 1 });
    }, 20_000);

    it('the server connects the worker to the cost record', async () => {
      const id = await enqueue();
      createApp({}, pricedProvider(), { sandbox: passSandbox, rateLimit: () => true, jobs, resilience: { sleep: async () => {} },
        auth: { db, jwtSecret: 'worker-cost-test-secret-0123456789012345678', quota, usage }, agentJobs: { workerEnabled: true } });
      await vi.waitFor(async () => expect((await runs())[0]).toMatchObject({ id, status: 'succeeded' }), { timeout: 10_000, interval: 50 });
      expect(await credits()).toEqual({ used: 1, debits: 1 });
    }, 20_000);
  });
}
