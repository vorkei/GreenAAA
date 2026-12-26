/* Povinné konfiguračné súbory každého vygenerovaného Vite projektu.
   Generátor ich nemusí vytvoriť (plán ich často nevypíše), takže bez nich by ZIP nebol spustiteľný.
   Obsah je rovnaký ako v src/templates/factory.ts. */
export const REQUIRED_SCAFFOLD: ReadonlyArray<{ path: string; content: string }> = [
  {
    path: 'tsconfig.json',
    content: JSON.stringify({
      compilerOptions: { target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true },
      include: ['src'],
    }, null, 2) + '\n',
  },
  { path: 'vite.config.ts', content: 'import { defineConfig } from "vite";\nexport default defineConfig({});\n' },
];

/** Doplní chýbajúce povinné súbory; existujúce vygenerované súbory nemení. */
export function withRequiredScaffold<T extends { path: string; content: string }>(files: T[]): Array<T | { path: string; content: string; action: 'create' }> {
  const present = new Set(files.map(f => f.path));
  const missing = REQUIRED_SCAFFOLD.filter(s => !present.has(s.path)).map(s => ({ ...s, action: 'create' as const }));
  return [...files, ...missing];
}
