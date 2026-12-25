import { forecastAction } from '../src/game/action-cost.ts';
import * as E from '../src/game/engine-v3.ts';
import { reinforce } from '../src/game/concept-graph.ts';
import { soloStock } from '../src/game/outings.ts';
import { playSample } from '../prototype/js/v3-play-samples.js';
import { withCarrier, paidCarry } from './carrier-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { extension as app } from '../dist-koma/lutie.koma-app/server/index.mjs';
import { compileWriterPreset } from '@koma/protocol';
import { parsePresentation } from '../src/koma-app/text-pipeline.ts';
import { DEFAULT_WRITER_PRESET, buildTwoStepCot } from '../src/llm/preset.ts';
import { compileDirectorContext, compileSeasonIncrement, compileRoomSceneContext, compileWhisperContext } from '../src/llm/context.ts';
import { guardSceneDelivery } from '../src/koma-app/scene-settlement.ts';
import { galgameStyle, roomPerspective } from '../src/llm/prompts.ts';

const testWritersRoom = {
  rejectedDraft: '平庸初稿：直接发呆看水，毫无反差，毙掉。',
  privateHook: '用杯底反光与手势切入本局具体互动。',
  twoSides: '露缇顺着反光试探；Yuma 留意她的反应并停顿片刻。',
};
const options = '<choices>[{"label":"碰一下杯沿","hint":"听声音"}]</choices>';
const texts = {
  brief:'<scene_brief>{"focus":"光","direction":"看杯底的光","relatedStars":["光"],"tone":"轻声"}</scene_brief>',
  opening:'<beat speaker="inner">我把杯子放下。</beat><beat speaker="lutie">光到了。</beat>'+options,
  continue:'<beat speaker="lutie">这里也亮了。</beat>'+options,
  close:'<beat speaker="lutie">下次见。</beat><snapshot>下次见。</snapshot><journal>她放下杯子。</journal>',
  'scene-settlement':'<scene_settle>{"focusStar":"光"}</scene_settle>',
};
function fixture(initial=app.initial()) {
  let state=initial;
  const calls=[];
  // This fixture exercises deterministic game convergence. The host's actual tool loop is covered in Vitest.
  async function issue(action,payload={},id=action,{raw,gmSuggestClose,mode:requestedMode,proposal}={}) {
    const event={action,payload,clientRequestId:id};
    const policy=app.agent.dispatch(state,event);
    let prepared;
    if (policy.lane==='direct_writer' || policy.stopAfter==='run_writer') {
      const mode=action==='openScene'?'opening':policy.writer?.mode ?? requestedMode ?? 'continue';
      const request=policy.writer ?? {presetId:mode,mode,decision:mode,brief:mode==='opening'
        ? {writersRoom:testWritersRoom,focus:'光',relatedStars:['光'],direction:'看杯底的光',tone:'轻声',gmSuggestClose}
        : gmSuggestClose ? {gmSuggestClose} : null};
      const preset=app.agent.projectWriter(state,event,request);
      calls.push({lane:policy.lane,presetId:mode,messages:compileWriterPreset(preset).messages});
      prepared=preset.decode(raw ?? texts[mode]).mutation.prepared;
    } else if(policy.lane==='agent') {
      const input=action==='commit_scene_settlement' ? {focusStar:'光',title:'窗边',
        episodes:[{id:'ep-1',title:'窗边',startTurn:1,endTurn:state.game.run.turn.decisions.length+1,
          summary:'她放下杯子。',deltas:[]}]} : {};
      prepared=app.agent.tools[policy.stopAfter].execute(state,proposal ?? input,event).mutation.prepared;
    }
    state=app.state.parse(JSON.parse(JSON.stringify(app.apply(state,action,payload,'floor-'+id,prepared,id).state)));
    return state.game.run;
  }
  return {issue,calls,get run(){return state.game.run},get state(){return state}};
}
test('Hosted reunion joins either receipt order once, including the recognition, relief and hydration evidence',async()=>{
  const results=[];
  for (const order of [['completeScene','commit_scene_settlement'],['commit_scene_settlement','completeScene']]) {
    const f=fixture();
    const trip={kind:'outing',dest:'street',mode:'solo'};
    const projected=app.projectView(f.state).chamber;
    for (const air of ['still','mist','tide']) {
      assert.deepEqual(forecastAction({run:{...projected,air}},trip),
        forecastAction({run:{...f.run,air}},trip,'narrative'));
    }
    await f.issue('departOuting',{dest:'street',mode:'solo'});
    const itemId=f.run.items[0].id;
    await f.issue('enterScene',{room:'dining',itemId});
    assert.equal(f.run.turn.eventId,'fixed-first-solo-return');
    await f.issue('openScene',{},'enter',{raw:'<beat speaker="yuma">我回来了。这是焦糖布丁。</beat>'+options});
    await f.issue('respondScene',{pick:{kind:'close'}},'bye',{raw:
      '<beat speaker="lutie">放心了。焦糖布丁，甜的。</beat><snapshot>焦糖布丁，甜的。</snapshot><journal>她尝了布丁。</journal>'});
    const proposal={title:'等门',pressureDelta:-6,hydDelta:8,resolveLoadIds:['first_solo'],
      episodes:[{id:'ep-1',title:'重逢',summary:'她安心了，认出了布丁。',startTurn:1,endTurn:2,recognizedItemId:itemId,deltas:[]}]};
    const before=f.run.vitals;
    await f.issue(order[0],{decisionId:'bye'},order[0],{proposal});
    assert.deepEqual(f.run.vitals,before);
    assert.equal(f.run.firstSolo,'pending');
    await f.issue(order[1],{decisionId:'bye'},order[1],{proposal});
    assert.equal(f.run.firstSolo,'completed');
    assert.deepEqual(f.run.unresolvedLoads,[]);
    assert.equal(f.run.recognitions.length,1);
    assert.equal(f.run.history.length,1);
    assert.deepEqual([f.run.vitals.basePress,f.run.vitals.press,f.run.vitals.hyd],[9,22,85]);
    results.push(f.run.vitals);
    await assert.rejects(f.issue(order[1],{decisionId:'bye'},order[1],{proposal}));
  }
  assert.deepEqual(results[0],results[1]);
});

