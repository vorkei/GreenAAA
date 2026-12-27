import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialItems } from './data';
import type { Item } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [items, setItems] = usePersistentState<Item[]>('eval-repair-5-items', initialItems);
  const [dark, setDark] = usePersistentState<boolean>('eval-repair-5-dark', false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const total = items.reduce((sum, item) => sum + item.price, 0);

  function add(event: FormEvent) {
    event.preventDefault();
    const value = Number(price);
    if (!name.trim() || !Number.isFinite(value) || value <= 0) {
      setMessage('Vyplň názov a kladnú sumu.');
      return;
    }
    setItems([...items, { name: name.trim(), price: value }]);
    setName('');
    setPrice('');
    setMessage('Položka je pridaná.');
  }

  return (
    <div className="theme" data-theme={dark ? 'dark' : 'light'}>
      <main className="app">
        <AppHeader title="Výdavky">
          <label><input type="checkbox" checked={dark} onChange={event => setDark(event.target.checked)} /> Tmavá téma</label>
        </AppHeader>
        <section className="card" aria-label="Súčet">
          <h2>Spolu</h2>
          <p className="value">{total} €</p>
          <p className="note">Počet položiek: {items.length}</p>
        </section>
        <form className="card" onSubmit={add}>
          <div className="row">
            <div className="field"><label htmlFor="name">Názov položky</label><input id="name" value={name} onChange={event => setName(event.target.value)} /></div>
            <div className="field"><label htmlFor="price">Suma v €</label><input id="price" type="number" min="0" value={price} onChange={event => setPrice(event.target.value)} /></div>
            <button type="submit">Pridať položku</button>
          </div>
        </form>
        <StatusMessage>{message}</StatusMessage>
        <ul className="items">
          {items.map((item, index) => <li key={index}>{item.name}: {item.price} €</li>)}
        </ul>
      </main>
    </div>
  );
}
`;

const theme = `.theme { --page: #f4f4f5; --card: #ffffff; --text: #18181b; --muted: #c4c4cc; min-height: 100vh; background: var(--page); color: var(--text); }
.theme[data-theme="dark"] { --page: #18181b; --card: #27272a; --text: #fafafa; --muted: #52525b; }
.theme .eyebrow, .theme .message { color: inherit; }
.card { background: var(--card); border-radius: 12px; padding: 16px; margin: 16px 0; }
.value { color: var(--muted); font-size: 1.125rem; margin: 0; }
.note { color: var(--muted); }
.items li { padding: 6px 0; }
`;

const definition: FixtureDefinition = {
  id: 'repair-5', kind: 'repair', locale: 'sk', title: 'Nečitateľné údaje', baselineId: 'R-5',
  types: `export type Item = { name: string; price: number };\n`,
  data: `import type { Item } from './types';\n\nexport const initialItems: Item[] = [\n  { name: 'Papier', price: 70 },\n  { name: 'Toner', price: 50 },\n];\n`,
  app,
  files: { 'src/theme.css': theme },
  main: `import { createRoot } from 'react-dom/client';\nimport { App } from './App';\nimport './styles.css';\nimport './theme.css';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n`,
  reference: { 'src/theme.css': patch(theme, [`.value { color: var(--muted);`, `.value { color: var(--text);`], [`--muted: #c4c4cc;`, `--muted: #52525b;`], [`--text: #fafafa; --muted: #52525b;`, `--text: #fafafa; --muted: #d4d4d8;`]) },
  referenceAlt: { 'src/theme.css': patch(theme, [`--muted: #c4c4cc;`, `--muted: oklch(0.45 0.02 260);`], [`--text: #fafafa; --muted: #52525b;`, `--text: #fafafa; --muted: rgba(255, 255, 255, 0.78);`]) },
  broken: { 'src/theme.css': patch(theme, [`--muted: #c4c4cc;`, `--muted: #52525b;`]) },
  solutions: {
    'broken-slightly-darker': {
      files: { 'src/theme.css': patch(theme, [`--muted: #c4c4cc;`, `--muted: #8a8a94;`]) },
      steps: ['FAIL', 'NOT TESTED', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['PASS', 'FAIL', 'PASS'],
};

export default definition;
