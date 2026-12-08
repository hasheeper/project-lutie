import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/game/engine-v3.ts';
import { connect } from '../src/game/concept-graph.ts';
import { inspect_stars, trace_links, recall_snapshots } from '../src/llm/gm-tools.ts';
import { compileRoomSceneContext, compileSeasonIncrement } from '../src/llm/context.ts';
import { spectrumProjection } from '../prototype/js/spectrum-projection.js';
import { createGame } from '../src/browser/store-v3.ts';
import { emptyConfig } from '../src/browser/preferences.ts';

test('read-only tools resolve ID and name, traverse cyclic graphs and return complete memory replay',()=>{
  const scene=E.playScene(E.commitAction(E.startNewRun(),{kind:'room',room:'pool'}));
  const {run}=E.settleSlice(E.applyChoice(scene,0));
  const saved=JSON.stringify(run);
  const stars=inspect_stars(run,['水','water','玻璃','gone']);
  assert.deepEqual(stars.map(n=>n.id),['water','glass']);
  assert.ok(stars[0].fullness.label);assert.ok(stars[0].edges.length);
  assert.ok(trace_links(run,['water'],99).stars.length>1);
  assert.equal(trace_links(run,['水'],0).stars.length,1);
  assert.deepEqual(recall_snapshots(run,run.snapshots[0].quote,[run.slice])[0].replay,run.snapshots[0].replay);
  assert.deepEqual(recall_snapshots(run,undefined,[99]),[]);
  assert.equal(JSON.stringify(run),saved);
});
test('room sensory context deduplicates carried/table items and keeps the whole map away from the writer',()=>{
  const {run}=E.commitAction(E.startNewRun(),{kind:'room',room:'office'});
  const item=(id,room)=>({id,name:id,room,kind:'touch'});
  const context=compileRoomSceneContext({...run,turn:{...run.turn,itemId:'贝壳',sceneBrief:{relatedStars:['水']}},
    items:[item('贝壳','office'),item('贝壳','office'),item('纸','office'),item('别处','support')]});
  assert.equal(context.身边的东西.length,2);
  assert.deepEqual([...context.想起的词].sort(),['水','玻璃'].sort());
  const inc=compileSeasonIncrement({...run,whispersThisSlice:[{input:'你好',reply:'嗯'}],lastDecay:{slice:run.slice-1}});
  assert.deepEqual(inc.新连线,[]);assert.equal(inc.低语.length,1);assert.equal(inc.退化,null);
});
test('switching mode updates membrane and inspector projections, retaining disconnected pending buds',()=>{
  const game=createGame(), original=game.select(s=>s);
  const web=[['water','light'],['light','glass'],['glass','water']].reduce((w,[a,b])=>connect(w,a,b),original.run.web);
  const bud={id:'bud-test',parentIds:['water','light'],status:'pending',concept:{name:'曦'},loopKey:'manual',place:'pool'};
  game.update(s=>({...s,run:{...s.run,brewingPool:[{id:'a',nodeIds:['water','light'],note:'回声'}],web:{...web,buds:[bud]}}}));
  const chart=spectrumProjection(game);
  assert.ok(chart.get().topology.loops.some(l=>!l.budId));
  const config=emptyConfig(); config.mode='online';
  config.providers=[{id:'p',name:'p',baseUrl:'https://example.test',apiKey:'mock',model:'mock',protocol:'openai'}];
  assert.ok(game.setConfig(config));
  assert.ok(chart.get().topology.loops.every(l=>l.budId));
  assert.equal(chart.get().themes.filter(t=>t.bud?.id==='bud-test').length,1);
  assert.ok(game.setConfig(emptyConfig()));assert.ok(chart.get().topology.loops.some(l=>!l.budId));
});
