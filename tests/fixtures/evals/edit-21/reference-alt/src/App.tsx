import { AppHeader } from './components/AppHeader';
import { initialItems } from './data';
import type { PackingItem } from './types';
import { usePersistentState } from './usePersistentState';

type Category = 'documents' | 'clothing';

const CATEGORY_LABELS: Record<Category, string> = { documents: 'Documents', clothing: 'Clothing' };

export function App() {
  const [items, setItems] = usePersistentState<PackingItem[]>('eval-edit-21-packing', initialItems);
  const [categories, setCategories] = usePersistentState<Record<string, Category>>('eval-edit-21-categories', {});

  function togglePacked(id: string) {
    setItems(items.map(item => item.id === id ? { ...item, packed: !item.packed } : item));
  }

  function assignCategory(id: string, category: Category) {
    setCategories(current => ({ ...current, [id]: category }));
  }

  const packedCount = items.filter(item => item.packed).length;
  const unassigned = items.filter(item => !categories[item.id]);

  function renderItem(item: PackingItem) {
    return (
      <li key={item.id}>
        <div className="field">
          <label htmlFor={'packed-' + item.id}>{item.name}</label>
          <input id={'packed-' + item.id} type="checkbox" checked={item.packed} onChange={() => togglePacked(item.id)} />
        </div>
        <div className="row" aria-label={item.name + ' category'}>
          {(Object.keys(CATEGORY_LABELS) as Category[]).map(category => (
            <button
              type="button"
              key={category}
              aria-pressed={categories[item.id] === category}
              aria-label={item.name + ' category: ' + CATEGORY_LABELS[category]}
              onClick={() => assignCategory(item.id, category)}
            >{CATEGORY_LABELS[category]}</button>
          ))}
        </div>
      </li>
    );
  }

  return (
    <main className="app">
      <AppHeader title="Trip packing" />
      <section className="panel" aria-labelledby="packing-title">
        <h2 id="packing-title">Items</h2>
        <p className="metric">{packedCount} out of {items.length}</p>
      </section>
      {unassigned.length > 0 && (
        <section className="panel" aria-label="Ungrouped">
          <h2>Ungrouped</h2>
          <ul className="list">{unassigned.map(renderItem)}</ul>
        </section>
      )}
      {(Object.keys(CATEGORY_LABELS) as Category[]).map(category => {
        const grouped = items.filter(item => categories[item.id] === category);
        if (grouped.length === 0) return null;
        return (
          <section className="panel" aria-label={'Group ' + CATEGORY_LABELS[category]} key={category}>
            <h2>{CATEGORY_LABELS[category]}</h2>
            <ul className="list">{grouped.map(renderItem)}</ul>
          </section>
        );
      })}
    </main>
  );
}
