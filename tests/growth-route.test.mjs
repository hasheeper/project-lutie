import assert from 'node:assert/strict';
import test from 'node:test';
import { NODES, THEMES } from '../src/game/catalog.ts';
import { StaticContentProvider } from '../src/game/providers.ts';
import { restoreRun } from '../src/game/restore.ts';
import {
  addLink,
  applyChoice,
  attachScript,
  chooseAction,
  commitAction,
  commitOuting,
  contextFor,
  enterWebStep,
  finishWebStep,
  revealWeb,
  selectAir,
  setBeat,
  settleSlice,
  startNewRun,
} from '../src/game/state.ts';
import { hasLink } from '../src/game/web-engine.ts';

test('45 mapped concepts cover 18 shared words, four quadrants and four distinct singularities', async () => {
  assert.equal(NODES.length, 45);
  assert.equal(new Set(NODES.map((n) => n.id)).size, NODES.length);
  assert.equal(NODES.filter((n) => n.common).length, 18);
  assert.equal(new Set(NODES.map((n) => n.quadrant)).size, 4);
  const ids = new Set(NODES.map((n) => n.id));
  for (const n of NODES) {
    assert.ok(n.ambientPool.length >= 4 && n.yumaHint.length >= 8);
    assert.ok(n.at.every((v) => v >= 0 && v <= 1));
    assert.ok(n.seedDefs.every((s) => ids.has(s.targetKnowledgeId)));
  }
  const provider = new StaticContentProvider();
  const scripts = new Set();
  for (const t of THEMES) {
    const bud = { ...t, id: t.targetMindId, charge: t.required, hatched: false };
    const script = await provider.generateSlice({ ...contextFor(startNewRun()), singularity: bud });
    assert.equal(script.id, t.singularityEventId);
    scripts.add(script.beats[0].text);
    assert.ok(
      script.beats[2].choices.every(
        (c) =>
          c.nodeId === t.targetMindId &&
          c.effects.some((e) => e.kind === 'hatch' && e.budId === bud.id) &&
          c.then.some((b) => b.text === c.snapshotQuote),
      ),
    );
  }
  assert.equal(scripts.size, 4);
});

test('a new run grows to its sixth-year peak and reaches the eighth-year summary in 42 played seasons', async t => {
  const visits = [
    'office', 'pool', 'shoal', 'dining', 'pool', 'dining',
    'office', 'institute', 'pool', 'living', 'pool', 'pool',
    'pool', 'pool', 'pool', 'street', 'dining', 'dining',
    'pool', 'office', 'dining', 'office', 'office', 'support',
    'living', 'pool', 'support', 'support', 'living', 'shoal',
    'pool', 'office',
  ];
  const tide = new Set([2, 3, 7]);
  const destinations = new Set(['street', 'shoal', 'institute']);
  const provider = new StaticContentProvider();
  let s = startNewRun();
  for (const [i, room] of visits.entries()) {
    s = selectAir(chooseAction(s), tide.has(i + 1) ? 'tide' : 'mist');
    s = destinations.has(room) ? commitOuting(s, room, 'carry') : commitAction(s, room);
    assert.equal(s.turn.target, destinations.has(room) ? 'outing' : room);
    const script = await provider.generateSlice(contextFor(s));
    s = attachScript(s, script);
    s = applyChoice(setBeat(s, 2), i === 0 ? 2 : 0);
    s = enterWebStep(settleSlice(s));
    const ids = s.web.litNodes;
    const suggested = THEMES.slice(0, 2).flatMap(t => t.loopNodeIds.map((a, n, loop) => [a, loop[(n + 1) % loop.length]]));
    const roomFocus = { office: 'glass', living: 'light', dining: 'pudding', support: 'kin', pool: 'water' };
    // Prioritise the two intended loops, then wake a seed near its next visit.
    for (let j = 0; j < 2 && s.inspiration; j++) {
      let edge = suggested.find(([a,b]) => ids.includes(a) && ids.includes(b) && !hasLink(s.web,a,b));
      if (!edge && s.web.links.length < 35) {
        for (const a of ids) {
          const def = NODES.find(n => n.id === a).seedDefs.find(d => !ids.includes(d.targetKnowledgeId));
          if (!def || s.web.seedSats.some(seed => seed.targetKnowledgeId === def.targetKnowledgeId)) continue;
          const focus = roomFocus[def.triggerRooms[0]];
          const b = [ids.includes(focus) ? focus : 'water', ...ids].find(b => b !== a && !hasLink(s.web,a,b));
          if (b) { edge = [a,b]; break; }
        }
      }
      if (!edge && s.web.links.length < 34) edge = ids.flatMap(a => ids.map(b => [a,b])).find(([a,b]) => a !== b && !hasLink(s.web,a,b));
      if (!edge) break;
      s = addLink(s, ...edge, await provider.resolveLinkBridge(...edge, contextFor(s, edge[0])));
    }
    if (i < 31) s = finishWebStep(s);
  }
  assert.equal(s.slice, 32);
  assert.equal(s.history.length, 32);
  assert.ok(s.web.litNodes.length >= 35 && s.web.litNodes.length <= 40);
  assert.ok(s.web.ambientSats.filter((a) => !a.lost).length >= 100);
  assert.ok(s.web.links.length >= 38 && s.web.links.length <= 48);
  assert.equal(s.web.starBuds.filter((b) => b.hatched).length, 2);
  const peak = { nodes: s.web.litNodes.length, satellites: s.web.ambientSats.filter(a => !a.lost).length,
    links: s.web.links.length };
  const losses = [];
  for (let slice = 33; slice <= 42; slice++) {
    s = finishWebStep(revealWeb(s));
    assert.equal(s.slice, slice);
    s = commitAction(chooseAction(s), 'pool');
    const script = await provider.generateSlice(contextFor(s));
    s = attachScript(s, script);
    s = enterWebStep(settleSlice(applyChoice(setBeat(s, 2), 0)));
    losses.push(s.web.extinguishedThisSlice.length);
    assert.deepEqual(s.history.at(-1).lost, s.web.extinguishedThisSlice);
    assert.equal(s.vitals.basePress, Math.min(s.vitals.pressCap, s.web.litNodes.length));
    assert.deepEqual(restoreRun(JSON.parse(JSON.stringify(s))), s);
    assert.deepEqual(contextFor(s).knownWhitelist, s.web.litNodes);
  }
  s = finishWebStep(revealWeb(s));
  assert.equal(s.phase, 'summary');
  assert.equal(s.history.length, 42);
  assert.equal(s.snapshots.length, 42);
  assert.ok(losses.every(n => n === 3 || n === 4));
  assert.ok(s.web.extinguishedNodes.length >= 35);
  assert.ok(!s.web.links.some(e => !e.broken && (!s.web.litNodes.includes(e.from) || !s.web.litNodes.includes(e.to))));
  assert.deepEqual(restoreRun(JSON.parse(JSON.stringify(s))), s);
  t.diagnostic(`S32: ${peak.nodes} nodes, ${peak.satellites} satellites, ${peak.links} links. S33–42: ${losses.join('/')}. Survived: ${s.web.litNodes.join(', ') || 'none'}.`);
});