test('Hosted keepsakes join in either order and survive checkpoint restores independently of the solo item',async()=>{
  const scenes = [
    ['暖流螺','阿卡把暖流螺送给了露缇，螺口泛着微光。','海螺'],
    ['糖纸折船','我把我们一起折好的糖纸小船放上桌，留着下回再玩。','纸船'],
    ['蓝色船票','我把沾着盐粒的蓝色船票夹进手记，留作纪念。','船票'],
  ];
  for (const [name,line,iconHint] of scenes) {
    const f=fixture();
    await f.issue('departOuting',{dest:'street',mode:'solo'});
    const itemId=f.run.items[0].id;
    await f.issue('enterScene',{room:'dining',itemId});
    await f.issue('openScene',{},'enter',{raw:'<beat speaker="yuma">我带回了焦糖布丁。</beat>'+options});
    await f.issue('respondScene',{pick:{kind:'close'}},'bye',{raw:
      '<beat speaker="lutie">布丁，甜的。</beat><beat speaker="inner">'+line+'</beat><snapshot>布丁，甜的。</snapshot><journal>她尝了布丁。</journal>'});
    const newItem={name,kind:'touch',room:'living',sensory:'细细的光落在边缘，摸起来有一点凉。',originLabel:'重逢时的纪念',
      linkedStar:'布丁',iconHint,evidenceTurn:2};
    const proposal={title:'等门',focusStar:'光',newItem,episodes:[
      {id:'ep-1',title:'等门',summary:'我回来了。',startTurn:1,endTurn:1,deltas:[]},
      {id:'ep-2',title:'留念',summary:line,startTurn:2,endTurn:2,recognizedItemId:itemId,deltas:[]},
    ]};
    const payload={decisionId:'bye'};
    const event={action:'commit_scene_settlement',payload};
    assert.doesNotMatch(app.agent.skill,/newItem/);
    assert.match(app.agent.dispatch(f.state,event).task,/newItem/);
    assert.deepEqual(app.agent.projectContext(f.state,event).场内留念,{剩余名额:6,冷却剩余切面:0,可留念:true});
    for (const order of [['commit_scene_settlement','completeScene'],['completeScene','commit_scene_settlement']]) {
      const branch=fixture(f.state);
      await branch.issue(order[0],payload,order[0],{proposal});
      assert.equal(branch.run.items.length,1);
      const loaded=fixture(app.state.parse(structuredClone(branch.state)));
      await loaded.issue(order[1],payload,order[1],{proposal});
      const kept=loaded.run.items[1];
      assert.equal(kept.name,name);
      assert.equal(kept.linkedNodeId,'pudding');
      assert.equal(kept.memoryId,loaded.run.snapshots[0].id);
      assert.equal(kept.evidenceTurn,2);
      assert.equal(loaded.run.recognitions.length,1);
      assert.equal(loaded.run.items.length,2);
      assert.ok(loaded.run.history[0].changes.some(c=>c.includes(name)));
      await assert.rejects(loaded.issue(order[1],payload,order[1],{proposal}));
      assert.equal(loaded.run.items.length,2);
    }
    assert.equal(f.run.items.length,1);
    const noProof=fixture(f.state);
    await noProof.issue('completeScene',payload);
    await assert.rejects(noProof.issue('commit_scene_settlement',payload,'broken',{proposal:{...proposal,newItem:[]}}));
    await noProof.issue('commit_scene_settlement',payload,'retry',{proposal:{...proposal,newItem:{...newItem,evidenceTurn:3}}});
    assert.equal(noProof.run.items.length,1);
    assert.equal(noProof.run.recognitions.length,1);
    const local=fixture(f.state);
    await local.issue('completeScene',payload);
    await local.issue('finishSceneNotesLocally',payload);
    assert.equal(local.run.items.length,1);
  }
});

test('a wetdeck tide uses the reviewed forecast exactly once in either closing receipt order',async()=>{
  const game=playSample('decay-buds').initial;
  const location={kind:'room',room:'wetdeck'};
  const outcomes=[];
  for(const order of [['completeScene','commit_scene_settlement'],['commit_scene_settlement','completeScene']]) {
    const f=fixture(app.state.parse({game,prologueSeen:true}));
    await f.issue('enterScene',{room:'wetdeck'});
    await f.issue('openScene');
    assert.deepEqual(app.projectView(f.state).hud.scene.location,location);
    await f.issue('lingerReview',{nodeId:'reflection'},'review',{raw:'<review_word>余温</review_word>'});
    const forecast=E.previewNextDecay(f.state.game);
    await f.issue('respondScene',{pick:{kind:'close'}},'bye',{raw:texts.close});
    await f.issue(order[0],{decisionId:'bye'});
    assert.equal(f.run.lastDecay,null);
    await f.issue(order[1],{decisionId:'bye'});
    const {chamber,hud}=app.projectView(f.state);
    assert.deepEqual(chamber.lastDecay,forecast);
    assert.deepEqual(hud.lastDecay,forecast);
    assert.deepEqual(f.run.snapshots.at(-1).location,location);
    assert.ok(f.run.web.nodes.reflection.alive);
    outcomes.push({web:f.run.web,vitals:f.run.vitals});
    await assert.rejects(f.issue(order[1],{decisionId:'bye'}));
  }
  assert.deepEqual(outcomes[0],outcomes[1]);
});

test('hosted fruit keeps its scene identity and ripens on the second closing receipt in either order',async()=>{
  let game=E.startNewRun();
  while(game.run.slice<=15) {
    if(game.run.slice===15) {
      for(const id of ['glass','pain','name']) game.run.web=reinforce(game.run.web,id,70);
    }
    const opened=E.playScene(E.commitAction(game,{kind:'room',room:'pool'}));
    game=E.advanceSlice(E.enterWebStep(E.settleSlice(E.applyChoice(opened,0),[])),{});
  }
  const bud=game.run.web.buds.find(b=>b.fruitId);
  for(const order of [['completeScene','commit_scene_settlement'],['commit_scene_settlement','completeScene']]){
    const f=fixture(app.state.parse({game,prologueSeen:true}));
    await f.issue('enterScene',{budId:bud.id});
    assert.equal(f.state.zone.title,'心智果实 · '+bud.concept.name);
    assert.deepEqual(app.projectView(f.state).chamber.turn.specialLocation, f.run.turn.specialLocation);
    await f.issue('openScene');
    assert.equal(f.run.turn.script.id,bud.eventId);
    assert.ok(f.calls.at(-1).messages.some(m=>m.content.includes(bud.theme)));
    await f.issue('respondScene',{pick:{kind:'close'}},'bye',{raw:texts.close});
    const word={name:'杯子',p:1,k:0,m:0,evidenceTurn:1};
    const proposal={title:'窗边',insightCompanions:[word,{name:'下次见',p:12,k:0,m:0,evidenceTurn:2}],
      episodes:[{id:'ep-1',title:'放下杯子',startTurn:1,endTurn:2,summary:'杯底的光。',
        satellites:[{host:'light',name:'杯底',p:12,k:0,m:0}],deltas:[]}]};
    const wrong=guardSceneDelivery(f.run,{...proposal,insightCompanions:[{...word,evidenceTurn:2}]});
    assert.equal(wrong.settlement.insightCompanions,undefined);
    assert.match(wrong.auditLog.join(' '),/未出现在该轮/);
    await f.issue(order[0],{decisionId:'bye'},order[0],{proposal});
    assert.equal(f.run.web.nodes[bud.fruitId],undefined);
    assert.equal(f.run.web.fruitMaturedAt[bud.fruitId],undefined);
    await f.issue(order[1],{decisionId:'bye'},order[1],{proposal});
    const attached=Object.values(f.run.web.satellites).filter(s=>s.attachment.starId===bud.fruitId);
    assert.deepEqual(attached.map(s=>[s.name,s.originSlice,s.evidenceTurn,s.contribution.p]),[['杯子',16,1,10]]);
    assert.equal(f.run.turn.growthQuota.added,2);
    assert.equal(f.run.snapshots.filter(m=>m.slice===16).length,1);
    assert.equal(f.run.web.fruitMaturedAt[bud.fruitId],16);
    assert.equal(f.run.snapshots.at(-1).nodeId,bud.fruitId);
    assert.equal(f.run.snapshots.at(-1).replay.sceneId,bud.eventId);
    await assert.rejects(f.issue(order[1],{decisionId:'bye'}));
  }
});

