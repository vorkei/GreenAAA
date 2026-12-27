import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialBooks } from './data';
import type { Book } from './types';
import { usePersistentState } from './usePersistentState';

function statusText(book: Book): string {
  if (book.borrower === null) return 'Volná';
  return 'Vypůjčená čtenáři ' + book.borrower;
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
      <AppHeader title="Knižní přehled" />
      <section className="panel" aria-label="Řazení kníh">
        <div role="group" aria-label="Řazení kníh" className="row">
          <button type="button" aria-pressed={sort === 'asc'} onClick={() => setSort('asc')}>A–Z</button>
          <button type="button" aria-pressed={sort === 'desc'} onClick={() => setSort('desc')}>Z–A</button>
          <button type="button" className="secondary" aria-pressed={sort === 'none'} onClick={() => setSort('none')}>Původní</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="books-title">
        <h2 id="books-title">Dostupné knihy</h2>
        <ul className="list">
          {visible.map(book => (
            <li key={book.id}>
              <h3>{book.title}</h3>
              <p>{statusText(book)}</p>
              {book.borrower !== null && <button type="button" onClick={() => returnBook(book.id, book.title)}>Vrátit výpůjčku</button>}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
