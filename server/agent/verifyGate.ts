import { verifyTypes } from './verify';
import { requestBuildPatch, PatchError } from './patches';
import { validateFiles as validateProjectFiles } from '../sandbox/policy';
import type { AIProvider } from '../providers/types';

/* Brána pred stage/done: typová kontrola, potom sandbox build. Pri chybe najviac `maxRepairs`
   cielených opráv cez requestBuildPatch. Pri úprave (editing) blokujú iba NOVÉ chyby oproti
   pôvodnému projektu. Ak sa nepodarí, vráti reason a volajúci nevydá stage ani done. */

export type ProjectFile = { path: string; content: string };
export type BuildCheck = (files: ProjectFile[], signal?: AbortSignal) => Promise<{ ok: boolean; errors: Array<{ file: string; message: string }> }>;
export type GateFile = { path: string; content: string; action: 'create' | 'modify' | 'delete' };
export type GateResult = { ok: true; files: GateFile[]; repairs: number } | { ok: false; reason: string };

const key = (d: { file: string; code: number; message: string }) => `${d.file}|${d.code}|${d.message}`;

function mergeProject(base: ProjectFile[], changes: GateFile[]): ProjectFile[] {
  const map = new Map(base.map(f => [f.path, f.content] as const));
  for (const f of changes) { if (f.action === 'delete') map.delete(f.path); else map.set(f.path, f.content); }
  return [...map].map(([path, content]) => ({ path, content }));
}

function diffProject(base: ProjectFile[], project: ProjectFile[]): GateFile[] {
  const before = new Map(base.map(f => [f.path, f.content] as const));
  const after = new Map(project.map(f => [f.path, f.content] as const));
  const out: GateFile[] = [];
  for (const [path, content] of after) {
    if (!before.has(path)) out.push({ path, content, action: 'create' });
    else if (before.get(path) !== content) out.push({ path, content, action: 'modify' });
  }
  for (const path of before.keys()) if (!after.has(path)) out.push({ path, content: '', action: 'delete' });
  return out;
}

export async function verifyBeforeDone(args: {
  files: GateFile[];
  base: ProjectFile[];
  provider: AIProvider;
  signal?: AbortSignal;
  buildCheck?: BuildCheck;
  maxRepairs?: number;
}): Promise<GateResult> {
  const maxRepairs = args.maxRepairs ?? 2;
  const editing = args.base.length > 0;
  const baseline = editing ? new Set((await verifyTypes(args.base)).fatal.map(key)) : new Set<string>();
  let files = args.files;
  let repairs = 0;
  for (;;) {
    args.signal?.throwIfAborted();
    const project = mergeProject(args.base, files);
    let problems: Array<{ file: string; message: string }> = [];
    try {
      const types = await verifyTypes(project);
      problems = types.fatal.filter(d => !baseline.has(key(d))).map(d => ({ file: d.file, message: `TS${d.code} ${d.message}` }));
      if (!problems.length && args.buildCheck) {
        const build = await args.buildCheck(project, args.signal);
        if (!build.ok) problems = build.errors.length ? build.errors : [{ file: '-', message: 'build zlyhal' }];
      }
    } catch (error) {
      if (args.signal?.aborted) throw error;
      return { ok: false, reason: 'Overenie typov alebo buildu zlyhalo; výstup nebol uložený.' };
    }
    if (problems.length) console.error('[verify-gate TEMP-DIAG]', JSON.stringify(problems.slice(0, 5)).slice(0, 1500)); // TEMP-DIAG
    if (!problems.length) return { ok: true, files, repairs };
    if (repairs >= maxRepairs) {
      return { ok: false, reason: `Overenie zlyhalo po ${repairs} opravách: ${problems.slice(0, 3).map(p => `${p.file}: ${p.message}`).join('; ')}`.slice(0, 400) };
    }
    repairs++;
    try {
      const patch = await requestBuildPatch(args.provider, project, problems.slice(0, 20), { signal: args.signal });
      const candidate = new Map(project.map(f => [f.path, f] as const));
      for (const f of patch.files) {
        if (f.action === 'delete') candidate.delete(f.path);
        else candidate.set(f.path, { path: f.path, content: f.content });
      }
      const next = [...candidate.values()];
      if (validateProjectFiles(next as never).length) throw new PatchError();
      files = diffProject(args.base, next);
    } catch (error) {
      if (args.signal?.aborted) throw error;
      return { ok: false, reason: 'Oprava zlyhala; výstup nebol uložený, projekt zostáva v poslednom funkčnom stave.' };
    }
  }
}

export { diffProject, mergeProject };
