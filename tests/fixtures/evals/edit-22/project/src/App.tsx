import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { StatusMessage } from './components/StatusMessage';
import { initialGoal, initialPledges } from './data';
import type { Goal, Pledge } from './types';
import { usePersistentState } from './usePersistentState';

export function App() {
  const [goal, setGoal] = usePersistentState<Goal>('eval-edit-22-goal', initialGoal);
  const [pledges, setPledges] = usePersistentState<Pledge[]>('eval-edit-22-pledges', initialPledges);
  const [target, setTarget] = useState(String(goal.target));
  const [message, setMessage] = useState('');

  function saveGoal(event: FormEvent) {
    event.preventDefault();
    const value = Number(target);
    if (!Number.isFinite(value) || value <= 0) {
      setMessage('Enter a positive goal amount.');
      return;
    }
    setGoal({ ...goal, target: value });
    setMessage('Goal updated to ' + value + '.');
  }

  function removePledge(id: string) {
    setPledges(pledges.filter(pledge => pledge.id !== id));
    setMessage('Pledge ' + id + ' was removed.');
  }

  const total = pledges.reduce((sum, pledge) => sum + pledge.amount, 0);

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title={goal.name} />
      <section className="panel" aria-labelledby="goal-title">
        <h2 id="goal-title">Donation goal</h2>
        <dl>
          <div><dt>Goal</dt><dd className="metric" data-testid="goal-amount">{goal.target}</dd></div>
          <div><dt>Total pledged</dt><dd className="metric" data-testid="pledge-total">{total}</dd></div>
        </dl>
        <form onSubmit={saveGoal}>
          <div className="row">
            <div className="field">
              <label htmlFor="goal-input">Goal amount</label>
              <input id="goal-input" data-testid="goal-input" type="number" min="1" step="1" value={target} onChange={event => setTarget(event.target.value)} />
            </div>
            <button data-testid="save-goal" type="submit">Save goal</button>
          </div>
        </form>
      </section>
      <section className="panel" aria-labelledby="pledges-title">
        <h2 id="pledges-title">Pledges</h2>
        <ul className="list" data-testid="pledge-list">
          {pledges.map(pledge => (
            <li key={pledge.id} data-testid={'pledge-' + pledge.id}>
              <p data-testid={'pledge-amount-' + pledge.id}>Pledge {pledge.id}: {pledge.amount}</p>
              <button data-testid={'remove-' + pledge.id} className="secondary" type="button" onClick={() => removePledge(pledge.id)}>Remove pledge</button>
            </li>
          ))}
        </ul>
      </section>
      <StatusMessage>{message}</StatusMessage>
    </main>
  );
}
