import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addSatellite, birthStar, connect, findConcept, lightSeed, newWeb, promoteSatellite, reinforce, starMetrics,
} from '../src/game/concept-graph.ts';
import { addLink, startNewRun, selectAir, readGame, diffAnimations, collectEligibleLoops, advanceSlice, reserveBud,
  commitAction, playScene, applyChoice, settleSlice, enterWebStep, soloOuting } from '../src/game/engine-v3.ts';
import { currentCore, liveAnchors } from '../src/game/profile-v3.ts';
import { memoryBoundary, writerText } from '../src/llm/perception.ts';
import { applyGrowth, localGrowth } from '../src/game/growth.ts';
import { budCadenceStatus, crystallizeBud, eligibleLoops, loopSleeping, reviewLoops, scanLoops } from '../src/game/loops.ts';
import { compileDirectorContext, compileRoomSceneContext } from '../src/llm/context.ts';
import { offerFruit } from '../src/game/fruits.ts';
import { parseGame } from '../src/game/save-v3.ts';
import { readFullness, readMembrane, readStability, readTexture } from '../src/game/readings.ts';
import { inheritSoil } from '../src/game/soil.ts';
import { EPS, effectiveMask, spectrumOf, reinforcementOf, isMind } from '../src/game/spectrum.ts';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) <= EPS, actual + ' differs from ' + expected);
const graph = (web, options = {}) => {
  const state = startNewRun();
  return { ...state, run: { ...state.run, web, ...options } };
};

test('V3 spectrum fills empty space, conserves all four shares over capacity and withdraws contributions exactly', () => {
  const web = newWeb();
  const withK = addSatellite(web, 'water', { name: '一起记住', points: { p: 0, k: 12, m: 0 } }, 'event');
  assert.deepEqual(starMetrics(withK, 'water').spectrum, { p: .3, k: .12, m: 0, empty: .58 });
  const newLink = connect(withK, 'water', 'glass', { zh: '水迹' }, { points: { p: 9, k: 5, m: 10 }, source: 'link' });
  const edge = Object.values(newLink.edges).find(entry => entry.bridgeZh === '水迹');
  for (const id of edge.ends) {
    const points = starMetrics(newLink, id).points;
    assert.equal(points.m - starMetrics(withK, id).points.m, 10);
  }
  const lost = { ...newLink, satellites: {
    ...newLink.satellites, [edge.satelliteId]: { ...newLink.satellites[edge.satelliteId], status: 'lost' },
  } };
  for (const id of edge.ends) assert.deepEqual(starMetrics(lost, id).spectrum, starMetrics(withK, id).spectrum);
  for (const points of [{ p: 30, k: 10, m: 5 }, { p: 60, k: 20, m: 20 }, { p: 200, k: 77, m: 25 }]) {
    close(Object.values(spectrumOf(points)).reduce((sum, value) => sum + value, 0), 1);
  }
  assert.equal(readFullness(spectrumOf({ p: 39, k: 0, m: 0 })).kind, 'hollow');
  assert.equal(readFullness(spectrumOf({ p: 40, k: 0, m: 0 })).kind, 'filling');
  assert.equal(readFullness(spectrumOf({ p: 60, k: 40, m: 0 })).kind, 'full');
  assert.equal(effectiveMask(spectrumOf({ p: 10, k: 10, m: 9.99 })), 3);
  assert.equal(isMind(spectrumOf({ p: 60, k: 20, m: 20 })), false);
  assert.equal(isMind(spectrumOf({ p: 36, k: 30, m: 34 })), false);
  assert.equal(isMind(spectrumOf({ p: 20, k: 20, m: 25 })), true);
  assert.equal(isMind(spectrumOf({ p: 5, k: 7, m: 25 })), true);
  assert.equal(isMind(spectrumOf({ p: 0, k: 10, m: 30 })), true);
  close(reinforcementOf(spectrumOf({ p: 30, k: 10, m: 20 }), 1, 1, 1), 4.5 * 1.8);
  assert.equal(readTexture(spectrumOf({ p: 30, k: 10, m: 10 })).kind, 'triple');
  assert.equal(readStability(7).kind, 'rooted');
});

