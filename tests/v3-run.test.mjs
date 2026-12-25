import { withCarrier, paidCarry } from './carrier-fixture.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { endingSheet } from '../src/game/endings.ts';
import * as game from '../src/game/engine-v3.ts';
import { connect, liveStars, semanticKey, starMetrics } from '../src/game/concept-graph.ts';
import { briefOf, capOf } from '../src/game/state.ts';

const room = name => ({ kind: 'room', room: name });
const pool = room('pool');

function atSeason(state, slice) {
  const cap = capOf(slice);
  return { ...state, run: { ...state.run, slice, cycle: game.cycleOfV3(slice), phase: 'brief', turn: null,
    seasonBrief: briefOf(slice), vitals: { ...state.run.vitals, hydCap: cap, pressCap: cap, hyd: cap } } };
}

function summary() {
  const state = atSeason(game.startNewRun(), 42);
  const lastDecay = game.previewNextDecay(state);
  return { ...state, run: { ...state.run, phase: 'summary', lastDecay } };
}

function addStar(state, id, name, { role = 'dynamic', p = 0, k = 0, m = 0, repeatCount = 0 } = {}) {
  const { run } = state;
  const entry = {
    ...run.web.nodes.water, id, name, semanticKey: semanticKey(name), role, isInstinctBase: false,
    parentIds: ['water', 'glass'], intrinsic: { p, k, m }, repeatCount,
  };
  const fruitMaturedAt = role === 'fruit' ? { ...run.web.fruitMaturedAt, [id]: 22 } : run.web.fruitMaturedAt;
  return { ...state, run: { ...run, web: { ...run.web, nodes: { ...run.web.nodes, [id]: entry }, fruitMaturedAt } } };
}

const confirm = (state, intent = 'none', nodeIds = []) => game.finalizeRun(state, { intent, nodeIds }, 123);

function settleRoom(state, action = pool, choice = 0) {
  return game.settleSlice(game.applyChoice(game.playScene(game.commitAction(state, action)), choice));
}

test('release requires an actual shoal recognition through S32 or a restored carry journey', () => {
  const advance = s => game.advanceSlice(game.enterWebStep(s),[]);
  let base=game.startNewRun();
  while (base.run.slice<32) base=advance(settleRoom(base));
  for (const [slice,show] of [[32,true],[32,false],[33,true]]) {
    const start=slice===32 ? base : advance(settleRoom(base));
    const bought=game.soloOuting(start,'shoal','narrative');
    const item=bought.run.items.at(-1);
    assert.equal(item.slice,slice);
    if (slice===33) assert.equal(game.commitAction(bought,{...pool,itemId:item.id}),bought);
    const scene=game.playScene(game.commitAction(bought,{...pool,...(show && slice===32 && {itemId:item.id})},'narrative'));
    const afterBeat=scene.run.turn.script.beats.length-1;
    const chosen=game.applyChoice(game.setBeat(scene,afterBeat),0,{kind:'close',afterBeat,
      beats:[{speaker:'lutie',text:'水声。'}],snapshotQuote:'水声。',journal:{entry:'她听到了。'},settlement:{recognizedItemId:item.id}});
    let state=advance(game.settleSlice(chosen));
    if (!show) assert.equal(game.commitAction(state,{...pool,itemId:item.id}),state);
    const qualifies=show && slice===32;
    assert.equal(!!state.run.recognitions?.length,qualifies);
    while(state.run.phase!=='summary') state=advance(settleRoom(state));
    const loaded=game.restoreGame(game.serializeGame(state));
    assert.equal(loaded.run.phase,'summary');
    assert.equal(game.readGame(loaded).finale.intents.includes('release'),false);
    for (const [id,name] of [['freedom','远方'],['boundary','边界']]) {
      const ending=addStar(loaded,id,name,{role:'fruit',m:60,repeatCount:3});
      assert.equal(game.readGame(ending).finale.intents.includes('release'),qualifies);
      if (qualifies) assert.equal(confirm(ending,'release').run.ending.stage.stageId,'FOG_SEA');
    }
  }
});

