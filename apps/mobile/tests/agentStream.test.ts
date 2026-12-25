import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AgentHttpError, StreamInterruptedError, createSseParser, streamAgent } from '../src/lib/agentStream';
import type { AgentEvent } from '../src/lib/agentTypes';

const sse = (event: object) => `data: ${JSON.stringify(event)}\n\n`;

function fakeFetch(chunks: Uint8Array[], init: { status?: number; contentType?: string } = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = (async (url: string, requestInit: RequestInit) => {
    calls.push({ url, init: requestInit });
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
        controller.close();
      },
    });
    return new Response(body, {
      status: init.status ?? 200,
      headers: { 'content-type': init.contentType ?? 'text/event-stream' },
    });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

/** Rozseká bajty na kúsky danej veľkosti, aj uprostred UTF-8 znaku. */
function splitBytes(text: string, size: number): Uint8Array[] {
  const bytes = new TextEncoder().encode(text);
  const out: Uint8Array[] = [];
  for (let i = 0; i < bytes.length; i += size) out.push(bytes.slice(i, i + size));
  return out;
}

async function collect(iterable: AsyncIterable<AgentEvent>): Promise<AgentEvent[]> {
  const out: AgentEvent[] = [];
  for await (const event of iterable) out.push(event);
  return out;
}

test('parser skladá udalosti z kúskov, ignoruje ping a CRLF', () => {
  const parser = createSseParser();
  const stream = ': ping\r\n\r\n' + sse({ type: 'text_delta', delta: 'Ahoj' }) + 'data: {"type":"done","runId":"r","summary":"ok"}\r\n\r\n';
  const events: AgentEvent[] = [];
  for (let i = 0; i < stream.length; i += 7) events.push(...parser.push(stream.slice(i, i + 7)));
  assert.deepEqual(events.map(e => e.type), ['text_delta', 'done']);
});

test('parser preskočí neznámy typ a pokazený JSON', () => {
  const parser = createSseParser();
  const events = parser.push(sse({ type: 'future_event', x: 1 }) + 'data: {nie json}\n\n' + sse({ type: 'cancelled', runId: 'r' }));
  assert.deepEqual(events.map(e => e.type), ['cancelled']);
});

test('streamAgent posiela Bearer a Idempotency-Key, dekóduje rozseknuté UTF-8 a skončí na done', async () => {
  const body =
    sse({ type: 'run_started', runId: 'r1', model: 'mock' }) +
    sse({ type: 'text_delta', delta: 'Žltý čajník' }) +
    sse({ type: 'done', runId: 'r1', summary: 'hotovo' }) +
    sse({ type: 'text_delta', delta: 'po konci sa už nečíta' });
  const { impl, calls } = fakeFetch(splitBytes(body, 3));
  const events = await collect(streamAgent({ projectId: 'p', prompt: 'x' }, {
    baseUrl: 'http://api.test/', token: 'jwt-123', idempotencyKey: 'key-1', fetchImpl: impl,
  }));
  assert.deepEqual(events.map(e => e.type), ['run_started', 'text_delta', 'done']);
  assert.equal((events[1] as { delta: string }).delta, 'Žltý čajník');
  assert.equal(calls[0].url, 'http://api.test/api/agent/generate');
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers.Authorization, 'Bearer jwt-123');
  assert.equal(headers['Idempotency-Key'], 'key-1');
  assert.equal(headers.Cookie, undefined);
});

test('stream bez koncovej udalosti je prerušenie', async () => {
  const { impl } = fakeFetch(splitBytes(sse({ type: 'text_delta', delta: 'a' }), 5));
  await assert.rejects(collect(streamAgent({ projectId: 'p', prompt: 'x' }, { baseUrl: 'http://t', fetchImpl: impl })), StreamInterruptedError);
});

test('JSON chyba servera sa zmení na AgentHttpError s kódom', async () => {
  const body = new TextEncoder().encode(JSON.stringify({ error: 'rate_limit', message: 'Priveľa požiadaviek' }));
  const { impl } = fakeFetch([body], { status: 429, contentType: 'application/json' });
  await assert.rejects(
    collect(streamAgent({ projectId: 'p', prompt: 'x' }, { baseUrl: 'http://t', fetchImpl: impl })),
    (error: unknown) => error instanceof AgentHttpError && error.status === 429 && error.code === 'rate_limit',
  );
});
