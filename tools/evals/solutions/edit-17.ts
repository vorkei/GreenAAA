const referenceApp = `import { useState } from 'react';
import type { FormEvent } from 'react';
import { AppHeader } from './components/AppHeader';
import { columnLabels, initialTasks } from './data';
import type { ColumnId, Task } from './types';
import { usePersistentState } from './usePersistentState';

const columns: ColumnId[] = ['ceka', 'rozpracovano', 'hotovo'];

export function App() {
  const [tasks, setTasks] = usePersistentState<Task[]>('eval-edit-17-tasks', initialTasks);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  function moveTask(id: string, column: ColumnId) {
    setTasks(tasks.map(task => task.id === id ? { ...task, column } : task));
  }

  function renameTask(id: string, name: string) {
    const trimmed = name.trim();
    if (trimmed === '') return;
    setTasks(tasks.map(task => task.id === id ? { ...task, name: trimmed } : task));
  }

  function submitRename(event: FormEvent, task: Task) {
    event.preventDefault();
    renameTask(task.id, drafts[task.id] ?? task.name);
  }

  return (
    <main className="app">
      <AppHeader title="Zakázky" />
      <div className="row">
        {columns.map(column => (
          <section key={column} className="panel" aria-label={columnLabels[column]}>
            <h2>{columnLabels[column]}</h2>
            <ul className="list">
              {tasks.filter(task => task.column === column).map(task => (
                <li key={task.id}>
                  <p>{task.name}</p>
                  <form onSubmit={event => submitRename(event, task)}>
                    <label htmlFor={'rename-' + task.id}>Nový název pro {task.name}</label>
                    <input id={'rename-' + task.id} value={drafts[task.id] ?? task.name} onChange={event => setDrafts({ ...drafts, [task.id]: event.target.value })} />
                    <button type="submit">Uložit název</button>
                  </form>
                  {columns.filter(target => target !== column).map(target => (
                    <button key={target} className="secondary" type="button" onClick={() => moveTask(task.id, target)}>Přesunout do {columnLabels[target]}</button>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
`;

const alternateApp = referenceApp
  .replace('<AppHeader title="Zakázky" />', '<AppHeader title="Pracovní nástenka" />')
  .replace('>Nový název pro {task.name}</label>', '>Přejmenovat {task.name}</label>')
  .replace(
    '                    <button type="submit">Uložit název</button>',
    '                    <a href="#save" onClick={event => { event.preventDefault(); renameTask(task.id, drafts[task.id] ?? task.name); }}>Uložit přejmenování</a>',
  );

if (alternateApp === referenceApp || !alternateApp.includes('Uložit přejmenování')) throw new Error('edit-17 alternate mutation did not apply');

const brokenApp = referenceApp.replace(
  'setTasks(tasks.map(task => task.id === id ? { ...task, column } : task));',
  'setTasks(tasks.map(task => ({ ...task, column })));',
);
if (brokenApp === referenceApp) throw new Error('edit-17 broken mutation did not apply');

export const edit17Reference = { 'src/App.tsx': referenceApp };
export const edit17ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit17Broken = { 'src/App.tsx': brokenApp };