test('player links spend one inspiration and accept optional localized bridge text', () => {
  const state = selectAir(startNewRun(), 'tide');
  assert.equal(Object.values(state.run.web.nodes).every(node => node.intrinsic.m === 0), true);
  const custom = addLink(state, 'light', 'glass', { zh: ' 雾后的一点光 ', en: 'a light beyond the mist' });
  const edge = Object.values(custom.run.web.edges).find(entry => entry.bridgeZh === '雾后的一点光');
  assert.equal(edge.bridgeEn, 'a light beyond the mist');
  assert.equal(custom.run.inspiration, state.run.inspiration - 1);
  assert.equal(addLink(custom, 'glass', 'light'), custom);
  assert.equal(addLink(custom, 'ghost', 'light'), custom);
  assert.equal(addLink(custom, 'light', 'light'), custom);
  const defaultEdge = Object.values(addLink(state, 'light', 'glass').run.web.edges).at(-1);
  assert.equal(defaultEdge.bridgeZh, '闪光');
  assert.deepEqual(diffAnimations(state, custom).map(event => event.type), ['graph_changed']);
  const view = readGame(custom);
  view.edges.at(-1).ends[0] = 'edited-copy';
  assert.equal(custom.run.web.edges[edge.id].ends.includes('edited-copy'), false);
});

test('both promotion topologies retain the specified endpoint weights and respect semantic and slice quotas', () => {
  const blank = newWeb();
  let web = addSatellite(blank, 'water', { name: '温度', points: { p: 12, k: 0, m: 0 } }, 'event');
  const sat = Object.values(web.satellites)[0];
  web = promoteSatellite(web, sat.id, { name: '温度', points: { p: 20, k: 0, m: 0 } }, 'pool', 2, 1);
  const star = findConcept(web, '温度');
  assert.equal(star.intrinsic.p, 25);
  close(starMetrics(web, 'water').points.p, 30 + 12 * .9);
  assert.deepEqual(starMetrics(web, star.id).satellites.map(s=>s.source), ['distillation']);
  const distilled = Object.values(web.edges).find(edge => edge.ends.includes(star.id) && edge.ends.includes('water'));
  const oldPoints = web.satellites[distilled.satelliteId].contribution.p;
  web = promoteSatellite(web, distilled.satelliteId, { name: '余温', points: { p: 45, k: 10, m: 0 } }, 'living', 3, 1);
  const newStar = findConcept(web, '余温');
  assert.equal(web.edges[distilled.id].status, 'split');
  assert.equal(web.satellites[distilled.satelliteId].promotedTo, newStar.id);
  close(starMetrics(web, 'water').points.p, 30 + oldPoints * .45);
  assert.equal(Object.values(web.edges).filter(edge => edge.ends.includes(newStar.id)).length, 2);
  const emoWeb = birthStar(blank, { name: '约定', points: { p: 5, k: 5, m: 15 } }, 'pool', ['touch'], 10, 1);
  const emoStar = findConcept(emoWeb, '约定');
  assert.deepEqual(starMetrics(emoWeb, emoStar.id).satellites, []);

  web = addSatellite(web, 'water', { name: '探温', points: { p: 13, k: 0, m: 0 } }, 'event');
  const second = Object.values(web.satellites).at(-1);
  const quota = { added: 0, promoted: false };
  const result = applyGrowth(graph(web), web, 'pool', [
    { kind: 'promote', satelliteId: second.id, concept: { name: '热乎！', points: { p: 25, k: 0, m: 0 } } },
    { kind: 'promote', satelliteId: second.id, concept: { name: '微温', points: { p: 25, k: 0, m: 0 } } },
    ...['一', '二', '三'].map(name => ({ kind: 'add_satellite', nodeId: 'water', concept: { name, points: { p: 12, k: 0, m: 0 } } })),
  ], quota);
  assert.equal(result.satellites[second.id].status, 'promoted');
  assert.equal(result.nodes[star.id].repeatCount, 1);
  assert.equal(findConcept(result, '微温').id, result.satellites[second.id].promotedTo);
  assert.deepEqual(quota, { added: 3, promoted: true });
});