test('a reserved legacy release survives its opening, without granting release to a new selection', () => {
  const base = addStar(summary(), 'identity', '自我', {role:'fruit', m:60});
  const choice = {intent:'release', nodeIds:[]};
  const history = [{outing:{mode:'carry',dest:'shoal'},slice:10}];
  const old = {...base, run:{...base.run, history, pendingEnding:{choice,createdAt:123}}};
  const current = {...old, run:{...old.run, pendingEnding:{...old.run.pendingEnding,policyVersion:2}}};
  assert.equal(endingSheet(current), null);
  assert.equal(endingSheet(old).stageId, 'FOG_SEA');
  const opening = game.beginEndingScene(old, choice, 123, {id:'ending',where:'西北浅滩',
    beats:[{speaker:'inner',text:'潮水已经到了脚边。',choices:[{label:'再等一会儿',hint:'停在水边'}]}]});
  assert.equal(opening.run.phase, 'theatre');
  assert.equal(opening.run.turn.finale.policyVersion, undefined);
  assert.equal(endingSheet(opening).stageId, 'FOG_SEA');
  const answer = game.applyChoice(opening,0,{kind:'close', afterBeat:0,
    beats:[{speaker:'inner',text:'浪花在脚边散开。'}],snapshotQuote:'潮水。',journal:{entry:'到了水边。'}});
  assert.equal(game.settleSlice(answer).run.ending.stage.stageId,'FOG_SEA');
});

test('Reversal is available only to restored reservations with two mature or high-order minds', () => {
  const base = summary();
  assert.equal(confirm(base).run.ending.stage.stageId, 'STILL_WATER');
  assert.equal(confirm(base, 'farewell').run.ending.stage.stageId, 'LETTING_GO');
  const garden = addStar(base, 'home', '依恋', { role: 'fruit', m: 60, repeatCount: 3 });
  assert.equal(confirm(garden, 'keep').run.ending.stage.stageId, 'PRIVATE_GARDEN');
  assert.equal(confirm(garden, 'reverse'), garden);
  const pair = addStar(garden, 'freedom', '远方', { role: 'fruit', m: 60, repeatCount: 3 });
  assert.equal(confirm(pair, 'reverse'),pair);
  assert.equal(confirm({...pair,run:{...pair.run,pendingEnding:{policyVersion:2,
    choice:{intent:'reverse',nodeIds:[]},createdAt:123}}},'reverse').run.ending.stage.stageId,'REVERSAL');
  const mixed = addStar(garden, 'twilight', '暮色的余温', { m: 25 });
  assert.equal(confirm(mixed, 'reverse'),mixed);
  assert.equal(confirm({...mixed,run:{...mixed.run,pendingEnding:{policyVersion:2,
    choice:{intent:'reverse',nodeIds:[]},createdAt:123}}},'reverse').run.ending.stage.stageId,'REVERSAL');
  const twoWild = addStar(addStar(base, 'wild-a', '潮声', { m: 35 }), 'wild-b', '余温', { m: 30 });
  assert.equal(confirm(twoWild, 'reverse'),twoWild);
  assert.equal(confirm({...twoWild,run:{...twoWild.run,pendingEnding:{policyVersion:2,
    choice:{intent:'reverse',nodeIds:[]},createdAt:123}}},'reverse').run.ending.stage.stageId,'REVERSAL');
  assert.equal(confirm(twoWild, 'none').run.ending.stage.stageId, 'UNCLASSIFIED');
  const outing = { mode: 'carry', dest: 'shoal' };
  assert.equal(confirm({ ...pair, run: { ...pair.run, history: [{ outing }] } }, 'release').run.ending.stage.stageId, 'FOG_SEA');
  const selfOnly = addStar(base, 'identity', '自我', { role: 'fruit', m: 60, repeatCount: 2 });
  const retired = { ...selfOnly, run: { ...selfOnly.run, history: [{ outing }] } };
  assert.equal(confirm(retired, 'release'), retired);
  assert.equal(confirm(retired, 'keep').run.ending.stage.stageId, 'PRIVATE_GARDEN');
  const { institute } = pair.run;
  const disclosed = { ...pair, run: { ...pair.run, institute: { ...institute, reports: { ...institute.reports, 3: 'report' } } } };
  assert.equal(confirm(disclosed, 'institute'), disclosed);
  assert.ok(!game.readGame(disclosed).finale.intents.includes('institute'));
  const ending = confirm(disclosed, 'keep').run.ending;
  assert.equal(ending.stage.stageId, 'PRIVATE_GARDEN');
  assert.equal(ending.beats.length, 6);
  assert.equal(ending.stage.keySnapshots.length, 0);
  assert.match(ending.stage.toneGuardrail, /浅水台/);
  assert.equal(game.finalizeRun(disclosed, { intent: 'keep', nodeIds: [] }, 123, [{ text: '无效台词' }]), disclosed);
});

