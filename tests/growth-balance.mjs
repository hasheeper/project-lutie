// Run explicitly with node tests/growth-balance.mjs when tuning the growth curve.
import assert from 'node:assert/strict';
import * as E from '../src/game/engine-v3.ts';
import {computeCognitiveTier} from '../src/game/cognitive-tier.ts';
import {liveStars, starMetrics} from '../src/game/concept-graph.ts';
import {compileNurseryConfig, substrates, waterSamples, nurseryDecorIds} from '../src/game/nursery.ts';

const routes = {
  pool: ['pool'],
  home: ['dining','living','bedroom','pool'],
  lab: ['support','office','pool'],
  mixed: ['pool','dining','office','support','living','wetdeck','bedroom'],
  travel: ['office','wetdeck','dining','support','pool','living'],
  linking: ['pool','office','support','living','dining'],
};
const windowAction = {kind:'room',room:'pool'};

function actionFor(run, route, seed) {
  const {slice} = run;
  if (route === 'travel') {
    const item = run.items.find(item => !run.recognitions?.some(r => r.itemId === item.id));
    if (item && slice < 33) return {kind:'room',room:item.room,itemId:item.id};
  }
  const rooms = routes[route];
  return {kind:'room',room:rooms[(slice + seed) % rooms.length]};
}

function play(route, seed, listen, review, game = E.startNewRun()) {
  let random = seed + 1;
  function pick(length) {
    random = (Math.imul(random,1664525) + 1013904223) >>> 0;
    return (random >>> 8) % length;
  }
  const actions = {solo:0, presented:0, fallback:0, reviewed:0, links:0};
  const nursery = game.run.nurseryMemory;
  const readings = { pool:0, dry:0, overload:0, supplement:0 };
  function forecast(before, action) {
    const {impact} = E.forecastAction(before, action);
    if (impact.risk === 'critical' || impact.risk === 'both') readings.dry++;
    if (impact.risk === 'overload' || impact.risk === 'both') readings.overload++;
  }
  let pressure, attached, wild, tier, target;
  let tense=0, overload=0;
  for (let slice = 5; slice <= 42; slice++) {
    if ((route === 'travel' || route === 'linking') && slice % 2 && slice <= 32) {
      const destinations = ['shoal','institute','street'];
      for (let i = 0; i < destinations.length; i++) {
        const dest = destinations[(slice+seed+i) % destinations.length];
        const returned = E.soloOuting(game,dest);
        if (returned !== game) {
          if (nursery) forecast(game, {kind:'outing', dest, mode:'solo'});
          actions.solo++;
          game = returned;
          break;
        }
      }
    }
    const pending = game.run.web.buds.filter(b => b.status === 'pending');
    const fruit = pending.filter(b => b.fruitId);
    assert.ok(fruit.length <= 1);
    const bud = fruit[0] ?? pending[0];
    if (slice===33) {
      const web=game.run.web;
      wild=liveStars(web).some(n=>n.role==='dynamic' && starMetrics(web,n.id).isMind);
      target=Object.keys(web.fruitMaturedAt)[0];
    }
    if (slice>=33) {
      const {press,pressCap}=game.run.vitals;
      if (press>=.75*pressCap) tense++;
      if (press===pressCap) overload++;
    }
    if (slice===42) tier=computeCognitiveTier(game.run);
    const guard = review && slice>=33 && Object.keys(game.run.web.fruitMaturedAt)[0];
    const anchored=guard && game.run.waningAnchors?.some(a=>a.nodeId===guard);
    if (anchored && E.previewNextDecay(game).hitNodeIds.includes(guard)) {
      const result=E.lingerReview(game,guard);
      if (result!==game) actions.reviewed++;
      game=result;
    }
    const before = game;
    if (guard && !anchored) game=E.commitAction(game,{...windowAction,anchorNodeId:guard});
    if (game===before && listen && bud) game = E.reserveBud(game,bud.id);
    let action = actionFor(game.run,route,seed);
    if (game === before) game = E.commitAction(game,action);
    if (game === before) {
      actions.fallback++;
      action = windowAction;
      game = E.commitAction(game,action);
    }
    if (nursery && !game.run.turn.special) {
      forecast(before, action);
      if (action.room === 'pool') readings.pool++;
    }
    assert.equal(game.run.phase,'prelude');
    if (game.run.turn.itemId) actions.presented++;
    game = E.playScene(game);
    const choices = game.run.turn.script.beats.at(-1).choices;
    const welcome = choices?.findIndex(c => c.id === 'welcome-both') ?? -1;
    const choice = game.run.turn.anchor ? 0 : welcome >= 0 ? welcome : pick(choices.length);
    game = E.enterWebStep(E.settleSlice(E.applyChoice(game,choice)));
    assert.equal(game.run.phase,'web_step');
    if (route === 'linking' && slice <= 32) {
      const ids = liveStars(game.run.web).map(n => n.id);
      for (let i = 0; i < 50 && game.run.inspiration; i++) {
        const linked = E.addLink(game,ids[pick(ids.length)],ids[pick(ids.length)]);
        if (linked !== game) actions.links++;
        game = linked;
      }
    }
    if (slice === 32) pressure = game.run.vitals.basePress;
    if (nursery) {
      const { nurseryMemory, web } = game.run;
      if (slice === 14) readings.supplement = nursery.reserve - nurseryMemory.reserve;
      if (web.satellites[nursery.satelliteId].status === 'promoted') {
        assert.ok(nurseryMemory.confirmedAt < slice, 'a first impression promoted before confirmation');
      }
    }
    game = E.advanceSlice(game);
    if (slice === 32) attached = Object.values(game.run.web.satellites).filter(s=>s.status==='attached').length;
  }
  const {web,snapshots} = game.run;
  const fruits = Object.entries(web.fruitMaturedAt);
  if (!listen) assert.equal(fruits.length,0);
  let last = 0;
  for (const [id,at] of fruits) {
    assert.ok(at >= 16 && at <= 32 && at - last >= 4);
    last = at;
    const memory = snapshots.find(s => s.slice === at);
    assert.equal(memory.replay.sceneId,'insight-fruit-' + id);
    assert.equal(memory.nodeId,id);
  }
  if (route==='travel') assert.ok(actions.solo && actions.presented);
  if (review && target) assert.ok(web.nodes[target].alive && !web.nodes[target].frozenSlice);
  assert.ok(!Object.values(web.nodes).some(n=>n.frozenSlice));
  return {fruits,pressure,attached,actions,wild,tier,tense,overload,readings,alive:fruits.filter(([id]) => web.nodes[id].alive).length};
}

