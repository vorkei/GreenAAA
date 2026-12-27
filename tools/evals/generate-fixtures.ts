import { resolve } from 'node:path';
import { definitions } from './definitions';
import { writeFixture } from './fixture-factory';

async function main() {
  const onlyArg = process.argv.find(arg => arg.startsWith('--only='));
  const only = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',').filter(Boolean)) : null;
  const root = resolve(import.meta.dirname, '../../tests/fixtures/evals');
  const selected = definitions.filter(definition => !only || only.has(definition.id));
  if (only) {
    const missing = [...only].filter(id => !definitions.some(definition => definition.id === id));
    if (missing.length) throw new Error(`Unknown fixture IDs: ${missing.join(', ')}`);
  }
  for (const definition of selected) {
    writeFixture(definition, root);
    process.stdout.write(`WROTE ${definition.id}\n`);
  }
  process.stdout.write(`TOTAL ${selected.length}\n`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