test('wild routing covers the exact 1.3 edge, absence of fruit and the single combined crystal choice', () => {
  const base = summary();
  assert.equal(confirm(addStar(base, 'wild', '晚潮', { m: 30 })).run.ending.stage.stageId, 'UNCLASSIFIED');
  const fruit = addStar(base, 'home', '依恋', { role: 'fruit', m: 100 });
  const edge = addStar(fruit, 'wild', '晚潮', { m: 30, repeatCount: 1 });
  assert.equal(confirm(edge).run.ending.stage.stageId, 'UNCLASSIFIED');
  const below = addStar(fruit, 'wild', '晚潮', { m: 29.9, repeatCount: 1 });
  assert.equal(confirm(below).run.ending.stage.stageId, 'LETTING_GO');
  const both = confirm(below, 'none', ['wild']);
  assert.equal(both.run.ending.stage.stageId, 'UNCLASSIFIED');
  assert.equal(both.run.ending.stage.subtitleNode.id, 'wild');
  assert.deepEqual(both.run.ending.coreIds, [both.profile.cabinet[0].id]);
  assert.equal(both.profile.cabinet[0].snapshot.memoryId, undefined);
  assert.equal(both.profile.cabinet[0].createdAt, 123);
  assert.equal(both.profile.wildArchive.length, 1);
  assert.equal(confirm(both), both);
  assert.equal(confirm(below, 'none', ['home', 'wild']), below);
  assert.equal(confirm(below, 'none', ['glass']), below);
  assert.equal(confirm(below, 'none', ['water']), below);

  let web = below.run.web;
  for (const pair of [['glass', 'water'], ['glass', 'light'], ['pain', 'glass']]) web = connect(web, ...pair);
  const selected = confirm({ ...below, run: { ...below.run, web } }, 'farewell', ['glass', 'pain']);
  assert.deepEqual(selected.profile.cabinet.map(core => core.name), ['玻璃', '痛']);
});

test('cabinet remains append-only and cradle skill checks follow the growth year and a genuine anchor', () => {
  let first = addStar(summary(), 'wild', '晚潮', { m: 35 });
  first = confirm(first, 'none', ['wild']);
  const high = first.profile.cabinet[0];
  let second = game.startNextRun(first, [high.id]);
  assert.equal(second.run.runIndex, 2);
  assert.equal(second.run.cradle[0].status, 'submerged');
  assert.equal(liveStars(second.run.web).every(node => starMetrics(second.run.web, node.id).points.m === 0), true);
  assert.equal(game.startNextRun(first, [high.id, high.id]), first);
  assert.equal(game.startNextRun(first, ['no-such-core']), first);

  const introductory = settleRoom(second, room('office'));
  assert.equal(introductory.run.cradle[0].status, 'submerged');
  assert.ok(introductory.run.cradle[0].usedAnchors.includes('玻璃'));
  const initialOffice = game.playScene(game.commitAction(second, room('office')));
  assert.equal(game.applyChoice(initialOffice, 0).run.turn.choicePressure,
    initialOffice.run.turn.script.beats[2].choices[0].press / 2);
  const tooEarly = settleRoom(atSeason(introductory, 7), room('office'));
  assert.equal(tooEarly.run.cradle[0].status, 'submerged');
  second = settleRoom(atSeason(tooEarly, 17), room('office'));
  assert.equal(second.run.cradle[0].status, 'ready_to_awaken');
  const grown = game.reserveReunion(atSeason(second, 18), high.id);
  assert.equal(grown.run.turn.target, 'core_reunion');
  second = game.settleSlice(game.applyChoice(game.playScene(grown), 1));
  assert.equal(second.run.cradle[0].status, 'awakened');
  const hero = second.run.cradle[0].awakenedNodeId;
  assert.equal(starMetrics(second.run.web, hero).isMind, true);

  const cabinet = second.profile.cabinet;
  const third = game.startNextRun(confirm({ ...summary(), profile: second.profile, run: {
    ...summary().run, runIndex: 2,
  } }), []);
  assert.equal(third.run.runIndex, 3);
  assert.deepEqual(third.profile.cabinet, cabinet);

  let ordinaryRun = atSeason(game.startNewRun(), 18);
  const ordinary = { ...high, id: 'core-1-calm', name: '浅潮', isMind: false, isWild: false };
  ordinaryRun = { ...ordinaryRun, profile: { ...ordinaryRun.profile, cabinet: [ordinary] }, run: {
    ...ordinaryRun.run, cradle: [{ coreId: ordinary.id, status: 'submerged', usedAnchors: ['玻璃'] }],
  } };
  const ordinarySettled = settleRoom(ordinaryRun, room('office'));
  assert.equal(ordinarySettled.run.cradle[0].status, 'awakened');
  assert.equal(starMetrics(ordinarySettled.run.web, ordinarySettled.run.cradle[0].awakenedNodeId).isMind, false);
});

