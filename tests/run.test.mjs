import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startNewRun,
  chooseAction,
  commitAction,
  attachScript,
  setBeat,
  applyChoice,
  settleSlice,
  enterWebStep,
  finishWebStep,
  selectAir,
  previewSlice,
  revealWeb,
  contextFor,
  forecast,
  changeVitals,
  canVisit,
  addLink,
  lightNode,
  BRIEFS,
} from '../src/game/state.ts';
import { StaticContentProvider } from '../src/game/providers.ts';
import { restoreRun, validScript } from '../src/game/restore.ts';

const provider = new StaticContentProvider();
const resume = (s) => restoreRun(JSON.parse(JSON.stringify(s)));
async function begin(state, room) {
  const pending = commitAction(chooseAction(state), room);
  assert.equal(pending.phase, 'prelude');
  return attachScript(pending, await provider.generateSlice(contextFor(pending)));
}
test('a fresh C01 player chooses the prism, sees their line in WEB and continues the same run after reload', async () => {
  const start = startNewRun();
  assert.deepEqual([start.cycle, start.slice, start.phase, start.vitals.hyd], [1, 1, 'brief', 100]);
  const s = await begin(start, 'living');
  assert.equal(s.turn.script.id, 'living');
  assert.deepEqual(resume(s), s);
  assert.equal(commitAction(s, 'dining'), s);
  const fork = setBeat(s, 2);
  const choice = fork.turn.script.beats[2].choices[0];
  const picked = applyChoice(fork, 0);
  assert.equal(picked.turn.beat, 3);
  assert.equal(applyChoice(picked, 1), picked);
  assert.deepEqual(resume(picked), picked);
  const settled = settleSlice(picked);
  assert.ok(choice.then.some((b) => b.text === choice.snapshotQuote));
  assert.deepEqual(settled.snapshots, [
    { slice: 1, room: 'living', nodeId: 'prism', quote: choice.snapshotQuote },
  ]);
  assert.ok(!settled.web.litNodes.includes('prism'));
  assert.ok(!settled.web.pendingReveal.includes('prism'));
  assert.ok(settled.web.seedSats.some(s => s.hostId === 'light' && s.targetKnowledgeId === 'prism' && !s.promoted));
  assert.equal(settled.history.length, 1);
  assert.equal(settleSlice(settled), settled);
  assert.deepEqual(resume(settled), settled);
  const web = enterWebStep(settled);
  assert.deepEqual(resume(web), web);
  const after = finishWebStep(revealWeb(web));
  assert.equal(after.slice, 2);
  assert.equal(after.vitals.hyd, settled.vitals.hyd);
  assert.ok(after.vitals.hyd < 100);
  assert.deepEqual(resume(after), after);
  assert.equal(finishWebStep(after), after);
  const pool = await begin(after, 'pool');
  const recovered = finishWebStep(enterWebStep(settleSlice(applyChoice(setBeat(pool, 2), 0))));
  const revisit = await begin(resume(recovered), 'living');
  const known = settleSlice(applyChoice(setBeat(revisit, 2), 0));
  assert.ok(known.web.litNodes.includes('prism'));
  assert.ok(known.web.seedSats.find(s => s.targetKnowledgeId === 'prism').promoted);
  assert.ok(known.web.links.some(e => e.from === 'light' && e.to === 'prism' && e.slice === 3));
  assert.equal(pool.turn.script.id, 'pool');
  assert.equal(pool.vitals.hyd, 100);
  assert.ok(pool.vitals.press <= after.vitals.press);
});
test('season and air alter the actual cost and forecast; going ashore never refills at season end', async () => {
  const s = startNewRun();
  assert.equal(new Set(BRIEFS.map((b) => b.id)).size, 8);
  const chill = previewSlice(s, 2);
  assert.ok(forecast(chill, 'living').hyd < forecast(s, 'living').hyd);
  const mist = selectAir(s, 'mist');
  const tide = selectAir(mist, 'tide');
  assert.ok(forecast(mist, 'living').hyd > forecast(tide, 'living').hyd);
  assert.equal(tide.inspiration, 3);
  for (const run of [s, chill, mist, tide]) {
    const prediction = forecast(run, 'office');
    const begun = await begin(run, 'office');
    assert.equal(begun.vitals.hyd, prediction.hydAt);
    assert.equal(selectAir(begun, 'mist'), begun);
    assert.equal(commitAction(begun, 'pool'), begun);
    const option = begun.turn.script.beats[2].choices[1];
    const done = settleSlice(applyChoice(setBeat(begun, 2), 1));
    const expected = Math.min(
      done.vitals.pressCap,
      Math.max(
        done.vitals.basePress,
        begun.vitals.press +
          (option.press ?? 0) +
          { still: -30, mist: 10, tide: 25 }[run.air] +
          (run.seasonBrief.modifiers.pressDelta ?? 0),
      ),
    );
    assert.equal(done.vitals.press, expected);
    assert.equal(done.vitals.hyd, prediction.hydAt);
  }
});
test('dehydration breaks ambient shields and the first dehydration/overload discoveries survive a reload', async () => {
  const mist = selectAir(startNewRun(), 'mist');
  const s = settleSlice(applyChoice(setBeat(await begin(mist, 'office'), 2), 1));
  assert.ok(s.web.ambientSats.some((a) => !a.lost));
  const exhausted = changeVitals(s, { hyd: -200, press: 200 });
  assert.equal(exhausted.vitals.hyd, 0);
  assert.equal(exhausted.vitals.press, exhausted.vitals.pressCap);
  assert.ok(exhausted.vitals.zeroHydTriggered && exhausted.vitals.overloadTriggered);
  assert.ok(exhausted.web.ambientSats.every((a) => a.lost));
  assert.ok(exhausted.web.litNodes.includes('thirst') && exhausted.web.litNodes.includes('sting'));
  assert.ok(exhausted.vitals.basePress > s.vitals.basePress);
  const rested = changeVitals(exhausted, { hyd: 10, press: -20 });
  const again = changeVitals(rested, { hyd: -20, press: 100 });
  assert.deepEqual(again.web.litNodes, exhausted.web.litNodes);
  assert.deepEqual(resume(again), again);
});
test('v1 migration restores implicit emergence edges; corrupt v2 scripts and references fall back atomically', async () => {
  const old = {
    version: 1,
    discoveries: ['pulse', 'boundary'],
    pending: ['pulse'],
    connections: [['water', 'glass']],
    emergences: ['boundary'],
  };
  const migrated = restoreRun(old);
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.web.pendingReveal, ['pulse']);
  assert.ok(migrated.web.links.some((l) => l.from === 'pain' && l.to === 'boundary'));
  assert.ok(migrated.web.links.some((l) => l.from === 'water' && l.to === 'glass'));
  assert.deepEqual(resume(migrated), migrated);
  const valid = await begin(migrated, 'pool');
  for (const corrupt of [
    null,
    {},
    { version: 1, discoveries: ['bad'] },
    { ...valid, phase: 'none' },
    { ...valid, vitals: { ...valid.vitals, press: Infinity } },
    { ...valid, turn: { ...valid.turn, script: {} } },
    { ...valid, web: { ...valid.web, pendingReveal: ['undefined'] } },
  ]) {
    assert.deepEqual(restoreRun(corrupt), startNewRun());
  }
  const badQuote = structuredClone(valid);
  badQuote.turn.script.beats[2].choices[0].snapshotQuote = '这句没有说过。';
  assert.deepEqual(restoreRun(badQuote), startNewRun());
});
test('every authored room follows the third-beat choice and each quote belongs to its chosen branch', async () => {
  for (const key of ['pool', 'office', 'support', 'living', 'dining']) {
    const s = await begin(startNewRun(), key);
    assert.ok(validScript(s.turn.script), key);
    assert.ok(s.turn.script.beats[2].choices.length >= 2);
  }
});
test('the provider sees only live one-hop neighbors around focus, plus a whitelist and up to two minds', () => {
  let s = startNewRun();
  s = addLink(s, 'touch', 'glass', { bridgeZh: '贴近', bridgeEn: 'meeting' });
  s = lightNode(s, 'cold');
  const ctx = contextFor(s, 'glass');
  assert.ok(ctx.focus1HopSubgraph.nodes.includes('touch'));
  assert.ok(!ctx.focus1HopSubgraph.nodes.includes('cold'));
  assert.ok(ctx.knownWhitelist.includes('cold'));
  assert.deepEqual(ctx.activeMinds, []);
});
test('the late room gates close in sequence and the final web step reaches summary exactly once', async () => {
  const s = startNewRun();
  for (const [slice, available] of [
    [32, 5],
    [33, 5],
    [34, 3],
    [35, 2],
    [36, 1],
  ]) {
    const late = previewSlice(s, slice);
    assert.equal(
      Object.keys({ pool: 1, office: 1, support: 1, living: 1, dining: 1 }).filter((k) => canVisit(late, k))
        .length,
      available,
    );
  }
  const last = await begin(previewSlice(s, 42), 'pool');
  const done = finishWebStep(enterWebStep(settleSlice(applyChoice(setBeat(last, 2), 0))));
  assert.equal(done.phase, 'summary');
  assert.deepEqual(resume(done), done);
  assert.equal(commitAction(done, 'pool'), done);
});
