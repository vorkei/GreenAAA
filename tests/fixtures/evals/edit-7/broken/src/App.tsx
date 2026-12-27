import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialQuotes } from './data';
import type { Quote } from './types';
import { usePersistentState } from './usePersistentState';

function quoteTotal(quote: Quote): number {
  return quote.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}

export function App() {
  const [quotes, setQuotes] = usePersistentState<Quote[]>('eval-edit-7-quotes', initialQuotes);
  const [message, setMessage] = useState('');

  function updateQuantity(quoteId: string, itemId: string, value: string) {
    const quantity = Number(value);
    if (!Number.isInteger(quantity) || quantity < 1) return;
    if (quoteId === 'C1') return;
    setQuotes(quotes.map(quote => quote.id === quoteId
      ? { ...quote, items: quote.items.map(item => item.id === itemId ? { ...item, quantity } : item) }
      : quote));
  }

  function copyQuote(quoteId: string) {
    const source = quotes.find(quote => quote.id === quoteId);
    if (!source) return;
    const used = new Set(quotes.map(quote => quote.id));
    let index = quotes.length + 1;
    while (used.has('C' + index)) index += 1;
    const id = 'C' + index;
    setQuotes([...quotes, { ...source, id, items: source.items.map(item => ({ ...item })) }]);
    setMessage('Ponuka ' + id + ' bola vytvorená.');
  }

  return (
    <main className="app">
      <AppHeader title="Cenové ponuky" />
      <section className="panel" aria-labelledby="quotes-title">
        <h2 id="quotes-title">Ponuky</h2>
        <ul className="list">
          {quotes.map(quote => (
            <li key={quote.id}>
              <h3>Ponuka {quote.id}</h3>
              <ul className="list">
                {quote.items.map(item => (
                  <li key={item.id}>
                    <p>{item.name} — {item.unitPrice.toFixed(2)} € / ks</p>
                    <div className="field">
                      <label htmlFor={'quantity-' + quote.id + '-' + item.id}>Množstvo</label>
                      <input id={'quantity-' + quote.id + '-' + item.id} type="number" min="1" step="1" value={item.quantity} onChange={event => updateQuantity(quote.id, item.id, event.target.value)} />
                    </div>
                    <p>{(item.quantity * item.unitPrice).toFixed(2)} €</p>
                  </li>
                ))}
              </ul>
              <p className="metric">Spolu: {quoteTotal(quote).toFixed(2)} €</p>
              <button type="button" onClick={() => copyQuote(quote.id)}>Duplikovať ponuku {quote.id}</button>
              <button type="button" className="secondary" onClick={() => setMessage('Ponuka ' + quote.id + ' je uložená.')}>Uložiť ponuku</button>
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