test('prior-run research facts grant no new claims, restored instruments retain their effects', () => {
  let previous = summary();
  previous = { ...previous, profile: { ...previous.profile, researchFacts: ['dried_out', 'outing_strain', 'cycle_7_decay'] } };
  const next = game.startNextRun(confirm(previous), []);
  assert.deepEqual(next.run.research,{eligible:[],claimed:[]});
  assert.equal(game.claimInstrument(next,'local_mist_seat'),next);
  const issued = ['local_mist_seat','soundproof_carrier','ether_tuning_fork'];
  const equipped = game.chooseAction(game.restoreGame(JSON.stringify({...next,run:{...next.run,
    research:{eligible:issued,claimed:issued}}})));
  assert.deepEqual(equipped.run.research.claimed,issued);
  const plain = game.chooseAction(next);
  const shore = room('living');
  assert.ok(game.forecastAction(equipped, shore).impact.hydrationFill > game.forecastAction(plain, shore).impact.hydrationFill);
  const stimulus = state => paidCarry(withCarrier(state),'street').run.turn.loadPlan.stimulus;
  assert.ok(stimulus(equipped) < stimulus(plain));
  const tide = state => game.forecastAction(game.selectAir(state, 'tide'), shore).impact.pressureFill;
  assert.ok(tide(equipped) < tide(plain));
});

test('v3 save starts fresh on old or invalid JSON and rejects dangling active graph references', () => {
  const fresh = game.startNewRun();
  for (const data of [null, '{broken', '{"version":1}', '{"version":2}', '{"version":4}', '{"version":3}']) {
    assert.deepEqual(game.restoreGame(data), fresh);
  }
  const linked = game.addLink(game.selectAir(fresh, 'tide'), 'glass', 'light');
  const encoded = game.serializeGame(linked);
  assert.deepEqual(game.restoreGame(encoded), linked);
  const broken = JSON.parse(encoded);
  Object.values(broken.run.web.edges).at(-1).ends[1] = 'missing';
  assert.deepEqual(game.restoreGame(JSON.stringify(broken)), fresh);
  assert.deepEqual(game.diffAnimations(linked, game.restoreGame(encoded)), []);
  const theatre = game.playScene(game.commitAction(linked, pool));
  const corruptScene = JSON.parse(game.serializeGame(theatre));
  corruptScene.run.turn.script.beats[0] = null;
  assert.deepEqual(game.restoreGame(JSON.stringify(corruptScene)), fresh);
});


test('scene location separates the chosen action from the room used by the actual AVG script', () => {
  const fresh = game.startNewRun();
  const trip = (dest, mode) => ({ kind: 'outing', dest, mode });
  const cases = [
    { state: fresh, action: pool, location: { kind: 'window' } },
    { state: fresh, action: room('office'), location: { kind: 'room', room: 'office' } },
    { state: fresh, action: trip('shoal', 'solo'), location: { kind: 'window' } },
    { state: withCarrier(), action: trip('shoal', 'carry'), location: { kind: 'outing', dest: 'shoal' } },
    { state: withCarrier(), action: trip('institute', 'carry'), location: { kind: 'outing', dest: 'institute' } },
    { state: atSeason(withCarrier(), 12), action: trip('institute', 'carry'), location: { kind: 'outing', dest: 'institute' }, script: 'outing-institute-carry' },
    { state: atSeason(fresh, 33), action: room('office'), location: { kind: 'window' }, script: 'wane-familiar' },
  ];
  for (const { state, action, location, script } of cases) {
    const theatre = game.playScene(action.mode === 'carry' ? paidCarry(state, action.dest) : game.commitAction(state, action));
    const scene = game.readGame(theatre).scene;
    assert.equal(scene.target, action.kind === 'room' ? action.room : 'outing');
    assert.deepEqual(scene.location, location);
    const outing = action.kind === 'outing' ? { dest: action.dest, mode: action.mode } : null;
    assert.deepEqual(scene.outing, outing);
    if (script) assert.equal(scene.id, script);
    assert.deepEqual(game.settleSlice(game.applyChoice(theatre, 1)).run.institute, fresh.run.institute);
    const archive = game.readGame(game.settleSlice(game.applyChoice(theatre, 0))).memories.at(-1);
    assert.deepEqual(archive.location, location);
    assert.deepEqual(archive.outing, outing);
  }
});

