import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/game/engine-v3.ts';
import { guardSceneSettlement, guardSeasonSettlement } from '../src/llm/cognition-guard.ts';
import { parseGame } from '../src/game/save-v3.ts';
import { addSatellite } from '../src/game/concept-graph.ts';

const line={text:'听见了。',speaker:'lutie',expression:'calm'};
const opening={id:'room',where:'房间',beats:[{...line,choices:[{label:'再说说',hint:''}]}]};
const close={kind:'close',afterBeat:0,beats:[line],snapshotQuote:'声音',journal:{entry:'一页'},settlement:{}};
const roomPhase=(room, settlement={})=>{
  const started=E.commitAction(E.startNewRun(),{kind:'room',room});
  const cached=E.cacheSceneBrief(started,{focus:'声音'});
  const scene=E.playScene(parseGame(JSON.stringify(cached)),opening);
  return E.enterWebStep(E.settleSlice(E.applyChoice(scene,0,{...close,settlement})));
};
test('all five rooms resolve live focus and persist only confirmed seasonal intent',()=>{
  for(const [room,id] of Object.entries({office:'glass',pool:'water',living:'light',dining:null,support:null})){
    const state=roomPhase(room), focus=state.run.snapshots[0].nodeId;
    assert.ok(state.run.web.nodes[focus].alive);
    if(id)assert.equal(focus,id);
    assert.equal(state.run.turn.sceneBrief.focus,'声音');
    assert.equal(state.run.turn.seasonEndRequested,undefined);
    const confirmed=parseGame(JSON.stringify(E.requestSeasonEnd(state)));
    assert.equal(confirmed.run.turn.seasonEndRequested,true);
    assert.equal(E.requestSeasonEnd(confirmed),confirmed);
    const next=E.advanceSlice(confirmed,{});
    assert.equal(next.run.slice,confirmed.run.slice+1);
    assert.equal(next.run.turn,null);
    assert.equal(E.advanceSlice(next,{}),next);
  }
});
test('wire concepts preserve proportions, reject zero and nonfinite weights, and reinforce live names',()=>{
  const {run}=E.startNewRun();
  const {settlement,auditLog}=guardSceneSettlement(run,{
    focusStar:'光',pressureDelta:-98,inspirationDelta:7,
    satellites:[{host:'水',name:'潮声',p:1,k:1,m:8},{host:'water',name:'玻璃',p:0,k:0,m:1},
      {host:'水',name:'零',p:0,k:0,m:0},{host:'水',name:'坏',p:Infinity,k:1,m:0}],
    links:[{from:'水',to:'不存在',bridgeZh:'之间'}]});
  assert.deepEqual(settlement.satellites,[{nodeId:'water',concept:{name:'潮声',points:{p:1,k:1,m:8}}}]);
  assert.deepEqual(settlement.reinforce,['glass']);assert.equal(settlement.nodeId,'light');
  assert.equal(auditLog.length,3);assert.equal(settlement.pressureDelta,-98);assert.equal(settlement.inspirationDelta,7);
  const web=roomPhase('pool',settlement);
  assert.equal(web.run.inspiration,7);
  assert.equal(guardSceneSettlement(run,{inspirationDelta:-1}).auditLog.length,1);
});
test('only a real promotion consumes quota; host names disambiguate and promoted links carry slice',()=>{
  let state=roomPhase('office');
  let web=state.run.web;
  for(const [id,n] of [['water','浪声'],['light','浪声'],['glass','回音']])
    web=addSatellite(web,id,{name:n,points:{p:2,k:3,m:7}},'event');
  state={...state,run:{...state.run,web}};
  const p=(satellite,name)=>({satellite,name,p:2,k:3,m:25});
  const {settlement,auditLog}=guardSeasonSettlement(state,{promote:[
    p('浪声','多义'),p({host:'光',name:'浪声'},'水'),p({host:'水',name:'浪声'},'潮声'),p('回音','回音')],
    links:[{from:'潮声',to:'玻璃',bridgeZh:'响在一起'}],notes:[{star:'潮声',text:'记得'}]});
  assert.equal(auditLog.length,2); assert.equal(settlement.growth.length,2);
  const next=E.advanceSlice(state,settlement), born=Object.values(next.run.web.nodes).find(n=>n.name==='潮声');
  assert.equal(born.yumaNote,'记得');
  assert.equal(next.run.inspirationBonus,1);
  for(const e of Object.values(next.run.web.edges).filter(e=>e.ends.includes(born.id))){
    assert.equal(e.bornSlice,state.run.slice);assert.equal(e.bridgeEn,undefined);
  }
  const used={...state,run:{...state.run,turn:{...state.run.turn,growthQuota:{added:0,promoted:true}}}};
  assert.equal(guardSeasonSettlement(used,{promote:[p('回音','听见')]}).settlement.growth,undefined);
});
test('reunion eligibility reads both cabinet and cradle; malformed pool entries do not erase the pool',()=>{
  const state=roomPhase('office'), core={id:'core-a',name:'听声',isMind:true};
  const game={...state,profile:{...state.profile,cabinet:[core]},run:{...state.run,cycle:4,cradle:[{coreId:core.id,status:'submerged',usedAnchors:[]}]}};
  const raw={reunion:{core:'听声',ready:true},brewingPool:[{id:'p',parents:['水','玻璃'],note:'回声'}],bud:{parents:['水','光'],name:'余响',p:1,k:2,m:7,theme:'还记得'}};
  assert.deepEqual(guardSeasonSettlement(game,raw).settlement.reunion,{coreId:core.id,ready:true});
  for(const other of [{...game,run:{...game.run,cycle:3}}, {...game,profile:{...game.profile,cabinet:[]}},
    {...game,run:{...game.run,cradle:[{coreId:core.id,status:'awakened'}]}}]){
    assert.equal(guardSeasonSettlement(other,raw).settlement.reunion,undefined);
  }
  const valid=guardSeasonSettlement(game,raw);
  assert.deepEqual(valid.settlement.bud.concept.points,{p:2.5,k:5,m:17.5});
  assert.deepEqual(valid.settlement.brewingPool[0].nodeIds,['water','glass']);
  assert.equal(guardSeasonSettlement(game,{brewingPool:[null]}).settlement.brewingPool,undefined);
  assert.deepEqual(guardSeasonSettlement(game,{brewingPool:[]}).settlement.brewingPool,[]);
});
test('default season grows an online room once, while local scenes keep their existing rhythm',()=>{
  const web=roomPhase('office'), local=E.advanceSlice(web);
  assert.ok(Object.keys(local.run.web.satellites).length>Object.keys(web.run.web.satellites).length);
  const localScene=E.playScene(E.commitAction(E.startNewRun(),{kind:'room',room:'office'}));
  const end=E.enterWebStep(E.settleSlice(E.applyChoice(localScene,0)));
  assert.deepEqual(E.advanceSlice(end).run.web.satellites,end.run.web.satellites);
});
