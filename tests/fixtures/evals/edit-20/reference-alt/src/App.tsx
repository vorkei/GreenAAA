import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { initialRecipe } from './data';
import { usePersistentState } from './usePersistentState';

type Unit = 'grams' | 'kilograms';

function formatQuantity(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
}

export function App() {
  const [servings, setServings] = usePersistentState<number>('eval-edit-20-servings', initialRecipe.baseServings);
  const [unit, setUnit] = useState<Unit>('grams');
  const quantity = initialRecipe.baseQuantity * servings / initialRecipe.baseServings;
  const displayed = unit === 'kilograms' ? quantity / 1000 : quantity;
  const unitLabel = unit === 'kilograms' ? 'kg' : 'g';

  function updateServings(value: string) {
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 1) setServings(parsed);
  }

  return (
    <main className="app">
      <AppHeader title="Rice converter" />
      <section className="panel" aria-labelledby="recipe-title">
        <h2 id="recipe-title">{initialRecipe.name}</h2>
        <p>Serves {servings}</p>
        <p className="metric">{formatQuantity(displayed)} {unitLabel}</p>
        <p className="muted">Base: {initialRecipe.baseQuantity} grams for {initialRecipe.baseServings} servings</p>
        <fieldset>
          <legend>Weight unit</legend>
          <label><input type="radio" name="weight-unit" value="grams" checked={unit === 'grams'} onChange={() => setUnit('grams')} /> Grams (g)</label>
          <label><input type="radio" name="weight-unit" value="kilograms" checked={unit === 'kilograms'} onChange={() => setUnit('kilograms')} /> Kilograms (kg)</label>
        </fieldset>
        <div className="field">
          <label htmlFor="servings-input">Servings</label>
          <input id="servings-input" type="number" min="1" step="1" value={servings} onChange={event => updateServings(event.target.value)} />
        </div>
      </section>
    </main>
  );
}
