import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { AppHeader } from './components/AppHeader';
import { projectFiles } from './data';
import { downloadProject } from './downloadProject';

export function App() {
  return (
    <main className="app">
      <AppHeader title="Můj projekt">
        <button type="button" onClick={() => downloadProject(projectFiles)}>Stáhnout ZIP</button>
      </AppHeader>
      <section className="panel" aria-label="Náhled">
        <h2>Pokus</h2>
        <p>Náhled projektu běží přímo tady.</p>
      </section>
      <section className="panel" aria-label="Soubory">
        <p>Soubory projektu</p>
        <ul className="list">{Object.keys(projectFiles).map(path => <li key={path}>{path}</li>)}</ul>
      </section>
    </main>
  );
}
`;

const data = `export const projectFiles: Record<string, string> = {
  'index.html': '<!doctype html>\\n<html lang="cs">\\n<head><meta charset="UTF-8" /><title>Pokus</title></head>\\n<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>\\n</html>\\n',
  'src/main.tsx': "import { createRoot } from 'react-dom/client';\\nimport { App } from './App';\\n\\ncreateRoot(document.getElementById('root')!).render(<App />);\\n",
  'src/App.tsx': "import { useState } from 'react';\\n\\nexport function App() {\\n  const [count, setCount] = useState(0);\\n  return <main><h1>Pokus</h1><button onClick={() => setCount(count + 1)}>Kliknuto {count}</button></main>;\\n}\\n",
};
`;

const zip = `const encoder = new TextEncoder();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZip(files: Record<string, string>): Blob {
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = encoder.encode(path);
    const body = encoder.encode(content);
    const common = new DataView(new ArrayBuffer(26));
    common.setUint16(0, 20, true);
    common.setUint16(2, 0x0800, true);
    common.setUint16(8, 0x21, true);
    common.setUint32(10, crc32(body), true);
    common.setUint32(14, body.length, true);
    common.setUint32(18, body.length, true);
    common.setUint16(22, name.length, true);
    const shared = new Uint8Array(common.buffer);
    const entry = new Uint8Array(46);
    const view = new DataView(entry.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, 20, true);
    entry.set(shared, 6);
    view.setUint32(42, offset, true);
    parts.push(new Uint8Array([0x50, 0x4b, 3, 4]), shared, name, body);
    directory.push(entry, name);
    offset += 30 + name.length + body.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  const count = Object.keys(files).length;
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, count, true);
  end.setUint16(10, count, true);
  end.setUint32(12, directory.reduce((sum, part) => sum + part.length, 0), true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, new Uint8Array(end.buffer)] as BlobPart[], { type: 'application/zip' });
}
`;

const download = `import { createZip } from './zip';

const packageJson = {
  name: 'pokus',
  private: true,
  type: 'module',
  scripts: { dev: 'vite', build: 'tsc --noEmit && vite build' },
  dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },
};

export function downloadProject(files: Record<string, string>) {
  const blob = createZip({ ...files, 'package.json': JSON.stringify(packageJson, null, 2) });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'pokus.zip';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
`;

const tools = `  dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },
  devDependencies: { '@types/react': '^18.3.12', '@types/react-dom': '^18.3.1', typescript: '~5.6.2', vite: '^6.0.5' },
};

const tsconfig = {
  compilerOptions: { target: 'ES2020', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, noEmit: true, skipLibCheck: true, lib: ['ES2020', 'DOM', 'DOM.Iterable'] },
  include: ['src'],
};

const viteConfig = "import { defineConfig } from 'vite';\\n\\nexport default defineConfig({ esbuild: { jsx: 'automatic' } });\\n";
`;
const plainTools = `  dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },\n};\n`;
const plainZip = `createZip({ ...files, 'package.json': JSON.stringify(packageJson, null, 2) })`;
const fullZip = `createZip({ ...files, 'package.json': JSON.stringify(packageJson, null, 2), 'tsconfig.json': JSON.stringify(tsconfig, null, 2), 'vite.config.ts': viteConfig })`;
const reference = patch(download, [plainTools, tools], [plainZip, fullZip]);

const definition: FixtureDefinition = {
  id: 'repair-6', kind: 'repair', locale: 'cs', title: 'Stažený projekt', baselineId: 'R-6',
  data, app,
  files: { 'src/zip.ts': zip, 'src/downloadProject.ts': download },
  reference: { 'src/downloadProject.ts': reference },
  referenceAlt: { 'src/downloadProject.ts': patch(reference,
    [`typescript: '~5.6.2', vite`, `'@vitejs/plugin-react': '^4.3.4', typescript: '~5.6.2', vite`],
    [`"import { defineConfig } from 'vite';\\n\\nexport default defineConfig({ esbuild: { jsx: 'automatic' } });\\n"`, `"import { defineConfig } from 'vite';\\nimport react from '@vitejs/plugin-react';\\n\\nexport default defineConfig({ plugins: [react()] });\\n"`],
    [`  const blob = ${fullZip};`, `  const complete: Record<string, string> = { ...files, 'package.json': JSON.stringify(packageJson, null, 2), 'tsconfig.json': JSON.stringify(tsconfig, null, 2), 'vite.config.ts': viteConfig };
  const blob = createZip(Object.fromEntries(Object.entries(complete).map(([path, content]) => ['pokus/' + path, content])));`]) },
  broken: { 'src/downloadProject.ts': patch(reference, [`  devDependencies: { '@types/react': '^18.3.12', '@types/react-dom': '^18.3.1', typescript: '~5.6.2', vite: '^6.0.5' },\n`, '']) },
  solutions: {
    'broken-source': {
      files: { 'src/downloadProject.ts': patch(reference, [`createZip({ ...files,`, `createZip({ ...files, 'src/App.tsx': "export function App() { return <main><h1>Projekt</h1></main>; }\\n",`]) },
      steps: ['PASS', 'FAIL', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['FAIL', 'NOT TESTED', 'PASS'],
};

export default definition;
