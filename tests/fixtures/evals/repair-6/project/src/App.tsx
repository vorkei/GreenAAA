import { AppHeader } from './components/AppHeader';
import { projectFiles } from './data';
import { downloadProject } from './downloadProject';

export function App() {
  return (
    <main className="app">
      <AppHeader title="Můj projekt">
        <button type="button" onClick={() => downloadProject(projectFiles)}>Stáhnout ZIP</button>
      </AppHeader>
      <section className="panel" aria-label="Náhled">
        <h2>Pokus</h2>
        <p>Náhled projektu běží přímo tady.</p>
      </section>
      <section className="panel" aria-label="Soubory">
        <p>Soubory projektu</p>
        <ul className="list">{Object.keys(projectFiles).map(path => <li key={path}>{path}</li>)}</ul>
      </section>
    </main>
  );
}
