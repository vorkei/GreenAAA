const alternateViteConfig = `import { defineConfig } from 'vite';
export default defineConfig({ resolve: { extensions: ['.js', '.ts'] } });
`;

const brokenApp = `import { AppHeader } from './components/AppHeader.tsx';
import { initialCount } from './data.ts';
import { useCounter } from '../hooks/index.ts';

export function App() {
  const [value, add, remove] = useCounter();
  return (
    <main className="app">
      <AppHeader title="Počítadlo" />
      <section className="panel">
        <p className="metric">{value}</p>
        <p className="muted">Začíname na {initialCount}.</p>
        <div className="row"><button type="button" onClick={add}>Pridať</button><button className="secondary" type="button" onClick={add}>Odobrať</button></div>
      </section>
    </main>
  );
}
`;

if (!brokenApp.includes('onClick={add}>Odobrať')) throw new Error('repair-1 broken mutation did not apply');

export const repair1ReferenceAlt = { 'vite.config.ts': alternateViteConfig };
export const repair1Broken = { 'src/App.tsx': brokenApp };