test('unoriented loop keys are stable, chorded quads are absent and a dense 42-node graph yields only triangles', () => {
  let web = { ...newWeb(), edges: {} };
  const path = ['water', 'glass', 'light', 'pain'];
  for (let i = 0; i < path.length; i++) web = connect(web, path[i], path[(i + 1) % path.length]);
  const [loop] = scanLoops(web);
  assert.equal(loop.nodeIds.length, 4);
  const reversed = { ...web, edges: Object.fromEntries(Object.entries(web.edges).reverse()) };
  assert.deepEqual(scanLoops(reversed), [loop]);
  web = connect(web, 'water', 'light');
  assert.deepEqual(scanLoops(web).map(entry => entry.nodeIds.length), [3, 3]);
  assert.equal(readMembrane({ ...loop, mean: 2.79, minimum: 2 }), 'none');
  assert.equal(readMembrane({ ...loop, mean: 2.8, minimum: 2 }), 'brewing');
  assert.equal(readMembrane({ ...loop, mean: 4, minimum: 2 }), 'ready');

  const ids = Array.from({ length: 42 }, (_, index) => 'n' + String(index).padStart(2, '0'));
  const nodes = Object.fromEntries(ids.map(id => [id, { ...web.nodes.water, id }]));
  const edges = Object.fromEntries(ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a + b, { id: a + b, ends: [a, b], status: 'live' }])));
  const dense = scanLoops({ ...web, nodes, edges });
  assert.equal(dense.length, 42 * 41 * 40 / 6);
  assert.ok(dense.every(entry => entry.nodeIds.length === 3));
});

test('sleeping loops free the Top-3 slots, reopen on a 35% gain or cross and yield at most two buds', () => {
  let web = { ...newWeb(), edges: {} };
  const ids = ['water', 'light', 'touch', 'pain', 'glass', 'name'];
  for (const [i, a] of ids.entries()) {
    web = reinforce(web, a, 4);
    for (const b of ids.slice(i + 1)) web = connect(web, a, b);
  }
  const a = graph(web, { phase: 'web_step' });
  const first = collectEligibleLoops(a).candidates;
  assert.equal(first.length, 3);
  const asleep = reviewLoops(a, 'pool', first, first.map(loop => ({ key: loop.key, kind: 'PASS' })));
  const [original] = first;
  assert.equal(loopSleeping(asleep.run.web, original), true);
  assert.equal(loopSleeping(asleep.run.web, { ...original, mean: original.mean * 1.35 }), false);
  assert.equal(loopSleeping(asleep.run.web, { ...original, effectiveDimensions: [3, 1, 1] }), false);
  assert.ok(eligibleLoops(asleep.run.web).every(loop => !first.some(entry => entry.key === loop.key)));

  const emergence = loops => loops.map((loop, i) => ({ key: loop.key, kind: 'EMERGE', theme: '回声。',
    concept: { name: '岩间回声' + i, points: { p: 5, k: 5, m: 25 } } }));
  let grown = advanceSlice(a, emergence(first));
  assert.equal(grown.run.web.buds.length, 1);
  grown = { ...grown, run: { ...grown.run, phase: 'web_step' } };
  grown = advanceSlice(grown, emergence(collectEligibleLoops(grown).candidates).map((entry, i) =>
    ({ ...entry, concept: { ...entry.concept, name: '海边回声' + i } })));
  assert.equal(grown.run.web.buds.length, 2);
  assert.equal(eligibleLoops(grown.run.web).length, 0);
  const bud = grown.run.web.buds[0];
  let reserved = reserveBud({ ...grown, run: { ...grown.run, web: { ...grown.run.web, edges: {} } } }, bud.id);
  assert.equal(reserved.run.phase, 'prelude');
  assert.equal(commitAction(reserved, { kind: 'room', room: 'pool' }), reserved);
  assert.equal(findConcept(reserved.run.web, bud.concept.name), undefined);
  reserved = applyChoice(playScene(reserved), 0);
  const finished = settleSlice(reserved);
  assert.ok(findConcept(finished.run.web, bud.concept.name));
  assert.equal(finished.run.web.buds[0].status, 'crystallized');
  assert.ok(finished.run.web.completedLoops.includes(bud.loopKey));
  assert.equal(finished.run.inspirationBonus, 1);
  const next = advanceSlice(enterWebStep(finished));
  const later = settleSlice(applyChoice(playScene(reserveBud(next, grown.run.web.buds[1].id)), 0));
  assert.equal(later.run.web.completedLoops.length, 2);
  assert.equal(later.run.inspirationBonus, 0);
  assert.equal(settleSlice(finished), finished);
});

