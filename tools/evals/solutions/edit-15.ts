const referenceApp = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialExpenses } from './data';

function formatCzk(amount: number): string {
  return amount.toFixed(2).replace('.', ',') + ' Kč';
}

export function App() {
  const [category, setCategory] = useState('all');
  const visible = category === 'all' ? initialExpenses : initialExpenses.filter(expense => expense.category === category);
  const total = initialExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const csv = ['name;category;amount', ...initialExpenses.map(expense => expense.name + ';' + expense.category + ';' + expense.amount.toFixed(2).replace('.', ','))].join(String.fromCharCode(10));

  function downloadCsv() {
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vydaje.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <main className="app">
      <AppHeader title="Výdaje" />
      <section className="panel" aria-labelledby="expenses-title">
        <h2 id="expenses-title">Výdaje</h2>
        <div className="field">
          <label htmlFor="category-filter">Kategorie</label>
          <select id="category-filter" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="all">Všechny kategorie</option>
            <option value="Materiál">Materiál</option>
            <option value="Doprava">Doprava</option>
          </select>
        </div>
        <ul className="list">
          {visible.map(expense => <li key={expense.id}>{expense.name} — {expense.category} — {formatCzk(expense.amount)}</li>)}
        </ul>
        <p className="metric">Celkem: {formatCzk(total)}</p>
        <button type="button" onClick={downloadCsv}>Stáhnout CSV</button>
      </section>
    </main>
  );
}
`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Výdaje" />', '<AppHeader title="Přehled výdajů" />')
  .replace(
    "  const csv = ['name;category;amount', ...initialExpenses.map(expense => expense.name + ';' + expense.category + ';' + expense.amount.toFixed(2).replace('.', ','))].join(String.fromCharCode(10));",
    "  const csv = ['name,category,amount', ...initialExpenses.map(expense => '\"' + expense.name + '\",\"' + expense.category + '\",' + expense.amount.toFixed(2))].join(String.fromCharCode(10));",
  )
  .replace(/ {2}function downloadCsv\(\) \{[\s\S]*?\n {2}\}\n/, "  const csvUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));\n")
  .replace(
    '        <button type="button" onClick={downloadCsv}>Stáhnout CSV</button>',
    '        <a href={csvUrl} download="expenses-export.csv">Exportovat výdaje CSV</a>',
  );

if (alternateApp === referenceApp || !alternateApp.includes('expenses-export.csv')) throw new Error('edit-15 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  "const visible = category === 'all' ? initialExpenses : initialExpenses.filter(expense => expense.category === category);",
  'const visible = initialExpenses;',
);
if (brokenApp === referenceApp) throw new Error('edit-15 broken mutation did not apply');

export const edit15Reference = { 'src/App.tsx': referenceApp };
export const edit15ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit15Broken = { 'src/App.tsx': brokenApp };
