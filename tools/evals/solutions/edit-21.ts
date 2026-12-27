const referenceApp = `import { AppHeader } from './components/AppHeader';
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
        <div className="field">
          <label htmlFor={'category-' + item.id}>{item.name} category</label>
          <select id={'category-' + item.id} value={categories[item.id] ?? ''} onChange={event => {
            if (event.target.value) assignCategory(item.id, event.target.value as Category);
          }}>
            <option value="">Choose category</option>
            <option value="documents">Documents</option>
            <option value="clothing">Clothing</option>
          </select>
        </div>
      </li>
    );
  }

  return (
    <main className="app">
      <AppHeader title="Packing list" />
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
          <section className="panel" aria-label={CATEGORY_LABELS[category]} key={category}>
            <h2>{CATEGORY_LABELS[category]}</h2>
            <ul className="list">{grouped.map(renderItem)}</ul>
          </section>
        );
      })}
    </main>
  );
}
`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Packing list" />', '<AppHeader title="Trip packing" />')
  .replace('aria-label={CATEGORY_LABELS[category]}', "aria-label={'Group ' + CATEGORY_LABELS[category]}")
  .replace(`        <div className="field">
          <label htmlFor={'category-' + item.id}>{item.name} category</label>
          <select id={'category-' + item.id} value={categories[item.id] ?? ''} onChange={event => {
            if (event.target.value) assignCategory(item.id, event.target.value as Category);
          }}>
            <option value="">Choose category</option>
            <option value="documents">Documents</option>
            <option value="clothing">Clothing</option>
          </select>
        </div>`, `        <div className="row" aria-label={item.name + ' category'}>
          {(Object.keys(CATEGORY_LABELS) as Category[]).map(category => (
            <button
              type="button"
              key={category}
              aria-pressed={categories[item.id] === category}
              aria-label={item.name + ' category: ' + CATEGORY_LABELS[category]}
              onClick={() => assignCategory(item.id, category)}
            >{CATEGORY_LABELS[category]}</button>
          ))}
        </div>`);

if (alternateApp === referenceApp || !alternateApp.includes('Trip packing') || !alternateApp.includes('aria-pressed')) {
  throw new Error('edit-21 alternate mutation did not apply');
}

const brokenApp = referenceApp.replace(
  'setItems(items.map(item => item.id === id ? { ...item, packed: !item.packed } : item));',
  'setItems(items.map(item => ({ ...item, packed: item.id === id ? !item.packed : false })));',
);
if (brokenApp === referenceApp) throw new Error('edit-21 broken mutation did not apply');

export const edit21Reference = { 'src/App.tsx': referenceApp };
export const edit21ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit21Broken = { 'src/App.tsx': brokenApp };
