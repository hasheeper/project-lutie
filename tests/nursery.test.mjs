import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChoice, finalizeRun, chooseAction, commitAction, DEMO_START_SLICE, forecastAction,
  playScene, readGame, restartObservation, settleSlice, startNewRun, startNextRun,
  advanceSlice, enterWebStep, selectAir, soloOuting,
} from '../src/game/engine-v3.ts';
import {
  compileNurseryConfig, defaultSkippedNursery, deriveConstitution, firstGestures,
  nurseryDecor, nurseryDecorIds, substrates, waterSamples, tuningAt,
} from '../src/game/nursery.ts';
import { FIRST_MEETING, rhythms, sensoryPrompt } from '../src/game/nursery-memory.ts';
import { answerWindow, canAnswerWindow } from '../src/game/nursery-encounter.ts';
import { soloStock } from '../src/game/outings.ts';
import { newWeb } from '../src/game/concept-graph.ts';
import { entryDelta } from '../src/game/action-cost.ts';
import { interactionSurge, loadPlan, remainingFloating, roomLoad } from '../src/game/cognitive-load.ts';
import { AIR } from '../src/game/state.ts';
import { parseGame, serializeGame } from '../src/game/save-v3.ts';
import { createGame, keys, parseBackup } from '../src/browser/store-v3.ts';
import { compileDirectorContext, compileRoomSceneContext, compileWhisperContext, compileEventChronicle, compileSeasonIncrement } from '../src/llm/context.ts';
import { soundSpace } from '../src/audio/lutie-bridge.ts';
import { resolveMusicSlot } from '../src/audio/dsp/music-deck.ts';
import { fluidic } from '../src/audio/dsp/fluidic-ui.ts';
import { VoicePool } from '../src/audio/core/voices.ts';
import pack from '../src/audio/recipes/lutie.v1.json' with { type: 'json' };
import manifest from '../dist-koma/lutie.koma-app/manifest.json' with { type: 'json' };
import { extension as app, modelSamples } from '../dist-koma/lutie.koma-app/server/index.mjs';
import { playSample } from '../prototype/js/v3-play-samples.js';

const draft = {
  substrate: 'white', decorId: 'shard', sampleId: 'shoal', firstGesture: 'watch',
  flow: .7, lumen: .5,
};
const config = compileNurseryConfig(draft);
const room = room => ({ kind: 'room', room });
const roundTrip = game => parseGame(serializeGame(game));
const command = (state, action, payload = {}) => app.apply(state, action, payload, 'floor', undefined, 'request');
const sealed = () => app.state.parse({ game: playSample('cradle').initial, prologueSeen: true });
const shaped = tick => ({ ...draft, version: 2, flow: tick / 100, lumen: (100 - tick) / 100 });

test('linked dials have 101 distinct settings and validate their version on both entry points', () => {
  const pairs = new Set();
  for (let i = 0; i <= 100; i++) {
    const tank = compileNurseryConfig(shaped(i)).tank;
    const factors = tuningAt(tank.flow);
    pairs.add(factors.hydration + '/' + factors.stimulus);
    assert.ok(Math.abs(factors.hydration - (1 - .003 * (i - 50))) < 1e-10);
    assert.ok(Math.abs(factors.stimulus - (1 + (i - 50) * (i < 50 ? .002 : .0016))) < 1e-10);
  }
  assert.equal(pairs.size, 101);
  const end = sealed();
  for (const nursery of [{...shaped(65), version: 1}, {...shaped(65), lumen: .36},
    {...shaped(65), flow: .655, lumen: .345}, {...shaped(50), stimulus: 1}]) {
    assert.throws(() => compileNurseryConfig(nursery));
    assert.throws(() => command(end, 'nextRun', { coreIds: [], nursery }));
  }
  for (const flow of [0, 1]) {
    const legacy = startNewRun(compileNurseryConfig({ ...draft, flow, lumen: flow }));
    assert.equal(roundTrip(legacy).run.constitution, 'balanced');
    assert.equal(legacy.run.tuningRemainders, undefined);
  }
});

test('balanced integer cost plus carried tuning differences survives forecasts, saves and retries', () => {
  const action = room('support');
  for (const [tick, total] of [[50,75],[60,73],[65,72],[70,71]]) {
    const initial = selectAir(startNewRun(compileNurseryConfig(shaped(tick))), 'still');
    let state = initial;
    for (let i = 0; i < 5; i++) {
      const before = serializeGame(state);
      const preview = forecastAction(state, action);
      assert.deepEqual(forecastAction(state, action), preview);
      assert.equal(serializeGame(state), before);
      const entered = roundTrip(commitAction(state, action));
      assert.equal(preview.impact.hydrationFill, entered.run.vitals.hyd / entered.run.vitals.hydCap);
      assert.equal(entered.run.tuningRemainders.stimulus, state.run.tuningRemainders.stimulus);
      assert.equal(commitAction(entered, action), entered);
      // Replay the same S5 conditions, carrying only the water already spent.
      state = { ...initial, run: { ...initial.run, vitals: entered.run.vitals, tuningRemainders: entered.run.tuningRemainders } };
    }
    assert.equal(initial.run.vitals.hyd - state.run.vitals.hyd, total);
    assert.deepEqual(restartObservation(state).run.tuningRemainders, { hydration: 0, stimulus: 0 });
  }
});

