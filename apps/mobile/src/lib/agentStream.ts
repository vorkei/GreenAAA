import { AGENT_EVENT_TYPES, isTerminal, type AgentEvent, type GenerateInput } from './agentTypes';

/* SSE klient pre LOV-DEVIL engine. Rovnaký protokol ako src/services/ai/client.ts vo webovom UI,
   ale bez cookies a CSRF: mobil sa prihlasuje Bearer tokenom (Supabase JWT), ktorý server
   prijíma na "cloud" routách vrátane /api/agent/generate.
   Na Androide a iOS je globálny fetch v Expo SDK 58 rovno expo/fetch, ktorý vie streamovať telo. */

const MAX_BUFFER = 8_000_000;

export class AgentHttpError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = 'AgentHttpError';
  }
}

export class StreamInterruptedError extends Error {
  constructor(message = 'Spojenie so serverom sa prerušilo pred koncom odpovede.') {
    super(message);
    this.name = 'StreamInterruptedError';
  }
}

/** Inkrementálny parser SSE: prijíma text po kúskoch, vracia hotové udalosti. */
export function createSseParser() {
  let buffer = '';
  return {
    push(chunk: string): AgentEvent[] {
      buffer = (buffer + chunk).replace(/\r\n/g, '\n');
      if (buffer.length > MAX_BUFFER) throw new StreamInterruptedError('Odpoveď servera je príliš veľká.');
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';
      const events: AgentEvent[] = [];
      for (const block of blocks) {
        // Riadky začínajúce ":" sú komentáre (keep-alive ": ping"), ignorujeme ich.
        const data = block
          .split('\n')
          .filter(line => line.startsWith('data:'))
          .map(line => line.slice(5).trimStart())
          .join('\n');
        if (!data) continue;
        let parsed: unknown;
        try { parsed = JSON.parse(data); } catch { continue; }
        if (!parsed || typeof parsed !== 'object') continue;
        const type = (parsed as { type?: unknown }).type;
        // Neznáme typy preskočíme, aby nová verzia servera nerozbila starú appku.
        if (typeof type !== 'string' || !AGENT_EVENT_TYPES.has(type as AgentEvent['type'])) continue;
        events.push(parsed as AgentEvent);
      }
      return events;
    },
  };
}

export interface StreamOptions {
  baseUrl: string;
  /** Supabase access token; bez neho funguje iba server s vypnutým auth (napr. npm run server:mock). */
  token?: string | null;
  /** Server s auth + job store vďaka nemu pri opakovaní nespustí generovanie druhýkrát. */
  idempotencyKey?: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export async function* streamAgent(input: GenerateInput, options: StreamOptions): AsyncGenerator<AgentEvent> {
  const doFetch = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;

  const response = await doFetch(`${options.baseUrl.replace(/\/+$/, '')}/api/agent/generate`, {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
    signal: options.signal,
  });

  const contentType = response.headers.get('content-type') ?? '';
  if (!response.ok || !contentType.includes('text/event-stream')) {
    // Chyby pred streamom (kvóta, auth, validácia) a replay idempotentného jobu prídu ako JSON.
    let code = `http_${response.status}`;
    let message = 'Server odmietol požiadavku.';
    try {
      const body = (await response.json()) as { error?: unknown; message?: unknown };
      if (typeof body.error === 'string') code = body.error;
      if (typeof body.message === 'string') message = body.message;
    } catch { /* telo nie je JSON */ }
    throw new AgentHttpError(response.status, code, message);
  }
  if (!response.body) throw new StreamInterruptedError();

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseParser();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (options.signal?.aborted) return;
      if (done) {
        for (const event of parser.push(decoder.decode() + '\n\n')) {
          yield event;
          if (isTerminal(event)) return;
        }
        throw new StreamInterruptedError();
      }
      for (const event of parser.push(decoder.decode(value, { stream: true }))) {
        yield event;
        if (isTerminal(event)) return;
      }
    }
  } catch (error) {
    if (options.signal?.aborted) return;
    throw error;
  } finally {
    await reader.cancel().catch(() => {});
  }
}
