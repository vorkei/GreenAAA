import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { PROJECT_TSCONFIG_JSON, PROJECT_VITE_CONFIG } from '../../shared/projectConfig';
import type { EvalStatus } from './results';

export type Locale = 'sk' | 'cs' | 'en';
export type FixtureKind = 'edit' | 'repair';
export type BuildState = 'PASS' | 'FAIL';
export type FixtureSolution = {
  files: Record<string, string>;
  steps?: EvalStatus[];
  build?: BuildState;
};

export type FixtureDefinition = {
  id: string;
  kind: FixtureKind;
  locale: Locale;
  title: string;
  baselineId: string;
  app: string;
  types?: string;
  data?: string;
  styles?: string;
  files?: Record<string, string>;
  reference?: Record<string, string>;
  referenceAlt?: Record<string, string>;
  broken?: Record<string, string>;
  /** Additional correct (reference-*) or broken (broken-*) solutions. */
  solutions?: Record<string, FixtureSolution>;
  viteConfig?: string;
  tsconfig?: string;
  main?: string;
  expectedProjectBuild?: BuildState;
  expectedProjectFailures?: number[];
  expectedProjectSteps?: EvalStatus[];
  expectedBrokenSteps?: EvalStatus[];
};

export type FixtureFileHash = { path: string; sha256: string };

const PACKAGE_VERSIONS = {
  dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },
  devDependencies: {
    '@types/react': '^18.3.12',
    '@types/react-dom': '^18.3.1',
    typescript: '~5.6.2',
    vite: '^6.0.5',
  },
} as const;

const MAIN = `import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
`;

const STORAGE_HOOK = `import { useEffect, useState } from 'react';

export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? initial : JSON.parse(raw) as T;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be unavailable in a sandboxed preview.
    }
  }, [key, value]);

  return [value, setValue] as const;
}
`;

const HEADER = `import type { ReactNode } from 'react';

export function AppHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="app-header">
      <div>
        <p className="eyebrow">VORKEI</p>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}
`;

const STATUS = `import type { ReactNode } from 'react';

export function StatusMessage({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p className={error ? 'message error' : 'message'} role={error ? 'alert' : 'status'}>{children}</p>;
}
`;

const CSS = `:root {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: #18181b;
  background: #f4f4f5;
  font-synthesis: none;
}
* { box-sizing: border-box; }
body { margin: 0; min-width: 320px; }
button, input, select, textarea { font: inherit; min-height: 44px; }
button { cursor: pointer; }
button:disabled { cursor: not-allowed; opacity: .6; }
button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, a:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 3px;
}
.app { width: min(1100px, 100%); margin: 0 auto; padding: 24px 16px 48px; }
.app-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
.app-header h1 { margin: 0; font-size: clamp(1.75rem, 4vw, 2.5rem); line-height: 1.15; }
.eyebrow { margin: 0 0 4px; color: #52525b; font-size: .75rem; font-weight: 700; letter-spacing: .12em; }
.panel { background: #fff; border: 1px solid #d4d4d8; border-radius: 12px; padding: 16px; margin: 16px 0; }
.row { display: flex; gap: 12px; align-items: end; flex-wrap: wrap; }
.field { display: grid; gap: 6px; min-width: min(100%, 160px); }
.field label, label { font-weight: 650; }
input, select, textarea { border: 1px solid #71717a; border-radius: 8px; padding: 8px 10px; background: #fff; color: #18181b; }
button { border: 1px solid #18181b; border-radius: 8px; padding: 8px 14px; background: #18181b; color: #fff; }
button.secondary { background: #fff; color: #18181b; }
.list { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
.list li { background: #fff; border: 1px solid #d4d4d8; border-radius: 8px; padding: 12px; overflow-wrap: anywhere; }
.message { min-height: 24px; margin: 12px 0; color: #3f3f46; }
.message.error { color: #b91c1c; font-weight: 650; }
.muted { color: #52525b; }
.metric { font-size: 1.5rem; font-weight: 750; }
.table-wrap { max-width: 100%; overflow-x: auto; }
table { border-collapse: collapse; width: 100%; }
th, td { padding: 10px; border-bottom: 1px solid #d4d4d8; text-align: left; }
@media (max-width: 600px) {
  .app { padding: 16px 16px 32px; }
  .app-header { align-items: flex-start; }
  .row { align-items: stretch; }
  .row > * { flex: 1 1 140px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition: none !important; animation: none !important; }
}
`;

function hash(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

function hashes(files: Record<string, string>): FixtureFileHash[] {
  return Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).map(([path, content]) => ({ path, sha256: hash(content) }));
}

