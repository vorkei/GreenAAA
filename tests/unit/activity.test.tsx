import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import 'fake-indexeddb/auto';
import { applyActivity, settleActivity, type ActivityStep } from '../../src/features/workspace/activity';
import { ActivityTimeline } from '../../src/features/workspace/ActivityTimeline';
import { useStore } from '../../src/stores/useAppStore';
import { streamAgentEvents, NetworkError } from '../../src/services/ai/client';
import type { AgentEvent } from '../../src/services/ai/types';
vi.mock('../../src/services/ai/client', async original => ({ ...await original<typeof import('../../src/services/ai/client')>(), streamAgentEvents: vi.fn() }));

const plan = { summary: 'CRM', steps: [{ id: '1', title: 'Kostra' }, { id: '2', title: 'Zákazníci' }], filesPlanned: ['src/App.tsx', 'src/data.ts'] };
const start: AgentEvent = { type: 'run_started', runId: 'r', model: 'mistral-test' };
const run = (events: AgentEvent[], clock: (index: number) => number | undefined = index => index * 1000) =>
  events.reduce<ActivityStep[]>((steps, event, index) => applyActivity(steps, event, clock(index)), []);
const view = (steps: ActivityStep[]) => steps.map(step => `${step.state}: ${step.label}${step.detail ? ' | ' + step.detail : ''}`);

afterEach(cleanup);

describe('priebeh práce AI zo skutočných udalostí', () => {
  it('nová appka: zámer, plán, súbory a overenie idú za sebou a nič neostane bežať', () => {
    const events: AgentEvent[] = [start, { type: 'intent_selected', intent: 'create' }, { type: 'plan', plan },
      { type: 'plan_step', stepId: '1', state: 'running' }, { type: 'plan_step', stepId: '2', state: 'running' },
      { type: 'file_started', path: 'src/App.tsx', action: 'create' }, { type: 'file_done', path: 'src/App.tsx', action: 'create', bytes: 2150 },
      { type: 'file_started', path: 'src/data.ts', action: 'create' }, { type: 'file_done', path: 'src/data.ts', action: 'create', bytes: 90 },
      { type: 'validation', result: { ok: true, errors: [] } }];
    expect(view(run(events.slice(0, 1)))).toEqual(['running: Čítam zadanie | mistral-test']);
    expect(view(run(events.slice(0, 2)))).toEqual(['done: Zadanie: nová appka | mistral-test', 'running: Pripravujem plán']);
    expect(view(run(events.slice(0, 6))).at(-1)).toBe('running: Píšem | src/App.tsx');
    expect(view(run(events)).at(-1)).toBe('running: Overujem kód');
    expect(view(run([...events, { type: 'stage', files: [] }, { type: 'done', runId: 'r', summary: '' }]))).toEqual([
      'done: Zadanie: nová appka | mistral-test', 'done: Plán pripravený | 2 kroky, 2 súbory',
      'done: Napísané | src/App.tsx · 2,1 kB', 'done: Napísané | src/data.ts · 90 B', 'done: Kód overený']);
  });

  it('úprava: medzi plánom a overením povie, že pripravuje zmeny; súbory majú správne sloveso', () => {
    const events: AgentEvent[] = [start, { type: 'intent_selected', intent: 'iterate' }, { type: 'plan', plan }];
    expect(view(run(events)).at(-1)).toBe('running: Pripravujem zmeny');
    const all = run([...events, { type: 'validation', result: { ok: true, errors: [] } }, { type: 'file_started', path: 'a.ts', action: 'modify' }, { type: 'file_started', path: 'b.ts', action: 'delete' },
      { type: 'stage', files: [] }, { type: 'file_done', path: 'a.ts', action: 'modify', bytes: 10 }, { type: 'file_done', path: 'b.ts', action: 'delete', bytes: 0 }, { type: 'done', runId: 'r', summary: '' }]);
    expect(view(all).slice(-3)).toEqual(['done: Kód overený', 'done: Upravené | a.ts · 10 B', 'done: Zmazané | b.ts']);
    expect(all.every(step => step.state === 'done')).toBe(true);
  });

  it('otázka: nehovorí o pláne ani súboroch', () => {
    expect(view(run([start, { type: 'intent_selected', intent: 'explain' }, { type: 'text_delta', delta: 'Ahoj' }]))).toEqual(['done: Zadanie: otázka | mistral-test', 'running: Píšem odpoveď']);
  });

  it('zhrnutie starších správ a výmena modelu sú viditeľné a nezastavia bežiaci krok', () => {
    const steps = run([start, { type: 'intent_selected', intent: 'create' }, { type: 'context_update', state: 'summarizing', summarizedTurns: 6, summaryCalls: 0 },
      { type: 'context_update', state: 'ready', summarizedTurns: 6, summaryCalls: 1 }, { type: 'provider_update', reason: 'fallback', provider: 'P', model: 'm2', attempt: 2, maxAttempts: 3, message: 'x' }]);
    expect(view(steps)).toEqual(['done: Zadanie: nová appka | mistral-test', 'done: Staršie správy zhrnuté | 6 správ', 'warn: Prepínam na iný model | P · m2', 'running: Pripravujem plán']);
  });

  it('výmena modelu ešte pred rozpoznaním zadania nezmizne a čas beží od začiatku', () => {
    const steps = run([start, { type: 'provider_update', reason: 'retry', provider: 'P', model: 'm', attempt: 2, maxAttempts: 3, message: 'x' }, { type: 'intent_selected', intent: 'create' }], index => 1000 + index * 1000);
    expect(view(steps)).toEqual(['warn: Opakujem volanie modelu (2/3) | P · m', 'done: Zadanie: nová appka | mistral-test', 'running: Pripravujem plán']);
    render(<ActivityTimeline steps={settleActivity(steps, 'done', 11_000)!} live={false} />);
    expect(screen.getByRole('button')).toHaveTextContent('3 kroky · 10 s');
  });

  it('neplatné súbory, chyba a zastavenie sú priznané, nikdy nie hotové', () => {
    const base = run([start, { type: 'intent_selected', intent: 'create' }, { type: 'plan', plan }]);
    expect(view(applyActivity(base, { type: 'validation', result: { ok: false, errors: [{ path: 'a', message: 'b', code: 'schema' }] } }, 9)).at(-1)).toBe('failed: Súbory neprešli kontrolou | 1 chyba');
    expect(view(applyActivity(base, { type: 'error', code: 'x', message: 'tajný detail', retriable: true }, 9))).not.toContain('tajný detail');
    expect(view(applyActivity(base, { type: 'error', code: 'x', message: 'tajný detail', retriable: true }, 9)).at(-1)).toMatch(/^failed: /);
    expect(view(applyActivity(base, { type: 'cancelled', runId: 'r' }, 9)).at(-1)).toMatch(/^stopped: /);
    expect(view(settleActivity(base, 'failed', 9)!).at(-1)).toMatch(/^failed: /);
    expect(settleActivity(undefined, 'failed', 9)).toBeUndefined();
  });

  it('súbor hotový bez ohláseného začiatku nechýba; ohlásený, ale nedodaný sa netvári ako napísaný', () => {
    const steps = run([start, { type: 'intent_selected', intent: 'create' }, { type: 'plan', plan }, { type: 'file_started', path: 'nedodany.ts', action: 'create' },
      { type: 'file_done', path: 'navyse.ts', action: 'create', bytes: 5 }, { type: 'validation', result: { ok: true, errors: [] } }]);
    expect(view(steps)).toEqual(['done: Zadanie: nová appka | mistral-test', 'done: Plán pripravený | 2 kroky, 2 súbory', 'done: Napísané | navyse.ts · 5 B', 'running: Overujem kód']);
  });

  it('opakovaná udalosť nepridá súbor dvakrát a dlhý beh má strop', () => {
    const file: AgentEvent = { type: 'file_started', path: 'a.ts', action: 'create' };
    expect(run([start, file, file]).filter(step => step.path === 'a.ts')).toHaveLength(1);
    const long = run([start, ...Array.from({ length: 500 }, (): AgentEvent => ({ type: 'provider_update', reason: 'retry', provider: 'P', model: 'm', attempt: 2, maxAttempts: 3, message: 'x' }))]);
    expect(long.length).toBeLessThanOrEqual(120);
    expect(long.at(-1)?.state).toBe('running');
  });
});