test('settlement saves the selected AVG branch for replay and older snapshots still load as excerpts', () => {
  const fresh = withCarrier();
  const theatre = game.playScene(paidCarry(fresh, 'street'));
  const selected = game.applyChoice(theatre, 1);
  const scene = game.readGame(selected).scene;
  const settled = game.settleSlice(selected);
  const restored = game.restoreGame(game.serializeGame(game.advanceSlice(game.enterWebStep(settled))));
  const memory = game.readGame(restored).memories.at(-1);
  assert.equal(memory.replay.sceneId, scene.id);
  assert.equal(memory.replay.where, scene.where);
  assert.deepEqual(memory.replay.choice, { index: 1, label: theatre.run.turn.script.beats[2].choices[1].label });
  assert.deepEqual(memory.replay.beats, scene.beats);
  assert.ok(memory.replay.beats.every(beat => !('choices' in beat)));
  assert.ok(memory.replay.beats.some(beat => beat.text === memory.quote));
  assert.deepEqual(memory.location, { kind: 'outing', dest: 'street' });
  assert.equal(settled.run.history.at(-1).replay, undefined);
  assert.equal(game.settleSlice(settled), settled);
  memory.replay.beats[0].text = '修改视图副本';
  assert.equal(restored.run.snapshots.at(-1).replay.beats[0].text, scene.beats[0].text);

  const old = JSON.parse(game.serializeGame(restored));
  delete old.run.snapshots.at(-1).location;
  delete old.run.snapshots.at(-1).replay;
  const excerpt = game.readGame(game.restoreGame(JSON.stringify(old))).memories.at(-1);
  assert.equal(excerpt.quote, memory.quote);
  assert.equal(excerpt.replay, null);
  assert.equal(excerpt.location, null);
  assert.deepEqual(excerpt.outing, { dest: 'street', mode: 'carry' });
});

function playRun() {
  let state = game.startNewRun();
  let decayCount = 0;
  let growthCount = 0;
  const reload = candidate => {
    const text = game.serializeGame(candidate);
    const read = game.restoreGame(text);
    assert.equal(game.serializeGame(read), text, 'round trip at ' + candidate.run.slice + ' ' + candidate.run.phase);
    return read;
  };
  for (let slice = game.DEMO_START_SLICE; slice <= 42; slice++) {
    assert.equal(state.run.slice, slice);
    const view = game.readGame(state);
    const target=view.nodes.find(n=>n.alive && n.role==='dynamic' && n.isMind);
    const anchor=state.run.waningAnchors?.[0];
    if (anchor) state=game.lingerReview(state,anchor.nodeId);

    const bud = game.readGame(state).buds.find(entry => entry.available);
    if (slice>=33 && target && !anchor) {
      state=game.commitAction(state,{...pool,anchorNodeId:target.id});
    } else if (bud) {
      state = game.reserveBud(state, bud.id);
    } else {
      const roomBySeason = ['pool', 'office', 'support', 'living', 'dining'];
      const desired = slice < 30 && slice % 4 === 0 ? { kind: 'outing', mode: 'carry', dest: 'shoal' }
        : room(roomBySeason[slice % roomBySeason.length]);
      const chosen = game.forecastAction(state, desired).allowed ? desired : pool;
      state = game.selectAir(state, chosen.room === 'pool' ? 'still' : 'mist');
      state = game.commitAction(state, chosen);
    }
    const theatre = game.playScene(reload(state));
    assert.equal(theatre.run.phase, 'theatre');
    const choice = game.readGame(theatre).scene.choices[0];
    assert.ok(Number.isInteger(choice.impact.pressureMagnitude));
    const ready = game.applyChoice(theatre, choice.index);
    const preview = game.previewNextDecay(ready);
    state = game.settleSlice(reload(ready));
    if (preview) {
      decayCount++;
      assert.deepEqual(state.run.lastDecay, preview);
    }
    const updates = game.diffAnimations(ready, state);
    if (updates.some(event => event.type === 'graph_changed')) growthCount++;
    state = game.enterWebStep(state);
    if (slice <= 32) {
      const ids = liveStars(state.run.web).map(node => node.id).sort();
      for (let a = 0; a < ids.length && state.run.inspiration; a++) {
        for (let b = a + 1; b < ids.length && state.run.inspiration; b++) {
          if (ids[a] === 'light' || ids[a] === 'glass' || (a + b + slice) % 7 === 0) {
            state = game.addLink(state, ids[a], ids[b]);
          }
        }
      }
    }
    state = game.advanceSlice(reload(state));
  }
  assert.equal(decayCount, 10);
  assert.ok(growthCount > 15);
  assert.equal(state.run.phase, 'summary');
  assert.equal(state.run.history.length, 38);
  assert.ok(state.run.peakNodes > 20);
  assert.equal(game.previewNextDecay(state), null);
  const candidates = game.readGame(state).finale.candidates;
  const wild = candidates.find(entry => entry.isWild);
  assert.ok(wild, 'offline play produces a surviving, sealable wild mind');
  const ended = confirm(reload(state), 'none', [wild.id]);
  assert.equal(ended.run.ending.stage.stageId, 'UNCLASSIFIED');
  assert.equal(game.diffAnimations(state, ended).at(-1).type, 'ending_ready');
  const next = reload(game.startNextRun(reload(ended), ended.run.ending.coreIds));
  assert.equal(next.run.runIndex, 2);
  assert.equal(next.run.cradle[0].status, 'submerged');
  assert.equal(next.profile.cabinet.length, 1);
  return next;
}

