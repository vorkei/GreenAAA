import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const menu = `import { useState } from 'react';

const links = ['Prehľad', 'Objednávky', 'Zákazníci', 'Faktúry', 'Nastavenia'];

export function TopMenu() {
  const [open, setOpen] = useState(false);
  return (
    <header className="top-menu">
      <strong>VORKEI</strong>
      <nav aria-label="Hlavné menu">
        {links.map(link => <a key={link} href={'#' + link}>{link}</a>)}
      </nav>
      <button type="button" className="secondary menu-button" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)}>
        {open ? 'Zavrieť menu' : 'Menu'}
      </button>
      {open && (
        <div id="account-menu" className="account-menu">
          <a href="#ucet">Môj účet</a>
          <a href="#pomoc">Pomoc</a>
        </div>
      )}
    </header>
  );
}
`;

const app = `import { useState } from 'react';
import type { FormEvent } from 'react';
import { TopMenu } from './components/TopMenu';
import { StatusMessage } from './components/StatusMessage';
import { initialOrders } from './data';
import type { Order } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [orders, setOrders] = usePersistentState<Order[]>('eval-repair-4-orders', initialOrders);
  const [creating, setCreating] = useState(false);
  const [customer, setCustomer] = useState('');
  const [message, setMessage] = useState('');

  function save(event: FormEvent) {
    event.preventDefault();
    if (!customer.trim()) return setMessage('Zadaj zákazníka.');
    setOrders([...orders, { id: 'O' + (orders.length + 1), customer: customer.trim() }]);
    setCustomer('');
    setCreating(false);
    setMessage('Objednávka je uložená.');
  }

  return (
    <>
      <TopMenu />
      <main className="page">
        <h1>Objednávky</h1>
        <button type="button" onClick={() => setCreating(true)}>Nová objednávka</button>
        {creating && (
          <form className="panel" aria-label="Nová objednávka" onSubmit={save}>
            <div className="field">
              <label htmlFor="customer">Zákazník</label>
              <input id="customer" value={customer} onChange={event => setCustomer(event.target.value)} />
            </div>
            <button type="submit">Uložiť</button>
          </form>
        )}
        <StatusMessage>{message}</StatusMessage>
        <ul className="list">
          {orders.map(order => <li key={order.id}>{order.id} · {order.customer}</li>)}
        </ul>
      </main>
    </>
  );
}
`;

const extra = `
.top-menu { position: fixed; top: 0; left: 0; right: 0; z-index: 10; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 16px; background: #18181b; color: #fff; }
.top-menu nav { display: flex; gap: 16px; flex-wrap: wrap; }
.top-menu a { color: #fff; min-height: 32px; display: inline-flex; align-items: center; }
.menu-button { display: none; }
.account-menu { width: 100%; display: flex; gap: 16px; }
.page { width: min(1100px, 100%); margin: 0 auto; padding: 84px 16px 48px; }
@media (max-width: 600px) {
  .menu-button { display: inline-block; }
}
`;

const fixedTop = `position: fixed; top: 0; left: 0; right: 0;`;
const offset = `padding: 84px 16px 48px;`;

const definition: FixtureDefinition = {
  id: 'repair-4', kind: 'repair', locale: 'sk', title: 'Zakrytý nadpis', baselineId: 'R-4',
  types: `export type Order = { id: string; customer: string };\n`,
  data: `import type { Order } from './types';\n\nexport const initialOrders: Order[] = [\n  { id: 'O1', customer: 'Demo Klient' },\n  { id: 'O2', customer: 'Skúška s.r.o.' },\n];\n`,
  app,
  files: { 'src/components/TopMenu.tsx': menu, 'src/layout.css': extra },
  main: `import { createRoot } from 'react-dom/client';\nimport { App } from './App';\nimport './styles.css';\nimport './layout.css';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n`,
  reference: { 'src/layout.css': patch(extra, [fixedTop, `position: sticky; top: 0;`], [offset, `padding: 24px 16px 48px;`]) },
  referenceAlt: {
    'src/layout.css': patch(extra, [offset, `padding: calc(var(--menu-height, 60px) + 24px) 16px 48px;`]),
    'src/components/TopMenu.tsx': patch(menu,
      [`import { useState } from 'react';`, `import { useEffect, useRef, useState } from 'react';`],
      [`  const [open, setOpen] = useState(false);\n`, `  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const measure = () => document.documentElement.style.setProperty('--menu-height', element.offsetHeight + 'px');
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);\n`],
      [`<header className="top-menu">`, `<header className="top-menu" ref={header}>`]),
  },
  broken: { 'src/layout.css': patch(extra, [offset, `padding: 100px 16px 48px;`]) },
  solutions: {
    'broken-on-top': {
      files: { 'src/layout.css': extra + `.page h1 { position: relative; z-index: 11; }\n` },
      steps: ['FAIL', 'NOT TESTED', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['FAIL', 'NOT TESTED', 'PASS'],
};

export default definition;