test('new stimulus is charged once after a scene or immediately on solo return, including Hosted projections', () => {
  const end = sealed();
  const hosted = command(end, 'nextRun', { coreIds: [], nursery: shaped(65) }).state;
  const start = selectAir(hosted.game, 'still');
  const action = room('support');
  const entered = commitAction(start, action);
  const plan = entered.run.turn.loadPlan;
  assert.equal(plan.stimulus, 10);
  const done = settleSlice(applyChoice(playScene(roundTrip(entered)), 0), []);
  assert.deepEqual(roundTrip(done).run.tuningRemainders, { hydration: .3385, stimulus: .1944 });
  assert.deepEqual(settleSlice(done).run.tuningRemainders, done.run.tuningRemainders);
  const next = advanceSlice(roundTrip(enterWebStep(done)));
  const projected = app.projectView(app.state.parse({ ...hosted, game: roundTrip(next) }));
  assert.deepEqual(projected.hud.tuningRemainders, done.run.tuningRemainders);
  assert.deepEqual(forecastAction({run:projected.chamber},action), forecastAction(next,action));
  const solo = roundTrip(soloOuting(start, 'street'));
  assert.deepEqual(solo.run.tuningRemainders, { hydration: 0, stimulus: .34992 });
  assert.equal(forecastAction(start, room('pool')).impact.constitutionHint, undefined);
  assert.match(forecastAction(start, action).impact.constitutionHint, /偏致密.*少耗水/);
  for (const tuningRemainders of [undefined, { hydration: .6, stimulus: 0 }, { hydration: 0, stimulus: -.51 }]) {
    assert.equal(roundTrip({ ...start, run: { ...start.run, tuningRemainders } }), null);
  }
});

test('constitution requires both the high dial and the gap, including exact decimal stops', () => {
  for (const [high, low] of [[.65, .45], [.7, .5], [.85, .65], [1, 0]]) {
    assert.equal(deriveConstitution(high, low), 'dense');
    assert.equal(deriveConstitution(low, high), 'delicate');
  }
  for (const [a, b] of [[0, 0], [.5, .5], [.64, 0], [.65, .46], [.9, .71], [1, 1]]) {
    assert.equal(deriveConstitution(a, b), 'balanced');
    assert.equal(deriveConstitution(b, a), 'balanced');
  }
});

test('substrates and samples bias the same or different axes before a single normalization', () => {
  assert.deepEqual(substrates.map(s => s.axis), ['attachment', 'boundary', 'self']);
  assert.deepEqual(waterSamples.map(s => s.axis), ['boundary', 'attachment', 'self', 'horizon']);
  assert.equal(new Set(waterSamples.map(s => s.tint)).size, 4);
  const original = newWeb().nodes.water.soilGene;
  for (const sand of substrates) for (const sample of waterSamples) {
    const next = compileNurseryConfig({ ...draft, substrate: sand.id, sampleId: sample.id });
    const gene = newWeb(next).nodes.water.soilGene;
    for (const axis of Object.keys(original)) {
      const bias = (axis === sand.axis ? .06 : 0) + (axis === sample.axis ? .22 : 0);
      assert.equal(next.soilBias[axis] ?? 0, bias);
      assert.ok(Math.abs(gene[axis] - (original[axis] + bias) / 1.28) < 1e-12);
    }
  }
  assert.deepEqual(config.soilBias, { attachment: .28 });
});

test('each old object creates one pre-conscious satellite on a live host, gestures only change the record', () => {
  assert.deepEqual(nurseryDecorIds(), ['pebble', 'shard', 'ring']);
  assert.deepEqual(nurseryDecor.slice(0, 3).map(item => item.hostId), ['touch', 'glass', 'water']);
  for (const item of nurseryDecor) {
    const compiled = compileNurseryConfig({ ...draft, decorId: item.id });
    const [sat] = compiled.bonusSatellites;
    const web = newWeb(compiled);
    assert.equal(Object.keys(web.satellites).length, 1, item.id);
    const [installed] = Object.values(web.satellites);
    assert.equal(installed.name, item.name);
    assert.equal(installed.attachment.starId, item.hostId);
    assert.deepEqual(installed.contribution, sat.points);
    assert.equal(sat.points.m, 0);
    assert.equal(sat.points.p + sat.points.k, 10);
    assert.deepEqual(web.pendingReveal, []);
  }
  assert.equal(firstGestures.length, 4);
  for (const { id } of firstGestures) {
    const choice = { ...draft, firstGesture: id };
    assert.deepEqual(compileNurseryConfig(choice), { ...config, tank: choice });
  }
});

function legacyArchive(profile) {
  for (const ending of [...profile.wildArchive, ...Object.values(profile.canonArchive).flat()]) delete ending.heirlooms;
}

test('legacy archive fallback unlocks all durable keepsakes in stable order and ignores pudding', () => {
  const { profile } = sealed().game;
  legacyArchive(profile);
  const base = nurseryDecorIds();
  assert.deepEqual(nurseryDecorIds(profile), base);
  profile.cabinet[0].name = '焦糖布丁';
  profile.cabinet[1].snapshot.quote = '银勺';
  assert.deepEqual(nurseryDecorIds(profile), [...base, 'silver-spoon']);
  profile.cabinet.at(-1).parentAnchors[0] = '八音盒';
  profile.canonArchive.LETTING_GO.at(-1).snapshotQuote = '海螺';
  profile.wildArchive.at(-1).snapshotQuote = '木壳发条八音盒';
  assert.deepEqual(nurseryDecorIds(profile), [...base, 'music-box', 'ocean-shell', 'silver-spoon']);
  profile.cabinet.reverse();
  assert.deepEqual(nurseryDecorIds(profile), [...base, 'music-box', 'ocean-shell', 'silver-spoon']);
  assert.deepEqual(nurseryDecorIds(sealed().game.profile), base);
});

