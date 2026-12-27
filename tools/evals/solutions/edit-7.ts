const referenceApp = `import { useState } from 'react';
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
`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Cenové ponuky" />', '<AppHeader title="Ponuky pre zákazníkov" />')
  .replace('<h2 id="quotes-title">Ponuky</h2>', '<h2 id="quotes-title">Vystavené ponuky</h2>')
  .replace('<h3>Ponuka {quote.id}</h3>', '<h3>Vystavená ponuka {quote.id}</h3>')
  .replace('>Množstvo</label>', '>Počet kusov</label>')
  .replace('Spolu: {quoteTotal(quote).toFixed(2)} €', 'Celkom: {quoteTotal(quote).toFixed(2)} €')
  .replace('>Uložiť ponuku</button>', '>Uložiť vystavenú ponuku</button>')
  .replace(
    "    const used = new Set(quotes.map(quote => quote.id));\n    let index = quotes.length + 1;\n    while (used.has('C' + index)) index += 1;\n    const id = 'C' + index;",
    "    const id = source.id + '-K' + (quotes.length + 1);",
  )
  .replace(
    '  const [message, setMessage] = useState(\'\');',
    '  const [message, setMessage] = useState(\'\');\n  const [actions, setActions] = useState<Record<string, string>>({});',
  )
  .replace(
    '              <button type="button" onClick={() => copyQuote(quote.id)}>Duplikovať ponuku {quote.id}</button>',
    `              <div className="field">
                <label htmlFor={'action-' + quote.id}>Akcia pre ponuku {quote.id}</label>
                <select id={'action-' + quote.id} value={actions[quote.id] ?? ''} onChange={event => {
                  const value = event.target.value;
                  setActions({ ...actions, [quote.id]: value });
                  if (value === 'copy') copyQuote(quote.id);
                }}>
                  <option value="">Vyber akciu</option>
                  <option value="copy">Vytvoriť kópiu {quote.id}</option>
                </select>
              </div>`,
  );

if (alternateApp === referenceApp || !alternateApp.includes('Vytvoriť kópiu') || !alternateApp.includes("'-K'")) throw new Error('edit-7 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  '    setQuotes(quotes.map(quote => quote.id === quoteId',
  "    if (quoteId === 'C1') return;\n    setQuotes(quotes.map(quote => quote.id === quoteId",
);
if (brokenApp === referenceApp) throw new Error('edit-7 broken mutation did not apply');

export const edit7Reference = { 'src/App.tsx': referenceApp };
export const edit7ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit7Broken = { 'src/App.tsx': brokenApp };