test('the synchronous offline entry runs two identical full lifecycles, with ten decay previews and a saved next run', () => {
  assert.deepEqual(playRun(), playRun());
});

test('both DEMO runs start balanced in year two and finish 38 seasons, with ten late tides', () => {
  let state = game.startNewRun({});
  for (const runIndex of [1, 2]) {
    assert.deepEqual([state.run.runIndex,state.run.slice,state.run.cycle,state.run.vitals.hydCap,state.run.inspiration], [runIndex,5,2,100,0]);
    assert.equal(game.readGame(state).metaUnlocked, runIndex === 2);
    const years = [], tides = [];
    while (state.run.phase !== 'summary') {
      years.push(state.run.cycle);
      state = settleRoom(state);
      if (state.run.lastDecay) tides.push(state.run.lastDecay.slice);
      state = game.advanceSlice(game.enterWebStep(state));
    }
    assert.deepEqual(years.filter((c,i)=>c!==years[i-1]), [2,3,4,5,6,7,8]);
    assert.equal(years.length, 38);
    assert.deepEqual(tides,[33,34,35,36,37,38,39,40,41,42]);
    state = confirm(state);
    assert.equal(game.readGame(state).metaUnlocked, true);
    if (runIndex === 1) state = game.startNextRun(state, []);
  }
});

test('the nursery accepts normalized seed soil and pre-conscious companions', () => {
  const first = game.startNewRun();
  const custom = game.startNewRun({soilBias:{horizon:.5},bonusSatellites:[
    {hostId:'water', name:'潮声', points:{p:10,k:2,m:0}},
    {hostId:'water', name:'心念', points:{p:0,k:0,m:15}},
  ]});
  const water = custom.run.web.nodes.water;
  assert.ok(water.soilGene.horizon > first.run.web.nodes.water.soilGene.horizon);
  assert.ok(Math.abs(Object.values(water.soilGene).reduce((a,b)=>a+b,0)-1)<1e-6);
  assert.ok(Object.values(custom.run.web.satellites).some(s=>s.name==='潮声'));
  assert.equal(starMetrics(custom.run.web, 'water').points.m, 0);
  assert.deepEqual(game.restoreGame(game.serializeGame(custom)),custom);
});

test('growth-year inspiration carries across seasons and a temporary tide can only be spent once', () => {
  const first = game.startNewRun();
  assert.equal(game.addLink(first,'glass','light'),first);
  const ebb = s => game.selectAir(s,'still');
  const tide = s => game.selectAir(s,'tide');
  let state = game.addLink(tide(first),'glass','light');
  assert.equal(state.run.inspiration,0);
  assert.equal(tide(ebb(state)).run.inspiration,0);
  const next = s => game.advanceSlice(game.enterWebStep(settleRoom(s)));
  const banked = next(tide(first));
  assert.deepEqual([banked.run.inspirationCarried,banked.run.inspiration],[1,2]);
  assert.equal(ebb(banked).run.inspiration,1);
  state = next(atSeason(banked,14));
  assert.equal(state.run.inspiration,3);
  assert.equal(state.run.inspirationCarried,1);
  const claimed = {...state,run:{...state.run,research:{eligible:['ether_tuning_fork'],claimed:['ether_tuning_fork']}}};
  assert.equal(next(claimed).run.inspirationCarried,2);
  const waning = next(atSeason(claimed,32));
  assert.deepEqual([waning.run.cycle,waning.run.inspirationCarried,waning.run.inspiration],[7,0,0]);
  assert.equal(tide(ebb(waning)).run.inspiration,0);
  assert.deepEqual(game.restoreGame(game.serializeGame(banked)),banked);
});