test('run 1 starts cleanly at Cycle 02 without nursery; run 2+ unlocks nursery atomically via startNextRun', () => {
  const initial = startNewRun();
  assert.equal(initial.run.runIndex, 1);
  assert.equal(initial.run.slice, DEMO_START_SLICE);
  assert.equal(initial.run.nurseryTank, undefined);
  assert.equal(initial.run.constitution, undefined);
  assert.ok(!app.stateOnlyActions.includes('completeNursery'));
  assert.throws(() => command(app.initial(), 'completeNursery', draft));

  const end = sealed().game;
  const shaped = startNextRun(end, [], config);
  assert.equal(shaped.run.runIndex, end.run.runIndex + 1);
  assert.equal(readGame(shaped).constitution, 'dense');
  assert.deepEqual(readGame(shaped).nurseryTank, draft);
  assert.equal(startNextRun(initial, [], config), initial);
  assert.equal(startNextRun(end, [], compileNurseryConfig({ ...draft, decorId: 'music-box' })), end);
});

test('skipping in run 2+ seals a balanced opening and is stable across save and restart', () => {
  const skipped = compileNurseryConfig({ skipped: true });
  assert.deepEqual(skipped, defaultSkippedNursery());
  const end = sealed().game;
  const plain = startNextRun(end, []);
  const state = startNextRun(end, [], skipped);
  assert.deepEqual(state.run.web, plain.run.web);
  assert.deepEqual(state.run.vitals, plain.run.vitals);
  assert.equal(state.run.constitution, 'balanced');
  assert.deepEqual(state.run.nurseryTank, {
    substrate: 'white', decorId: null, sampleId: null, firstGesture: 'watch', flow: .5, lumen: .5, skipped: true,
  });
  assert.deepEqual(roundTrip(restartObservation(chooseAction(state))), roundTrip(state));
});

test('save line 0.5 accepts unshaped openings and in-flight turns, rejects inconsistent snapshots', () => {
  assert.equal(manifest.saveLine, '0.5');
  assert.ok(manifest.entries.shared['prototype/js/runtime/game/nursery.js']);
  for (const legacy of [startNewRun(), commitAction(startNewRun(), room('living'))]) {
    const restored = roundTrip(legacy);
    assert.deepEqual(restored, JSON.parse(serializeGame(legacy)));
    assert.ok(!Object.hasOwn(restored.run, 'constitution') && !Object.hasOwn(restored.run, 'nurseryTank'));
    const balanced = { ...restored.run, constitution: 'balanced' };
    assert.deepEqual(entryDelta(restored.run, room('living')), entryDelta(balanced, room('living')));
    assert.deepEqual(loadPlan(restored.run, 'living'), loadPlan(balanced, 'living'));
  }
  const state = startNewRun(config);
  assert.deepEqual(roundTrip(state).run.nurseryTank, draft);
  const badTanks = [
    { ...draft, flow: Infinity }, { ...draft, lumen: -1 }, { ...draft, substrate: 'bad' },
    { ...draft, decorId: null }, { ...draft, sampleId: 'bad' }, { ...draft, firstGesture: 'bad' },
    { ...draft, skipped: false }, { ...draft, extra: true }, { ...defaultSkippedNursery().tank, lumen: 1 },
  ];
  for (const nurseryTank of badTanks) {
    assert.equal(roundTrip({ ...state, run: { ...state.run, nurseryTank } }), null);
  }
  for (const constitution of ['constructor', 'delicate', null, undefined]) {
    assert.equal(roundTrip({ ...state, run: { ...state.run, constitution } }), null);
  }
});

test('next-run shaping is one durable write with the opening, including quota failure, retry and manual slots', () => {
  const db = new Map();
  let fail = false;
  const storage = {
    getItem: key => db.get(key) ?? null,
    setItem(key, value) {
      if (fail) throw new DOMException('', 'QuotaExceededError');
      db.set(key, value);
    },
    removeItem: key => db.delete(key),
  };
  const end = sealed().game;
  const game = createGame({ initial: end, storage });
  assert.ok(game.setAutoRecord(false));
  assert.ok(game.saveNow());
  const before = storage.getItem(keys.core);
  const shape = state => startNextRun(state, [], config);
  fail = true;
  game.update(shape);
  assert.ok(game.saveFailed);
  assert.equal(game.get().runIndex, end.run.runIndex);
  assert.equal(game.get().nurseryTank, undefined);
  assert.equal(storage.getItem(keys.core), before);
  fail = false;
  game.update(shape);
  assert.ok(!game.saveFailed);
  const saved = JSON.parse(storage.getItem(keys.core));
  assert.equal(saved.run.runIndex, end.run.runIndex + 1);
  assert.deepEqual(saved.run, saved.folio.opening);
  assert.deepEqual(saved.run.nurseryTank, draft);
  game.update(chooseAction);
  assert.ok(game.saveSlot('slot-1'));
  const restored = createGame({ storage });
  assert.equal(restored.get().phase, 'brief');
  assert.ok(restored.load('slot-1'));
  assert.equal(restored.get().phase, 'choose');
  assert.ok(restored.newObservation());
  assert.deepEqual(restored.select(s => s.run), saved.run);
  assert.deepEqual(parseBackup(restored.exportBackup()).slots[0].state.folio.opening, saved.run);
});