test('a hosted bud keeps its witnessed words through a save, then merges only new insight evidence',async()=>{
  const f=fixture();
  await f.issue('enterScene',{room:'pool'});
  await f.issue('openScene');
  await f.issue('respondScene',{pick:{kind:'close'}},'first');
  await f.issue('completeScene',{decisionId:'first'});
  await f.issue('commit_scene_settlement',{decisionId:'first'});
  await f.issue('openSceneWeb');
  const cup={name:'杯子',p:12,k:0,m:0};
  const bud={parents:['水','光'],name:'斜光',theme:'杯底的倒影',p:9,k:11,m:10,
    companions:[cup,{...cup,name:'没演过的铃铛'}]};
  await f.issue('finishSceneSeason',{},'next',{proposal:{bud}});
  const planted=f.run.web.buds.find(b=>b.concept.name===bud.name);
  assert.deepEqual(planted.companions.map(c=>[c.name,c.originSlice]),[['杯子',5]]);
  await f.issue('enterScene',{budId:planted.id});
  await f.issue('openScene');
  await f.issue('respondScene',{pick:{kind:'close'}},'second');
  await f.issue('commit_scene_settlement',{decisionId:'second'},'second-seal',{proposal:{
    title:'斜光',insightCompanions:[{...cup,evidenceTurn:1},{...cup,name:'下次见',evidenceTurn:2}],
    episodes:[{id:'ep-2',title:'杯子',summary:'她放下了杯子。',startTurn:1,endTurn:2,deltas:[]}] }});
  await f.issue('completeScene',{decisionId:'second'});
  const born=Object.values(f.run.web.nodes).filter(n=>n.name===bud.name);
  assert.equal(born.length,1);
  const words=Object.values(f.run.web.satellites).filter(s=>s.attachment.starId===born[0].id);
  assert.deepEqual(words.map(s=>[s.name,s.originSlice,s.evidenceTurn]),[['杯子',5,1],['下次见',6,2]]);
  assert.equal(f.run.snapshots.length,2);
});

test('a local closing enacts reassurance without auto-recognizing the carried cup',async()=>{
  const f=fixture();
  await f.issue('departOuting',{dest:'street',mode:'solo'});
  await f.issue('enterScene',{room:'dining',itemId:f.run.items[0].id});
  await f.issue('openScene');
  const closed=app.apply(f.state,'respondSceneLocally',{pick:{kind:'close'}},'floor-local',undefined,'close').state;
  const decisionId=closed.game.run.turn.closingDecisionId;
  const result=app.apply(closed,'finishSceneNotesLocally',{decisionId},'floor-end').state;
  const {run}=app.state.parse(JSON.parse(JSON.stringify(result))).game;
  assert.equal(run.firstSolo,'completed');
  assert.equal(run.unresolvedLoads.length,0);
  assert.match(run.snapshots.at(-1).quote,/回来了/);
  assert.equal(run.recognitions,undefined);
});

test('Hosted carry outings lock one paid script and one local decision through checkpoint restores',()=>{
  const start={...app.initial(),game:withCarrier()};
  const apply=(state,action,payload={})=> {
    assert.equal(app.agent.dispatch(state,{action,payload}).lane,'reducer');
    const result=app.apply(state,action,payload);
    return app.state.parse(JSON.parse(JSON.stringify(result.state)));
  };
  for (const dest of ['street','shoal','institute']) {
    const trip={dest,mode:'carry'};
    assert.throws(()=>apply(start,'departOuting',trip));
    const old = E.playScene(paidCarry(start.game,dest,'narrative'));
    const paid=app.state.parse(JSON.parse(JSON.stringify({...start,game:old})));
    const {turn}=app.projectView(paid).chamber;
    assert.deepEqual(turn.outing,trip);
    assert.equal(paid.game.run.turn.rules,'narrative');
    assert.equal(turn.script.id,'outing-'+dest+'-carry');
    assert.throws(()=>apply(paid,'departOuting',trip));
    assert.throws(()=>apply(paid,'completeOuting'));
    assert.throws(()=>app.agent.dispatch(paid,{action:'respondScene',payload:{pick:0}}));
    for (const pick of [-1,2,0.5,{kind:'close'},{kind:'custom',text:'自由输入'}]) {
      assert.throws(()=>apply(paid,'chooseOuting',{pick}));
    }
    for (const pick of [0,1]) {
      const selected=apply(paid,'chooseOuting',{pick});
      assert.throws(()=>apply(selected,'chooseOuting',{pick}));
      const settled=apply(selected,'completeOuting');
      const {items,history,snapshots}=settled.game.run;
      assert.deepEqual(items,[...start.game.run.items,turn.script.outingItem]);
      assert.equal(history.at(-1).itemId,items.at(-1).id);
      assert.equal(snapshots.at(-1).replay.choice.index,pick);
      assert.equal(snapshots.at(-1).quote,turn.script.beats.at(-1).choices[pick].snapshotQuote);
      assert.equal(snapshots.at(-1).location.kind,'outing');
      assert.throws(()=>apply(settled,'completeOuting'));
      const web=apply(settled,'openSceneWeb');
      const next=apply(web,'finishSceneSeasonLocally');
      assert.equal(next.game.run.slice,start.game.run.slice+1);
      assert.deepEqual(next.game.run.items,items);
      assert.throws(()=>apply(next,'departOuting',trip));
    }
  }
});
test('Hosted players can release a pending line without refund or duplicate removal',async()=>{
  const f=fixture();
  await f.issue('selectAir',{air:'tide'});
  await f.issue('addLink',{from:'light',to:'glass'});
  const edge=Object.values(f.run.web.edges).find(e=>e.status==='pending');
  assert.ok(edge);
  assert.ok(app.stateOnlyActions.includes('withdrawLink'));
  await f.issue('withdrawLink',{edgeId:edge.id});
  assert.equal(f.run.inspiration,0);
  assert.equal(f.run.web.edges[edge.id],undefined);
  await assert.rejects(f.issue('withdrawLink',{edgeId:edge.id},'again'));
});