test('a real promotion grants one immediate inspiration; synonym absorption does not', async () => {
  const {addSatellite} = await import('../src/game/concept-graph.ts');
  const fresh = game.startNewRun();
  const web = addSatellite(fresh.run.web,'glass',{name:'余温',points:{p:12,k:0,m:0}},'event');
  const sat = Object.values(web.satellites).find(s=>s.name==='余温');
  const before = game.applyChoice(game.playScene(game.commitAction({...fresh,run:{...fresh.run,web}},pool)),0);
  const grow = name => game.settleSlice(before,[{kind:'promote',satelliteId:sat.id,concept:{name,points:{p:27,k:3,m:0}}}]);
  assert.equal(grow('水').run.inspirationBonus,0);
  const earned = grow('余温');
  assert.deepEqual([earned.run.inspiration,earned.run.inspirationBonus],[1,1]);
  assert.equal(game.settleSlice(earned),earned);
  const next = game.advanceSlice(game.enterWebStep(earned),{inspirationDelta:1});
  assert.deepEqual([next.run.inspirationCarried,next.run.inspirationBonus],[1,0]);
  assert.equal(game.addLink(game.enterWebStep(earned),'light','glass').run.inspiration,0);
});

test('sealed colours, scene keys and live cradle anchors survive reloads and old V3 folios', () => {
  const node = addStar(summary(),'amber','余温',{m:30});
  const location = {kind:'room',room:'office'};
  const memory = {id:'memory-1-18',slice:18,room:'office',nodeId:'amber',quote:'玻璃还暖。',anchorKeys:['玻璃','水'],location};
  const base = {...node,run:{...node.run,snapshots:[memory]}};
  const first = confirm({...base,run:{...base.run,pendingEnding:{policyVersion:2,choice:{intent:'none',nodeIds:['amber']},createdAt:123}}},'none',['amber']);
  const core = first.profile.cabinet[0], card = first.run.ending.stage.keySnapshots[0];
  assert.deepEqual(core.spectrum,starMetrics(base.run.web,'amber').spectrum);
  assert.deepEqual([core.snapshot.location,card.location],[location,location]);
  const saved = game.startNextRun(first,[core.id]);
  const view = game.readGame(game.restoreGame(game.serializeGame(saved)));
  assert.deepEqual(view.cabinet[0].spectrum,core.spectrum);
  assert.deepEqual(new Set(view.cradle[0].litAnchorNodeIds),new Set(['water','glass']));
  assert.equal(view.cradle[0].reunionAvailable,false);
  const older = JSON.parse(game.serializeGame(saved));
  delete older.run.inspirationBonus; delete older.run.inspirationCarried;
  older.run.cycle=1; older.run.inspiration=2;
  delete older.profile.cabinet[0].spectrum; delete older.profile.cabinet[0].snapshot.location;
  delete older.profile.wildArchive[0].stage.keySnapshots[0].location;
  older.folio={photos:{[memory.id]:location},colours:{[core.id]:core.spectrum}};
  const restored=game.restoreGame(JSON.stringify(older));
  assert.deepEqual(restored,saved);
  assert.match(game.forecastAction({...saved,run:{...saved.run,vitals:{...saved.run.vitals,hyd:40}}},
    {kind:'outing',mode:'carry',dest:'street'}).reason,/仅支持独行采买/);
});

test('DEMO first visit to each room plays its authored intro script before rotating seasonal studies', () => {
  const fresh = game.startNewRun();
  const introCheck = [
    ['pool', /脚趾，在水里/],
    ['office', /一起走进错层观察室|并肩的影子/],
    ['support', /柱子里面，也是我吗/],
    ['living', /书里画的这片海/],
    ['dining', /焦糖布丁/],
  ];
  for (const [name, pattern] of introCheck) {
    const theatre = game.playScene(game.commitAction(fresh, room(name)));
    const combined = theatre.run.turn.script.beats.map(b => b.text).join(' ');
    assert.match(combined, pattern, name + ' should play authored intro on first visit');
  }
  const visited = settleRoom(fresh, room('office'));
  const secondVisit = game.playScene(game.commitAction(game.advanceSlice(game.enterWebStep(visited)), room('office')));
  assert.doesNotMatch(secondVisit.run.turn.script.beats.map(b => b.text).join(' '), /手，过不去/);
});

