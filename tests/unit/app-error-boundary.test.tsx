import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from '../../src/app/ErrorBoundary';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('pád komponentu ukáže hlásenie namiesto prázdnej stránky a dá sa pokračovať', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  let broken = true;
  const Child = () => { if (broken) throw new Error('tajny-detail'); return <p>Appka beží</p>; };
  render(<ErrorBoundary><Child /></ErrorBoundary>);
  expect(screen.getByRole('alert')).toHaveTextContent('Niečo sa pokazilo');
  expect(screen.getByRole('button', { name: 'Obnoviť stránku' })).toBeInTheDocument();
  expect(document.body).not.toHaveTextContent('tajny-detail');
  broken = false;
  fireEvent.click(screen.getByRole('button', { name: 'Skúsiť znova' }));
  expect(screen.getByText('Appka beží')).toBeInTheDocument();
});

it('bez chyby iba zobrazí obsah', () => {
  render(<ErrorBoundary><p>Obsah</p></ErrorBoundary>);
  expect(screen.getByText('Obsah')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).toBeNull();
});
