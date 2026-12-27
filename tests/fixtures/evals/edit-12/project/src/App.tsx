import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialOrder } from './data';
import type { FlowerOrder } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [order, setOrder] = usePersistentState<FlowerOrder>('eval-edit-12-order', initialOrder);
  const [time, setTime] = useState(order.time);
  const [message, setMessage] = useState('');

  function savePickup(event: FormEvent) {
    event.preventDefault();
    setOrder({ ...order, time });
    setMessage('Čas vyzvednutí byl uložen.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Květinové objednávky" />
      <section className="panel" aria-labelledby="order-title">
        <h2 id="order-title">Objednávka {order.id}</h2>
        <div data-testid={'order-' + order.id}>
          <p data-testid="order-day">Den: {order.day}</p>
          <p data-testid="order-time">Vyzvednutí: {order.time}</p>
          <p data-testid="order-bouquets">Počet kytic: {order.bouquets}</p>
          <p data-testid="order-price">Cena: {order.price} Kč</p>
        </div>
        <form onSubmit={savePickup}>
          <div className="row">
            <div className="field">
              <label htmlFor="pickup-time">Čas vyzvednutí</label>
              <input id="pickup-time" data-testid="pickup-time" type="time" value={time} onChange={event => setTime(event.target.value)} />
            </div>
            <button data-testid="save-pickup" type="submit">Uložit čas</button>
          </div>
          <StatusMessage>{message}</StatusMessage>
        </form>
      </section>
    </main>
  );
}
