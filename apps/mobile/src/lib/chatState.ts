import type { AgentEvent, GeneratedFile, GenerateInput, Plan } from './agentTypes';

/* Čistý stav konverzácie: udalosti zo streamu -> to, čo kreslí obrazovka Chat.
   Bez React importov, aby sa dal testovať v Node. */

export type TurnStatus = 'streaming' | 'done' | 'error' | 'cancelled';
export type StepState = 'pending' | 'running' | 'done';

export interface TurnFile {
  path: string;
  action: GeneratedFile['action'];
  state: 'writing' | 'done';
  bytes?: number;
}

export interface Turn {
  id: string;
  prompt: string;
  status: TurnStatus;
  model?: string;
  notice?: string;
  plan?: Plan;
  steps: Record<string, StepState>;
  files: TurnFile[];
  text: string;
  validationErrors: string[];
  summary?: string;
  error?: string;
}

export function newTurn(id: string, prompt: string): Turn {
  return { id, prompt, status: 'streaming', steps: {}, files: [], text: '', validationErrors: [] };
}

function upsertFile(files: TurnFile[], next: TurnFile): TurnFile[] {
  const index = files.findIndex(file => file.path === next.path);
  if (index === -1) return [...files, next];
  const copy = files.slice();
  copy[index] = { ...copy[index], ...next };
  return copy;
}

export function reduceTurn(turn: Turn, event: AgentEvent): Turn {
  switch (event.type) {
    case 'run_started':
      return { ...turn, model: event.route?.model ?? event.model };
    case 'provider_update':
      return { ...turn, model: event.model, notice: event.message };
    case 'context_update':
      return { ...turn, notice: event.state === 'summarizing' ? 'Zhŕňam starší kontext…' : undefined };
    case 'intent_selected':
      return turn;
    case 'plan': {
      const steps: Record<string, StepState> = {};
      for (const step of event.plan.steps) steps[step.id] = turn.steps[step.id] ?? 'pending';
      return { ...turn, plan: event.plan, steps };
    }
    case 'plan_step':
      return { ...turn, steps: { ...turn.steps, [event.stepId]: event.state } };
    case 'file_started':
      return { ...turn, files: upsertFile(turn.files, { path: event.path, action: event.action, state: 'writing' }) };
    case 'file_done':
      return { ...turn, files: upsertFile(turn.files, { path: event.path, action: event.action, state: 'done', bytes: event.bytes }) };
    case 'text_delta':
      return { ...turn, text: turn.text + event.delta };
    case 'validation':
      return { ...turn, validationErrors: event.result.errors.map(error => `${error.path}: ${error.message}`) };
    case 'stage':
      return event.summary ? { ...turn, summary: event.summary } : turn;
    case 'done': {
      const steps: Record<string, StepState> = {};
      for (const id of Object.keys(turn.steps)) steps[id] = 'done';
      return { ...turn, status: 'done', steps, summary: event.summary || turn.summary, notice: undefined };
    }
    case 'error':
      return { ...turn, status: 'error', error: event.message, notice: undefined };
    case 'cancelled':
      return { ...turn, status: 'cancelled', notice: undefined };
  }
}

/** Súbory projektu po aplikovaní `stage` udalosti (create/modify prepíše, delete zmaže). */
export function applyStage(project: Record<string, string>, files: GeneratedFile[]): Record<string, string> {
  const next = { ...project };
  for (const file of files) {
    if (file.action === 'delete') delete next[file.path];
    else next[file.path] = file.content;
  }
  return next;
}

const CONTEXT_FILE_LIMIT = 40;
const CONTEXT_FILE_MAX_CHARS = 120_000;
const HISTORY_LIMIT = 20;

/** Telo ďalšej požiadavky: prvý prompt vytvára, ďalšie iterujú nad doterajšími súbormi. */
export function buildGenerateInput(
  projectId: string,
  prompt: string,
  project: Record<string, string>,
  previousPrompts: string[],
): GenerateInput {
  const files = Object.entries(project)
    .filter(([, content]) => content.length <= CONTEXT_FILE_MAX_CHARS)
    .slice(0, CONTEXT_FILE_LIMIT)
    .map(([path, content]) => ({ path, content }));
  const history = previousPrompts
    .slice(-HISTORY_LIMIT)
    .map((text, index) => ({ v: index + 1, prompt: text.slice(0, 300) }));
  return {
    projectId,
    prompt,
    mode: files.length === 0 ? 'create' : 'auto',
    context: { files, history },
  };
}
