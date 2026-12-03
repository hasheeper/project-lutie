import test from 'node:test';
import assert from 'node:assert/strict';
import { NODES } from '../src/game/catalog.ts';
import { decayWeb } from '../src/game/decay.ts';
import { chargeBuds, applyWebEffect, readyBud } from '../src/game/web-engine.ts';
import { previewWeb } from '../src/game/web-preview.ts';
import { restoreRun } from '../src/game/restore.ts';
import { StaticContentProvider } from '../src/game/providers.ts';
import {
  startNewRun,
  commitAction,
  contextFor,
  settleSlice,
  enterWebStep,
  finishWebStep,
  attachScript,
  applyChoice,
  setBeat,
  revealWeb,
  previewSlice,
  lightNode,
  observationSummary,
  recallCase,
  withWeb,
  canVisit,
} from '../src/game/state.ts';
const provider = new StaticContentProvider();
const reload = (s) => restoreRun(JSON.parse(JSON.stringify(s)));
async function perform(s, index = 0) {
  const action = commitAction(s, 'pool');
  const script = await provider.generateSlice(contextFor(action));
  assert.ok(script.beats[2].choices[index]);
  const acted = attachScript(action, script);
  return settleSlice(applyChoice(setBeat(acted, 2), index));
}
test('ten late settlements shed real shields, break incident threads and shrink the whitelist and base pressure exactly once', async () => {
  let s = previewWeb(startNewRun(), 'stress');
  assert.equal(s.slice, 32);
  s = finishWebStep(enterWebStep(await perform(s)));
  assert.equal(s.slice, 33);
  const initial = new Set(s.web.litNodes);
  let lostTotal = 0,
    seenBefore = [];
  for (let turn = 33; turn <= 42; turn++) {
    assert.equal(s.vitals.hydCap, Math.max(25, 100 - 15 * (turn - 32)));
    assert.equal(s.vitals.pressCap, s.vitals.hydCap);
    assert.equal(canVisit(s, 'office'), s.vitals.hydCap >= 55);
    assert.deepEqual(contextFor(s).extinguishedThisSlice, seenBefore);
    const before = s;
    s = await perform(s);
    const lost = s.web.extinguishedThisSlice,
      event = s.web.lastDecay;
    assert.equal(lost.length, turn % 2 ? 4 : 3);
    assert.deepEqual(s.history.at(-1).lost, lost);
    assert.equal(event.slice, turn);
    assert.equal(event.revealed, false);
    assert.equal(settleSlice(s), s);
    assert.equal(decayWeb(s.web, turn), s.web);
    assert.deepEqual(reload(s), s);
    assert.ok(s.vitals.basePress < before.vitals.basePress);
    for (const id of lost) {
      assert.ok(s.web.extinguishedNodes.includes(id));
      assert.ok(!contextFor(s).knownWhitelist.includes(id));
      assert.equal(lightNode(s, id), s);
      assert.ok(s.web.ambientSats.filter((a) => a.hostId === id).every((a) => a.lost));
      assert.ok(s.web.links.filter((e) => e.from === id || e.to === id).every((e) => e.broken));
    }
    for (const id of event.lostAmbientIds) {
      assert.ok(before.web.ambientSats.some((a) => a.id === id && !a.lost));
      assert.ok(s.web.ambientSats.some((a) => a.id === id && a.lost));
    }
    for (const edge of event.brokenLinks) {
      assert.ok(before.web.links.some((e) => e.from === edge.from && e.to === edge.to && !e.broken));
    }
    assert.ok(contextFor(s).knownWhitelist.every((id) => initial.has(id)));
    if (turn < 42) assert.ok(contextFor(s).activeMinds.length === 2);
    lostTotal += lost.length;
    seenBefore = lost;
    s = revealWeb(enterWebStep(s));
    assert.equal(s.web.lastDecay.revealed, true);
    assert.deepEqual(s.web.extinguishedThisSlice, lost);
    assert.deepEqual(reload(s), s);
    s = finishWebStep(s);
  }
  assert.equal(lostTotal, 35);
  assert.equal(s.phase, 'summary');
  assert.equal(s.web.litNodes.length, initial.size - lostTotal);
  assert.deepEqual(reload(s), s);
  const summary = observationSummary(s);
  assert.equal(summary.peakNodes, 40);
  assert.equal(summary.slices, 11);
  assert.equal(summary.minds.length, 2);
  assert.deepEqual(summary.survivors, s.web.litNodes);
  assert.ok(summary.snapshots.every((m) => s.snapshots.some((snapshot) => snapshot.quote === m.quote)));
  assert.deepEqual(observationSummary(startNewRun()).minds, []);
});
test('at equal topology the protected host outlasts bare peripheral peers, and a dead loop cannot be charged or hatched', () => {
  let web = {
    ...startNewRun().web,
    links: [],
    litNodes: ['light', 'touch', 'water', 'pain', 'cold', 'pulse'],
  };
  for (let i = 0; i < 5; i++)
    web = applyWebEffect(web, { kind: 'ambient', hostId: 'pulse', zh: '余韵' + i, en: 'ring ' + i }, 31);
  const next = decayWeb(web, 33);
  assert.ok(next.litNodes.includes('pulse'));
  assert.ok(next.extinguishedThisSlice.includes('cold'));
  assert.ok(next.lastDecay.lostAmbientIds.length >= 1);
  const ring = previewWeb(startNewRun(), 'ready').web;
  const faded = decayWeb({ ...ring, litNodes: ring.starBuds[0].loopNodeIds }, 33);
  assert.ok(faded.starBuds[0].loopNodeIds.some((id) => !faded.litNodes.includes(id)));
  assert.equal(readyBud(faded), null);
  const half = { ...faded, starBuds: faded.starBuds.map((b) => ({ ...b, charge: 1 })) };
  assert.equal(
    chargeBuds(half, () => true, 2),
    half,
  );
  assert.equal(applyWebEffect(faded, { kind: 'hatch', budId: faded.starBuds[0].id }, 34), faded);
});
test('M1–M3 saves migrate the optional final interaction; an empty web can finish, preserving the one-time case memory', async () => {
  const s = startNewRun();
  const old = structuredClone(s);
  delete old.caseRecalled;
  delete old.inspirationSpent;
  assert.deepEqual(restoreRun(old), s);
  assert.equal(recallCase(s), s);
  const lit = [...s.web.litNodes];
  const empty = withWeb(s, {
    ...s.web,
    litNodes: [],
    extinguishedNodes: lit,
    extinguishedThisSlice: lit,
    links: s.web.links.map((e) => ({ ...e, broken: true })),
  });
  const late = previewSlice(empty, 42);
  const held = recallCase(late);
  assert.notEqual(held, late);
  assert.equal(recallCase(held), held);
  assert.deepEqual(reload(held), held);
  const settled = await perform(held);
  assert.equal(settled.caseRecalled, true);
  const summary = finishWebStep(enterWebStep(settled));
  assert.equal(summary.phase, 'summary');
  assert.deepEqual(observationSummary(summary).survivors, []);
  assert.equal(startNewRun().caseRecalled, false);
  assert.deepEqual(reload(summary), summary);
});
test('a 42-turn new run ends with forty-two journal entries and starts over without discoveries, case flags or history', async () => {
  let s = startNewRun();
  const initial = [...s.web.litNodes];
  for (let turn = 1; turn <= 42; turn++) {
    assert.equal(s.slice, turn);
    s = finishWebStep(revealWeb(enterWebStep(await perform(s))));
  }
  assert.equal(s.phase, 'summary');
  assert.deepEqual(reload(s), s);
  assert.equal(observationSummary(s).slices, 42);
  assert.equal(s.history.at(-1).slice, 42);
  const fresh = startNewRun();
  assert.equal(fresh.slice, 1);
  assert.equal(fresh.history.length, 0);
  assert.deepEqual(fresh.web.litNodes, initial);
  assert.deepEqual(fresh.web.extinguishedNodes, []);
  assert.equal(fresh.web.lastDecay, undefined);
  assert.ok(s.web.extinguishedNodes.every((id) => NODES.some((n) => n.id === id)));
});
