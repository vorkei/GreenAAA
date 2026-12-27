import { AppHeader } from './components/AppHeader';
import { initialItems } from './data';
import type { PackingItem } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [items, setItems] = usePersistentState<PackingItem[]>('eval-edit-21-packing', initialItems);

  function togglePacked(id: string) {
    setItems(items.map(item => item.id === id ? { ...item, packed: !item.packed } : item));
  }

  const packedCount = items.filter(item => item.packed).length;

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Packing list" />
      <section className="panel" aria-labelledby="packing-title">
        <h2 id="packing-title">Items</h2>
        <p className="metric" data-testid="packed-counter">{packedCount} out of {items.length}</p>
        <ul className="list" data-testid="packing-list">
          {items.map(item => (
            <li key={item.id} data-testid={'item-' + item.id}>
              <div className="field">
                <label htmlFor={'packed-' + item.id}>{item.name}</label>
                <input id={'packed-' + item.id} data-testid={'packed-' + item.id} type="checkbox" checked={item.packed} onChange={() => togglePacked(item.id)} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