test('Hosted solo outings run as same-slice errands with annual cap and immediate carry into rooms',async()=>{
  const start=app.initial();
  const apply=(state,action,payload={})=> {
    assert.equal(app.agent.dispatch(state,{action,payload}).lane,'reducer');
    const result=app.apply(state,action,payload);
    return { state: app.state.parse(JSON.parse(JSON.stringify(result.state))), result: result.result };
  };
  for (const [dest,stock] of Object.entries(soloStock)) {
    const {state:brought,result}=apply(start,'departOuting',{dest,mode:'solo'});
    const run=brought.game.run;
    assert.equal(run.phase,start.game.run.phase);
    assert.equal(run.slice,start.game.run.slice);
    assert.equal(run.turn,null);
    assert.equal(run.vitals.hyd,start.game.run.vitals.hyd);
    assert.equal(run.vitals.press,41);
    assert.equal(app.projectView(start).chamber.outingBases[dest].solo, 26);
    assert.equal(run.items.length,1);
    const {templateId,room}=run.items[0];
    if (dest==='street') assert.equal(templateId,'caramel-cup');
    assert.equal(stock.find(t=>t.templateId===templateId)?.room,room);
    assert.equal(result.item.id,run.items[0].id);
    assert.equal(run.web.nodes.pulse?.alive,true);
    assert.ok(Object.values(run.web.satellites).some(s=>s.status==='attached' && s.name==='等门外的脚步'));
    assert.equal(Object.values(run.web.satellites).some(s=>s.catalyst),false);
    // Same slice cannot run a second solo errand.
    assert.throws(()=>apply(brought,'departOuting',{dest:'shoal',mode:'solo'}));
    // Immediately carrying the brought item into its room in the same slice succeeds.
    const {state:entered}=apply(brought,'enterScene',{room,itemId:run.items[0].id});
    assert.equal(entered.game.run.phase,'prelude');
    assert.equal(entered.game.run.turn.presentedItemId,run.items[0].id);
  }
  // Annual cap: at most 2 solo outings per cycle, reset in next cycle.
  const f=fixture();
  const advanceOne=async()=>{
    await f.issue('enterScene',{room:'pool'});
    await f.issue('openScene');
    await f.issue('respondScene',{pick:{kind:'close'}},'close-'+f.run.slice);
    await f.issue('commit_scene_settlement',{decisionId:'close-'+f.run.slice},'settle-'+f.run.slice);
    await f.issue('completeScene',{decisionId:'close-'+f.run.slice},'done-'+f.run.slice);
    await f.issue('openSceneWeb',{},'web-'+f.run.slice);
    await f.issue('finishSceneSeasonLocally',{},'next-'+f.run.slice);
  };
  await f.issue('departOuting',{dest:'street',mode:'solo'},'solo-1');
  assert.equal(f.run.items.length,1);
  // Carrying the same-slice brought item gives Writer a dual-POV note (Yuma knows display name; Lutie sees sensory only)
  // while keeping internal template IDs masked and GM aware of the full errand.
  await f.issue('enterScene',{room:'dining',itemId:f.run.items[0].id},'enter-1');
  const gmBeforeOpen=compileDirectorContext({version:3,run:f.run,profile:{cabinet:[],researchFacts:[],canonArchive:{},wildArchive:[]}});
  assert.equal(gmBeforeOpen.本季.本季独行?.带回,'法叶街的焦糖布丁');
  await f.issue('openScene',{},'open-1');
  const openMsgs = JSON.stringify(f.calls.at(-1).messages);
  assert.doesNotMatch(openMsgs,/caramel-cup/);
  assert.match(openMsgs,/亲手带进房递到露缇面前的是「法叶街的焦糖布丁」[\s\S]*露缇此刻尚未认识/);
  await f.issue('respondScene',{pick:{kind:'close'}},'close-1');
  await f.issue('commit_scene_settlement',{decisionId:'close-1'},'settle-1');
  await f.issue('completeScene',{decisionId:'close-1'},'done-1');
  assert.equal(compileSeasonIncrement(f.run).外出?.带回,'法叶街的焦糖布丁');
  await f.issue('openSceneWeb',{},'web-1');
  await f.issue('finishSceneSeasonLocally',{},'next-1');
  // Slice 6 (still cycle 2): 2nd solo errand allowed.
  await f.issue('departOuting',{dest:'shoal',mode:'solo'},'solo-2');
  assert.equal(f.run.items.length,2);
  await advanceOne();
  // Slice 7 (still cycle 2): 3rd solo errand rejected by yearly cap.
  assert.equal(f.run.cycle,2);
  await assert.rejects(f.issue('departOuting',{dest:'institute',mode:'solo'},'solo-3'));
  while (f.run.cycle === 2) await advanceOne();
  // Cycle 3: yearly quota resets.
  assert.equal(f.run.cycle,3);
  await f.issue('departOuting',{dest:'institute',mode:'solo'},'solo-4');
  assert.equal(f.run.items.length,3);
});
test('Hosted departure enforces route, carrier, strain and sealed hatch rules before charging',()=>{
  const start=app.initial();
  const depart=(mode,dest='shoal')=>app.apply(start,'departOuting',{mode,dest});
  assert.throws(()=>depart('solo','__proto__'));
  assert.throws(()=>depart('double'));
  const {vitals}=start.game.run;
  vitals.hyd=59;
  assert.throws(()=>depart('carry'));
  assert.ok(depart('solo'));
  vitals.press=75;
  assert.throws(()=>depart('solo'));
  vitals.press=vitals.basePress;
  vitals.hyd=60;
  assert.throws(()=>depart('carry'));
  const unlocked = withCarrier();
  unlocked.run.vitals.hyd = 5;
  assert.throws(()=>app.apply({...start,game:unlocked},'departOuting',{mode:'carry',dest:'shoal'}));
  assert.equal(unlocked.run.vitals.hyd,5);
  assert.equal(vitals.hyd,60);
  assert.equal(start.game.run.items.length,0);
});
test('Hosted depth placements preserve source order, current user and literal input',()=>{
  const node=(placement,role,text)=>({id:text,title:text,kind:'text',placement,role,text});
  const preset={schemaVersion:1,presetId:'test',codecRef:'plain',sequence:[
    {kind:'marker',id:'chat',title:'历史',role:'user',marker:'chat_history',placement:{kind:'sequence'}},
    node({kind:'in_chat',depth:3,order:0},'user','背景'),node({kind:'in_chat',depth:0,order:0},'system','回合方向'),
    node({kind:'user_suffix'},'user','第一段'),node({kind:'user_suffix'},'user','第二段')]};
  const {messages}=compileWriterPreset({preset,slots:{},format:'作品',history:[{role:'assistant',content:'露缇的上句'}],input:'{{literal}}'});
  assert.deepEqual(messages.map(m=>[m.role,m.content]),[
    ['system','作品'],['user','背景'],['assistant','露缇的上句'],['system','回合方向'],['user','{{literal}}\n\n第一段\n\n第二段']]);
  assert.throws(()=>parsePresentation(texts.continue+'<snapshot>越权落幕</snapshot>','continue'));
  assert.throws(()=>parsePresentation(texts.continue,'close'));
  assert.throws(()=>parsePresentation('<planning>未闭合'+texts.opening,'opening'));
  assert.deepEqual(parsePresentation(texts.opening,'opening').beats.at(-1).choices.map(c=>c.label),['碰一下杯沿']);
});
test('Hosted Codec filters coded and unmarked exits before applying the three-choice cap',()=>{
  const raw='<beat speaker="lutie">水动了。</beat><choices>'+JSON.stringify([
    {label:'准备道别',intent:'close'},
    {label:'碰杯沿',hint:'听声音'},
    {label:'收拾好碟子去水池边',hint:'结束桌旁的尝试'},
    {label:'看看倒影',hint:'跟着水光'},
    {label:'递出银勺',hint:'看看手感'},
    {label:'举起瓷碟',hint:'闻茶香'},
  ])+'</choices><suggest_close>true</suggest_close>';
  const turn=parsePresentation(raw,'continue');
  assert.equal(turn.suggestClose,true);
  assert.deepEqual(turn.beats.at(-1).choices.map(c=>c.label),['碰杯沿','看看倒影','递出银勺']);
});
test('Only the current turn can suggest a pause, with independent GM concurrence on its lane',async()=>{
  const f=fixture();
  const raw=texts.continue+'<suggest_close>true</suggest_close>';
  const custom={pick:{kind:'custom',text:'听见杯沿的声音了吗？'}};
  await f.issue('enterScene',{room:'dining'});
  await f.issue('openScene');
  await f.issue('respondScene',custom,'writer-only',{raw});
  assert.equal(f.run.turn.script.suggestClose,false);
  await f.issue('respondScene',{pick:0},'option',{raw});
  assert.equal(f.run.turn.script.suggestClose,true);
  await f.issue('respondScene',custom,'gm-only',{gmSuggestClose:true});
  assert.equal(f.run.turn.script.suggestClose,false);
  await f.issue('respondScene',custom,'both',{raw,gmSuggestClose:true});
  assert.equal(f.run.turn.script.suggestClose,true);
  assert.equal(f.run.turn.closingDecisionId,undefined);
  assert.equal(f.run.turn.choice,null);
  assert.ok(f.calls.every(call=>call.messages.every(m=>!m.content.includes('gmSuggestClose'))));
  const lastMessages = f.calls.at(-1).messages;
  const firstNonSystem = lastMessages.findIndex(m=>m.role!=='system');
  assert.ok(firstNonSystem > 0 && lastMessages.slice(firstNonSystem).every(m=>m.role!=='system'));
  const system = lastMessages.slice(0, firstNonSystem).map(m=>m.content);
  for (const layer of DEFAULT_WRITER_PRESET.filter(p=>p.enabled && p.id!=='eventCadence' && p.id!=='twoStepCot')) {
    assert.ok(system.includes(layer.content), layer.id);
  }
  assert.ok(!system.includes(buildTwoStepCot('ongoing')));
  assert.ok(lastMessages.at(-1).role === 'user' && lastMessages.at(-1).content.includes(buildTwoStepCot('ongoing')));
  assert.ok(!system.includes(galgameStyle));
  assert.ok(system.includes(roomPerspective));
  assert.match(system.join('\n'), /tendency 仅按力度归类 gentle\/guide\/bold，不必凑齐三种/);
  assert.doesNotMatch(system.join('\n'), /6～9|300～500|4～6 轮|当前为第 5 轮|<scene_example>/);
});
test('自由输入交给 GM 理解，只有合书动作能确认离场',async()=>{
  const f=fixture();
  await f.issue('enterScene',{room:'dining'});
  await f.issue('openScene');
  for (const text of ['结束这一幕','收拾东西送她回池边','收拾东西，但不要送她回池边。']) {
    const payload={pick:{kind:'custom',text}};
    await assert.rejects(f.issue('respondScene',payload,'wrong-mode',{mode:'close'}));
    assert.throws(()=>app.apply(f.state,'respondSceneLocally',payload,'local',undefined,'forced'));
    const run=await f.issue('respondScene',payload,text);
    const call=f.calls.at(-1);
    assert.equal(call.lane,'agent');
    assert.equal(call.presetId,'continue');
    assert.ok(call.messages.findLast(m=>m.role==='user').content.includes(text));
    assert.equal(run.turn.closingDecisionId,undefined);
    assert.equal(run.turn.decisions.at(-1).label,text);
  }
  await f.issue('respondScene',{pick:{kind:'close'}},'confirmed');
  assert.equal(f.run.turn.closingDecisionId,'confirmed');
});
for(const notesFirst of [false,true]) test('餐厨同一决定跨反序列化汇合一次，先收到'+(notesFirst?'结算':'末页'),async()=>{
  const f=fixture();
  const entry=await f.issue('enterScene',{room:'dining'});
  const opening=await f.issue('openScene');
  assert.equal(opening.turn.beat,1);assert.deepEqual(opening.vitals,entry.vitals);
  await f.issue('respondScene',{pick:{kind:'custom',text:'“回去”是什么意思？'}},'continue-1');
  assert.equal(f.run.turn.choice,null);
  if (notesFirst) {
    await f.issue('respondScene',{pick:{kind:'custom',text:'先别回池边，晚安是什么意思？'}},'free-bye');
    assert.equal(f.run.turn.closingDecisionId,undefined);
    assert.equal(f.calls.at(-1).presetId,'continue');
  }
  const original=f.run.turn.script.beats.length;
  const before=f.calls.length;
  await f.issue('respondScene',{pick:{kind:'close'}},'bye');
  assert.equal(f.run.turn.script.exitChoice.label,'合上手记');
  assert.ok(f.run.turn.script.beats.at(-1).choices.every(c=>c.label!=='合上手记'));
  assert.equal(f.run.turn.beat,original);
  const calls=f.calls.slice(before);
  assert.deepEqual(calls.map(c=>[c.lane,c.presetId]),[['direct_writer','close']]);
  const messages=calls.at(-1).messages;
  assert.ok(messages.some(m=>m.role==='user' && m.content==='“回去”是什么意思？'));
  assert.ok(messages.some(m=>m.role==='assistant' && m.content.includes('这里也亮了')));
  assert.match(messages.findLast(m=>m.role==='user').content,/本轮指定 close/);
  const firstNonSystem = messages.findIndex(m=>m.role!=='system');
  assert.ok(firstNonSystem > 0 && messages.slice(firstNonSystem).every(m=>m.role!=='system'));
  const closeSys = messages.slice(0, firstNonSystem).map(m=>m.content).join('\n');
  assert.ok(!closeSys.includes(buildTwoStepCot('close')));
  assert.ok(messages.at(-1).role === 'user' && messages.at(-1).content.includes(buildTwoStepCot('close')));
  assert.ok(!closeSys.includes(galgameStyle));
  assert.ok(closeSys.includes(roomPerspective));
  assert.doesNotMatch(closeSys, /<scene_example>/);
  assert.doesNotMatch(closeSys, /<suggest_close>/);
  const payload={decisionId:'bye'};
  const [first,second]=notesFirst?['commit_scene_settlement','completeScene']:['completeScene','commit_scene_settlement'];
  await assert.rejects(f.issue('completeScene',{decisionId:'另一轮'}));
  await f.issue(first,payload);assert.equal(f.run.phase,'theatre');assert.equal(f.run.snapshots.length,0);
  await f.issue(second,payload);assert.equal(f.run.phase,'settle');assert.equal(f.run.snapshots.length,1);
  assert.equal(f.run.snapshots[0].quote,'下次见。');
  await assert.rejects(f.issue(second,payload));
});

