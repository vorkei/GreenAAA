import { randomUUID } from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AgentHttpError, StreamInterruptedError, streamAgent } from './agentStream';
import { applyStage, buildGenerateInput, newTurn, reduceTurn, type Turn } from './chatState';

const HTTP_MESSAGES: Record<string, string> = {
  unauthenticated: 'Najprv sa prihlás.',
  cloud_identity_unlinked: 'Tento účet ešte nie je prepojený s VORKEI.',
  rate_limit: 'Priveľa požiadaviek, skús o minútu.',
  ai_disabled: 'AI je na serveri vypnuté.',
  ai_not_configured: 'AI engine teraz nie je dostupný.',
  context_limit: 'Projekt je na tento model priveľký.',
};

function describeError(error: unknown): string {
  if (error instanceof AgentHttpError) return HTTP_MESSAGES[error.code] ?? error.message;
  if (error instanceof StreamInterruptedError) return error.message;
  return 'Server nie je dostupný. Skontroluj adresu backendu a pripojenie.';
}

export function useAgentChat(baseUrl: string, getToken: () => Promise<string | null> = async () => null) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [streaming, setStreaming] = useState(false);
  const projectId = useRef(randomUUID());
  const project = useRef<Record<string, string>>({});
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const updateTurn = (id: string, update: (turn: Turn) => Turn) =>
    setTurns(current => current.map(turn => (turn.id === id ? update(turn) : turn)));

  const send = useCallback(async (prompt: string) => {
    const text = prompt.trim();
    if (!text || abort.current) return;
    const id = randomUUID();
    const previousPrompts = turns.map(turn => turn.prompt);
    setTurns(current => [...current, newTurn(id, text)]);
    setStreaming(true);
    const controller = new AbortController();
    abort.current = controller;
    try {
      const input = buildGenerateInput(projectId.current, text, project.current, previousPrompts);
      const events = streamAgent(input, {
        baseUrl,
        token: await getToken(),
        idempotencyKey: id,
        signal: controller.signal,
      });
      for await (const event of events) {
        if (event.type === 'stage') project.current = applyStage(project.current, event.files);
        updateTurn(id, turn => reduceTurn(turn, event));
      }
      if (controller.signal.aborted) updateTurn(id, turn => ({ ...turn, status: 'cancelled' }));
    } catch (error) {
      if (controller.signal.aborted) updateTurn(id, turn => ({ ...turn, status: 'cancelled' }));
      else updateTurn(id, turn => ({ ...turn, status: 'error', error: describeError(error) }));
    } finally {
      abort.current = null;
      setStreaming(false);
    }
  }, [baseUrl, getToken, turns]);

  const stop = useCallback(() => abort.current?.abort(), []);

  const reset = useCallback(() => {
    abort.current?.abort();
    projectId.current = randomUUID();
    project.current = {};
    setTurns([]);
  }, []);

  return { turns, streaming, send, stop, reset };
}
