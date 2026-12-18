import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/game/engine-v3.ts';
import { connect } from '../src/game/concept-graph.ts';
import { inspect_stars, trace_links, recall_snapshots } from '../src/llm/gm-tools.ts';
import { compileRoomSceneContext, compileSeasonIncrement } from '../src/llm/context.ts';
import { whisperPrompt } from '../src/llm/prompts.ts';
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
  assert.doesNotMatch(JSON.stringify(stars),/soilGene|intrinsic|spectrum|semanticKey|contribution|shield/);
  assert.ok(stars[0].edges.every(e=>typeof e.to==='string' && (e.status==='live' || e.status==='pending')));
  assert.ok(trace_links(run,['water'],99).stars.length>1);
  assert.equal(trace_links(run,['水'],0).stars.length,1);
  assert.deepEqual(recall_snapshots(run,run.snapshots[0].quote,[run.slice])[0].replay,run.snapshots[0].replay);
  assert.deepEqual(recall_snapshots(run,undefined,[99]),[]);
  assert.equal(JSON.stringify(run),saved);
});
test('room sensory context deduplicates items and shows the full qualitative star directory',()=>{
  const {run}=E.commitAction(E.startNewRun(),{kind:'room',room:'office'});
  const item=(id,room)=>({id,name:id,room,kind:'touch'});
  const context=compileRoomSceneContext({...run,turn:{...run.turn,itemId:'贝壳',sceneBrief:{relatedStars:['水']}},
    items:[item('贝壳','office'),item('贝壳','office'),item('纸','office'),item('别处','support')]});
  assert.equal(context.身边的东西.length,2);
  assert.deepEqual(context.想起的词,['初生朦胧（水、光、触碰、痛、玻璃、名字）']);
  assert.doesNotMatch(JSON.stringify(context),/spectrum|reinforcement|soilGene|编号/);
  const inc=compileSeasonIncrement({...run,whispersThisSlice:[{input:'你好',reply:'嗯'}],lastDecay:{slice:run.slice-1}});
  assert.deepEqual(inc.新连线,[]);assert.equal(inc.低语.length,1);assert.equal(inc.退化,null);
  assert.deepEqual(inc.可升职候选,[]);assert.match(inc.升职节奏,/暂无沉淀达标/);

  // Seasoned edge satellites and non-hollow rich-host ordinary satellites qualify; fresh turn satellites and distillation do not.
  let rich = run.web;
  rich = connect(rich,'glass','light',{zh:'隔窗旧光'},{source:'link',points:{p:10,k:6,m:6}},run.slice-1);
  rich = connect(rich,'glass','touch',{zh:'本季新线'},{source:'link',points:{p:10,k:6,m:6}},run.slice);
  rich = connect(rich,'water','touch',{zh:'蒸馏旧桥'},{source:'distillation',points:{p:10,k:6,m:6}},run.slice-1);
  rich = {...rich, nodes:{...rich.nodes, light:{...rich.nodes.light, intrinsic:{p:20,k:20,m:0}}}};
  const satA = {id:'sat-a',name:'旧暖',semanticKey:'旧暖',attachment:{kind:'star',starId:'light'},source:'event',status:'attached',contribution:{p:10,k:2,m:0},shield:1};
  const satB = {id:'sat-b',name:'刚挂',semanticKey:'刚挂',attachment:{kind:'star',starId:'light'},source:'event',status:'attached',contribution:{p:10,k:2,m:0},shield:1};
  rich = {...rich, satellites:{...rich.satellites,'sat-a':satA,'sat-b':satB}};
  const seasonedRun = {...run, web:rich, turn:{...run.turn, settlement:{satellites:[{nodeId:'light',concept:{name:'刚挂',points:{p:10,k:2,m:0}}}]}}};
  const seasoned = compileSeasonIncrement(seasonedRun);
  assert.deepEqual(seasoned.可升职候选.map(c=>c.名称).sort(),['旧暖','隔窗旧光']);
  assert.match(seasoned.升职节奏,/至多 1 颗/);
  const cooled = compileSeasonIncrement({...seasonedRun, web:{...rich, nodes:{...rich.nodes, dyn:{...rich.nodes.light, id:'dyn', name:'余温', role:'dynamic', bornSlice:run.slice-1}}}});
  assert.match(cooled.升职节奏,/上季刚有伴星升职/);
  assert.ok(cooled.可升职候选.length <= 3);

  // Large satellite pools are capped (Top 10 normally, Top 3 during post-promotion cooldown) and omit noisy fields.
  const manySats = {...rich.satellites};
  for (let i = 0; i < 18; i++) {
    manySats[`sat-many-${i}`] = {id:`sat-many-${i}`,name:`光影${i}`,semanticKey:`光影${i}`,attachment:{kind:'star',starId:'light'},source:'event',status:'attached',contribution:{p:i,k:2,m:0},shield:1};
  }
  const crowded = compileSeasonIncrement({...seasonedRun, web:{...rich, satellites:manySats}});
  assert.equal(crowded.可升职候选.length, 10);
  assert.equal('类型' in crowded.可升职候选[0], false);
  const crowdedCooled = compileSeasonIncrement({...seasonedRun, web:{...rich, satellites:manySats, nodes:{...rich.nodes, dyn:{...rich.nodes.light, id:'dyn', name:'余温', role:'dynamic', bornSlice:run.slice-1}}}});
  assert.equal(crowdedCooled.可升职候选.length, 3);

  // Whisper prompt clarifies closed is eyes-closed and should not pair with peeking greetings.
  const wp = whisperPrompt(3, '');
  assert.match(wp, /闭眼弯月浅笑/);
  assert.match(wp, /探头打招呼（peek）或隔窗望着 Yuma 时保持睁眼/);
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
