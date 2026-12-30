import { countFiles, pluralSk } from '../../../shared/plural';
import type { AgentEvent, GeneratedFile } from '../../services/ai/types';

/* Priebeh práce AI v chate. Každý krok vzniká iba zo skutočnej udalosti servera (AgentEvent);
   nič sa tu nedomýšľa časovačom ani odhadom. */
export type ActivityState = 'running' | 'done' | 'warn' | 'failed' | 'stopped';
export interface ActivityStep {
  state: ActivityState;
  label: string;
  detail?: string;
  /** Text, na ktorý sa krok zmení po dokončení. */
  doneLabel?: string;
  path?: string;
  intent?: string;
  /** Krok, ktorý iba vypĺňa čakanie na prvý súbor. */
  waiting?: boolean;
  startedAt?: number;
  endedAt?: number;
}

const MAX_STEPS = 120;
const INTENT: Record<string, string> = { create: 'nová appka', iterate: 'úprava', fix: 'oprava', explain: 'otázka' };
const FILE: Record<GeneratedFile['action'], [string, string]> = {
  create: ['Píšem', 'Napísané'], modify: ['Upravujem', 'Upravené'], delete: ['Mažem', 'Zmazané'],
};
const count = (n: number, forms: readonly [string, string, string]) => `${n} ${pluralSk(n, forms)}`;
const size = (bytes: number) => bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1).replace('.', ',')} kB`;

function finish(step: ActivityStep, state: ActivityState, now?: number): ActivityStep {
  if (step.state !== 'running') return step;
  return { ...step, state, label: state === 'done' ? step.doneLabel ?? step.label : step.label, endedAt: now };
}

/** Uzavrie bežiace kroky (koniec, chyba, zastavenie). Bezpečné volať opakovane. */
export function settleActivity(steps: ActivityStep[] | undefined, state: 'done' | 'failed' | 'stopped', now?: number): ActivityStep[] | undefined {
  return steps?.map(step => finish(step, state, now));
}

/** `now` chýba pri obnovení po načítaní stránky: skutočné časy vtedy nepoznáme, tak sa neukazujú. */
export function applyActivity(steps: ActivityStep[], event: AgentEvent, now?: number): ActivityStep[] {
  // Súbor, ktorý server ohlásil, ale nedodal, sa nesmie zmeniť na „Napísané“.
  const done = () => steps.filter(step => !(step.path && step.state === 'running')).map(step => finish(step, 'done', now));
  const running = (label: string, doneLabel: string, extra: Partial<ActivityStep> = {}): ActivityStep => ({ state: 'running', label, doneLabel, startedAt: now, ...extra });
  const finished = (state: ActivityState, label: string, detail?: string): ActivityStep => ({ state, label, ...(detail ? { detail } : {}), startedAt: now, endedAt: now });
  const intent = steps.find(step => step.intent)?.intent;
  const nextPhase = () => intent === 'explain' ? running('Píšem odpoveď', 'Odpoveď napísaná') : running('Pripravujem plán', 'Plán pripravený');
  const cap = (next: ActivityStep[]) => next.length > MAX_STEPS ? [next[0], ...next.slice(1 - MAX_STEPS)] : next;

  switch (event.type) {
    case 'run_started':
      return [running('Čítam zadanie', 'Zadanie prečítané', { detail: event.model })];
    case 'intent_selected': {
      // Zadanie nemusí byť prvé: pred ním môže byť upozornenie na opakovanie alebo výmenu modelu.
      const next = done().map(step => step.doneLabel === 'Zadanie prečítané' ? { ...step, label: `Zadanie: ${INTENT[event.intent]}`, intent: event.intent } : step);
      return [...next, event.intent === 'explain' ? running('Píšem odpoveď', 'Odpoveď napísaná') : running('Pripravujem plán', 'Plán pripravený')];
    }
    case 'context_update': {
      const turns = count(event.summarizedTurns, ['správa', 'správy', 'správ']);
      // Zhrnutie beží pred plánom, preto dočasne nahradí krok, ktorý ešte nezačal.
      if (event.state === 'summarizing') return [...steps.filter(step => step.state !== 'running' || step.path), running('Zhŕňam staršie správy', 'Staršie správy zhrnuté', { detail: turns })];
      return [...done(), nextPhase()];
    }
    case 'provider_update': {
      const note = finished('warn', event.reason === 'fallback' ? 'Prepínam na iný model' : `Opakujem volanie modelu (${event.attempt}/${event.maxAttempts})`, `${event.provider} · ${event.model}`);
      const at = steps.findIndex(step => step.state === 'running');
      return cap(at < 0 ? [...steps, note] : [...steps.slice(0, at), note, ...steps.slice(at)]);
    }
    case 'plan': {
      const detail = `${count(event.plan.steps.length, ['krok', 'kroky', 'krokov'])}, ${countFiles(event.plan.filesPlanned.length)}`;
      const planning = steps.some(step => step.state === 'running' && step.doneLabel === 'Plán pripravený');
      const next = planning ? steps.map(step => step.state === 'running' ? { ...finish(step, 'done', now), detail } : step) : [...done(), finished('done', 'Plán pripravený', detail)];
      return [...next, intent === 'iterate' || intent === 'fix' ? running('Pripravujem zmeny', 'Zmeny pripravené') : running('Pripravujem súbory', 'Súbory pripravené', { waiting: true })];
    }
    case 'file_started': {
      if (steps.some(step => step.path === event.path && step.state === 'running')) return steps;
      const [label, doneLabel] = FILE[event.action];
      const next = steps.filter(step => !(step.waiting && step.state === 'running')).map(step => step.path ? step : finish(step, 'done', now));
      return cap([...next, running(label, doneLabel, { path: event.path, detail: event.path })]);
    }
    case 'file_done': {
      // Server vie poslať hotový súbor aj bez ohláseného začiatku (model ho pridal do inej skupiny).
      const detail = event.action === 'delete' ? event.path : `${event.path} · ${size(event.bytes)}`;
      const file: ActivityStep = { ...finished('done', FILE[event.action][1], detail), path: event.path };
      const at = steps.findIndex(step => step.path === event.path);
      return at < 0 ? cap([...steps, file]) : steps.map((step, index) => index === at ? { ...file, startedAt: step.startedAt } : step);
    }
    case 'validation':
      return event.result.ok
        ? [...done(), running('Overujem kód', 'Kód overený')]
        : [...done(), finished('failed', 'Súbory neprešli kontrolou', count(event.result.errors.length, ['chyba', 'chyby', 'chýb']))];
    case 'stage':
      return steps.map(step => step.path ? step : finish(step, 'done', now));
    case 'done':
      return done();
    case 'error':
    case 'cancelled': {
      const state = event.type === 'error' ? 'failed' : 'stopped';
      if (steps.some(step => step.state === 'running' || step.state === state)) return steps.map(step => finish(step, state, now));
      return steps.length ? [...steps, finished(state, event.type === 'error' ? 'Úloha sa nedokončila' : 'Úloha zastavená')] : steps;
    }
    default:
      return steps;
  }
}
