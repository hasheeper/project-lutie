import assert from 'node:assert/strict';
import test from 'node:test';
import { startNewRun, previewNextDecay, lingerReview, forecastAction, commitAction, playScene,
  applyChoice, settleSlice, diffAnimations, advanceSlice, enterWebStep, addLink, reserveBud, reserveReunion, restoreGame, serializeGame, cycleOfV3 } from '../src/game/engine-v3.ts';
import { addSatellite, connect, newWeb, starMetrics, reinforce, reserveLink, birthStar, liveStars } from '../src/game/concept-graph.ts';
import { decayBudget, simulateDecay, startTides } from '../src/game/decay-v3.ts';
import { briefOf, capOf } from '../src/game/state.ts';
import { memoryBoundary } from '../src/llm/perception.ts';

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

const pool = {kind:'room', room:'pool'};
const ready = game => applyChoice(playScene(commitAction(game,pool)),0);
const following = settled => advanceSlice(enterWebStep(settled),[]);
const roundTrip = game => restoreGame(serializeGame(game));

test('S2 locks the post-GM graph before review and never retargets after scene growth', () => {
  const end = enterWebStep(settleSlice(ready(late(newWeb(),32)),[]));
  const fresh = advanceSlice(end,{reinforce:['glass']});
  assert.deepEqual(fresh.run.tides,startTides(fresh.run.web));
  const opening={...fresh,run:{...fresh.run,tides:startTides(fresh.run.web,2)}};
  const {web,tides} = opening.run;
  assert.deepEqual(tides,startTides(web,2));
  assert.notDeepEqual(tides,startTides(end.run.web,2));
  assert.deepEqual(Array.from({length:10},(_,i)=>decayBudget(33+i,{...tides,defense:235})),
    [12,17,21,26,29,31,33,33,31,24]);
  const pending = reserveLink(reserveLink(web,'name','water',33),'name','light',33);
  const game = {...opening,run:{...opening.run,web:pending}};
  const forecast = previewNextDecay(game);
  assert.deepEqual(forecast.extinguishedNodeIds,['name']);
  const turn = roundTrip(ready(game));
  const changes = [
    {kind:'reinforce',nodeId:'name'}, {kind:'reinforce',nodeId:'glass'},
    ...['name','light'].map(nodeId=>({kind:'add_satellite',nodeId,concept:{name:'回声'+nodeId,points:{p:10,k:0,m:0}}})),
    {kind:'add_link',from:'name',to:'water',bridgeZh:'微凉'},
    {kind:'add_link',from:'touch',to:'light',bridgeZh:'一抹暖光'},
  ];
  const settled = settleSlice(turn,changes);
  assert.deepEqual(settled.run.lastDecay,forecast);
  assert.deepEqual(settleSlice(turn,changes),settled);
  assert.equal(settleSlice(settled,changes),settled);
  const after = roundTrip(settled).run;
  assert.deepEqual(after.lastDecay,forecast);
  assert.equal(after.web.nodes.name.alive,false);
  assert.equal(after.web.nodes.glass.repeatCount,web.nodes.glass.repeatCount+1);
  const edges = Object.values(after.web.edges);
  assert.equal(edges.find(e=>e.ends.includes('name') && e.ends.includes('light')).status,'expired');
  assert.equal(edges.find(e=>e.bridgeZh==='微凉').status,'broken');
  assert.ok(Object.values(after.web.edges).some(e=>e.bridgeZh==='一抹暖光'));
  const added = Object.values(after.web.satellites).filter(s=>!web.satellites[s.id]);
  assert.deepEqual(added.filter(s=>s.status==='attached').map(s=>s.name),['回声light','一抹暖光']);
  const faded = memoryBoundary(after);
  assert.ok(faded('回声name'));
  assert.ok(faded('微凉'));
  assert.equal(faded('一抹暖光'),false);
  assert.deepEqual(following(settled).run.tides,tides);
});

