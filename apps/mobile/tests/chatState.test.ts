import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AgentEvent } from '../src/lib/agentTypes';
import { applyStage, buildGenerateInput, newTurn, reduceTurn } from '../src/lib/chatState';

test('reduceTurn prevedie stream na plán, súbory, text a hotový stav', () => {
  const events: AgentEvent[] = [
    { type: 'run_started', runId: 'r', model: 'mock-large', route: { model: 'codestral', reason: 'code' } },
    { type: 'plan', plan: { summary: 'Timer', steps: [{ id: 'a', title: 'Kostra' }, { id: 'b', title: 'UI' }], filesPlanned: ['index.html'] } },
    { type: 'plan_step', stepId: 'a', state: 'running' },
    { type: 'file_started', path: 'index.html', action: 'create' },
    { type: 'file_done', path: 'index.html', bytes: 2048, action: 'create' },
    { type: 'text_delta', delta: 'Hotové ' },
    { type: 'text_delta', delta: 'čoskoro.' },
    { type: 'done', runId: 'r', summary: 'Pomodoro je pripravené' },
  ];
  const turn = events.reduce(reduceTurn, newTurn('t1', 'Pomodoro'));
  assert.equal(turn.status, 'done');
  assert.equal(turn.model, 'codestral');
  assert.deepEqual(turn.steps, { a: 'done', b: 'done' });
  assert.deepEqual(turn.files, [{ path: 'index.html', action: 'create', state: 'done', bytes: 2048 }]);
  assert.equal(turn.text, 'Hotové čoskoro.');
  assert.equal(turn.summary, 'Pomodoro je pripravené');
});

test('error udalosť nastaví chybový stav so správou', () => {
  const turn = reduceTurn(newTurn('t', 'x'), { type: 'error', code: 'timeout', message: 'Model neodpovedal', retriable: true });
  assert.equal(turn.status, 'error');
  assert.equal(turn.error, 'Model neodpovedal');
});

test('applyStage prepíše, pridá aj zmaže súbory', () => {
  const next = applyStage({ 'a.ts': '1', 'b.ts': '2' }, [
    { path: 'a.ts', content: '1b', action: 'modify' },
    { path: 'b.ts', content: '', action: 'delete' },
    { path: 'c.ts', content: '3', action: 'create' },
  ]);
  assert.deepEqual(next, { 'a.ts': '1b', 'c.ts': '3' });
});

test('buildGenerateInput: prvý prompt create, ďalší auto so súbormi a históriou', () => {
  assert.equal(buildGenerateInput('p', 'nový', {}, []).mode, 'create');
  const big = 'x'.repeat(120_001);
  const input = buildGenerateInput('p', 'pridaj tmavý režim', { 'index.html': '<h1>', 'huge.js': big }, ['Pomodoro']);
  assert.equal(input.mode, 'auto');
  assert.deepEqual(input.context?.files, [{ path: 'index.html', content: '<h1>' }]);
  assert.deepEqual(input.context?.history, [{ v: 1, prompt: 'Pomodoro' }]);
});
