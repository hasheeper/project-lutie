import assert from 'node:assert/strict';
import test from 'node:test';
import { care, clampLight, lightFeedback } from '../src/game/care.ts';
import { resolveConnection } from '../src/game/connections.ts';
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

test('water and feeding retain their distinct discovery, mood, speech and pulse timing', () => {
  assert.deepEqual(care('water', 0.62), {
    kind: 'water', discovery: 'cold', mood: 'curious', seconds: 4, line: 'water', pulseDelay: 0,
  });
  assert.deepEqual(care('feed', 0.96), {
    kind: 'feed', mood: 'curious', seconds: 6, line: 'feed', lineDelay: 2600, pulseDelay: 2100,
  });
});

test('light presets wrap and dial feedback respects the original thresholds', () => {
  assert.deepEqual([-0.01, 0.04, 0.62, 1.05].map(clampLight), [0.04, 0.04, 0.62, 1]);
  for (const [light, next] of [[0.04, 0.28], [0.26, 0.62], [0.28, 0.62], [0.62, 0.96], [0.96, 0.28]]) {
    assert.equal(care('light', light).light, next);
  }
  for (const [light, mood, line] of [
    [0.19, 'drowsy', 'dim'], [0.2, 'calm', 'soft'], [0.72, 'calm', 'soft'],
    [0.73, 'calm', 'bright'], [0.9, 'calm', 'bright'], [0.91, 'overload', 'overload'],
  ]) assert.deepEqual(lightFeedback(light), { mood, line });
});

const shown = { targetShown: true, emerging: false };

test('a thread retracts on an empty, self, unknown, hidden or busy target', () => {
  const start = initialProgress();
  for (const [to, state] of [
    [null, shown], ['pain', shown], ['cold', shown], ['glass', { ...shown, targetShown: false }],
    ['glass', { ...shown, emerging: true }],
  ]) assert.equal(resolveConnection(start, 'pain', to, state).kind, 'retract');
});

test('ordinary threads record player order once, with bridge words or a faint connection', () => {
  const start = initialProgress();
  const linked = resolveConnection(start, 'glass', 'water', shown);
  assert.deepEqual(linked.progress.connections, [['glass', 'water']]);
  assert.deepEqual(linked.association.wake, ['chill']);
  assert.deepEqual(linked.association.bridge, [['droplet', '水珠']]);
  assert.equal(resolveConnection(linked.progress, 'water', 'glass', shown).kind, 'pulse');
  assert.equal(resolveConnection(start, 'light', 'water', shown).kind, 'pulse');
  const faint = resolveConnection(start, 'light', 'name', shown);
  assert.deepEqual(faint.progress.connections, [['light', 'name']]);
  assert.equal(faint.association, undefined);
  assert.deepEqual(start.connections, []);
});

test('emergence uses recipe order, waits to commit and restores both implicit threads', () => {
  const start = initialProgress();
  const outcome = resolveConnection(start, 'glass', 'pain', shown);
  assert.deepEqual(outcome, { kind: 'emerge', recipe: { from: ['pain', 'glass'], to: 'boundary' } });
  assert.deepEqual(start.emergences, []);
  const formed = discover(start, outcome.recipe.to, { pending: false, emerged: true });
  for (const id of outcome.recipe.from) {
    assert.equal(resolveConnection(formed, 'boundary', id, shown).kind, 'pulse');
  }
  assert.deepEqual(resolveConnection(formed, 'pain', 'glass', shown).progress.connections, [['pain', 'glass']]);
});

test('sealed minds leave the ordinary association or unresolved link available', () => {
  const start = initialProgress();
  const home = resolveConnection(start, 'name', 'touch', shown);
  assert.equal(home.kind, 'connect');
  assert.deepEqual(home.association.bridge, [['that hand', '那只手']]);
  const progress = { ...start, discoveries: ['years', 'pulse'] };
  const finite = resolveConnection(progress, 'pulse', 'years', shown);
  assert.equal(finite.kind, 'connect');
  assert.equal(finite.association, undefined);
});