for (const [constitution, flow, lumen, hydration, stimulus, cue] of [
  ['balanced', .5, .5, 1, 1, ''],
  ['dense', .7, .5, .85, 1.08, '体表凝胶比寻常稍厚实，离水更从容，但遇强刺激回神慢半拍。'],
  ['delicate', .5, .7, 1.15, .9, '凝胶轻薄清透，情绪随光水变化得快，离水也比寻常更易发干。'],
]) test(constitution + ' scales dry hydration and stimulus only, with matching forecast, settlement and qualitative cues', () => {
  const choice = { ...draft, flow, lumen };
  const state = startNewRun(compileNurseryConfig(choice));
  const { run } = state;
  const plain = { ...run, constitution: undefined };
  for (const name of Object.keys(roomLoad)) {
    const action = room(name);
    const plan = loadPlan(plain, name);
    assert.deepEqual(loadPlan(run, name), { ...plan, stimulus: plan.stimulus * stimulus });
    if (name === 'pool' || name === 'wetdeck') {
      assert.deepEqual(entryDelta(run, action), entryDelta(plain, action));
    } else {
      const dry = roomLoad[name].hyd * AIR[run.air].shore * (run.seasonBrief.modifiers.shoreHydMul ?? 1);
      assert.equal(entryDelta(run, action).hyd, Math.round(dry * hydration));
      const mist = { ...run, research: { ...run.research, claimed: ['local_mist_seat'] } };
      assert.equal(entryDelta(mist, action).hyd, Math.round(dry * .8 * hydration));
    }
  }
  for (const mode of ['solo', 'carry']) {
    const action = { kind: 'outing', dest: 'street', mode };
    const plan = loadPlan(plain, 'outing', action);
    assert.deepEqual(entryDelta(run, action), { hyd: 0 });
    assert.deepEqual(loadPlan(run, 'outing', action), { ...plan, stimulus: plan.stimulus * stimulus });
  }
  const action = room('support');
  const preview = forecastAction(state, action);
  const hosted = command(sealed(), 'nextRun', { coreIds: [], nursery: choice }).state;
  assert.deepEqual(forecastAction({ run: app.projectView(hosted).chamber }, action, 'narrative'), preview);
  const entered = commitAction(state, action);
  const plan = entered.run.turn.loadPlan;
  assert.deepEqual(roundTrip(entered).run.turn.loadPlan, plan);
  assert.equal(preview.impact.hydrationFill, entered.run.vitals.hyd / run.vitals.hydCap);
  assert.equal(preview.impact.pressureFill, (run.vitals.basePress + remainingFloating(plan)) / run.vitals.pressCap);
  const selected = applyChoice(playScene(entered), 0);
  const turn = selected.run.turn;
  // Isolate the authored interaction from the optional offline growth pass.
  const settled = settleSlice(selected, []);
  const surge = turn.interactionSurge + interactionSurge(selected.run.web, settled.run.web);
  assert.equal(settled.run.phase, 'settle');
  assert.equal(settled.run.vitals.press - settled.run.vitals.basePress,
    remainingFloating(plan, turn.choicePressure, turn.choiceAdjustment, surge));
  const body = compileDirectorContext(entered, {}).场景.身体;
  assert.deepEqual(compileRoomSceneContext(entered.run).身体, body);
  assert.equal(body.length, cue ? 3 : 2);
  if (cue) assert.equal(body.at(-1), cue);
  assert.doesNotMatch(body.join(''), /[0-9%×]|dense|delicate|balanced|boundary|倍率|体质/);
});

test('Hosted nextRun with nursery is a reducer and matches a local commit in both projections', () => {
  assert.ok(app.stateOnlyActions.includes('nextRun'));
  for (const payload of [draft, { skipped: true }]) {
    const end = sealed();
    assert.equal(app.agent.dispatch(end, { action: 'nextRun', payload: { coreIds: [], nursery: payload } }).lane, 'reducer');
    const local = startNextRun(end.game, [], compileNurseryConfig(payload));
    const result = command(end, 'nextRun', { coreIds: [], nursery: payload });
    assert.deepEqual(result.state.game, local);
    const state = app.state.parse(result.state);
    const { hud, chamber } = app.projectView(state);
    for (const view of [hud, chamber]) {
      assert.deepEqual(view.nurseryTank, local.run.nurseryTank);
      assert.equal(view.constitution, local.run.constitution);
    }
    assert.deepEqual(app.state.parse(command(state, 'newObservation').state).game, state.game);
  }
});

test('nextRun rejects forged effects, partial drafts, invalid dials, foreign objects and unsealed runs', () => {
  const initial = app.initial();
  const end = sealed();
  const malformed = [
    {}, { skipped: false }, { skipped: true, flow: .2 }, { ...draft, skipped: true },
    { ...draft, flow: NaN }, { ...draft, lumen: Infinity }, { ...draft, flow: -.01 },
    { ...draft, lumen: 1.01 }, { ...draft, flow: '1' }, { ...draft, sampleId: 'unknown' },
    { ...draft, constitution: 'dense' }, { ...draft, bonusSatellites: [] }, { ...draft, soilBias: {} },
    { ...draft, coreIds: [] },
  ];
  for (const payload of malformed) assert.throws(() => compileNurseryConfig(payload));
  for (const payload of [...malformed, { ...draft, decorId: 'music-box' }]) {
    assert.throws(() => command(end, 'nextRun', { coreIds: [], nursery: payload }));
  }
  assert.throws(() => command(initial, 'nextRun', { coreIds: [], nursery: draft }));
  assert.throws(() => command(end, 'nextRun', { coreIds: [], nursery: draft, extra: true }));
  const ids = end.game.profile.cabinet.map(c => c.id);
  for (const coreIds of [['wrong'], [ids[0], ids[0]], ids.slice(0, 4)]) {
    assert.throws(() => command(end, 'nextRun', { coreIds, nursery: draft }));
  }
});

