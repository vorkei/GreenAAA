const referenceApp = `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialOrder } from './data';
import type { FlowerOrder } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [order, setOrder] = usePersistentState<FlowerOrder>('eval-edit-12-order', initialOrder);
  const [wish, setWish] = usePersistentState<string>('eval-edit-12-wish', '');
  const [draft, setDraft] = useState(wish);
  const [time, setTime] = useState(order.time);
  const [message, setMessage] = useState('');

  function saveWish(event: FormEvent) {
    event.preventDefault();
    setWish(draft);
    setMessage('Přání bylo uloženo.');
  }

  function savePickup(event: FormEvent) {
    event.preventDefault();
    setOrder({ ...order, time });
    setMessage('Čas vyzvednutí byl uložen.');
  }

  return (
    <main className="app">
      <AppHeader title="Květinové objednávky" />
      <section className="panel" aria-labelledby="order-title">
        <h2 id="order-title">Objednávka {order.id}</h2>
        <div>
          <p>Den: {order.day}</p>
          <p>Vyzvednutí: {order.time}</p>
          <p>Počet kytic: {order.bouquets}</p>
          <p>Cena: {order.price} Kč</p>
          <p>Přání: {wish}</p>
        </div>
        <form onSubmit={saveWish}>
          <div className="field">
            <label htmlFor="wish-input">Text přání</label>
            <input id="wish-input" value={draft} onChange={event => setDraft(event.target.value)} />
          </div>
          <button type="submit">Uložit přání</button>
          <StatusMessage>{message}</StatusMessage>
        </form>
        <form onSubmit={savePickup}>
          <div className="row">
            <div className="field">
              <label htmlFor="pickup-time">Čas vyzvednutí</label>
              <input id="pickup-time" type="time" value={time} onChange={event => setTime(event.target.value)} />
            </div>
            <button type="submit">Uložit čas</button>
          </div>
        </form>
      </section>
    </main>
  );
}
`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Květinové objednávky" />', '<AppHeader title="Přehled kytic" />')
  .replace('eval-edit-12-wish', 'eval-edit-12-wish-alt')
  .replace('<p>Přání: {wish}</p>', '<p>Vzkaz: {wish}</p>')
  .replace('>Text přání</label>', '>Vzkaz na přáníčku</label>')
  .replace('<input id="wish-input" value={draft} onChange={event => setDraft(event.target.value)} />', '<textarea id="wish-input" value={draft} onChange={event => setDraft(event.target.value)} />')
  .replace('>Uložit přání</button>', '>Uložit vzkaz</button>')
  .replace('Přání bylo uloženo.', 'Vzkaz byl uložen.');

if (alternateApp === referenceApp || !alternateApp.includes('<textarea')) throw new Error('edit-12 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  'setOrder({ ...order, time });',
  'setOrder({ ...order, time, bouquets: order.bouquets + 1 });',
);
if (brokenApp === referenceApp) throw new Error('edit-12 broken mutation did not apply');

export const edit12Reference = { 'src/App.tsx': referenceApp };
export const edit12ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit12Broken = { 'src/App.tsx': brokenApp };
