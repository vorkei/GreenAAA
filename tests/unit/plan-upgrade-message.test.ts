import { afterEach, expect, it, vi } from 'vitest';
import { AiRequestError, streamAgentEvents } from '../../src/services/ai/client';
import { requestBuildRepair } from '../../src/services/ai/buildRepair';
import { createAgentJob } from '../../src/services/ai/jobs';

afterEach(() => vi.unstubAllGlobals());
const input = { projectId: 'p', prompt: 'x', mode: 'create' as const, context: { files: [], history: [] } };
const reply = (status: number, error: string) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error }), { status })));
const caught = async (run: () => Promise<unknown>) => { try { await run(); } catch (e) { return e; } throw new Error('čakal som chybu'); };
const stream = () => streamAgentEvents(input, new AbortController().signal).next();
const job = () => createAgentJob(input, 'key-plan-upgrade-01', new AbortController().signal);
const repair = () => requestBuildRepair([{ path: 'src/main.tsx', content: 'export {};' }], {}, new AbortController().signal);

it.each([['priame generovanie', stream], ['úloha na pozadí', job], ['oprava náhľadu', repair]])('%s: model z plánu Pro povie, že treba Pro', async (_name, run) => {
  reply(403, 'plan_upgrade_required');
  const error = await caught(run);
  expect(error).toBeInstanceOf(AiRequestError);
  expect(error).toMatchObject({ code: 'plan_upgrade_required', retriable: false });
  expect((error as Error).message).toContain('pláne Pro');
});

it('iné 403 zostáva chybou prístupu', async () => {
  reply(403, 'csrf_required');
  expect(await caught(stream)).toMatchObject({ code: 'access_denied' });
  expect(await caught(repair)).toMatchObject({ code: 'access_denied' });
});
