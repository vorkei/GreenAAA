/* Typy SSE udalostí z LOV-DEVIL enginu (POST /api/agent/generate).
   Zdroj pravdy: server/agent/schemas.ts (AgentEventSchema). Pri zmene servera uprav aj tu. */

export type FileAction = 'create' | 'modify' | 'delete';

export interface PlanStep {
  id: string;
  title: string;
  detail?: string;
}

export interface Plan {
  summary: string;
  steps: PlanStep[];
  filesPlanned: string[];
}

export interface GeneratedFile {
  path: string;
  content: string;
  action: FileAction;
}

export interface ValidationError {
  path: string;
  message: string;
  code: string;
}

export type AgentEvent =
  | { type: 'run_started'; runId: string; model: string; route?: { model: string; reason: string } }
  | { type: 'provider_update'; reason: 'retry' | 'fallback'; provider: string; model: string; attempt: number; maxAttempts: number; message: string }
  | { type: 'context_update'; state: 'summarizing' | 'ready'; summarizedTurns: number; summaryCalls: number }
  | { type: 'intent_selected'; intent: 'create' | 'iterate' | 'fix' | 'explain' }
  | { type: 'plan'; plan: Plan }
  | { type: 'plan_step'; stepId: string; state: 'running' | 'done' }
  | { type: 'file_started'; path: string; action: FileAction }
  | { type: 'file_done'; path: string; bytes: number; action: FileAction }
  | { type: 'text_delta'; delta: string }
  | { type: 'validation'; result: { ok: boolean; errors: ValidationError[] } }
  | { type: 'stage'; files: GeneratedFile[]; editMode?: 'patch'; summary?: string }
  | { type: 'done'; runId: string; summary: string }
  | { type: 'error'; code: string; message: string; retriable: boolean }
  | { type: 'cancelled'; runId: string };

export const AGENT_EVENT_TYPES: ReadonlySet<AgentEvent['type']> = new Set([
  'run_started', 'provider_update', 'context_update', 'intent_selected', 'plan', 'plan_step',
  'file_started', 'file_done', 'text_delta', 'validation', 'stage', 'done', 'error', 'cancelled',
]);

export type GenerateMode = 'create' | 'iterate' | 'fix' | 'explain' | 'auto';

/** Telo požiadavky; zodpovedá GenerateRequestSchema na serveri. */
export interface GenerateInput {
  projectId: string;
  prompt: string;
  mode?: GenerateMode;
  modelId?: string;
  context?: {
    projectTitle?: string;
    files?: { path: string; content: string }[];
    history?: { v: number; prompt: string }[];
  };
}

export function isTerminal(event: AgentEvent): boolean {
  return event.type === 'done' || event.type === 'error' || event.type === 'cancelled';
}
