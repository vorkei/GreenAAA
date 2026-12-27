import { AppHeader } from './components/AppHeader';
import { initialRecipe } from './data';
import { usePersistentState } from './usePersistentState';

function formatQuantity(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
}

export function App() {
  const [servings, setServings] = usePersistentState<number>('eval-edit-20-servings', initialRecipe.baseServings);
  const quantity = initialRecipe.baseQuantity * servings / initialRecipe.baseServings;

  function updateServings(value: string) {
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 1) {
      setServings(parsed);
    }
  }

  return (
    <main className="app" data-testid="app-ready">
      <AppHeader title="Recipe" />
      <section className="panel" aria-labelledby="recipe-title">
        <h2 id="recipe-title" data-testid="recipe-name">{initialRecipe.name}</h2>
        <p data-testid="recipe-servings">Serves {servings}</p>
        <p className="metric" data-testid="recipe-quantity">{formatQuantity(quantity)} {initialRecipe.unit}</p>
        <p className="muted" data-testid="recipe-original">Original: {initialRecipe.baseQuantity} {initialRecipe.unit} for {initialRecipe.baseServings} servings</p>
        <div className="field">
          <label htmlFor="servings-input">Servings</label>
          <input id="servings-input" data-testid="servings-input" type="number" min="1" step="1" value={servings} onChange={event => updateServings(event.target.value)} />
        </div>
      </section>
    </main>
  );
}