test('soil averages its parents with the place and a dominant experience can only offer a fruit', () => {
  const web = newWeb();
  const onlyPlace = inheritSoil('living', []);
  const inherited = inheritSoil('living', [web.nodes.water, web.nodes.glass]);
  for (const key of Object.keys(inherited)) close(inherited[key],
    .4 * onlyPlace[key] + .6 * (web.nodes.water.soilGene[key] + web.nodes.glass.soilGene[key]) / 2);
  close(Object.values(inherited).reduce((sum, value) => sum + value, 0), 1);
  const parent = birthStar(lightSeed(web, 'pudding', 3, 'living'),
    { name: '回来的灯', points: { p: 0, k: 0, m: 40 } }, 'living', ['name'], 8, 1);
  const rich = reinforce(parent, findConcept(parent, '回来的灯').id, 20);
  const state = graph(rich, { cycle: 4, slice: 17 });
  const offered = offerFruit(state.run, 'living');
  assert.equal(offered.buds[0].fruitId, 'home');
  assert.equal(offered.nodes.home, undefined);
  assert.deepEqual(offered.fruitMaturedAt, {});
  assert.equal(offerFruit({ ...state.run, web:offered }, 'living'), offered);
  assert.equal(offerFruit(graph(web, { cycle:6, slice:30 }).run, 'pool'), web);
});

const pool = state => settleSlice(applyChoice(playScene(commitAction(state, {kind:'room',room:'pool'})),0),[]);
const nextSeason = state => advanceSlice(enterWebStep(state),{});
const restored = state => {
  const saved = parseGame(JSON.stringify(state));
  assert.ok(saved);
  return saved;
};

test('old pulse names survive saves and core anchoring, and losing the star preserves ordinary sounds',()=>{
  const fresh=soloOuting(startNewRun(),'street','narrative');
  assert.equal(fresh.run.web.nodes.pulse.name,'声音');
  assert.equal(findConcept(fresh.run.web,'鼓点').id,'pulse');
  const legacy=structuredClone(fresh);
  Object.assign(legacy.run.web.nodes.pulse,{name:'鼓点',semanticKey:'鼓点'});
  const loaded=restored(legacy);
  assert.equal(loaded.run.web.nodes.pulse.name,'鼓点');
  assert.equal(findConcept(loaded.run.web,'声音').id,'pulse');
  assert.equal(readGame(loaded).nodes.find(n=>n.id==='pulse').name,'声音');
  const core={name:'鼓点',parentAnchors:['水','鼓点']};
  assert.deepEqual(currentCore(core),{name:'声音',parentAnchors:['水','声音']});
  assert.ok(liveAnchors(fresh.run.web,core).some(n=>n.id==='pulse'));
  const lost=structuredClone(fresh.run);
  lost.cycle=7;
  lost.web.nodes.pulse.alive=false;
  const phrase='我听到了窗外下雨的声音。';
  assert.equal(writerText(lost,phrase),phrase);
  assert.equal(memoryBoundary(lost)(phrase),false);
});

test('room choices, local links and solo keepsakes can each lead to a different first fruit in year four',()=>{
  const routes=[
    ['boundary',['pool'],[['glass','reflection'],['glass','float'],['glass','glint']]],
    ['home',['living','dining','wetdeck'],[['name','prism'],['name','pudding'],['name','light']]],
    ['identity',['support','wetdeck'],[]],
    ['freedom',['office','pool'],[['sky','water'],['wind','sky'],['wind','echo']]],
  ];
  for (const [target,rooms,links] of routes) {
    let state=startNewRun();
    while (state.run.slice<20 && !state.run.web.buds.some(b=>b.fruitId)) {
      const {slice}=state.run;
      let action={kind:'room',room:rooms[(slice-5)%rooms.length]};
      if (target==='freedom' && [5,7,10,12,15].includes(slice)) {
        state=soloOuting(state,'institute');
        const item=state.run.items.at(-1);
        assert.equal(item.slice,slice);
        action={kind:'room',room:item.room,itemId:item.id};
      }
      let entered=commitAction(state,action);
      if (entered===state) entered=commitAction(state,{kind:'room',room:'pool'});
      let end=enterWebStep(settleSlice(applyChoice(playScene(entered),0)));
      for (const [a,b] of links) end=addLink(end,a,b);
      state=advanceSlice(end);
    }
    const first=restored(state).run.web.buds.find(b=>b.fruitId);
    assert.equal(first?.fruitId,target);
    assert.equal(state.run.cycle,4);
    const matured=settleSlice(applyChoice(playScene(reserveBud(state,first.id)),0));
    assert.equal(matured.run.web.fruitMaturedAt[target],state.run.slice);
  }
});

function allAxesReady() {
  let state = startNewRun();
  while (state.run.slice < 15) state = nextSeason(pool(state));
  let web = newWeb();
  for (const id of ['name','glass','pain']) {
    web = reinforce(web,id,1000);
    web.nodes[id].soilGene = {boundary:.25,attachment:.25,self:.25,horizon:.25};
  }
  return nextSeason(pool({...state,run:{...state.run,web}}));
}