test('nextRun accepts legacy, skipped and shaped starts, preserving ordered cores and historical choices on restart', () => {
  const end = sealed();
  const { profile } = end.game;
  legacyArchive(profile);
  profile.cabinet[0].name = '小棱镜';
  profile.wildArchive.at(-1).snapshotQuote = '海螺';
  const coreIds = profile.cabinet.slice(-3).map(core => core.id).reverse();
  const options = [...nurseryDecorIds(), 'ocean-shell', 'lamp-prism'];
  assert.deepEqual(readGame(end.game).nurseryDecorIds, options);
  assert.deepEqual(app.projectView(end).hud.nurseryDecorIds, options);
  const legacy = command(end, 'nextRun', { coreIds }).state;
  assert.deepEqual(legacy.game, startNextRun(end.game, coreIds));
  assert.equal(legacy.game.run.nurseryTank, undefined);
  for (const nursery of [{ skipped: true }, { ...draft, decorId: 'ocean-shell' }]) {
    const result = command(end, 'nextRun', { coreIds, nursery });
    assert.equal(result.runStart, true);
    const compiled = compileNurseryConfig(nursery);
    assert.deepEqual(result.state.game, startNextRun(end.game, coreIds, compiled));
    const current = app.state.parse(result.state);
    const { run } = current.game;
    assert.deepEqual(run.cradle.map(c => c.coreId), coreIds);
    assert.deepEqual(run.web, startNextRun(end.game, [], compiled).run.web);
    current.game.profile.wildArchive.at(-1).snapshotQuote = '银勺和八音盒';
    assert.ok(!nurseryDecorIds(current.game.profile).includes('ocean-shell'));
    const reset = command(app.state.parse(current), 'newObservation');
    assert.equal(reset.kind, 'reset');
    assert.deepEqual(app.state.parse(reset.state).game.run, run);
  }
});

const fullArchive = () => playSample('nursery').initial;
const sculpt = (end, overrides = {}) => startNextRun(end, [], compileNurseryConfig({
  ...shaped(50), decorId: 'music-box', sampleId: 'tide', firstGesture: 'knock', ...overrides,
}));
const finish = (game, action = room('pool'), choice = 0) =>
  settleSlice(applyChoice(playScene(commitAction(game, action)), choice));
const following = done => advanceSlice(enterWebStep(done));

test('water temperature changes the encounter rhythm while retaining the same growth and costs', () => {
  const end = fullArchive();
  const old = sculpt(end);
  assert.equal(roundTrip(old).run.nurseryTank.temperature, undefined);
  for (const temperature of [19, 20, 21]) {
    const next = roundTrip(sculpt(end, { temperature }));
    assert.equal(next.run.nurseryTank.temperature, temperature);
    assert.deepEqual(next.run.web, old.run.web);
    assert.deepEqual(next.run.vitals, old.run.vitals);
    assert.deepEqual(forecastAction(next, room('office')).impact, forecastAction(old, room('office')).impact);
    const opening = playScene(commitAction(next, room('pool'))).run.turn.script.beats[1].text;
    assert.equal(opening.includes('等了一拍'), temperature === 19);
    assert.equal(opening.includes('多停了好一会儿'), temperature === 21);
    assert.ok(sensoryPrompt(next.run.nurseryTank, next.run.nurseryMemory.trace).facts.gesture.includes(rhythms[temperature].sensation));
  }
  const state = sealed();
  for (const temperature of [18, 19.5, 22, '20', null]) {
    const nursery = { ...shaped(50), temperature };
    assert.throws(() => compileNurseryConfig(nursery));
    assert.throws(() => command(state, 'nextRun', { coreIds: [], nursery }));
  }
});

test('a return to soft light and a followed palm survive both Hosted paths and replay only when witnessed', () => {
  const state = sealed();
  const nursery = { ...shaped(30), firstGesture:'palm', temperature:21 };
  const trace = { touched:true, absorbed:true, answered:true, lightReturn:true, followed:true };
  const direct = command(state, 'nextRun', { coreIds:[], nursery, trace }).state.game;
  assert.deepEqual(roundTrip(direct).run.nurseryMemory.trace, trace);
  const { substrate, sampleId, firstGesture, temperature, flow, lumen } = nursery;
  const payload = { substrate, sampleId, firstGesture, temperature, flow, lumen, coreSlots:[], decorSlot:1, trace };
  const event = { action:'openNursery', payload };
  const facts = app.agent.projectContext(state, event).facts;
  assert.match(facts.light, /探出/);
  assert.match(facts.gesture, /贴着游/);
  const plain = sensoryPrompt(nursery, { touched:true, absorbed:true, answered:false }).facts;
  assert.equal(plain.light, undefined);
  assert.doesNotMatch(plain.gesture, /贴着游/);
  for (const trigger of ['gesture', 'light']) {
    const proposal = { word:'碎亮', evidence:[trigger], trigger };
    const game = app.apply(state, event.action, payload, undefined, proposal, 'request').state.game;
    const local = startNextRun(state.game, [], compileNurseryConfig(nursery, trace, proposal));
    assert.deepEqual(roundTrip(game), roundTrip(local));
    assert.equal(game.run.nurseryMemory.impression.trigger, trigger);
    const replay = roundTrip(finish(game)).run.snapshots.at(-1).replay;
    assert.equal(JSON.stringify(replay).includes('紧跟着滑过来'), trigger === 'gesture');
  }
  for (const invalid of [{temperature:22}, {flow:.2,lumen:.8}, {firstGesture:'knock'},
    {trace:{...trace, answered:false}}, {trace:{...trace, lightReturn:false}}]) {
    assert.throws(() => app.agent.dispatch(state, {...event,payload:{...payload,...invalid}}));
    assert.throws(() => command(state, 'nextRun', {
      coreIds:[], nursery:invalid.trace ? nursery : {...nursery, ...invalid}, trace:invalid.trace ?? trace,
    }));
  }
});

