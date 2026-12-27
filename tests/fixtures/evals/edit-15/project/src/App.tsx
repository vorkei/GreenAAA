import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialExpenses } from './data';

function formatCzk(amount: number): string {
  return amount.toFixed(2).replace('.', ',') + ' Kč';
}

export function App() {
  const [category, setCategory] = useState('all');
  const visible = category === 'all' ? initialExpenses : initialExpenses.filter(expense => expense.category === category);
  const total = initialExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Výdaje" />
      <section className="panel" aria-labelledby="expenses-title">
        <h2 id="expenses-title">Výdaje</h2>
        <div className="field">
          <label htmlFor="category-filter">Kategorie</label>
          <select id="category-filter" data-testid="category-filter" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="all">Všechny kategorie</option>
            <option value="Materiál">Materiál</option>
            <option value="Doprava">Doprava</option>
          </select>
        </div>
        <ul className="list" data-testid="expense-list">
          {visible.map(expense => (
            <li key={expense.id} data-testid={'expense-' + expense.id}>
              {expense.name} — {expense.category} — {formatCzk(expense.amount)}
            </li>
          ))}
        </ul>
        <p className="metric" data-testid="expense-total">Celkem: {formatCzk(total)}</p>
      </section>
    </main>
  );
}