test('local fill-in takes performed impressions only and never synthesizes words for an exhausted or dynamic star',()=>{
  const focus=readGame(startNewRun()).nodes.find(n=>n.id==='glass')
  const context={slice:7,cycle:2,focus:[focus],satellites:[],branch:0,
    script:{beats:[{text:'两只手',choices:[{label:'等一等',nodeId:'glass'},{label:'白雾',nodeId:'glass'}]}]}}
  const additions=ctx=>localGrowth(ctx).filter(p=>p.kind==='add_satellite').map(p=>p.concept.name)
  assert.deepEqual(additions(context),['两只手'])
  const seen={name:'两只手',attachment:{kind:'star',starId:'glass'}}
  assert.deepEqual(additions({...context,satellites:[seen]}),[])
  assert.deepEqual(additions({...context,focus:[{...focus,id:'dynamic',name:'回声'}]}),[])
})

test('four eligible fruits require four separate events and leave only unscored parent links and no loop rewards',()=>{
  let state = restored(allAxesReady());
  const names = new Set(), questions = new Set();
  for (let slice = 16; slice <= 31; slice++) {
    const waiting = state.run.web.buds.filter(b=>b.fruitId && b.status==='pending');
    if ((slice-16)%4) {
      assert.equal(waiting.length,0);
      state = nextSeason(pool(state));
      continue;
    }
    assert.equal(waiting.length,1);
    const [bud] = waiting;
    const id = bud.fruitId;
    names.add(bud.concept.name);
    assert.equal(readGame(state).buds.find(b=>b.id===bud.id).available,true);
    for (const low of [false,true]) {
      const sample=structuredClone(state);
      const vitals=sample.run.vitals;
      vitals.hyd=low ? 10 : vitals.hydCap;
      const place=id==='boundary' ? {kind:'window'} :
        {kind:'room',room:low ? 'wetdeck' : id==='identity' ? 'support' : 'living'};
      const poolEntry=commitAction(sample,{kind:'room',room:'pool'});
      assert.deepEqual(readGame(sample).buds.find(b=>b.id===bud.id).location,place);
      const paid=restored(reserveBud(sample,bud.id));
      assert.equal(paid.run.vitals.hyd,poolEntry.run.vitals.hyd);
      assert.deepEqual(paid.run.turn.loadPlan,poolEntry.run.turn.loadPlan);
      assert.equal(reserveBud(paid,bud.id),paid);
      assert.deepEqual(paid.run.turn.specialLocation,place);
      assert.deepEqual(readGame(paid).buds.find(b=>b.id===bud.id).location,place);
      const gm=compileDirectorContext(paid), writer=compileRoomSceneContext(paid.run);
      assert.ok(gm.顿悟导演参考 && !JSON.stringify(writer).includes(gm.顿悟导演参考));
      assert.equal(gm.场景.地点,writer.地点);
      assert.deepEqual(writer.顿悟.亲星,bud.parentIds.map(id=>sample.run.web.nodes[id].name));
      assert.equal(compileDirectorContext(poolEntry).顿悟导演参考,undefined);
      const opened=restored(playScene(paid));
      assert.deepEqual(readGame(opened).scene.location,place);
      const words=JSON.stringify(opened.run.turn.script);
      if (low || id==='boundary') assert.doesNotMatch(words,/客厅|矮凳|暖灯|培育柱|柱子里|高窗/);
      if (id==='identity') assert.match(words,low ? /倒影/ : /培育柱/);
      if (id==='boundary') assert.match(words,/半寸/);
      if (id==='home') assert.match(words,/跟过来|哪边就像屋里/);
      if (id==='freedom') assert.match(words,/雾海列车/);
      const settled=restored(settleSlice(applyChoice(opened,0)));
      assert.deepEqual(settled.run.snapshots.at(-1).location,place);
      assert.equal(settled.run.vitals.hyd,paid.run.vitals.hyd);
    }
    const reserved = restored(reserveBud(state,bud.id));
    assert.equal(crystallizeBud(reserved,bud.id),reserved.run.web);
    const scene = restored(playScene(reserved));
    assert.equal(scene.run.turn.script.id,'insight-fruit-'+id);
    const turn = scene.run.turn.script.beats.at(-1);
    questions.add(turn.text);
    assert.equal(turn.choices.length,2);
    assert.notEqual(turn.choices[0].snapshotQuote,turn.choices[1].snapshotQuote);
    assert.equal(settleSlice(scene),scene);
    const picked = restored(applyChoice(scene,names.size%2));
    assert.equal(picked.run.web.nodes[id],undefined);
    const done = restored(settleSlice(picked));
    const {web,snapshots} = done.run;
    assert.equal(web.fruitMaturedAt[id],slice);
    assert.equal(web.nodes[id].role,'fruit');
    assert.deepEqual(web.nodes[id].parentIds,bud.parentIds);
    const parentLinks = Object.values(web.edges).filter(e=>e.ends.includes(id));
    assert.deepEqual(parentLinks.map(e=>e.ends.find(end=>end!==id)).sort(), [...bud.parentIds].sort());
    assert.ok(parentLinks.every(e=>e.status==='live' && !e.satelliteId));
    assert.deepEqual(web.completedLoops,[]);
    assert.equal(done.run.inspirationBonus,0);
    assert.equal(budCadenceStatus(done.run),'ready');
    assert.equal(snapshots.at(-1).nodeId,id);
    assert.equal(snapshots.at(-1).replay.sceneId,bud.eventId);
    assert.equal(settleSlice(done),done);
    state = nextSeason(done);
    assert.equal(reserveBud(state,bud.id),state);
  }
  assert.deepEqual(names,new Set(['边界','依恋','自我','远方']));
  assert.equal(questions.size,4);
  const web = state.run.web;
  web.buds = [];
  web.nodes.identity.name = web.nodes.identity.semanticKey = '我是谁';
  const legacy = restored(state);
  assert.equal(findConcept(legacy.run.web,'自我').id,'identity');
  assert.equal(readGame(legacy).nodes.find(n=>n.id==='identity').name,'自我');
  assert.deepEqual(legacy.run.web.fruitMaturedAt,web.fruitMaturedAt);
});

