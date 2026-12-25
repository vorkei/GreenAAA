// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { requestPlan } from '../../../server/agent/prompts';
import { ProviderError } from '../../../server/providers/errors';
import type { AIProvider, ChatMessage, CompletionResult } from '../../../server/providers/types';

/* Mock provider: každé volanie vráti ďalší pripravený výsledok alebo chybu. */
type Step = { text: string; finishReason?: 'stop' | 'length' } | { error: unknown };
function scripted(steps: Step[]) {
  const calls: Array<{ maxTokens?: number; responseFormat?: string; messages: ChatMessage[] }> = [];
  let i = 0;
  const provider: AIProvider = {
    name: 'mock', model: 'mock',
    async complete(messages, opts) {
      calls.push({ maxTokens: opts?.maxTokens, responseFormat: opts?.responseFormat, messages });
      const s = steps[Math.min(i++, steps.length - 1)];
      if ('error' in s) throw s.error;
      return { text: s.text, finishReason: s.finishReason ?? 'stop', usage: { promptTokens: 1, completionTokens: 1 } } as CompletionResult;
    },
    async *stream() { yield { finishReason: 'stop' as const }; },
  };
  return { provider, calls };
}

const req = { projectId: 'p', prompt: 'Minimalistický Pomodoro časovač', mode: 'create' } as const;
const planJson = JSON.stringify({
  summary: 'Pomodoro časovač s 25 minútami a pauzami.',
  steps: [{ id: 's1', title: 'Štruktúra' }, { id: 's2', title: 'Časovač' }],
  filesPlanned: ['src/App.tsx', 'src/index.css'],
});

describe('requestPlan: JSON plán a retry', () => {
  it('platný JSON prejde na prvý pokus a posiela JSON režim', async () => {
    const { provider, calls } = scripted([{ text: planJson }]);
    const plan = await requestPlan(provider, req as any);
    expect(plan.steps).toHaveLength(2);
    expect(calls).toHaveLength(1);
    expect(calls[0].responseFormat).toBe('json');
    // Rozpočet prvého pokusu je podľa okna modelu (upstream): 8192 pre okno 65536 a väčšie.
    expect(calls[0].maxTokens).toBe(8192);
  });

  it('JSON obalený v markdown fence sa spracuje', async () => {
    const { provider, calls } = scripted([{ text: '```json\n' + planJson + '\n```' }]);
    const plan = await requestPlan(provider, req as any);
    expect(plan.summary).toContain('Pomodoro');
    expect(calls).toHaveLength(1);
  });

  it('useknutý JSON (finish_reason length) spustí jeden retry s vyšším limitom a pokynom', async () => {
    const { provider, calls } = scripted([{ text: '{"summary":"Pomo', finishReason: 'length' }, { text: planJson }]);
    const plan = await requestPlan(provider, req as any);
    expect(plan.steps).toHaveLength(2);
    expect(calls).toHaveLength(2);
    expect(calls[1].maxTokens).toBe(8192);
    expect(calls[1].messages.at(-1)?.content).toContain('platný JSON');
  });

  it('neplatný JSON bez length spustí retry, ktorý uspeje', async () => {
    const { provider, calls } = scripted([{ text: '{"summary": "x", "steps": [' }, { text: planJson }]);
    await requestPlan(provider, req as any);
    expect(calls).toHaveLength(2);
  });

  it('prázdna odpoveď (ProviderError protocol) spustí retry a uspeje', async () => {
    const { provider, calls } = scripted([{ error: new ProviderError('protocol') }, { text: planJson }]);
    const plan = await requestPlan(provider, req as any);
    expect(plan.steps).toHaveLength(2);
    expect(calls).toHaveLength(2);
  });

  it('retry zlyhá → ProviderError protocol (retriable v run.ts)', async () => {
    const { provider, calls } = scripted([{ text: '{"broken', finishReason: 'length' }, { text: '{"still' , finishReason: 'length' }]);
    const err = await requestPlan(provider, req as any).catch(e => e);
    expect(calls).toHaveLength(2);
    expect(err).toBeInstanceOf(ProviderError);
    expect(err.kind).toBe('protocol');
  });

  it('prázdna odpoveď aj v retry → protocol, nie generické zlyhanie', async () => {
    const { provider } = scripted([{ error: new ProviderError('protocol') }, { error: new ProviderError('protocol') }]);
    const err = await requestPlan(provider, req as any).catch(e => e);
    expect(err).toBeInstanceOf(ProviderError);
    expect(err.kind).toBe('protocol');
  });

  it('timeout sa nerieši retry a ide hore ako timeout', async () => {
    const { provider, calls } = scripted([{ error: new ProviderError('timeout') }, { text: planJson }]);
    const err = await requestPlan(provider, req as any).catch(e => e);
    expect(calls).toHaveLength(1);
    expect(err.kind).toBe('timeout');
  });

  it('nevalidná schéma (JSON existuje, ale chýbajú polia) sa nereštartuje', async () => {
    const { provider, calls } = scripted([{ text: '{"foo":1}' }]);
    await expect(requestPlan(provider, req as any)).rejects.toThrow(/nevalidná odpoveď/);
    expect(calls).toHaveLength(1);
  });
});
