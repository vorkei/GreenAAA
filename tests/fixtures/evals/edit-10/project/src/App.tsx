import { useState } from 'react';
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
  const [message, setMessage] = useState('');

  function returnBook(id: string, title: string) {
    setBooks(books.map(book => book.id === id ? { ...book, borrower: null } : book));
    setMessage('Kniha ' + title + ' je vrácená.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Knihovna" />
      <section className="panel" aria-labelledby="books-title">
        <h2 id="books-title">Knihy</h2>
        <ul className="list" data-testid="book-list">
          {books.map(book => (
            <li key={book.id} data-testid={'book-' + book.id}>
              <h3>{book.title}</h3>
              <p data-testid={'book-status-' + book.id}>{statusText(book)}</p>
              {book.borrower !== null && (
                <button data-testid={'return-' + book.id} type="button" onClick={() => returnBook(book.id, book.title)}>Vrátit knihu</button>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
