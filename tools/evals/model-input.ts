import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export type ModelFile = { path: string; content: string };
export type ModelInput = { prompt: string; files: ModelFile[] };

function walk(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

export function createModelInput(prompt: string, projectRoot: string): ModelInput {
  const root = resolve(projectRoot);
  const files = walk(root).map(path => ({
    path: relative(root, path).split('\\').join('/'),
    content: readFileSync(path, 'utf8'),
  })).sort((a, b) => a.path.localeCompare(b.path));
  return { prompt, files };
}

export function assertModelInputSafe(input: ModelInput, secrets: string[] = []): void {
  const forbiddenKeys = new Set(['baseline', 'cause', 'checks', 'reference', 'referenceFiles', 'reference-alt', 'referenceAlt', 'referenceAltFiles', 'broken', 'brokenFiles', 'solutions', 'solutionFiles', 'expected', 'expectedState', 'fixture']);
  const visit = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (forbiddenKeys.has(key) || /^(reference|broken)(-|[A-Z]|$)/.test(key)) throw new Error(`Model input contains forbidden field: ${key}`);
      visit(child);
    }
  };
  visit(input);
  for (const file of input.files) {
    if (/data-testid|app-ready/.test(file.content)) throw new Error(`Model input contains a test marker in ${file.path}`);
  }
  const serialized = JSON.stringify(input);
  for (const secret of secrets) {
    if (secret && serialized.includes(secret)) throw new Error('Model input contains protected baseline or reference text');
  }
}

export function modelInputDigest(input: ModelInput): string {
  return createHash('sha256').update(JSON.stringify(input)).digest('hex');
}
