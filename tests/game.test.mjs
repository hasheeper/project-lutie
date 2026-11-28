import assert from 'node:assert/strict';
import test from 'node:test';
import { knock } from '../src/game/observation.ts';
import { discover, initialProgress, readProgress, viewDiscoveries } from '../src/game/progress.ts';

test('a clear pane reacts to every knock, including the exposed area beside settings', () => {
  const feedback = { discovery: 'pulse', mood: 'curious', seconds: 4, line: 'tap' };
  assert.deepEqual(knock('observe', false), feedback);
  assert.deepEqual(knock('system', false), feedback);
  assert.equal(knock('observe', true), null);
  assert.equal(knock('map', false), null);
  assert.equal(knock('web', false), null);
});

test('discoveries keep their first number and opening WEB only consumes pending notices', () => {
  const start = initialProgress();
  const cold = discover(start, 'cold', { pending: true });
  const both = discover(cold, knock('observe', false).discovery, { pending: true });
  assert.deepEqual(both.discoveries, ['cold', 'pulse']);
  assert.deepEqual(both.pending, ['cold', 'pulse']);
  assert.equal(discover(both, 'pulse', { pending: true }), both);
  const seen = viewDiscoveries(both);
  assert.deepEqual(seen.pending, []);
  assert.deepEqual(seen.discoveries, both.discoveries);
  assert.equal(discover(seen, 'pulse', { pending: true }), seen);
  assert.deepEqual(start.discoveries, []);
});

const catalog = [
  { id: 'pain', tier: 'perception', lit: true }, { id: 'glass', tier: 'knowledge', lit: true },
  { id: 'cold', tier: 'perception' }, { id: 'pulse', tier: 'perception' },
  { id: 'boundary', tier: 'mind' }, { id: 'finite', tier: 'mind', sealed: true },
];

test('v1 restores discovery order, pending notices, connections and emerged concepts together', () => {
  const progress = {
    version: 1, discoveries: ['cold', 'boundary', 'pulse'], pending: ['pulse'],
    connections: [['cold', 'glass']], emergences: ['boundary'],
  };
  const emerged = discover(initialProgress(), 'boundary', { pending: false, emerged: true });
  assert.deepEqual(emerged.emergences, ['boundary']);
  assert.deepEqual(emerged.pending, []);
  assert.deepEqual(readProgress(JSON.parse(JSON.stringify(progress)), catalog), progress);
  assert.deepEqual(readProgress(initialProgress(), catalog), initialProgress());
});

test('malformed, unknown or inconsistent progress starts a fresh game', () => {
  const fresh = initialProgress();
  for (const bad of [
    null, [], { version: 2 }, { ...fresh, pending: ['pulse'] },
    { ...fresh, discoveries: ['unknown'] }, { ...fresh, discoveries: ['finite'] },
    { ...fresh, discoveries: ['pulse', 'pulse'] }, { ...fresh, discoveries: ['boundary'] },
    { ...fresh, connections: [['pulse', 'glass']] }, { ...fresh, connections: [null] },
  ]) assert.deepEqual(readProgress(bad, catalog), fresh);
});
