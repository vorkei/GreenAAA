// @vitest-environment node
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { passingBuild } from '../../helpers/passingBuild';
import { verifyTypes } from '../../../server/agent/verify';
import { verifyBeforeDone } from '../../../server/agent/verifyGate';
import type { AIProvider, ChatMessage } from '../../../server/providers/types';

/* Skutočná typová kontrola (samostatný proces), iba AI je náhrada. */
const sha = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
const file = (content: string, path = 'src/App.tsx') => ({ path, content });
const created = (content: string, path = 'src/App.tsx') => ({ path, content, action: 'create' as const });
const app = (body: string, head = '') => `${head}export default function App(){ ${body} return <main>ok</main>; }\n`;
function scripted(...texts: string[]) {
  const calls: ChatMessage[][] = [];
  const provider = {
    name: 'mock', model: 'mock',
    async complete(messages: ChatMessage[]) { calls.push(messages); return { text: texts[Math.min(calls.length, texts.length) - 1] ?? '', finishReason: 'stop', usage: { promptTokens: 1, completionTokens: 1 } }; },
    async *stream() { yield { finishReason: 'stop' as const }; },
  } as unknown as AIProvider;
  return { provider, calls };
}
const OLD = "function drop(){ if (window.confirm('Zmazať?')) console.log('x'); } void drop;";
const patch = (before: string, search: string, replace: string, path = 'src/App.tsx') => JSON.stringify({ version: 1, summary: 'Vlastný dialóg.', changes: [{ path, action: 'modify', beforeSha256: sha(before), edits: [{ search, replace }] }] });

describe('detekcia blokovaných dialógov prehliadača', () => {
  it('nájde confirm, alert a prompt vo všetkých bežných zápisoch', async () => {
    const r = await verifyTypes([file(app(`
      confirm('a'); window.alert('b'); globalThis.prompt('c'); window['confirm']('d'); window?.alert?.('e');
      (window as any).confirm('f'); const { confirm: ask } = window; ask('g'); const say = alert; say('h');`))]);
    expect(r.dialogs.map(d => d.kind)).toEqual(['confirm', 'alert', 'prompt', 'confirm', 'alert', 'confirm', 'confirm', 'alert']);
    expect(r.dialogs[0]).toMatchObject({ file: 'src/App.tsx', line: 2 });
  });

  it('nájde volanie aj v JSX súbore', async () => {
    const r = await verifyTypes([file("export const go = () => window.confirm('x');\n", 'src/legacy.jsx')]);
    expect(r.dialogs).toHaveLength(1);
  });

  it('vlastné funkcie s rovnakým menom, texty a komentáre nehlási', async () => {
    const r = await verifyTypes([file(app(`
      const { confirm } = useDialog(); confirm('ok'); const dialog = { alert: (s: string) => s }; dialog.alert('x');
      const text = 'window.confirm(1)'; /* alert('x') */ function run(prompt: (s: string) => void){ prompt('y'); } void text; void run;`,
      'const useDialog = () => ({ confirm: (s: string) => s });\n'))]);
    expect(r.dialogs).toEqual([]);
  });
});

describe('brána pred done: nové dialógy sa opravia, staré neblokujú', () => {
  it('nové volanie pošle existujúcej oprave s návodom na vlastný dialóg', async () => {
    const before = app(OLD);
    const { provider, calls } = scripted(patch(before, "if (window.confirm('Zmazať?')) console.log('x');", "console.log('otvor vlastný dialóg');"));
    const r = await verifyBeforeDone({ files: [created(before)], base: [], provider, buildCheck: passingBuild });
    expect(r).toMatchObject({ ok: true, repairs: 1 });
    if (r.ok) expect(r.files[0].content).not.toContain('confirm');
    const sent = JSON.parse(calls[0][1].content) as { errors: Array<{ file: string; message: string }> };
    expect(sent.errors).toHaveLength(1);
    expect(sent.errors[0].file).toBe('src/App.tsx');
    expect(sent.errors[0].message).toMatch(/confirm.*vlastným dialógom v appke/);
  });

  it('neopravené nové volanie skončí bez done po 3 pokusoch', async () => {
    const { provider, calls } = scripted('zle');
    const r = await verifyBeforeDone({ files: [created(app(OLD))], base: [], provider, buildCheck: passingBuild });
    expect(r.ok).toBe(false);
    expect(calls).toHaveLength(3);
  });

  it('úprava: staré volanie neblokuje, ani keď sa súbor zmení, premenuje alebo sa upraví text otázky', async () => {
    const base = [file(app(OLD))];
    for (const files of [
      [{ ...created(app(OLD).replace('ok', 'nové')), action: 'modify' as const }],
      [created(app(OLD), 'src/Home.tsx'), { path: 'src/App.tsx', content: '', action: 'delete' as const }],
      [{ ...created(app(OLD.replace('Zmazať?', 'Naozaj zmazať?'))), action: 'modify' as const }],
    ]) {
      const { provider, calls } = scripted('');
      expect((await verifyBeforeDone({ files, base, provider, buildCheck: passingBuild })).ok).toBe(true);
      expect(calls).toHaveLength(0);
    }
  });

  it('úprava: oprava dostane iba nové volanie, staré nie', async () => {
    const other = "export const save = () => { alert('Uložené'); };\n";
    const { provider, calls } = scripted(patch(other, "alert('Uložené');", "console.log('Uložené');", 'src/save.ts'));
    const r = await verifyBeforeDone({ files: [created(other, 'src/save.ts')], base: [file(app(OLD))], provider, buildCheck: passingBuild });
    expect(r).toMatchObject({ ok: true, repairs: 1 });
    const sent = JSON.parse(calls[0][1].content) as { errors: Array<{ file: string }> };
    expect(sent.errors.map(e => e.file)).toEqual(['src/save.ts']);
  });
});
