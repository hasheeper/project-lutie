import test from 'node:test';
import assert from 'node:assert/strict';
import { NODES, THEMES } from '../src/game/catalog.ts';
import {
  addLink,
  applyChoice,
  attachScript,
  commitAction,
  contextFor,
  finishWebStep,
  enterWebStep,
  lightNode,
  previewSlice,
  selectAir,
  setBeat,
  settleSlice,
  startNewRun,
} from '../src/game/state.ts';
import { StaticContentProvider } from '../src/game/providers.ts';
import {
  applyWebEffect,
  hasThemeLoop,
  readyBud,
  shedAmbient,
  shieldOf,
  connectNodes,
} from '../src/game/web-engine.ts';
import { previewWeb } from '../src/game/web-preview.ts';
import { restoreRun } from '../src/game/restore.ts';

const provider = new StaticContentProvider();
const base = () => startNewRun();
function seedAndGrow(web, id, slice = 1) {
  return applyWebEffect(web, { kind: 'light', nodeId: id }, slice);
}
function closeTheme(web, theme, slice = 1) {
  const ids = theme.loopNodeIds;
  for (const id of ids) web = seedAndGrow(web, id, slice);
  for (let i = 0; i < ids.length; i++)
    web = connectNodes(web, ids[i], ids[(i + 1) % ids.length], slice, {}, 1);
  return web;
}
async function play(s, room, index = 0) {
  s = commitAction(s, room);
  assert.equal(s.phase, 'prelude');
  const script = await provider.generateSlice(contextFor(s));
  return settleSlice(applyChoice(setBeat(attachScript(s, script), 2), index));
}
test('duplicates and exhausted inspiration leave the source immutable, including after repeatedly swapping chamber conditions', () => {
  let s = addLink(base(), 'water', 'glass');
  assert.equal(s.inspiration, 1);
  assert.equal(addLink(s, 'glass', 'water'), s);
  s = addLink(s, 'glass', 'pain');
  assert.equal(s.inspiration, 0);
  assert.equal(addLink(s, 'name', 'water'), s);
  s = selectAir(s, 'tide');
  s = addLink(s, 'name', 'water');
  assert.equal(s.inspiration, 0);
  s = selectAir(selectAir(s, 'mist'), 'tide');
  assert.equal(s.inspiration, 0);
  assert.equal(restoreRun(structuredClone(s)).inspirationSpent, 3);
  const renewed = previewSlice(s, 2);
  assert.equal(renewed.inspiration, 3);
  assert.equal(renewed.inspirationSpent, 0);
});
test('each ambient is a single real shield and a seed promotes exactly once carrying its original host thread', () => {
  let w = base().web;
  const original = shieldOf(w, 'light');
  const ambient = { kind: 'ambient', hostId: 'light', zh: '隔水的', en: 'through water' };
  w = applyWebEffect(w, ambient, 1);
  assert.equal(shieldOf(w, 'light'), original + 1);
  assert.equal(applyWebEffect(w, ambient, 1), w);
  w = shedAmbient(w, 'light', 1);
  assert.equal(shieldOf(w, 'light'), original);
  w = applyWebEffect(w, { kind: 'seed', hostId: 'light', nodeId: 'prism' }, 1);
  const seed = w.seedSats[0];
  assert.ok(seed.triggerItems.includes('light'));
  assert.deepEqual(seed.triggerRooms, ['living']);
  assert.ok(!w.litNodes.includes('prism'));
  w = applyWebEffect(w, { kind: 'promote', hostId: 'light', nodeId: 'prism' }, 2);
  assert.equal(w.seedSats[0].id, seed.id);
  assert.equal(w.seedSats[0].promoted, true);
  assert.equal(w.links.filter((l) => l.from === 'light' && l.to === 'prism').length, 1);
  assert.equal(applyWebEffect(w, { kind: 'promote', hostId: 'light', nodeId: 'prism' }, 2), w);
  assert.notEqual(connectNodes(w, 'prism', 'water', 2, {}, 1), w);
});
test('theme detection requires a simple closed path through each live participant, including four-word paths', () => {
  let w = base().web;
  assert.equal(hasThemeLoop(w, ['water', 'pain', 'glass']), false);
  w = connectNodes(w, 'pain', 'glass', 1, {}, 1);
  assert.equal(w.starBuds.length, 0);
  w = connectNodes(w, 'glass', 'water', 1, {}, 1);
  assert.equal(hasThemeLoop(w, ['water', 'pain', 'glass']), true);
  assert.equal(w.starBuds.length, 1);
  assert.equal(w.starBuds[0].charge, 0);
  assert.equal(hasThemeLoop(w, ['water', 'pain', 'touch', 'glass']), false);
  w = connectNodes(w, 'touch', 'glass', 1, {}, 1);
  assert.equal(hasThemeLoop(w, ['water', 'pain', 'touch', 'glass']), true);
  assert.equal(
    hasThemeLoop({ ...w, litNodes: w.litNodes.filter((id) => id !== 'touch') }, [
      'water',
      'pain',
      'touch',
      'glass',
    ]),
    false,
  );
});
test('a closed triangle charges twice in tide and only the matching played singularity can awaken a mind', async () => {
  let s = selectAir(base(), 'tide');
  s = addLink(addLink(s, 'pain', 'glass'), 'glass', 'water');
  assert.equal(s.web.starBuds[0].charge, 0);
  assert.equal(lightNode(s, 'boundary'), s);
  s = await play(s, 'pool');
  assert.equal(s.web.starBuds[0].charge, 2);
  s = finishWebStep(enterWebStep(s));
  s = await play(s, 'office');
  assert.equal(readyBud(s.web)?.targetMindId, 'boundary');
  s = finishWebStep(enterWebStep(s));
  s = await play(s, 'pool');
  assert.equal(s.turn.script.id, 'singularity-boundary');
  assert.ok(s.web.litNodes.includes('boundary'));
  assert.ok(s.web.starBuds[0].hatched);
  assert.equal(s.web.links.filter((l) => l.to === 'boundary').length, 3);
  assert.deepEqual(restoreRun(structuredClone(s)), s);
});
test('only two hearts can be reserved or awakened; an extra theme gives a shield and resonance bridge', () => {
  let w = base().web;
  w = closeTheme(w, THEMES[0]);
  w = closeTheme(w, THEMES[1]);
  w = closeTheme(w, THEMES[2]);
  assert.equal(w.starBuds.length, 2);
  assert.ok(w.links.some((e) => e.bridgeZh?.includes('共鸣')));
  assert.ok(w.ambientSats.some((a) => a.zh === '余韵'));
  for (const bud of w.starBuds) {
    w = { ...w, starBuds: w.starBuds.map((b) => (b.id === bud.id ? { ...b, charge: b.required } : b)) };
    w = applyWebEffect(w, { kind: 'hatch', budId: bud.id }, 5);
  }
  assert.equal(w.litNodes.filter((id) => NODES.some((n) => n.id === id && n.tier === 'mind')).length, 2);
  w = closeTheme(w, THEMES[3]);
  assert.equal(w.starBuds.length, 2);
  assert.equal(readyBud(w), null);
});
test('stress and readiness fixtures use actual lit nodes, persisted satellites and threads', () => {
  const stress = previewWeb(base(), 'stress');
  assert.equal(stress.web.litNodes.length, 40);
  assert.ok(stress.web.ambientSats.filter((a) => !a.lost).length >= 100);
  assert.equal(stress.web.links.length, 45);
  assert.deepEqual(restoreRun(structuredClone(stress)), stress);
  assert.equal(readyBud(previewWeb(base(), 'ready').web)?.targetMindId, 'boundary');
  assert.equal(previewWeb(base(), 'loop').web.starBuds.length, 0);
});
