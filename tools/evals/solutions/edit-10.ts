const referenceApp = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialBooks } from './data';
import type { Book } from './types';
import { usePersistentState } from './usePersistentState';

function statusText(book: Book): string {
  if (book.borrower === null) return 'Dostupná';
  return 'Půjčená čtenáři ' + book.borrower;
}

export function App() {
  const [books, setBooks] = usePersistentState<Book[]>('eval-edit-10-books', initialBooks);
  const [sort, setSort] = useState('none');
  const [message, setMessage] = useState('');
  const visible = [...books].sort((left, right) => {
    if (sort === 'none') return 0;
    return left.title.localeCompare(right.title, 'cs') * (sort === 'asc' ? 1 : -1);
  });

  function returnBook(id: string, title: string) {
    setBooks(books.map(book => book.id === id ? { ...book, borrower: null } : book));
    setMessage('Kniha ' + title + ' je vrácená.');
  }

  return (
    <main className="app">
      <AppHeader title="Knihovna" />
      <section className="panel" aria-label="Řazení kníh">
        <div className="field">
          <label htmlFor="sort-books">Řazení podle názvu</label>
          <select id="sort-books" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="none">Původní pořadí</option>
            <option value="asc">Od A do Z</option>
            <option value="desc">Od Z do A</option>
          </select>
        </div>
      </section>
      <section className="panel" aria-labelledby="books-title">
        <h2 id="books-title">Knihy</h2>
        <ul className="list">
          {visible.map(book => (
            <li key={book.id}>
              <h3>{book.title}</h3>
              <p>{statusText(book)}</p>
              {book.borrower !== null && <button type="button" onClick={() => returnBook(book.id, book.title)}>Vrátit knihu</button>}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
`;

const sortSection = `      <section className="panel" aria-label="Řazení kníh">
        <div className="field">
          <label htmlFor="sort-books">Řazení podle názvu</label>
          <select id="sort-books" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="none">Původní pořadí</option>
            <option value="asc">Od A do Z</option>
            <option value="desc">Od Z do A</option>
          </select>
        </div>
      </section>`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Knihovna" />', '<AppHeader title="Knižní přehled" />')
  .replace('<h2 id="books-title">Knihy</h2>', '<h2 id="books-title">Dostupné knihy</h2>')
  .replace("if (book.borrower === null) return 'Dostupná';", "if (book.borrower === null) return 'Volná';")
  .replace("return 'Půjčená čtenáři ' + book.borrower;", "return 'Vypůjčená čtenáři ' + book.borrower;")
  .replace('>Vrátit knihu</button>', '>Vrátit výpůjčku</button>')
  .replace(sortSection, `      <section className="panel" aria-label="Řazení kníh">
        <div role="group" aria-label="Řazení kníh" className="row">
          <button type="button" aria-pressed={sort === 'asc'} onClick={() => setSort('asc')}>A–Z</button>
          <button type="button" aria-pressed={sort === 'desc'} onClick={() => setSort('desc')}>Z–A</button>
          <button type="button" className="secondary" aria-pressed={sort === 'none'} onClick={() => setSort('none')}>Původní</button>
        </div>
      </section>`);

if (alternateApp === referenceApp || !alternateApp.includes('role="group"')) throw new Error('edit-10 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  'setBooks(books.map(book => book.id === id ? { ...book, borrower: null } : book));',
  "setBooks(books.map(book => book.id === id ? { ...book, borrower: null } : { ...book, borrower: 'TEST' }));",
);
if (brokenApp === referenceApp) throw new Error('edit-10 broken mutation did not apply');

export const edit10Reference = { 'src/App.tsx': referenceApp };
export const edit10ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit10Broken = { 'src/App.tsx': brokenApp };
