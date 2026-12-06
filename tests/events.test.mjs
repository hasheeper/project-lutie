import test from 'node:test';
import assert from 'node:assert/strict';
import { diffRun } from '../src/game/events.ts';
import { advanceSlice, changeVitals, previewSlice, selectAir, startNewRun } from '../src/game/state.ts';

test('a committed new season emits the actual brief, year and limits; previews, reloads and the final summary stay quiet', () => {
  const start = startNewRun();
  const prev = { ...previewSlice(start, 32), phase: 'web_step' };
  const next = advanceSlice(prev);
  const events = diffRun(prev, next);
  assert.deepEqual(events.find(e => e.type === 'sliceAdvanced'), { type: 'sliceAdvanced', from: 32, to: 33 });
  assert.deepEqual(events.find(e => e.type === 'cycleAdvanced'), { type: 'cycleAdvanced', from: 6, to: 7 });
  assert.deepEqual(events.find(e => e.type === 'briefChanged'), { type: 'briefChanged', id: next.seasonBrief.id });
  assert.deepEqual(events.find(e => e.type === 'capShrink').hyd, [100, 85]);
  assert.equal(events.some(e => e.type === 'roomLocked'), false);
  for (const [a, b] of [[prev, prev], [prev, structuredClone(prev)], [start, previewSlice(start, 33)], [next, start]]) {
    assert.deepEqual(diffRun(a, b), []);
  }
  const firstRoom = { ...changeVitals(start, { hyd: -95 }), phase: 'prelude' };
  assert.deepEqual(diffRun(firstRoom, startNewRun()), []);
  const last = { ...previewSlice(start, 42), phase: 'web_step' };
  assert.deepEqual(diffRun(last, advanceSlice(last)), []);
});

test('physiology, climate, rooms and institutional decisions follow rule deltas', () => {
  const start = startNewRun(), air = selectAir(start, 'tide');
  assert.deepEqual(diffRun(start, air).map(e => e.type), ['air', 'inspiration']);
  const dry = changeVitals(air, { hyd: -100, press: 100 });
  const changes = diffRun(air, dry);
  assert.deepEqual(changes.filter(e => e.type === 'danger').map(e => e.kind), ['dry', 'overload']);
  assert.deepEqual(changes.find(e => e.type === 'vitals'), { type: 'vitals', hyd: -100, press: 100 - start.vitals.press });
  assert.deepEqual(changes.filter(e => e.type === 'roomLocked').map(e => e.room), ['support', 'living', 'dining']);
  assert.deepEqual(diffRun(dry, changeVitals(dry, { hyd: 90 })).filter(e => e.type === 'roomOpened').map(e => e.room), ['support', 'living', 'dining']);
  const institute = { ...start.institute, reports: { ...start.institute.reports, 3: 'hide' } };
  assert.deepEqual(diffRun(start, { ...start, institute }), [{ type: 'institute', year: 3, decision: 'hide' }]);
});

test('new, promoted and lost stars, charge, hatching, items and undirected links retain their identities', () => {
  const prev = startNewRun(), next = structuredClone(prev);
  const sat = { id: 'old', zh: '水音', en: 'Ripple', hostId: 'water', bornSlice: 1 };
  prev.web.ambientSats.push(sat);
  next.web.ambientSats.push({ ...sat, lost: true }, { ...sat, id: 'new' });
  next.web.extinguishedNodes.push('pain');
  next.web.litNodes.push('cold');
  next.web.seedSats.push({ id: 's', hostId: 'water', zh: '玻璃', targetKnowledgeId: 'glass', promoted: true });
  next.web.starBuds.push({ id: 'b', title: '边界', loopNodeIds: ['glass','water','pain'], singularityEventId: 'boundary', targetMindId: 'boundary', charge: 3, required: 3, hatched: true });
  next.web.links = next.web.links.map(l => ({ ...l, from: l.to, to: l.from }));
  next.web.links.push({ from: 'light', to: 'cold' });
  next.items.push({ id: 'relic-1', kind: 'light', name: '棱镜', room: 'office', at: [0, 0, 0], tags: [] });
  assert.deepEqual(diffRun(prev, next), [
    { type: 'item', id: 'relic-1', kind: 'light' }, { type: 'nodeLit', id: 'cold', tier: 'perception' },
    { type: 'nodeLost', id: 'pain' }, { type: 'ambient', ids: ['new'] }, { type: 'ambientLost', ids: ['old'] },
    { type: 'seed', id: 's' }, { type: 'promote', id: 'glass' },
    { type: 'budCharge', id: 'b', from: 0, to: 3, required: 3 }, { type: 'hatch', id: 'boundary' },
    { type: 'link', from: 'light', to: 'cold' },
  ]);
  assert.deepEqual(diffRun(next, structuredClone(next)), []);
});
