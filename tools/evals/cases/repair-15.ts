import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { useState } from 'react';
import { TopNav } from './components/TopNav';
import { stock } from './data';

const columns = ['Item', 'Warehouse', 'Ordered', 'Reserved', 'Available'];

export function App() {
  const [ascending, setAscending] = useState<boolean | null>(null);
  const rows = ascending === null ? stock : [...stock].sort((a, b) => ascending ? a.available - b.available : b.available - a.available);

  return (
    <div className="page">
      <TopNav />
      <main className="content">
        <h1>Inventory</h1>
        <button type="button" onClick={() => setAscending(!ascending)}>Sort by quantity</button>
        <div className="stock">
          <table>
            <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.item}>
                  <td>{row.item}</td><td>{row.warehouse}</td><td>{row.ordered}</td><td>{row.reserved}</td><td>{row.available}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
`;

const nav = `const links = ['Inventory', 'Orders', 'Help'];

export function TopNav() {
  return (
    <nav className="top-nav" aria-label="Main menu">
      {links.map(link => <a key={link} href={'#' + link.toLowerCase()}>{link}</a>)}
    </nav>
  );
}
`;

const styles = `.page { min-width: 100%; width: max-content; max-width: none; }
.top-nav { display: flex; justify-content: flex-end; gap: 16px; padding: 12px 16px; background: #18181b; }
.top-nav a { color: #fff; }
.content { padding: 16px; }
.content h1 { margin-top: 0; }
.stock { margin-top: 16px; }
.stock th, .stock td { white-space: nowrap; padding: 10px 14px; }
`;
const page = `.page { min-width: 100%; width: max-content; max-width: none; }`;
const cells = `<td>{row.item}</td><td>{row.warehouse}</td><td>{row.ordered}</td><td>{row.reserved}</td><td>{row.available}</td>`;

const definition: FixtureDefinition = {
  id: 'repair-15', kind: 'repair', locale: 'en', title: 'Wide stock table', baselineId: 'R-15',
  types: `export type StockRow = { item: string; warehouse: string; ordered: number; reserved: number; available: number };\n`,
  data: `import type { StockRow } from './types';

export const stock: StockRow[] = [
  { item: 'Demo industrial spare part', warehouse: 'North', ordered: 5, reserved: 2, available: 12 },
  { item: 'Hex bolt', warehouse: 'South', ordered: 0, reserved: 1, available: 3 },
  { item: 'Safety gloves', warehouse: 'North', ordered: 20, reserved: 4, available: 40 },
];
`,
  app,
  files: { 'src/components/TopNav.tsx': nav, 'src/layout.css': styles },
  main: `import { createRoot } from 'react-dom/client';\nimport { App } from './App';\nimport './styles.css';\nimport './layout.css';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n`,
  reference: { 'src/layout.css': patch(styles, [page, `.page { width: 100%; }`], [`.stock { margin-top: 16px; }`, `.stock { margin-top: 16px; max-width: 100%; overflow-x: auto; }`]) },
  referenceAlt: {
    'src/App.tsx': patch(app, [cells, `<td>{row.item}</td>{[row.warehouse, row.ordered, row.reserved, row.available].map((value, index) => <td key={index} data-label={columns[index + 1]}>{value}</td>)}`]),
    'src/layout.css': patch(styles, [page, `.page { width: 100%; }`]) + `@media (max-width: 700px) {
  .stock thead { display: none; }
  .stock tr { display: block; padding: 12px 0; border-bottom: 1px solid #a1a1aa; }
  .stock td { display: flex; justify-content: space-between; border: 0; padding: 4px 0; }
  .stock td[data-label]::before { content: attr(data-label); color: #52525b; }
}
`,
  },
  broken: { 'src/layout.css': patch(styles, [page, `.page { width: 100%; overflow-x: clip; }`]) },
  solutions: {
    'broken-hidden-columns': {
      files: { 'src/layout.css': patch(styles, [page, `.page { width: 100%; }`]) + `@media (max-width: 700px) {\n  .stock th:nth-child(n+3), .stock td:nth-child(n+3) { display: none; }\n}\n` },
      steps: ['PASS', 'FAIL', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['PASS', 'FAIL', 'PASS'],
};

export default definition;