test('自动轻语记为事件，贴窗记为手势，玩家输入同文案仍按玩家来源计分', async () => {
  const f = fixture();
  const raw='<lutie>窗边亮了。</lutie><cue expr="curious"/>';
  for (const reason of ['season','outing_return','after_scene']) {
    assert.equal(app.describePlayer(f.state,{action:'greetWhisper',payload:{reason}}),undefined);
  }
  const gesture=app.describePlayer(f.state,{action:'greetWhisper',payload:{reason:'hover_glass'}});
  assert.equal(gesture.playerOrigin.method,'gesture');
  await f.issue('greetWhisper',{reason:'season'},'season',{raw});
  const [{input,reply,source}]=f.run.whispersThisSlice;
  assert.equal(source,'season');
  const old=structuredClone(f.state);
  old.game.run.whispersThisSlice=[{input,reply},{input:'你好',reply}];
  assert.deepEqual(app.state.parse(old).game.run.whispersThisSlice.map(w=>w.source),['season','player']);
  for (const id of ['one','two','three']) await f.issue('whisper',{input},id,{raw});
  assert.equal(f.run.companionship,40+14+14+6);
  assert.deepEqual(f.run.whispersThisSlice.map(w=>w.source),['season','player','player','player']);
});

test('greetWhisper uses the whisper lane at most once per slot, keeps old saves valid, and choices expose think', async () => {
  const f = fixture();
  // Legacy saves without proactiveGreetSlice remain valid
  const legacy = JSON.parse(JSON.stringify(app.initial()));
  delete legacy.game.run.proactiveGreetSlice;
  assert.ok(app.state.parse(legacy));

  const rawWhisper = '<lutie>……你的手，一直在外面。</lutie><cue>{"expr":"happy","body":"open","glow":"pulse","water":"ripple","glass":"true"}</cue>';
  const greeted = await f.issue('greetWhisper', { reason: 'hover_glass' }, 'greet-1', { raw: rawWhisper });
  assert.equal(f.calls.at(-1).lane, 'direct_writer');
  assert.equal(f.calls.at(-1).presetId, 'whisper');
  assert.match(f.calls.at(-1).messages.at(-1).content, /<lutie>/);
  assert.equal(greeted.proactiveGreetSlice, greeted.slice);
  assert.equal(greeted.whispersThisSlice.at(-1).input, '（Yuma 把手静静停在观察窗玻璃外侧没有移开）');
  assert.equal(greeted.whispersThisSlice.at(-1).reply, '……你的手，一直在外面。');
  // Second proactive greet in the same slice must be rejected
  await assert.rejects(f.issue('greetWhisper', { reason: 'season' }, 'greet-2', { raw: rawWhisper }));

  // Follow-up player whisper shares the proactive greet in live multi-turn chat_history
  await f.issue('whisper', { input: '在等你贴过来。' }, 'follow-up-whisper', { raw: '<cue expr="happy" body="nod"/>嗯，贴上了。' });
  const followMessages = f.calls.at(-1).messages;
  assert.ok(followMessages.some(m => m.role === 'user' && m.content.includes('静停在观察窗玻璃外侧')));
  assert.ok(followMessages.some(m => m.role === 'assistant' && m.content === '<lutie>……你的手，一直在外面。</lutie>'));
  assert.equal(f.run.whispersThisSlice.at(-1).reply, '嗯，贴上了。');

  // Choice think tone passes through opening into RunView
  const rawOpening = '<beat speaker="inner">我坐到桌旁。</beat><beat speaker="lutie">光在动。</beat>' +
    '<choices>[{"label":"拿杯子映光","hint":"一起玩光斑","tendency":"bold","think":"excited"}]</choices>';
  await f.issue('enterScene', { room: 'dining' }, 'enter-think');
  const opened = await f.issue('openScene', {}, 'open-think', { raw: rawOpening });
  assert.equal(opened.turn.script.beats.at(-1).choices[0].think, 'excited');

  // Whispers remain available during web_step at the observation window before season close
  await f.issue('respondScene', { pick: { kind: 'close' } }, 'close-think');
  await f.issue('commit_scene_settlement', { decisionId: 'close-think' }, 'settle-think');
  await f.issue('completeScene', { decisionId: 'close-think' }, 'done-think');
  const webStep = await f.issue('openSceneWeb', {}, 'web-think');
  assert.equal(webStep.phase, 'web_step');
  const webWhisper = await f.issue('whisper', { input: '星图收起后还能听见吗？' }, 'whisper-web', { raw: rawWhisper });
  assert.equal(webWhisper.whispersThisSlice.at(-1).input, '星图收起后还能听见吗？');
});

