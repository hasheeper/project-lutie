import assert from 'node:assert/strict';
import test from 'node:test';
import { startNewRun, previewNextDecay, lingerReview, forecastAction, commitAction, playScene,
  applyChoice, settleSlice, diffAnimations, addLink, reserveBud, reserveReunion, restoreGame, serializeGame, cycleOfV3 } from '../src/game/engine-v3.ts';
import { addSatellite, connect, newWeb, starMetrics } from '../src/game/concept-graph.ts';
import { decayBudget, simulateDecay } from '../src/game/decay-v3.ts';
import { briefOf, capOf } from '../src/game/state.ts';

const patch = (web, id, props) => ({ ...web, nodes: { ...web.nodes, [id]: { ...web.nodes[id], ...props } } });
function late(web, slice = 33) {
  const state = startNewRun();
  const cap = capOf(slice);
  return { ...state, run: { ...state.run, web, slice, cycle: cycleOfV3(slice), seasonBrief: briefOf(slice),
    vitals: { ...state.run.vitals, hydCap: cap, pressCap: cap, hyd: cap } } };
}

test('global high-M targeting attacks one frail neighbor first, then consumes body shield without changing intrinsic points', () => {
  let web = patch({ ...newWeb(), edges: {} }, 'name', { intrinsic: { p: 0, k: 0, m: 60 }, bodyShield: 5 });
  web = connect(web, 'name', 'glass');
  web = addSatellite(web, 'glass', { name: '薄霜', points: { p: 12, k: 0, m: 0 } }, 'event');
  const satellite = Object.values(web.satellites).at(-1);
  const result = simulateDecay(web, 33);
  assert.deepEqual(result.report.hitNodeIds, ['glass', 'name']);
  assert.deepEqual(result.report.extinguishedNodeIds, ['glass']);
  assert.deepEqual(result.report.extinguishedSatelliteIds, [satellite.id]);
  assert.equal(result.web.nodes.name.bodyShield, 3);
  assert.deepEqual(result.web.nodes.name.intrinsic, web.nodes.name.intrinsic);
  assert.equal(web.satellites[satellite.id].status, 'attached');
  const reversed = { ...web, nodes: Object.fromEntries(Object.entries(web.nodes).reverse()) };
  assert.deepEqual(simulateDecay(reversed, 33).report, result.report);
  assert.deepEqual(Array.from({ length: 10 }, (_, i) => decayBudget(i + 33)), [5,7,9,11,13,16,20,25,30,36]);
});

test('shared edge shield damage persists and its contribution is withdrawn from both ends once', () => {
  let web = patch({ ...newWeb(), edges: {} }, 'name', { intrinsic: { p: 0, k: 0, m: 65 }, bodyShield: 2 });
  web = connect(web, 'name', 'glass', { zh: '薄膜' }, { points: { p: 0, k: 0, m: 25 }, source: 'link' });
  web = addSatellite(web, 'glass', { name: '一面', points: { p: 15, k: 0, m: 0 } }, 'event');
  web = addSatellite(web, 'glass', { name: '另一面', points: { p: 15, k: 0, m: 0 } }, 'event');
  const edge = Object.values(web.edges)[0];
  const first = simulateDecay(web, 33);
  assert.equal(first.web.satellites[edge.satelliteId].shield, 2);
  assert.equal(starMetrics(first.web, 'name').points.m, 90);
  const later = simulateDecay(first.web, 34);
  assert.equal(later.web.satellites[edge.satelliteId].status, 'lost');
  assert.equal(later.report.extinguishedSatelliteIds.filter(id => id === edge.satelliteId).length, 1);
  assert.equal(starMetrics(later.web, 'name').points.m, 65);
  assert.equal(later.web.edges[edge.id].status, 'broken');

  const cleared = simulateDecay(web, 42);
  for (const id of ['water', 'light', 'touch']) {
    assert.equal(cleared.web.nodes[id].alive, true);
    assert.deepEqual(cleared.web.nodes[id].intrinsic, { p: 30, k: 0, m: 0 });
  }
  assert.ok(cleared.report.extinguishedNodeIds.every(id => !web.nodes[id].isInstinctBase));
});

test('all three review effects are once per season and preview matches the exact restored settlement', () => {
  let web = patch({ ...newWeb(), edges: {} }, 'name', { intrinsic: { p: 0, k: 0, m: 60 }, bodyShield: 6 });
  web = patch(connect(web, 'name', 'glass'), 'pain', { bodyShield: 1 });
  const state = late(web);
  const warned = previewNextDecay(state);
  assert.ok(warned.extinguishedNodeIds.includes('glass'));
  const guarded = lingerReview(state, 'glass');
  assert.equal(guarded.run.review.kind, 'block_lethal');
  assert.equal(lingerReview(guarded, 'name'), guarded);
  assert.ok(!previewNextDecay(guarded).extinguishedNodeIds.includes('glass'));
  const repaired = lingerReview(state, 'pain');
  assert.equal(repaired.run.review.kind, 'repair_body');
  assert.equal(repaired.run.web.nodes.pain.bodyShield, 2);
  const grown = lingerReview(state, 'water');
  assert.equal(grown.run.review.kind, 'grow_shield');
  assert.equal(starMetrics(grown.run.web, 'water').satellites.filter(sat => sat.source === 'review').length, 2);
  assert.equal(addLink(grown, 'glass', 'water'), grown);
  assert.equal(reserveBud(grown, 'bud-1'), grown);
  assert.equal(reserveReunion(grown, 'core-1'), grown);

  const ready = applyChoice(playScene(commitAction(guarded, { kind: 'room', room: 'pool' })), 0);
  const restored = restoreGame(serializeGame(ready));
  assert.deepEqual(restored, ready);
  const result = settleSlice(restored);
  assert.deepEqual(result.run.lastDecay, previewNextDecay(guarded));
  assert.deepEqual(diffAnimations(restored, result).map(event => event.type), ['decay_applied']);
  assert.equal(settleSlice(result), result);
  assert.equal(previewNextDecay(result).slice, 34);
});

test('MAP impact uses three-bead magnitudes and detects both risks without applying the static pool relief ashore', () => {
  // Fix the weather to the same dry-season reference even when the DEMO starts in fog.
  const fresh = startNewRun();
  const start = { ...fresh, run: { ...fresh.run, seasonBrief: briefOf(1) } };
  const living = { kind: 'room', room: 'living' };
  const normal = forecastAction(start, living).impact;
  assert.equal(normal.hydrationMagnitude, 3);
  assert.equal(normal.pressureMagnitude, 1);
  assert.equal(normal.pressureFill, .09);
  assert.equal(normal.risk, undefined);
  const almost = { ...start, run: { ...start.run, vitals: { ...start.run.vitals, hyd: 30, press: 96 } } };
  assert.equal(forecastAction({...almost, run:{...almost.run,air:'tide'}}, living).impact.risk, 'both');
  assert.equal(forecastAction(start, { kind: 'outing', mode: 'carry', dest: 'shoal' }).allowed, false);
  const high = { ...start, run: { ...start.run, vitals: { ...start.run.vitals, press: 97 } } };
  const pool = { kind: 'room', room: 'pool' };
  assert.equal(forecastAction(high, pool).impact.pressureFill, .47);
  const stay = playScene(commitAction(high, pool));
  const chosen = applyChoice(stay, 0);
  const settled = settleSlice(chosen);
  assert.equal(settled.run.vitals.press, settled.run.vitals.basePress + Math.round(91 * .45 + (1.5 - 5) * .81));
});
