import { useState } from 'react';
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
                  <td>{row.item}</td>{[row.warehouse, row.ordered, row.reserved, row.available].map((value, index) => <td key={index} data-label={columns[index + 1]}>{value}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
