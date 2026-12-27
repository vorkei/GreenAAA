import { createZip } from './zip';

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