describe('zobrazenie priebehu', () => {
  const steps = run([start, { type: 'intent_selected', intent: 'create' }, { type: 'plan', plan }, { type: 'file_started', path: 'src/App.tsx', action: 'create' }]);
  it('počas behu je rozbalený a hlavička hovorí, čo sa práve robí', () => {
    render(<ActivityTimeline steps={steps} live />);
    const toggle = screen.getByRole('button', { expanded: true });
    expect(toggle).toHaveTextContent('Píšem src/App.tsx');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    fireEvent.click(toggle);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
  it('po skončení sa zbalí a ukáže počet krokov a skutočný čas', () => {
    render(<ActivityTimeline steps={settleActivity(steps, 'done', 14_000)!} live={false} />);
    expect(screen.getByRole('button', { expanded: false })).toHaveTextContent('3 kroky · 14 s');
  });
  it('po obnovení stránky sa nedokončený krok netvári, že beží', () => {
    render(<ActivityTimeline steps={steps} live={false} />);
    expect(screen.getByRole('button')).toHaveTextContent('Prerušené');
    fireEvent.click(screen.getByRole('button'));
    expect(document.querySelector('[data-state="running"]')).toBeNull();
  });
  it('bez známych časov čas neukazuje', () => {
    render(<ActivityTimeline steps={run([start, { type: 'done', runId: 'r', summary: '' }], () => undefined)} live={false} />);
    expect(screen.getByRole('button').textContent).toBe('1 krok');
  });
});

describe('zapojenie do generovania', () => {
  beforeEach(() => { useStore.getState().newProject(); vi.mocked(streamAgentEvents).mockReset(); useStore.setState({ model: 'AI (Mistral)', edEditing: false }); });
  const activity = () => useStore.getState().messages.at(-1)?.activity ?? [];
  it('výpadok siete označí bežiaci krok ako zlyhaný', async () => {
    vi.mocked(streamAgentEvents).mockImplementation(async function* () { yield start; yield { type: 'intent_selected', intent: 'explain' }; throw new NetworkError(true); });
    await useStore.getState().generateWithAi('Vysvetli', 'auto');
    expect(view(activity()).at(-1)).toMatch(/^failed: /);
  });
  it('zastavenie označí bežiaci krok ako zastavený', async () => {
    vi.mocked(streamAgentEvents).mockImplementation(async function* (_input, signal) { yield start; yield { type: 'intent_selected', intent: 'explain' }; await new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true })); });
    const work = useStore.getState().generateWithAi('Vysvetli', 'auto');
    await vi.waitFor(() => expect(activity()).toHaveLength(2));
    useStore.getState().cancelAiRun();
    await work;
    expect(view(activity()).at(-1)).toMatch(/^stopped: /);
  });
});