test('sealing carries actual recognitions across manual slots, excludes food and ignores incidental dialogue', () => {
  let game = startNewRun();
  for (let slice = 5; slice <= 42; slice++) {
    const before = game;
    if (slice <= 32 && slice % 2) game = soloOuting(game, 'street');
    const item = game !== before && game.run.items.at(-1);
    const act = item ? { ...room(item.room), itemId: item.id } : room('pool');
    const scene = playScene(commitAction(game, act));
    const options = scene.run.turn.script.beats.at(-1).choices;
    const index = options.findIndex(c => c.id === 'welcome-both' || c.id === 'notice-item');
    game = following(settleSlice(applyChoice(scene, Math.max(0, index))));
  }
  const recognized = game.run.recognitions.map(r => r.templateId);
  assert.equal(new Set(recognized).size, 6);
  const end = roundTrip(finalizeRun(game, { intent: 'none', nodeIds: [] }, 1));
  const expected = recognized.filter(id => id !== 'caramel-cup').sort();
  assert.deepEqual(end.run.ending.heirlooms.map(i => i.templateId).sort(), expected);
  const record = [...end.profile.wildArchive, ...Object.values(end.profile.canonArchive).flat()].at(-1);
  record.snapshotQuote = '在书里读过海螺。';
  assert.deepEqual(nurseryDecorIds(end.profile).slice(3).sort(), expected);
  const store = createGame({initial:game});
  assert.ok(store.saveSlot('slot-1'));
  store.update(() => end);
  assert.ok(store.load('slot-1'));
  assert.deepEqual(store.select(s => nurseryDecorIds(s.profile)).slice(3).sort(), expected);
});

test('all 20 options start with one sensory satellite and 17 heirlooms can be taught without disclosing their names', () => {
  const end = fullArchive();
  const ids = nurseryDecorIds(end.profile);
  assert.equal(new Set(ids).size, 20);
  assert.ok(!ids.includes('caramel-cup'));
  const oldPudding = { ...shaped(50), decorId:'caramel-cup' };
  assert.throws(() => compileNurseryConfig(oldPudding), RangeError);
  const restored = startNewRun(compileNurseryConfig(oldPudding, null));
  assert.ok(roundTrip(restartObservation(restored)));
  for (const decorId of ids) {
    const initial = roundTrip(sculpt(end, { decorId }));
    const {run} = initial;
    const sat = run.web.satellites[run.nurseryMemory.satelliteId];
    assert.equal(Object.keys(run.web.satellites).length, 1);
    assert.deepEqual(sat.contribution, {p:10, k:0, m:0});
    assert.equal(sat.name, run.nurseryMemory.impression.word);
    assert.equal(run.activeEventCue.eventId, FIRST_MEETING);
    const def = Object.values(soloStock).flat().find(item => item.templateId === decorId);
    if (!def) {
      assert.equal(run.items.length, 0);
      assert.equal(sat.attachment.starId, { pebble:'touch', shard:'light', ring:'water' }[decorId]);
      continue;
    }
    const [item] = run.items;
    assert.equal(item.room, def.room);
    assert.equal(item.source, 'nursery');
    assert.equal(item.mode, undefined);
    assert.equal(item.dest, undefined);
    const action = { ...room(def.room), itemId:item.id };
    const entering = commitAction(initial, action, 'narrative');
    assert.notEqual(entering.run.turn.eventId, FIRST_MEETING);
    const plan = structuredClone(modelSamples.gm.openScene.input);
    plan.brief.direction = '拿出' + item.name;
    const scene = command({game:initial, prologueSeen:true}, 'enterScene', {room:item.room, itemId:item.id}).state;
    const writer = app.agent.projectWriter(scene, {action:'openScene',payload:{}}, plan);
    const projection = JSON.stringify([writer.slots, compileRoomSceneContext(entering.run),
      compileWhisperContext(run, 'pool', ''), compileEventChronicle(run), compileSeasonIncrement(run)]);
    for (const name of [def.name, ...def.aliases, decorId]) assert.ok(!projection.includes(name), name);
    const shown = roundTrip(finish(initial, action));
    assert.equal(shown.run.recognitions[0].itemId, item.id);
    assert.equal(shown.run.nurseryMemory.confirmedAt, 5);
    const later = commitAction(following(shown), action);
    assert.ok(JSON.stringify(compileRoomSceneContext(later.run)).includes(item.name));
  }
});