test('sceneRecordTitle avoids close-scene label and console-archive resolves legacy 合上手记 and special rooms', async () => {
  const { sceneRecordTitle } = await import('../src/game/scenes-v3.ts');
  assert.equal(sceneRecordTitle('伸手碰玻璃'), '伸手碰玻璃');
  assert.equal(sceneRecordTitle('合上手记', [{ label: '「它叫深湾螺。」' }, { label: '合上手记' }], [{ title: '深湾螺里的鼓点' }]), '深湾螺里的鼓点');
  assert.equal(sceneRecordTitle('合上手记', [{ label: '「它叫深湾螺。」' }, { label: '合上手记' }]), '「它叫深湾螺。」');
  assert.equal(sceneRecordTitle('合上手记', [{ label: '合上手记' }]), '静潮留档');

  const { cameraPlace } = await import('../prototype/js/scene-backgrounds.js');
  const prevWin = globalThis.window;
  const prevRO = globalThis.ResizeObserver;
  const prevCSS = globalThis.CSS;
  const stubSlot = () => {
    const handlers = {};
    return {
      innerHTML: '',
      get childElementCount() { return this.innerHTML ? 1 : 0; },
      addEventListener(type, fn) { handlers[type] = fn; },
      click(target) { handlers.click?.({ target }); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      firstElementChild: null,
    };
  };
  const photoKeys = [];
  const L = {
    store: { get: k => (k === 'mode' ? 'archive' : ''), on() {} },
    Icons: { ui: () => '', forItem: () => '', sense: () => '', reticle: () => '' },
    ConsoleMap: { roomPhoto: key => { photoKeys.push(key); return null; } },
    Web: { paintSpecimen() {}, paintJournalSpecimen() {} },
  };
  globalThis.window = { Lutie: L };
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  globalThis.CSS = { escape: s => String(s) };
  try {
    const { installConsoleArchive } = await import('../prototype/js/console-archive.js');
    const left = stubSlot();
    const right = stubSlot();
    const run = {
      ...game.startNewRun().run,
      web: { litNodes: ['boundary', 'light'], extinguishedNodes: [], ambientSats: [] },
      snapshots: [
        {
          id: 'memory-1-5', slice: 5, room: 'bud_insight', nodeId: 'boundary', quote: '……原来有边。',
          location: { kind: 'window' },
          replay: {
            sceneId: 'bud-1', where: '观察窗',
            choice: { index: 1, label: '合上手记' },
            decisions: [{ afterBeat: 1, index: 0, label: '把手贴在玻璃外侧' }, { afterBeat: 2, index: 1, label: '合上手记' }],
            beats: [],
          },
        },
        {
          id: 'memory-1-6', slice: 6, room: 'core_reunion', nodeId: 'light', quote: '亮起来了。',
          location: { kind: 'room', room: 'office' },
          replaySummary: { where: '错层观察室', sceneId: 'reunion-1', label: '拿旧手记翻给她看' },
        },
      ],
      history: [
        { id: 'memory-1-5', slice: 5, room: 'bud_insight', nodeId: 'boundary', quote: '……原来有边。', anchorKeys: [], choice: '合上手记', gained: ['boundary'], lost: [], changes: [] },
        { id: 'memory-1-6', slice: 6, room: 'core_reunion', nodeId: 'light', quote: '亮起来了。', anchorKeys: [], choice: '合上手记', gained: [], lost: [], changes: [] },
      ],
    };
    installConsoleArchive(L, { get: () => run, subscribe() {} }, {
      nodeName: id => ({ boundary: '边界', light: '光' }[id] || id),
      matchingSeeds: () => [],
      readMemory: () => null,
      cameraPlace,
    });
    L.ConsoleArchive.attach(left, right);
    left.click({ closest: sel => (sel === '[data-arch-tab]' ? { dataset: { archTab: 'log' } } : null) });
    assert.doesNotMatch(left.innerHTML, /合上手记|bud_insight|core_reunion/);
    assert.doesNotMatch(right.innerHTML, /合上手记|bud_insight|core_reunion/);
    assert.match(left.innerHTML, /把手贴在玻璃外侧/);
    assert.match(left.innerHTML, /星蕾顿悟 · 观察窗/);
    assert.match(left.innerHTML, /拿旧手记翻给她看/);
    assert.match(left.innerHTML, /晶核重逢 · 错层观察室/);
    assert.match(right.innerHTML, /拿旧手记翻给她看/);
    left.click({ closest: sel => (sel === '[data-log-idx]' ? { dataset: { logIdx: '1' } } : null) });
    assert.match(right.innerHTML, /把手贴在玻璃外侧/);
    assert.match(right.innerHTML, /观察窗/);
    assert.match(right.innerHTML, /星蕾顿悟/);
    assert.deepEqual(photoKeys, ['office', 'pool']);
  } finally {
    if (prevWin === undefined) delete globalThis.window; else globalThis.window = prevWin;
    if (prevRO === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = prevRO;
    if (prevCSS === undefined) delete globalThis.CSS; else globalThis.CSS = prevCSS;
  }
});
