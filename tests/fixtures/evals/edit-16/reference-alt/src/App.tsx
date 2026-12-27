import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialClaims } from './data';
import type { Claim } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [claims, setClaims] = usePersistentState<Claim[]>('eval-edit-16-claims', initialClaims);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  function removeClaim(id: string) {
    setClaims(claims.filter(claim => claim.id !== id));
    setDetailId(detailId === id ? null : detailId);
    setMessage('Reklamace ' + id + ' byla smazána.');
  }

  return (
    <main className="app">
      <AppHeader title="Přehled reklamací" />
      <section className="panel" aria-labelledby="claims-title">
        <h2 id="claims-title">Reklamace</h2>
        <ul className="list">
          {claims.map(claim => (
            <li key={claim.id}>
              <h3>{claim.id} — {claim.status}</h3>
              <div className="row">
                <button className="secondary" type="button" aria-expanded={detailId === claim.id} onClick={() => setDetailId(detailId === claim.id ? null : claim.id)}>Otevřít {claim.id}</button>
                <button type="button" onClick={() => setPendingDelete(claim.id)}>Odstranit {claim.id}</button>
              </div>
              {detailId === claim.id && (
                <div>
                  <p>Číslo dokladu: {claim.documentNumber}</p>
                  <p>Poznámka: {claim.note}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
        <StatusMessage>{message}</StatusMessage>
      </section>
      {pendingDelete !== null && (
        <div role="dialog" aria-modal="true" aria-label={'Smazat reklamaci ' + pendingDelete}>
          <p>Opravdu smazat {pendingDelete}?</p>
          <a href="#cancel" onClick={event => { event.preventDefault(); setPendingDelete(null); }}>Zrušit výběr</a>
          <button type="button" onClick={() => { removeClaim(pendingDelete); setPendingDelete(null); }}>Opravdu odstranit</button>
        </div>
      )}
    </main>
  );
}
