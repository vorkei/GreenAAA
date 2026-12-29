import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string> };
const tokens = read('src/styles/tokens.css');
const forge = read('src/styles/forge.css');
const index = read('index.html');
const editor = read('src/features/workspace/SourceEditor.tsx');

describe('self-hosted Google Sans contract', () => {
  it('pins both Fontsource packages to 6.0.1', () => {
    expect(pkg.dependencies['@fontsource-variable/google-sans']).toBe('6.0.1');
    expect(pkg.dependencies['@fontsource-variable/google-sans-code']).toBe('6.0.1');
  });

  it('defines only latin and latin-ext normal variable faces', () => {
    expect(tokens.match(/@font-face/g)).toHaveLength(4);
    expect(tokens.match(/font-style:\s*normal/g)).toHaveLength(4);
    expect(tokens.match(/unicode-range:/g)).toHaveLength(4);
    expect(tokens.match(/font-display:\s*swap/g)).toHaveLength(4);
    expect(tokens).toContain('font-weight: 400 700;');
    expect(tokens).toContain('font-weight: 300 800;');
    for (const file of [
      'google-sans-latin-wght-normal.woff2',
      'google-sans-latin-ext-wght-normal.woff2',
      'google-sans-code-latin-wght-normal.woff2',
      'google-sans-code-latin-ext-wght-normal.woff2',
    ]) expect(tokens).toContain(file);
    expect(tokens).not.toMatch(/Geist|fonts\.googleapis\.com|fonts\.gstatic\.com|local\(|italic/);
  });

  it('keeps one font token source and removes duplicate or hardcoded app fonts', () => {
    expect(tokens).toContain("--font: 'Google Sans Variable', system-ui, -apple-system, 'Segoe UI', sans-serif;");
    expect(tokens).toContain("--mono: 'Google Sans Code Variable', ui-monospace, Menlo, Consolas, monospace;");
    expect(tokens).toContain('font-family: var(--font) !important;');
    expect(tokens).toContain('font-family: var(--mono) !important;');
    expect(forge).not.toMatch(/--font\s*:/);
    expect(forge).not.toMatch(/--mono\s*:/);
    expect(forge).not.toMatch(/font-family:\s*(?:ui-monospace|monospace|Inter)/);
    expect(forge).toMatch(/input,textarea,select\{[^}]*font-family:inherit/);
    expect(forge).toMatch(/button\{font-family:inherit/);
    expect(read('src/features/editor/FuzzySearch.tsx')).not.toContain('ui-monospace');
  });

  it('does not request synthetic 800 or 900 weights in the main app', () => {
    expect(forge).not.toMatch(/font-weight:\s*(?:800|900)\b/);
    expect(tokens).not.toMatch(/font-weight:\s*(?:800|900)\b/);
  });

  it('preloads latin Google Sans and ships both OFL licenses', () => {
    expect(index).toMatch(/<link rel="preload" href="[^"]*google-sans-latin-wght-normal\.woff2" type="font\/woff2" crossorigin/);
    for (const path of ['public/licenses/google-sans-OFL.txt', 'public/licenses/google-sans-code-OFL.txt']) {
      expect(existsSync(resolve(process.cwd(), path)), path).toBe(true);
      expect(read(path)).toContain('SIL OPEN FONT LICENSE Version 1.1');
    }
  });

  it('remeasures CodeMirror after the font faces are ready', () => {
    expect(editor).toContain('onCreateEditor');
    expect(editor).toContain('document.fonts.ready');
    expect(editor).toContain('.requestMeasure()');
  });
});