test('fullSerial routes fixed choices through GM agent lane with double-gated suggestClose while default stays direct_writer', async () => {
  const f = fixture();
  const suggestRaw = texts.continue + '<suggest_close>true</suggest_close>';
  await f.issue('enterScene', { room: 'dining' }, 'enter-serial');
  await f.issue('openScene', {}, 'open-serial');

  // Default elastic serial: fixed choice uses direct_writer and honours Writer suggest_close directly.
  await f.issue('respondScene', { pick: 0 }, 'elastic-1', { raw: suggestRaw });
  assert.equal(f.calls.at(-1).lane, 'direct_writer');
  assert.equal(f.run.turn.script.suggestClose, true);

  // Full serial: fixed choice enters GM agent lane and double-gates suggestClose on gmSuggestClose.
  await f.issue('respondScene', { pick: 0, fullSerial: true }, 'serial-no-gm', { raw: suggestRaw });
  assert.equal(f.calls.at(-1).lane, 'agent');
  assert.equal(f.run.turn.script.suggestClose, false);

  await f.issue('respondScene', { pick: 0, fullSerial: true }, 'serial-gm-close', { raw: suggestRaw, gmSuggestClose: true });
  assert.equal(f.calls.at(-1).lane, 'agent');
  assert.equal(f.run.turn.script.suggestClose, true);

  // Closing under fullSerial also dispatches on the agent lane with close mode.
  await f.issue('respondScene', { pick: { kind: 'close' }, fullSerial: true }, 'serial-close', { mode: 'close' });
  assert.equal(f.calls.at(-1).lane, 'agent');
  assert.equal(f.calls.at(-1).presetId, 'close');
  assert.equal(f.run.turn.closingDecisionId, 'serial-close');
});

test('NPC beats preserve speaker name and silhouette across opening, chat history serialization and performance projection', async () => {
  const f = fixture();
  const npcRaw = '<beat speaker="npc" name="研究所收发员" silhouette="courier"><text>Yuma，这是档案室托我转交的回执。</text><cue expr="curious" body="peek"/></beat>' +
    '<beat speaker="lutie"><text>……有人敲门。</text><cue expr="puzzled" body="pause"/></beat>' +
    '<beat speaker="inner" silhouette="none"><text>收发员放下信封，轻手轻脚地退了出去。</text><cue expr="calm" body="rest"/></beat>' +
    '<choices>[{"label":"拆开回执看看","hint":"顺手念给她听","tendency":"guide"}]</choices>';

  await f.issue('enterScene', { room: 'living' }, 'enter-npc');
  const opened = await f.issue('openScene', {}, 'open-npc', { raw: npcRaw });
  const [npcBeat, lutieBeat, exitBeat] = opened.turn.script.beats;
  assert.equal(npcBeat.speaker, 'npc');
  assert.equal(npcBeat.name, '研究所收发员');
  assert.equal(npcBeat.silhouette, 'courier');
  assert.equal(lutieBeat.speaker, 'lutie');
  assert.equal(exitBeat.silhouette, 'none');

  const projected = app.agent.projectPerformance({ beats: opened.turn.script.beats });
  assert.deepEqual(projected[0], { speaker: 'npc', name: '研究所收发员', text: 'Yuma，这是档案室托我转交的回执。' });

  // Next Writer turn receives chat_history with NPC name prefix instead of mislabeling as Lutie.
  await f.issue('respondScene', { pick: 0 }, 'continue-npc');
  const historyMsgs = f.calls.at(-1).messages.map(m => m.content).join('\n');
  assert.match(historyMsgs, /研究所收发员：Yuma，这是档案室托我转交的回执。/);
  assert.doesNotMatch(historyMsgs, /露缇：Yuma，这是档案室托我转交的回执。/);
});

test('whisper and close use Lutie-only cues while review stays on fast', async () => {
  const { reviewAssembly } = await import('../src/koma-app/text-pipeline.ts');
  const f = fixture();
  const whisperAssembly = app.agent.projectWriter(
    f.state,
    { action: 'whisper', payload: { input: '听得见吗？' } },
    { presetId: 'whisper', mode: 'whisper', decision: 'whisper', brief: null },
  );
  assert.equal(whisperAssembly.preset.generationProfileRef, 'whisper_writer');
  assert.match(whisperAssembly.format, /<lutie_cue /);
  assert.ok(whisperAssembly.preset.sequence.some(n => n.id === 'whisper-anti-cliche'));

  const reviewSpec = reviewAssembly(f.run, 'water');
  assert.equal(reviewSpec.preset.generationProfileRef, 'fast');

  await f.issue('enterScene', { room: 'dining' }, 'enter-cue-check');
  await f.issue('openScene', {}, 'open-cue-check');
  const closeAssembly = app.agent.projectWriter(
    f.state,
    { action: 'respondScene', payload: { pick: { kind: 'close' } } },
    { presetId: 'close', mode: 'close', decision: 'close', brief: null },
  );
  assert.match(closeAssembly.format, /<lutie_cue\/>/);
  assert.doesNotMatch(closeAssembly.format, /<cue\b|expr="calm"/);
  assert.match(closeAssembly.preset.sequence.find(n => n.id === 'beat').text, /Yuma 是第一人称 POV/);
  const tail = closeAssembly.preset.sequence.find(n => n.id === 'direction');
  assert.match(tail?.text ?? '', /延续露缇的神情/);
});