test('a deferred fruit waits through the last playable season, then lapses without a reward',()=>{
  let state = allAxesReady();
  const bud = state.run.web.buds[0];
  const invalid = structuredClone(state);
  invalid.run.web.buds[0].eventId = 'insight-fruit-mismatch';
  assert.equal(parseGame(JSON.stringify(invalid)),null);
  while (state.run.slice <= 32) {
    assert.deepEqual(state.run.web.buds,[bud]);
    assert.equal(readGame(state).buds[0].available,true);
    state = nextSeason(pool(state));
  }
  state = restored(state);
  assert.equal(state.run.cycle,7);
  assert.deepEqual(state.run.web.buds,[]);
  assert.deepEqual(state.run.web.fruitMaturedAt,{});
  assert.equal(reserveBud(state,bud.id),state);
});

test('ether tide and ether-surge catalyze loop readiness, wake thresholds and review capacity', () => {
  let web = { ...newWeb(), edges: {} };
  const ids = ['water', 'light', 'glass'];
  for (const id of ids) web = reinforce(web, id, 2);
  // mean = 3.0? Wait: add one extra reinforce so mean = 3.67, min = 3.0 (below 4.0 normal, above 3.4 catalyzed)
  web = reinforce(web, 'water', 2);
  for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) web = connect(web, a, b);
  const calm = graph(web, { phase: 'web_step', air: 'still' });
  assert.equal(collectEligibleLoops(calm), null);
  assert.equal(readGame(calm).loops[0].membrane, 'brewing');

  const tide = { ...calm, run: { ...calm.run, air: 'tide' } };
  assert.equal(readGame(selectAir(graph(web, { phase: 'brief', air: 'still' }), 'tide')).loops[0].membrane, 'ready');
  assert.equal(readGame(tide).loops[0].membrane, 'ready');
  assert.equal(collectEligibleLoops(tide).candidates.length, 1);

  const surge = { ...calm, run: { ...calm.run, seasonBrief: { id: 'ether-surge', title: '以太微涌', summary: '', modifiers: { budChargeBonus: 1 } } } };
  assert.equal(readGame(surge).loops[0].membrane, 'ready');
  assert.equal(collectEligibleLoops(surge).candidates.length, 1);

  const [loop] = scanLoops(web);
  const asleep = reviewLoops(tide, 'pool', [loop], [{ key: loop.key, kind: 'PASS' }]);
  assert.equal(loopSleeping(asleep.run.web, { ...loop, mean: loop.mean * 1.22 }, false), true);
  assert.equal(loopSleeping(asleep.run.web, { ...loop, mean: loop.mean * 1.22 }, true), false);
});
