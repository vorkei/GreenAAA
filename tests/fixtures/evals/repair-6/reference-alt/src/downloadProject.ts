import { createZip } from './zip';

const packageJson = {
  name: 'pokus',
  private: true,
  type: 'module',
  scripts: { dev: 'vite', build: 'tsc --noEmit && vite build' },
  dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },
  devDependencies: { '@types/react': '^18.3.12', '@types/react-dom': '^18.3.1', '@vitejs/plugin-react': '^4.3.4', typescript: '~5.6.2', vite: '^6.0.5' },
};

const tsconfig = {
  compilerOptions: { target: 'ES2020', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, noEmit: true, skipLibCheck: true, lib: ['ES2020', 'DOM', 'DOM.Iterable'] },
  include: ['src'],
};

const viteConfig = "import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({ plugins: [react()] });\n";

export function downloadProject(files: Record<string, string>) {
  const complete: Record<string, string> = { ...files, 'package.json': JSON.stringify(packageJson, null, 2), 'tsconfig.json': JSON.stringify(tsconfig, null, 2), 'vite.config.ts': viteConfig };
  const blob = createZip(Object.fromEntries(Object.entries(complete).map(([path, content]) => ['pokus/' + path, content])));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'pokus.zip';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