function withoutModelHints(content: string): string {
  return content.replace(/\s+data-testid\s*=\s*(?:"[^"]*"|'[^']*'|\{[^}]*\})/g, '');
}

function projectFiles(definition: FixtureDefinition): Record<string, string> {
  const pkg = {
    name: `vorkei-eval-${definition.id}`,
    private: true,
    version: '1.0.0',
    type: 'module',
    scripts: { dev: 'vite', build: 'tsc --noEmit && vite build' },
    ...PACKAGE_VERSIONS,
  };
  const files: Record<string, string> = {
    'package.json': `${JSON.stringify(pkg, null, 2)}\n`,
    'index.html': `<!doctype html>\n<html lang="${definition.locale}">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${definition.title}</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`,
    'tsconfig.json': definition.tsconfig ?? PROJECT_TSCONFIG_JSON,
    'vite.config.ts': definition.viteConfig ?? PROJECT_VITE_CONFIG,
    'src/main.tsx': definition.main ?? MAIN,
    'src/App.tsx': definition.app,
    'src/types.ts': definition.types ?? 'export type FixtureId = string;\n',
    'src/data.ts': definition.data ?? 'export const initialData = {};\n',
    'src/usePersistentState.ts': STORAGE_HOOK,
    'src/components/AppHeader.tsx': HEADER,
    'src/components/StatusMessage.tsx': STATUS,
    'src/styles.css': CSS + (definition.styles ?? ''),
    ...(definition.files ?? {}),
  };
  return Object.fromEntries(Object.entries(files).map(([path, content]) => [path, withoutModelHints(content)]));
}

export function fixtureDocument(definition: FixtureDefinition, root: string) {
  const files = projectFiles(definition);
  const reference = definition.reference ?? {};
  const referenceAlt = definition.referenceAlt ?? {};
  const broken = definition.broken ?? {};
  const repair = definition.kind === 'repair';
  const projectSteps = definition.expectedProjectSteps ?? [];
  const passingSteps = projectSteps.map(() => 'PASS' as const);
  const groups: Record<string, Record<string, string>> = {
    ...(Object.keys(reference).length ? { reference } : {}),
    ...(Object.keys(referenceAlt).length ? { 'reference-alt': referenceAlt } : {}),
    ...(Object.keys(broken).length ? { broken } : {}),
  };
  for (const [mode, solution] of Object.entries(definition.solutions ?? {})) {
    if (mode === 'project' || groups[mode]) throw new Error(`${definition.id}: duplicate solution mode ${mode}`);
    groups[mode] = solution.files;
  }

  const modes: Record<string, { build: BuildState; steps: EvalStatus[] }> = {};
  if (projectSteps.length) {
    modes.project = { build: definition.expectedProjectBuild ?? 'PASS', steps: projectSteps };
    for (const [mode, group] of Object.entries(groups)) {
      if (!Object.keys(group).length) continue;
      const extra = definition.solutions?.[mode];
      const inferred = mode.startsWith('broken')
        ? definition.expectedBrokenSteps ?? passingSteps
        : passingSteps;
      modes[mode] = { build: extra?.build ?? 'PASS', steps: extra?.steps ?? inferred };
    }
  }
  const solutionFiles = Object.fromEntries(
    Object.entries(groups).filter(([, group]) => Object.keys(group).length).map(([mode, group]) => [mode, hashes(group)]),
  );
  const document = {
    id: definition.id,
    baseline: { id: definition.baselineId },
    locale: definition.locale,
    kind: definition.kind,
    title: definition.title,
    expectedState: repair ? 'REPAIR_PROJECT_FAIL_REFERENCE_PASS' : 'EDIT_BASELINE_NEW_CHECKS_FAIL',
    expected: repair ? {
      projectBuild: definition.expectedProjectBuild ?? 'PASS',
      referenceBuild: 'PASS',
      projectBrowser: 'FAIL',
      referenceBrowser: 'PASS',
      projectFailures: definition.expectedProjectFailures ?? [0],
      ...(projectSteps.length ? { modes } : {}),
    } : {
      projectBuild: 'PASS',
      referenceBuild: Object.keys(reference).length ? 'PASS' : 'NOT TESTED',
      referenceAltBuild: Object.keys(referenceAlt).length ? 'PASS' : 'NOT TESTED',
      brokenBuild: Object.keys(broken).length ? 'PASS' : 'NOT TESTED',
      projectRegression: 'PASS',
      projectNew: 'FAIL',
      referenceBrowser: Object.keys(reference).length ? 'PASS' : 'NOT TESTED',
      referenceAltBrowser: Object.keys(referenceAlt).length ? 'PASS' : 'NOT TESTED',
      brokenBrowser: Object.keys(broken).length ? 'FAIL' : 'NOT TESTED',
      ...(projectSteps.length ? { modes } : {}),
    },
    files: hashes(files),
    solutionFiles,
    ...(Object.keys(reference).length ? { referenceFiles: hashes(reference) } : {}),
    ...(Object.keys(referenceAlt).length ? { referenceAltFiles: hashes(referenceAlt) } : {}),
    ...(Object.keys(broken).length ? { brokenFiles: hashes(broken) } : {}),
  };
  return { files, groups, document, root };
}

function writeIfChanged(target: string, content: string): void {
  mkdirSync(dirname(target), { recursive: true });
  if (!existsSync(target) || readFileSync(target, 'utf8') !== content) writeFileSync(target, content);
}

export function writeFixture(definition: FixtureDefinition, fixturesRoot: string): void {
  const root = resolve(fixturesRoot, definition.id);
  const { files, groups: solutionGroups, document } = fixtureDocument(definition, root);
  const fileCount = Object.keys(files).length;
  if (fileCount < 6 || fileCount > 15) throw new Error(`${definition.id}: expected 6..15 project files, got ${fileCount}`);
  const groups = { project: files, ...solutionGroups };
  for (const [folder, group] of Object.entries(groups)) {
    const folderRoot = resolve(root, folder);
    for (const [path, content] of Object.entries(group)) {
      const target = resolve(folderRoot, path);
      if (!target.startsWith(`${folderRoot}/`)) throw new Error(`${definition.id}: unsafe path ${folder}/${path}`);
      writeIfChanged(target, content);
    }
  }
  mkdirSync(root, { recursive: true });
  writeIfChanged(join(root, 'fixture.json'), `${JSON.stringify(document, null, 2)}\n`);
}

export function allProjectFiles(definition: FixtureDefinition): Record<string, string> {
  return projectFiles(definition);
}
