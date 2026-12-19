// Run explicitly with node tests/growth-balance.mjs when tuning the growth curve.
import assert from 'node:assert/strict';
import * as E from '../src/game/engine-v3.ts';
import { liveStars } from '../src/game/concept-graph.ts';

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
    if (slice % 3 === 0) {
      const dest = ['shoal','street','institute'][(slice / 3) % 3];
      return {kind:'outing',dest,mode:'carry'};
    }
  }
  const rooms = routes[route];
  return {kind:'room',room:rooms[(slice + seed) % rooms.length]};
}

function play(route, seed, listen, review) {
  let game = E.startNewRun();
  let random = seed + 1;
  function pick(length) {
    random = (Math.imul(random,1664525) + 1013904223) >>> 0;
    return (random >>> 8) % length;
  }
  let pressure;
  for (let slice = 5; slice <= 42; slice++) {
    if ((route === 'travel' || route === 'linking') && slice % 2 && slice <= 32) {
      game = E.soloOuting(game,['shoal','institute','street'][(slice + seed) % 3]);
    }
    const pending = game.run.web.buds.filter(b => b.status === 'pending');
    const fruit = pending.filter(b => b.fruitId);
    assert.ok(fruit.length <= 1);
    const bud = fruit[0] ?? pending[0];
    const before = game;
    if (listen && bud) game = E.reserveBud(game,bud.id);
    if (game === before) game = E.commitAction(game,actionFor(game.run,route,seed));
    if (game === before) game = E.commitAction(game,windowAction);
    if (review && slice >= 33) {
      const forecast = E.previewNextDecay(game);
      const hit = Object.keys(game.run.web.fruitMaturedAt).find(id => forecast.hitNodeIds.includes(id));
      if (hit) game = E.lingerReview(game,hit);
    }
    game = E.playScene(game);
    const choices = game.run.turn.script.beats.at(-1).choices;
    const welcome = choices?.findIndex(c => c.id === 'welcome-both') ?? -1;
    const choice = welcome >= 0 ? welcome : pick(choices.length);
    game = E.enterWebStep(E.settleSlice(E.applyChoice(game,choice)));
    assert.equal(game.run.phase,'web_step');
    if (route === 'linking' && slice <= 32) {
      const ids = liveStars(game.run.web).map(n => n.id);
      for (let i = 0; i < 50 && game.run.inspiration; i++) {
        game = E.addLink(game,ids[pick(ids.length)],ids[pick(ids.length)]);
      }
    }
    if (slice === 32) pressure = game.run.vitals.basePress;
    game = E.advanceSlice(game);
  }
  const {web,snapshots} = game.run;
  const fruits = Object.entries(web.fruitMaturedAt);
  if (!listen) assert.equal(fruits.length,0);
  let last = 0;
  for (const [id,at] of fruits) {
    assert.ok(at >= 16 && at <= 32 && at - last >= 5);
    last = at;
    const memory = snapshots.find(s => s.slice === at);
    assert.equal(memory.replay.sceneId,'insight-fruit-' + id);
    assert.equal(memory.nodeId,id);
  }
  return {fruits,pressure,alive:fruits.filter(([id]) => web.nodes[id].alive).length};
}

const summary = [];
for (const route of Object.keys(routes)) {
  const samples = Array.from({length:10},(_,seed) => {
    play(route,seed,false,false);
    const normal = play(route,seed,true,false);
    const reviewed = play(route,seed,true,true);
    assert.deepEqual(reviewed.fruits,normal.fruits);
    return {...normal,protected:reviewed.alive};
  });
  const first = samples.flatMap(s => s.fruits.length ? [s.fruits[0][1]] : []);
  const sum = measure => samples.reduce((n,s) => n + measure(s),0);
  summary.push({
    路线:route, 有果局数:first.length, 首果切面:first.length ? [Math.min(...first),Math.max(...first)].join('–') : '无',
    S16成熟:first.filter(s => s === 16).length, 成熟总数:sum(s => s.fruits.length),
    平均底压S32:sum(s => s.pressure)/samples.length,
    自然存活:sum(s => s.alive), 温习存活:sum(s => s.protected), 温习有果局数:sum(s => Number(s.protected > 0)),
  });
}
console.table(summary);
