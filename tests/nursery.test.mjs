import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChoice, chooseAction, commitAction, DEMO_START_SLICE, forecastAction,
  playScene, readGame, restartObservation, settleSlice, startNewRun, startNextRun,
  advanceSlice, enterWebStep, selectAir, soloOuting,
} from '../src/game/engine-v3.ts';
import {
  compileNurseryConfig, defaultSkippedNursery, deriveConstitution, firstGestures,
  nurseryDecor, nurseryDecorIds, substrates, waterSamples, tuningAt,
} from '../src/game/nursery.ts';
import { newWeb } from '../src/game/concept-graph.ts';
import { entryDelta } from '../src/game/action-cost.ts';
import { interactionSurge, loadPlan, remainingFloating, roomLoad } from '../src/game/cognitive-load.ts';
import { AIR } from '../src/game/state.ts';
import { parseGame, serializeGame } from '../src/game/save-v3.ts';
import { createGame, keys, parseBackup } from '../src/browser/store-v3.ts';
import { compileDirectorContext, compileRoomSceneContext } from '../src/llm/context.ts';
import { soundSpace } from '../src/audio/lutie-bridge.ts';
import { resolveMusicSlot } from '../src/audio/dsp/music-deck.ts';
import { fluidic } from '../src/audio/dsp/fluidic-ui.ts';
import { VoicePool } from '../src/audio/core/voices.ts';
import pack from '../src/audio/recipes/lutie.v1.json' with { type: 'json' };
import manifest from '../dist-koma/lutie.koma-app/manifest.json' with { type: 'json' };
import { extension as app } from '../dist-koma/lutie.koma-app/server/index.mjs';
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

test('archived quotes and core anchors unlock at most two distinct recent keepsakes per profile', () => {
  const { profile } = sealed().game;
  const base = nurseryDecorIds();
  assert.deepEqual(nurseryDecorIds(profile), base);
  profile.cabinet[0].name = '焦糖布丁';
  profile.cabinet[1].snapshot.quote = '银勺';
  assert.deepEqual(nurseryDecorIds(profile), [...base, 'caramel-cup', 'silver-spoon']);
  profile.cabinet.at(-1).parentAnchors[0] = '八音盒';
  profile.canonArchive.LETTING_GO.at(-1).snapshotQuote = '海螺';
  profile.wildArchive.at(-1).snapshotQuote = '木壳发条八音盒';
  assert.deepEqual(nurseryDecorIds(profile), [...base, 'music-box', 'ocean-shell']);
  profile.cabinet.reverse();
  assert.deepEqual(nurseryDecorIds(profile), [...base, 'music-box', 'ocean-shell']);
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
