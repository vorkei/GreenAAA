const referenceApp = `import { useState } from 'react';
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
  const unitLabel = unit === 'kilograms'
    ? (displayed === 1 ? 'kilogram' : 'kilograms')
    : (displayed === 1 ? 'gram' : 'grams');

  function updateServings(value: string) {
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 1) setServings(parsed);
  }

  return (
    <main className="app">
      <AppHeader title="Recipe" />
      <section className="panel" aria-labelledby="recipe-title">
        <h2 id="recipe-title">{initialRecipe.name}</h2>
        <p>Serves {servings}</p>
        <p className="metric">{formatQuantity(displayed)} {unitLabel}</p>
        <p className="muted">Original: {initialRecipe.baseQuantity} grams for {initialRecipe.baseServings} servings</p>
        <div className="field">
          <label htmlFor="unit">Unit</label>
          <select id="unit" value={unit} onChange={event => setUnit(event.target.value as Unit)}>
            <option value="grams">Grams</option>
            <option value="kilograms">Kilograms</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="servings-input">Servings</label>
          <input id="servings-input" type="number" min="1" step="1" value={servings} onChange={event => updateServings(event.target.value)} />
        </div>
      </section>
    </main>
  );
}
`;

const alternateApp = referenceApp
  .replace("import { useState } from 'react';", "import { useState } from 'react';")
  .replace('  const unitLabel = unit === \'kilograms\'\n    ? (displayed === 1 ? \'kilogram\' : \'kilograms\')\n    : (displayed === 1 ? \'gram\' : \'grams\');', "  const unitLabel = unit === 'kilograms' ? 'kg' : 'g';")
  .replace('<AppHeader title="Recipe" />', '<AppHeader title="Rice converter" />')
  .replace('<p className="muted">Original:', '<p className="muted">Base:')
  .replace(`        <div className="field">
          <label htmlFor="unit">Unit</label>
          <select id="unit" value={unit} onChange={event => setUnit(event.target.value as Unit)}>
            <option value="grams">Grams</option>
            <option value="kilograms">Kilograms</option>
          </select>
        </div>`, `        <fieldset>
          <legend>Weight unit</legend>
          <label><input type="radio" name="weight-unit" value="grams" checked={unit === 'grams'} onChange={() => setUnit('grams')} /> Grams (g)</label>
          <label><input type="radio" name="weight-unit" value="kilograms" checked={unit === 'kilograms'} onChange={() => setUnit('kilograms')} /> Kilograms (kg)</label>
        </fieldset>`);

if (alternateApp === referenceApp || !alternateApp.includes('Weight unit') || !alternateApp.includes('Base:')) {
  throw new Error('edit-20 alternate mutation did not apply');
}

const brokenApp = referenceApp.replace(
  '<p className="muted">Original: {initialRecipe.baseQuantity} grams for {initialRecipe.baseServings} servings</p>',
  '<p className="muted">Original: {quantity} grams for {servings} servings</p>',
);
if (brokenApp === referenceApp) throw new Error('edit-20 broken mutation did not apply');

export const edit20Reference = { 'src/App.tsx': referenceApp };
export const edit20ReferenceAlt = { 'src/App.tsx': alternateApp };
export const edit20Broken = { 'src/App.tsx': brokenApp };
