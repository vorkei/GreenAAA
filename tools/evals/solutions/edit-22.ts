const referenceApp = `import { useState } from 'react';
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
  const percent = goal.target > 0 ? Math.round(total / goal.target * 10000) / 100 : 0;

  return (
    <main className="app">
      <AppHeader title={goal.name} />
      <section className="panel" aria-labelledby="goal-title">
        <h2 id="goal-title">Donation goal</h2>
        <dl>
          <div><dt>Goal</dt><dd className="metric">{goal.target}</dd></div>
          <div><dt>Total pledged</dt><dd className="metric">{total}</dd></div>
        </dl>
        <div
          role="progressbar"
          aria-label="Donation progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={total + ' of ' + goal.target}
        >{percent}%</div>
        <p>{total} of {goal.target}</p>
        <form onSubmit={saveGoal}>
          <div className="row">
            <div className="field">
              <label htmlFor="goal-input">Goal amount</label>
              <input id="goal-input" type="number" min="1" step="1" value={target} onChange={event => setTarget(event.target.value)} />
            </div>
            <button type="submit">Save goal</button>
          </div>
        </form>
      </section>
      <section className="panel" aria-labelledby="pledges-title">
        <h2 id="pledges-title">Pledges</h2>
        <ul className="list">
          {pledges.map(pledge => (
            <li key={pledge.id}>
              <p>Pledge {pledge.id}: {pledge.amount}</p>
              <button className="secondary" type="button" onClick={() => removePledge(pledge.id)}>Remove pledge</button>
            </li>
          ))}
        </ul>
      </section>
      <StatusMessage>{message}</StatusMessage>
    </main>
  );
}
`;

const alternateApp = referenceApp
  .replace('<AppHeader title={goal.name} />', '<AppHeader title={goal.name + " progress"} />')
  .replace(`        <div
          role="progressbar"
          aria-label="Donation progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={total + ' of ' + goal.target}
        >{percent}%</div>
        <p>{total} of {goal.target}</p>`, `        <progress aria-label="Goal progress" max={goal.target} value={total}>{percent}%</progress>
        <p>Pledged {total} / goal {goal.target}</p>`);

if (alternateApp === referenceApp || !alternateApp.includes('<progress') || !alternateApp.includes('Pledged {total}')) {
  throw new Error('edit-22 alternate mutation did not apply');
}

const brokenApp = referenceApp.replace(
  'setPledges(pledges.filter(pledge => pledge.id !== id));',
  'setPledges(pledges.filter(pledge => pledge.id === id));',
);
if (brokenApp === referenceApp) throw new Error('edit-22 broken mutation did not apply');

export const edit22Reference = { 'src/App.tsx': referenceApp };
export const edit22ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit22Broken = { 'src/App.tsx': brokenApp };