test('S2 caps peripheral and direct losses together and charges one point for a shared link', () => {
  let web={...newWeb(),edges:{}};
  for (let i=0;i<32;i++) {
    web=birthStar(web,{name:'潮痕'+i,points:{p:0,k:30,m:0}},'pool',['water'],32,1,{id:'learned-'+i});
    if(i) web=connect(web,'learned-'+(i-1),'learned-'+i);
  }
  const plan=startTides(web,2);
  const result=simulateDecay(web,40,null,plan);
  assert.equal(result.report.extinguishedNodeIds.length,3);
  assert.equal(liveStars(web).length-liveStars(result.web).length,3);
  web=connect({...newWeb(),edges:{}},'glass','name',{zh:'一同想起'},{source:'link',points:{p:0,k:0,m:25}});
  const sat=Object.values(web.satellites)[0];
  assert.equal(startTides(web,2).defense,7);
  assert.equal(sat.shield,3);
  const tide=simulateDecay(web,33,null,startTides(web,2));
  assert.deepEqual(tide.report.extinguishedSatelliteIds,[sat.id]);
  assert.equal(tide.report.extinguishedNodeIds.length,2);
  const old=patch(web,'glass',{bodyShield:57});
  assert.ok(simulateDecay(old,33).web.nodes.glass.bodyShield>9);
});

test('two consecutive reviews grant only one automatic rescue across save, preview and retry', () => {
  const web=newWeb();
  let game=late(web);
  game.run.tides=startTides(web,2);
  assert.equal(lingerReview(game,'water'),game);
  for (const slice of [33,34]) {
    game=roundTrip(lingerReview(game,'glass'));
    assert.equal(game.run.review.slice,slice);
    assert.equal(game.run.tides.protectedId,slice===34?'glass':undefined);
    assert.equal(lingerReview(game,'glass'),game);
    game=following(settleSlice(ready(game)));
  }
  const forecast=previewNextDecay(game);
  assert.equal(forecast.automatic,true);
  assert.equal(forecast.blockedId,'glass');
  assert.deepEqual(previewNextDecay(roundTrip(game)),forecast);
  assert.equal(game.run.tides.spent,undefined);
  const active=lingerReview(game,'glass');
  assert.equal(active.run.review.kind,'block_lethal');
  assert.equal(previewNextDecay(active).automatic,undefined);
  const saved=roundTrip(settleSlice(ready(game)));
  assert.deepEqual(saved.run.lastDecay,forecast);
  assert.equal(saved.run.web.nodes.glass.bodyShield,1);
  assert.equal(saved.run.tides.spent,true);
  assert.equal(saved.run.tides.protectedId,undefined);
  const next=following(saved);
  assert.ok(previewNextDecay(next).extinguishedNodeIds.includes('glass'));
  let again=next;
  for (let i=0;i<2;i++) again=following(settleSlice(ready(lingerReview(again,'glass'))));
  assert.equal(again.run.tides.protectedId,undefined);
  assert.equal(settleSlice(ready(again)).run.web.nodes.glass.alive,false);
});

test('review shields retain one point across tides and a damaged body is hit first', () => {
  const web=reinforce({...newWeb(),edges:{}},'glass',3);
  web.nodes.glass={...web.nodes.glass,intrinsic:{p:0,k:0,m:30}};
  const game=late(addSatellite(web,'glass',{name:'涟漪',points:{p:0,k:0,m:14}},'event'));
  game.run.tides=startTides(game.run.web,2);
  const reviewed=lingerReview(game,'glass');
  const [first,second]=reviewed.run.review.satelliteIds;
  assert.equal(reviewed.run.web.satellites[first].shield,2);
  const extra=addSatellite(reviewed.run.web,'glass',{name:'泡沫',points:{p:10,k:0,m:0}},'event');
  const result=simulateDecay(extra,33,reviewed.run.review,reviewed.run.tides);
  assert.equal(result.web.satellites[first].status,'lost');
  assert.equal(result.web.satellites[second].shield,1);
  const hurt=patch(result.web,'pain',{bodyShield:1});
  assert.equal(simulateDecay(hurt,34,null,game.run.tides).report.hitNodeIds[0],'pain');
});
