import { useState } from 'react';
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