test('all water and gesture pairs share a single performed response with the window and preserve the chosen replay', () => {
  const end = fullArchive();
  const cues = new Set();
  for (const water of waterSamples) for (const {id} of firstGestures) {
    const start = sculpt(end, { sampleId:water.id, firstGesture:id });
    const cue = start.run.activeEventCue;
    assert.equal(cue.room, 'pool');
    cues.add(cue.teaser);
    const echo = id === 'watch' ? 'lutie' : 'player';
    const window = roundTrip(answerWindow(start, id, echo));
    assert.notEqual(window.run.activeEventCue.teaser, cue.teaser);
    assert.equal(answerWindow(window, id, echo), window);
    const first = roundTrip(finish(start, room('pool'), 1));
    const second = roundTrip(finish(window));
    const replay = second.run.snapshots.at(-1).replay;
    assert.notEqual(first.run.snapshots.at(-1).replay.choice.label, replay.choice.label);
    assert.equal(second.run.nurseryMemory.echo, echo);
    assert.equal(second.run.nurseryMemory.confirmedAt, id === 'knock' ? 5 : undefined);
    assert.deepEqual(second.run.seenRunEventIds, [FIRST_MEETING]);
    assert.ok(!second.run.recognitions?.length);
    assert.doesNotMatch(JSON.stringify(replay), /八音盒/);
    assert.equal(settleSlice(second), second);
    assert.equal(canAnswerWindow(following(second).run), false);
    assert.deepEqual(roundTrip(restartObservation(second)), roundTrip(start));
  }
  assert.equal(cues.size, 16);
  const skip = startNextRun(end, [], defaultSkippedNursery());
  assert.equal(skip.run.nurseryMemory, undefined);
  assert.equal(canAnswerWindow(skip.run), false);
  const ring = roundTrip(finish(sculpt(end, {decorId:'ring'})));
  assert.equal(ring.run.nurseryMemory.confirmedAt, 5);
  assert.match(ring.run.snapshots[0].replay.beats.at(-1).text, /低颤/);
});

test('quiet companionship and missed cues cannot name or promote an object, and the first solo return takes priority', () => {
  const end = fullArchive();
  const quiet = sculpt(end, { firstGesture:'watch' });
  const later = roundTrip(following(finish(following(finish(quiet)))));
  const memory = later.run.nurseryMemory;
  assert.equal(memory.confirmedAt, undefined);
  assert.equal(later.run.web.satellites[memory.satelliteId].status, 'attached');
  assert.doesNotMatch(JSON.stringify(compileSeasonIncrement(later.run)), /八音盒|越来越慢/);
  assert.doesNotMatch(JSON.stringify(compileRoomSceneContext(commitAction(later, room('pool')).run)), /八音盒|越来越慢/);
  const start = sculpt(end);
  let missed = following(finish(start, room('support')));
  assert.equal(missed.run.nurseryMemory.reserve, 0);
  while (missed.run.slice < 14 && missed.run.activeEventCue?.eventId !== FIRST_MEETING) {
    missed = following(finish(missed, room('wetdeck')));
  }
  assert.equal(missed.run.activeEventCue?.eventId, FIRST_MEETING);
  assert.equal(roundTrip(finish(missed)).run.nurseryMemory.confirmedAt, missed.run.slice);
  const trip = roundTrip(soloOuting(start, 'street'));
  assert.equal(trip.run.firstSolo, 'pending');
  assert.notEqual(trip.run.items.at(-1).templateId, 'music-box');
  assert.equal(trip.run.activeEventCue.eventId, 'fixed-first-solo-return');
  assert.equal(trip.run.nurseryMemory.reserve, 0);
  assert.equal(canAnswerWindow(trip.run), false);
  assert.ok(trip.run.unresolvedLoads.some(load => load.source === 'first_solo'));
  assert.equal(soloOuting(trip,'street'), trip);
  assert.notEqual(selectAir(start,'mist').run.activeEventCue?.eventId, FIRST_MEETING);
});

test('supplement forecasts charge only the effective difference, once at entry or once at settlement', () => {
  const end = fullArchive();
  for (const [sampleId, target, hyd, floating, used] of [
    ['bay','pool',70,18,4], ['bay','pool',100,0,0], ['shoal','wetdeck',64,0,6],
    ['shoal','wetdeck',71,0,5], ['shoal','wetdeck',80,0,0], ['shoal','dining',55,0,6],
    ['well','support',100,0,4], ['well','support',77,0,0], ['tide','office',89,0,4],
    ['tide','support',80,0,4], ['tide','pool',100,0,0],
  ]) {
    const start = sculpt(end, {sampleId, flow:.65, lumen:.35});
    const {run} = start;
    run.vitals = {...run.vitals, hyd, press:run.vitals.basePress + floating};
    const before = run.nurseryMemory.reserve;
    const plain = {...start, run:{...run, nurseryMemory:{...run.nurseryMemory, reserve:0}}};
    const action = room(target);
    const preview = forecastAction(start, action);
    assert.equal(Boolean(preview.impact.sampleHint), used > 0);
    assert.deepEqual(forecastAction(start, action), preview);
    assert.equal(run.nurseryMemory.reserve, before);
    const entering = roundTrip(commitAction(start, action));
    const wet = sampleId === 'shoal' || sampleId === 'well';
    assert.equal(entering.run.nurseryMemory.reserve, wet ? before - used : before);
    assert.equal(commitAction(entering, action), entering);
    const done = roundTrip(settleSlice(applyChoice(playScene(entering), 0)));
    const baseline = finish(plain, action);
    const diff = wet ? done.run.vitals.hyd - baseline.run.vitals.hyd : baseline.run.vitals.press - done.run.vitals.press;
    assert.equal(diff, used);
    assert.equal(done.run.nurseryMemory.reserve, before - used);
    assert.equal(settleSlice(done), done);
    assert.equal(roundTrip(following(done)).run.nurseryMemory.reserve, before - used);
    assert.equal(forecastAction({run:{...run, slice:15}}, action).impact.sampleHint, undefined);
  }
});