// node tests/growth-balance.mjs --nursery [flow ...]
// Hold the archive, route and random choices fixed across each dial position.
async function compareNursery(ticks) {
  const {playSample} = await import('../prototype/js/v3-play-samples.js');
  const archived = E.finalizeRun(playSample('finale-still').initial, {intent:'none',nodeIds:['ember']}, 1);
  for (const tick of ticks) {
    assert.ok(Number.isInteger(tick) && tick >= 0 && tick <= 100);
    const rows = [];
    for (const sample of waterSamples) {
      const row = {水样:sample.id, 局数:0, 回池:0, 改主池:0, 干涸:0, 过载:0, 补液:0, 底压:0, 首果切面:0, 无果:0};
      const first = {}, horizon = {};
      for (const sand of substrates) for (const decorId of nurseryDecorIds()) {
        const config = compileNurseryConfig({ version:2, temperature:20, substrate:sand.id, sampleId:sample.id,
          decorId, firstGesture:'watch', flow:tick/100, lumen:(100-tick)/100 });
        const opening = E.startNextRun(archived, [], config);
        assert.ok(opening.run.nurseryMemory);
        for (const route of Object.keys(routes)) for (let seed=0; seed<10; seed++) {
          const {fruits, pressure, actions, readings} = play(route, seed, true, false, opening);
          row.局数++;
          row.回池 += readings.pool;
          row.改主池 += actions.fallback;
          row.干涸 += readings.dry;
          row.过载 += readings.overload;
          row.补液 += readings.supplement;
          row.底压 += pressure;
          if (!fruits.length) { row.无果++; continue; }
          const [id, slice] = fruits[0];
          row.首果切面 += slice;
          first[id] = (first[id] ?? 0) + 1;
          if (id === 'freedom') horizon[route] = (horizon[route] ?? 0) + 1;
        }
      }
      rows.push({...row, first, horizon});
    }
    console.log(JSON.stringify({tick, rows}));
  }
}

if (process.argv[2] === '--nursery') {
  const ticks = process.argv.slice(3).map(Number);
  await compareNursery(ticks.length ? ticks : [50,0,12,25,37,63,75,88,100]);
} else {
  compareGrowth();
}

function compareGrowth() {
  const summary = [];
  for (const route of Object.keys(routes)) {
    const samples = Array.from({length:10},(_,seed) => {
      play(route,seed,false,false);
      const normal = play(route,seed,true,false);
      const reviewed = play(route,seed,true,true);
      assert.deepEqual(reviewed.fruits,normal.fruits);
      return {...normal,protected:reviewed.alive,reviews:reviewed.actions.reviewed};
    });
    const first = samples.flatMap(s => s.fruits.length ? [s.fruits[0][1]] : []);
    const sum = measure => samples.reduce((n,s) => n + measure(s),0);
    summary.push({
      路线:route, 有果局数:first.length, 首果切面:first.length ? [Math.min(...first),Math.max(...first)].join('–') : '无',
      S16成熟:first.filter(s => s === 16).length, 成熟总数:sum(s => s.fruits.length),
      独行:sum(s=>s.actions.solo), 携入:sum(s=>s.actions.presented), 改主池:sum(s=>s.actions.fallback),
      主动连线:sum(s=>s.actions.links), 续护:sum(s=>s.reviews), 平均附着S33:sum(s=>s.attached)/samples.length,
      平均底压S32:sum(s => s.pressure)/samples.length,
      单果无野生:sum(s=>Number(s.fruits.length===1 && !s.wild)), 双果无野生:sum(s=>Number(s.fruits.length===2 && !s.wild)),
      紧绷及以上:sum(s=>s.tense), 过载:sum(s=>s.overload), S42低阶:sum(s=>Number(s.tier<=1)),
      自然存活:sum(s => s.alive), 单守存活:sum(s => s.protected), 单守有果局数:sum(s => Number(s.protected > 0)),
    });
  }
  console.table(summary);
}
