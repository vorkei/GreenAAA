import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialClaims } from './data';
import type { Claim } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [claims, setClaims] = usePersistentState<Claim[]>('eval-edit-16-claims', initialClaims);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  function removeClaim(id: string) {
    setClaims(claims.filter(claim => claim.id !== id));
    setDetailId(detailId === id ? null : detailId);
    setMessage('Reklamace ' + id + ' byla smazána.');
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Reklamace" />
      <section className="panel" aria-labelledby="claims-title">
        <h2 id="claims-title">Reklamace</h2>
        <ul className="list" data-testid="claim-list">
          {claims.map(claim => (
            <li key={claim.id} data-testid={'claim-' + claim.id}>
              <h3>{claim.id} — {claim.status}</h3>
              <div className="row">
                <button data-testid={'detail-' + claim.id} className="secondary" type="button" aria-expanded={detailId === claim.id} onClick={() => setDetailId(detailId === claim.id ? null : claim.id)}>Detail</button>
                <button data-testid={'delete-' + claim.id} type="button" onClick={() => removeClaim(claim.id)}>Smazat</button>
              </div>
              {detailId === claim.id && (
                <div data-testid={'claim-detail-' + claim.id}>
                  <p data-testid={'claim-document-' + claim.id}>Číslo dokladu: {claim.documentNumber}</p>
                  <p data-testid={'claim-note-' + claim.id}>Poznámka: {claim.note}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
    </main>
  );
}