test('Hosted nursery selects only supplied sensations and persists the same start on reset or fallback', () => {
  const state = app.state.parse({game:fullArchive(), prologueSeen:true});
  const trace = { touched:false, absorbed:true, answered:true };
  const payload = {decorSlot:6,coreSlots:[],firstGesture:'knock',sampleId:'tide',substrate:'white',flow:.5,lumen:.5,trace};
  const event = {action:'openNursery',payload};
  const policy = app.agent.dispatch(state,event);
  assert.equal(policy.maxSteps, 1);
  assert.deepEqual(policy.tools, ['remember_first_sense']);
  const prompt = app.agent.projectContext(state, event);
  assert.deepEqual(Object.keys(prompt.facts).sort(), ['gesture','object','water']);
  assert.doesNotMatch(JSON.stringify([prompt,event]), /八音盒|music-box|余温/);
  const proposal = {word:'渐慢的颤', evidence:['water','gesture'], trigger:'water'};
  const {mutation} = app.agent.tools.remember_first_sense.execute(state, proposal, event);
  const result = app.apply(state, mutation.action, mutation.payload, undefined, mutation.prepared, 'request');
  assert.equal(result.runStart, true);
  const current = app.state.parse(result.state);
  assert.deepEqual(current.game.run.nurseryMemory.impression, proposal);
  const amount = forecastAction({run:app.projectView(current).chamber}, room('office'));
  assert.match(amount.impact.sampleHint, /远海/);
  const answered = command(current, 'answerWindow', {gesture:'knock', echo:'lutie'}).state;
  assert.match(answered.game.run.activeEventCue.teaser, /一长一短/);
  assert.deepEqual(command(answered, 'newObservation').state.game.run, current.game.run);
  assert.throws(() => command(current, event.action, payload));
  assert.throws(() => app.agent.dispatch(state, {...event, payload:{...payload, decorSlot:20}}));
  const invalid = {...proposal, evidence:['sand'], trigger:'sand'};
  const fallback = app.apply(state,event.action,payload,undefined,invalid,'request').state;
  assert.equal(fallback.game.run.nurseryMemory.impression.word, '越来越慢');
  assert.deepEqual(fallback.game, startNextRun(state.game, [], compileNurseryConfig({
    ...shaped(50), decorId:'music-box', sampleId:'tide', firstGesture:'knock',
  }, trace)));
});

test('nursery sound spaces override rooms and terminal focus, with a quiet last-tide bed on return', () => {
  const space = nursery => soundSpace('dismissed', 'office', 'archive', 'sense', 'scene', nursery);
  assert.deepEqual(space('sculpt'), { base: 'opening', overlay: 'none', sense: false });
  assert.deepEqual(space('dormant'), { base: 'dormant', overlay: 'none', sense: false });
  assert.equal(soundSpace(undefined, 'living', 'observe', 'human', undefined, 'sculpt').base, 'opening');
  assert.equal(soundSpace('open', '', 'observe', 'human', undefined, 'dormant').base, 'title');
  assert.ok(pack.snapshots.base.dormant.ambPumpGain <= .02);
  assert.equal(pack.snapshots.base.dormant.guitarGain, 0);
  assert.deepEqual(resolveMusicSlot({ ...space('dormant'), slice: 5 }),
    resolveMusicSlot({ base: 'window', overlay: 'none', slice: 42 }));
});

test('five nursery cues use bounded modal voices, pitch follows the dial, repeated strokes are cooled down', () => {
  const names = ['nursery.dial.tick', 'nursery.drop', 'nursery.submerge', 'nursery.orb.bloop', 'nursery.hatch'];
  assert.deepEqual(Object.keys(pack.cues).filter(id => id.startsWith('nursery.')).sort(), [...names].sort());
  assert.equal(pack.cues['world.pane.tap'].synth, 'fluidic.glassTap');
  // Only oscillator and envelope constructors are available in this synthesis probe.
  function tones(id, variant) {
    const cue = pack.cues[id];
    const result = [];
    const param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const voice = {
      at: 0, out: {}, pitch: 1, own: node => node,
      ctx: {
        createGain: () => ({ gain: param(), connect() {} }),
        createOscillator: () => ({ frequency: param(), connect() {} }),
      },
      start(node, at, until) {
        assert.ok(at >= 0 && until > at && until <= cue.duration, id);
        assert.ok(node.frequency.value > 0);
        result.push(node.frequency.value);
      },
    };
    fluidic(cue.synth.split('.')[1], voice, .56, .72, () => .5, variant);
    return result;
  }
  for (const id of names) {
    const cue = pack.cues[id];
    assert.equal(cue.bus, id === 'nursery.dial.tick' ? 'sfx_ui' : 'sfx_world');
    assert.match(cue.synth, /^fluidic\./);
    assert.ok(cue.auditSeconds > cue.duration && cue.gainDb < 0);
    assert.ok(tones(id).length >= 2);
  }
  const low = tones('nursery.dial.tick', '0')[0];
  const high = tones('nursery.dial.tick', '1')[0];
  assert.ok(high > low && high / low < 1.05);
  assert.equal(tones('nursery.submerge', 'sand').length, 6);
  for (const kind of ['core', 'decor']) assert.equal(tones('nursery.submerge', kind).length, 8);
  const pool = new VoicePool();
  for (const [id, seconds] of [['nursery.dial.tick', .04], ['nursery.orb.bloop', .21]]) {
    const cue = pack.cues[id];
    const play = at => pool.admit(id, at, cue, () => .5, () => ({ end: at + cue.duration, release() {} }));
    assert.ok(play(0));
    assert.equal(play(seconds - .001), undefined);
    assert.ok(play(seconds));
  }
});