test('proactive whisper supports outing_return sensory masking, pre/outing/post three slots, two-segment followUp, and hidden companionship probability', async () => {
  const { canProactiveGreet, shouldProactiveGreet, companionshipOf } = await import('../src/game/engine-v3.ts');
  const { displayReading } = await import('../src/koma-app/text-pipeline.ts');
  const f = fixture();
  assert.equal(companionshipOf(f.run), 40);

  // Before solo outing or scene settle, outing_return and after_scene are unavailable
  await assert.rejects(f.issue('greetWhisper', { reason: 'outing_return' }, 'no-outing'));
  await assert.rejects(f.issue('greetWhisper', { reason: 'after_scene' }, 'no-after'));

  // Use the pre-scene slot first (season)
  await f.issue('greetWhisper', { reason: 'season' }, 'greet-pre', {
    raw: '<lutie>水里今天很安静，你来了。</lutie><cue expr="happy" body="peek"/>',
  });
  assert.equal(f.run.proactiveGreetSlots?.pre, true);
  await assert.rejects(f.issue('greetWhisper', { reason: 'hover_glass' }, 'dup-pre'));

  // Player whispers and solo outing raise hidden companionship; outing_return unlocks its own independent slot
  await f.issue('whisper', { input: '我去法叶街转一圈马上回来。' }, 'w-1', { raw: '<lutie>好，我会听着门响。</lutie>' });
  assert.equal(f.run.companionship, 54);
  await f.issue('departOuting', { dest: 'street', mode: 'solo' }, 'solo-1');
  assert.equal(f.run.companionship, 64);
  const soloItem = f.run.items.at(-1);
  assert.ok(soloItem && soloItem.mode === 'solo');

  const twoBeatRaw =
    '<lutie>刚才听见门响了一下，你手里带着什么回来啦？</lutie>' +
    '<lutie>隔着玻璃好像都飘过来一点不一样的味道。</lutie>' +
    '<cue expr="curious" body="peek" glow="pulse" water="ripple" glass="false"/>';
  await f.issue('greetWhisper', { reason: 'outing_return' }, 'greet-outing', { raw: twoBeatRaw });
  const outingMessages = f.calls.at(-1).messages.map(m => m.content).join('\n');
  // Strict unrecognized item masking: template name / id must never leak to Writer
  assert.ok(!outingMessages.includes(soloItem.name), `unrecognized item name leaked: ${soloItem.name}`);
  if (soloItem.templateId) assert.ok(!outingMessages.includes(soloItem.templateId));
  assert.match(outingMessages, /露缇不能凭空猜出还没人教过她的正式名称/);
  assert.equal(f.run.proactiveGreetSlots?.outing, true);
  assert.equal(
    f.run.whispersThisSlice.at(-1).reply,
    '刚才听见门响了一下，你手里带着什么回来啦？ 隔着玻璃好像都飘过来一点不一样的味道。',
  );
  // Duplicate outing_return in same slice rejected
  await assert.rejects(f.issue('greetWhisper', { reason: 'outing_return' }, 'dup-outing', { raw: twoBeatRaw }));

  // displayReading renders 2 blocks for followUp whisper
  const blocks = displayReading('whisper', {
    text: '第一句。',
    followUp: '第二句。',
    expression: 'curious',
  });
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].text, '第一句。');
  assert.equal(blocks[1].text, '第二句。');

  // Complete a multi-turn custom-input scene so companionship rises and after_scene post slot unlocks
  await f.issue('enterScene', { room: 'dining' }, 'enter-post');
  await f.issue('openScene', {}, 'open-post');
  await f.issue('respondScene', { pick: { kind: 'custom', text: '把杯子轻轻推近一点' } }, 'turn-custom-1');
  await f.issue('respondScene', { pick: { kind: 'close' } }, 'close-post');
  await f.issue('commit_scene_settlement', { decisionId: 'close-post' }, 'settle-post');
  await f.issue('completeScene', { decisionId: 'close-post' }, 'done-post');
  await f.issue('openSceneWeb', {}, 'web-post');
  assert.ok(f.run.companionship > 64);
  assert.equal(canProactiveGreet(f.run, 'after_scene'), true);

  // ProjectView keeps companionship out of public HUD while giving chamber proactive slots
  const view = app.projectView(f.state);
  assert.equal('companionship' in view.hud, false);
  assert.equal(view.chamber.companionship, f.run.companionship);
  assert.equal(view.chamber.proactiveGreetSlots?.outing, true);

  await f.issue('greetWhisper', { reason: 'after_scene' }, 'greet-post', {
    raw: '<lutie>刚才那会儿，水里的光一直在跟着晃。</lutie><cue expr="calm" body="sway" water="warm"/>',
  });
  assert.equal(f.run.proactiveGreetSlots?.post, true);
  await assert.rejects(f.issue('greetWhisper', { reason: 'after_scene' }, 'dup-post'));
  await assert.rejects(f.issue('greetWhisper', { reason: 'hover_glass' }, 'dup-post-hover'));

  // Advancing slice decays companionship and resets per-slice proactive slots
  const beforeAdvance = f.run.companionship;
  await f.issue('finishSceneSeasonLocally', {}, 'next-slice');
  assert.equal(f.run.companionship, Math.round(beforeAdvance * 0.65 + 10));
  assert.equal(f.run.proactiveGreetSlots, undefined);
  assert.equal(canProactiveGreet(f.run, 'season'), true);

  // Deterministic probability bounds & 2-quiet-slot pity bump (0.86)
  const quietRun = {
    ...f.run,
    slice: f.run.slice + 1,
    companionship: 10,
    proactiveGreetSlice: f.run.slice - 1,
    proactiveGreetSlots: undefined,
    history: [...f.run.history, { slice: f.run.slice, room: 'dining', nodeId: 'water', quote: '光', anchorKeys: [], choice: '看', gained: [], lost: [], changes: [] }],
  };
  const pityCheck = shouldProactiveGreet(quietRun, 'season');
  assert.equal(pityCheck.pity, true);
  assert.equal(pityCheck.probability, 0.86);
  assert.deepEqual(shouldProactiveGreet(quietRun, 'season'), pityCheck);

  const normalCheck = shouldProactiveGreet({ ...quietRun, proactiveGreetSlice: f.run.slice }, 'season');
  assert.equal(normalCheck.pity, false);
  assert.ok(normalCheck.probability >= 0.25 && normalCheck.probability <= 0.78);
});

