import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { MAX_FILES, MAX_FILE_BYTES, isSafePath, withinSizeLimits } from '../../server/security/pathGuard';
import { containsPotentialSecret } from '../../server/security/secrets';

export type ModelFile = { path: string; content: string };
export type ModelInput = { prompt: string; files: ModelFile[] };
export type FileHash = { path: string; sha256: string };

const rootFiles = new Set(['package.json', 'index.html', 'tsconfig.json', 'vite.config.ts']);
const privateFolder = /^(reference|broken|solutions?)(-|$)/i;

/** The message names the path and the reason only, never the content. */
function refuse(path: string, reason: string): never {
  throw new Error(`Model input refused: ${path}: ${reason}`);
}

function isPublicPath(path: string): boolean {
  if (rootFiles.has(path) || path === 'hooks/index.ts') return true; // hooks/index.ts is a part of the repair-1 task
  return isSafePath(path) && /^src\/.+\.(tsx?|css)$/.test(path) && !path.split('/').some(part => privateFolder.test(part));
}

function listFiles(root: string, folder = ''): string[] {
  const paths: string[] = [];
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const path = folder ? `${folder}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) refuse(path, 'link');
    if (entry.isDirectory()) paths.push(...listFiles(root, path));
    else if (entry.isFile()) paths.push(path);
    else refuse(path, 'not a regular file');
  }
  return paths;
}

function readPublicFile(root: string, path: string, sha256: string | undefined): ModelFile {
  if (!isPublicPath(path)) refuse(path, 'not allowed');
  const descriptor = openSync(join(root, path), constants.O_RDONLY | constants.O_NOFOLLOW);
  let bytes: Buffer;
  try {
    if (fstatSync(descriptor).size > MAX_FILE_BYTES) refuse(path, 'too large');
    bytes = readFileSync(descriptor);
  } finally { closeSync(descriptor); }
  let content: string;
  try { content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { return refuse(path, 'not text'); }
  if (content.includes('\0')) refuse(path, 'not text');
  if (containsPotentialSecret(content)) refuse(path, 'possible secret');
  // The manifest pins the whole file, so even one copied line of the solution is noticed.
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) refuse(path, 'differs from the manifest');
  return { path, content };
}

/** Reads exactly the files in the manifest. Anything unknown, changed or missing stops the run. */
export function createModelInput(prompt: string, projectRoot: string, manifest: FileHash[]): ModelInput {
  const root = resolve(projectRoot);
  if (lstatSync(root).isSymbolicLink()) refuse('project', 'link');
  const paths = listFiles(root);
  if (paths.length > MAX_FILES) refuse('project', 'too many files');
  const expected = new Map(manifest.map(file => [file.path, file.sha256]));
  const files = paths.map(path => readPublicFile(root, path, expected.get(path))).sort((a, b) => a.path.localeCompare(b.path));
  for (const path of expected.keys()) if (!paths.includes(path)) refuse(path, 'missing');
  if (!withinSizeLimits(files).ok) refuse('project', 'too large');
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
