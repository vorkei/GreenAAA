import assert from 'node:assert/strict';
import { test } from 'node:test';
import { streamAgent } from '../src/lib/agentStream';
import type { AgentEvent } from '../src/lib/agentTypes';
import { applyStage, buildGenerateInput, newTurn, reduceTurn } from '../src/lib/chatState';

/* Beží proti skutočnému LOV-DEVIL backendu. V koreni repa spusti `npm run server:mock`
   a potom: GREENAAA_API_URL=http://127.0.0.1:8787 npm test */
const baseUrl = process.env.GREENAAA_API_URL;

test('celý chat proti backendu: create a potom iterácia nad vygenerovanými súbormi', { skip: !baseUrl && 'GREENAAA_API_URL nie je nastavené' }, async () => {
  const run = async (prompt: string, project: Record<string, string>, previous: string[]) => {
    const events: AgentEvent[] = [];
    for await (const event of streamAgent(buildGenerateInput('greenaaa-it', prompt, project, previous), { baseUrl: baseUrl! })) events.push(event);
    return events;
  };

  const first = await run('Minimalistický Pomodoro časovač', {}, []);
  const types = first.map(event => event.type);
  assert.equal(types[0], 'run_started');
  assert.equal(types.at(-1), 'done', `posledná udalosť: ${types.at(-1)}`);
  assert.ok(types.includes('plan') && types.includes('stage'), types.join(','));

  const turn = first.reduce(reduceTurn, newTurn('t', 'x'));
  assert.equal(turn.status, 'done');
  assert.ok(turn.files.length > 0 && turn.files.every(file => file.state === 'done'));

  let project: Record<string, string> = {};
  for (const event of first) if (event.type === 'stage') project = applyStage(project, event.files);
  assert.ok(Object.keys(project).length > 0);

  const second = await run('Pridaj tmavý režim', project, ['Minimalistický Pomodoro časovač']);
  assert.equal(second.at(-1)?.type, 'done', second.map(event => event.type).join(','));
});