test('dual-POV presented item preserves Yuma naming in zone notes and mid-scene history while still masking unseen items and internal IDs', async () => {
  const f = fixture();
  await f.issue('departOuting', { dest: 'street', mode: 'solo' }, 'solo-pudding');
  const pudding = f.run.items[0];
  // Add a second unrecognized item in the same room that is NOT presented.
  const otherItem = { id: 'dining-unseen-spoon', templateId: 'silver-spoon', name: '甜食铺的小银勺', kind: 'touch', room: 'dining', tags: ['spoon'], at: [0, 0, 0] };
  await f.issue('enterScene', { room: 'dining', itemId: pudding.id }, 'enter-dual');
  const withOther = {
    ...f.state,
    game: { ...f.state.game, run: { ...f.run, items: [pudding, otherItem] } },
  };
  const itemNodes=[...app.agent.stateVfs(withOther,{action:'openScene',payload:{}})];
  assert.equal(itemNodes.find(n=>n.path==='/items/'+pudding.id).focusable,false);
  assert.equal(itemNodes.find(n=>n.path==='/items/'+otherItem.id).focusable,true);
  // GM add_zone_note preserves presented item display name for Yuma, while masking internal ID & unpresented item name.
  const noteRes = app.agent.tools.add_zone_note.execute(
    withOther,
    { text: 'Yuma 可以顺势说出这是焦糖布丁（caramel-cup），旁边还有甜食铺的小银勺。' },
    { action: 'openScene', payload: {} },
  );
  assert.match(noteRes.value.text, /焦糖布丁/);
  assert.doesNotMatch(noteRes.value.text, /caramel-cup|小银勺/);

  // Mid-scene dialogue where Yuma teaches "焦糖布丁" is preserved in Turn 2 chat_history instead of getting wiped to ……
  await f.issue('openScene', {}, 'open-dual', {
    raw: '<beat speaker="yuma"><text>这叫焦糖布丁，尝一口看看。</text><cue expr="curious" body="peek"/></beat>' +
      '<choices>[{"label":"递给她一小勺","hint":"看她的反应"}]</choices>',
  });
  await f.issue('respondScene', { pick: 0 }, 'continue-dual');
  const turn2Msgs = f.calls.at(-1).messages.map(m => m.content).join('\n');
  assert.match(turn2Msgs, /Yuma：这叫焦糖布丁，尝一口看看。/);
  assert.doesNotMatch(turn2Msgs, /caramel-cup/);

  // GM context exposes explicit pressure band and relief cap when strained, and episode digest trims cleanly on punctuation.
  const strainedRun = { ...f.run, vitals: { ...f.run.vitals, press: 93, basePress: 23 } };
  const dirCtx = compileDirectorContext({ run: strainedRun, profile: f.state.game.profile });
  assert.match(dirCtx.本季.压力状态, /紧绷.*93\/100.*-18/);
  const delivered = guardSceneDelivery(f.run, {
    title: '试尝布丁',
    episodes: [{
      id: 'ep-1', title: '初尝焦糖', startTurn: 1, endTurn: 2,
      summary: 'Yuma 隔窗贴掌轻叩，露缇接住深水裹软的鼓点并按光回应，定下新约定。',
      digest: 'Yuma隔窗贴掌轻叩，露缇接住深水裹软的鼓点并按光回应，定下新约定。',
      highlight: '光到了。',
      deltas: [],
    }],
  });
  assert.equal(delivered.settlement.episodes[0].digest, 'Yuma隔窗贴掌轻叩');
  assert.ok([...delivered.settlement.episodes[0].digest].length <= 25);

  // Recognized items from other rooms are not pinned into character_and_scene.
  const f2 = fixture();
  await f2.issue('enterScene', { room: 'pool' }, 'enter-absent-item');
  const poolWithRecognized = {
    ...f2.state,
    game: {
      ...f2.state.game,
      run: {
        ...f2.run,
        items: [{ id: 'dining-item-1', templateId: 'caramel-cup', name: '法叶街的焦糖布丁', kind: 'taste', room: 'dining', tags: ['sweet'], at: [0, 0, 0] }],
        recognitions: [{ itemId: 'dining-item-1', templateId: 'caramel-cup', slice: 1, quote: '甜的' }],
      },
    },
  };
  const poolAssembly = app.agent.projectWriter(
    poolWithRecognized,
    { action: 'openScene', payload: {} },
    { presetId: 'opening', mode: 'opening', decision: 'opening', brief: { writersRoom: testWritersRoom, focus: '水', direction: '看水波', relatedStars: ['水'], tone: '轻声' } },
  );
  // Opening calls without writersRoom are strictly rejected by schema, and writersRoom never leaks into Writer or sceneBrief.
  assert.throws(() => app.agent.projectWriter(
    poolWithRecognized,
    { action: 'openScene', payload: {} },
    { presetId: 'opening', mode: 'opening', decision: 'opening', brief: { focus: '水', direction: '看水波', relatedStars: ['水'], tone: '轻声' } },
  ));
  assert.doesNotMatch(JSON.stringify(poolAssembly.slots.character_and_scene), /平庸初稿|writersRoom|rejectedDraft|privateHook|twoSides/);
  const {run} = poolWithRecognized.game;
  assert.deepEqual(compileDirectorContext(poolWithRecognized.game).场景.已认识的信物,['法叶街的焦糖布丁']);
  for (const data of [poolAssembly.slots.character_and_scene, compileRoomSceneContext(run), compileWhisperContext(run,'pool','')]) {
    assert.doesNotMatch(JSON.stringify(data), /已认识的信物|焦糖布丁/);
  }
  assert.match(poolAssembly.slots.character_and_scene.find(e => e.id === 'brief').text, /眼前小事：水[\s\S]*现场状况：看水波[\s\S]*气氛：轻声/);

  // Continue and close turns keep focus/tone/relatedStars in character_and_scene without resending verbose opening direction or public arc.
  const openPrepared = poolAssembly.decode(texts.opening).mutation.prepared;
  assert.equal('writersRoom' in openPrepared.brief, false);
  assert.equal('arc' in openPrepared.brief, false);
  const openedPool = app.apply(poolWithRecognized, 'openScene', {}, 'open-absent', openPrepared, 'open-absent').state;
  const contPool = app.agent.projectWriter(
    JSON.parse(JSON.stringify(openedPool)),
    { action: 'respondScene', payload: { pick: 0 } },
    { presetId: 'continue', mode: 'continue', decision: 'continue', brief: null },
  );
  const contBriefText = contPool.slots.character_and_scene.find(e => e.id === 'brief')?.text ?? '';
  assert.doesNotMatch(contBriefText, /推进与收气/);
  assert.match(contBriefText, /眼前小事：水/);
  assert.match(contBriefText, /气氛：轻声/);
  assert.doesNotMatch(contBriefText, /现场状况|看水波/);
});

test('hosted scene settlement records episode title instead of 合上手记 and projectView backfills legacy saves', async () => {
  const f = fixture();
  await f.issue('enterScene', { room: 'pool' }, 'enter-log');
  await f.issue('openScene', {}, 'open-log', { raw: texts.opening });
  await f.issue('respondScene', { pick: 0 }, 'pick-log', { raw: texts.continue });
  await f.issue('respondScene', { pick: { kind: 'close' } }, 'close-log', { raw: texts.close });
  await f.issue('commit_scene_settlement', { decisionId: 'close-log' }, 'settle-log');
  await f.issue('completeScene', { decisionId: 'close-log' }, 'done-log');
  assert.equal(f.run.history.length, 1);
  assert.equal(f.run.history[0].choice, '窗边');

  const legacyState = structuredClone(f.state);
  legacyState.game.run.history[0].choice = '合上手记';
  const projected = app.projectView(legacyState);
  assert.equal(projected.chamber.history[0].choice, '碰一下杯沿');
  assert.equal(projected.hud.memories[0].replaySummary.label, '碰一下杯沿');
});
