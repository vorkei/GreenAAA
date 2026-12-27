import { AppHeader } from './components/AppHeader';
import { columnLabels, initialTasks } from './data';
import type { ColumnId, Task } from './types';
import { usePersistentState } from './usePersistentState';

const columns: ColumnId[] = ['ceka', 'rozpracovano', 'hotovo'];

export function App() {
  const [tasks, setTasks] = usePersistentState<Task[]>('eval-edit-17-tasks', initialTasks);

  function moveTask(id: string, column: ColumnId) {
    setTasks(tasks.map(task => task.id === id ? { ...task, column } : task));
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
                  {columns.filter(target => target !== column).map(target => (
                    <button key={target} className="secondary" type="button" onClick={() => moveTask(task.id, target)}>
                      Přesunout do {columnLabels[target]}
                    </button>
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
