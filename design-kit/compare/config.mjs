import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';

const here = path => fileURLToPath(new URL(path, import.meta.url));

/** Variant a is plain CSS, variant b is the official Tailwind plugin. Everything else is the same. */
export const config = (variant, outDir) => ({
  configFile: false,
  logLevel: 'error',
  root: here(`./${variant}`),
  base: './',
  cacheDir: here(`../node_modules/.vite-compare-${variant}`),
  resolve: { alias: { '#classes': here(`./${variant}/classes.ts`) } },
  esbuild: { jsx: 'automatic' },
  plugins: variant === 'b' ? [tailwindcss()] : [],
  build: { outDir: outDir ?? here(`../dist-compare/${variant}`), emptyOutDir: true },
});
