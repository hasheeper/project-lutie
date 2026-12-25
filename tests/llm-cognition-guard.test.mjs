import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/game/engine-v3.ts';
import { guardSceneSettlement, guardSeasonSettlement, sceneGuardContext } from '../src/llm/cognition-guard.ts';
import { parseGame } from '../src/game/save-v3.ts';
import { addSatellite, reserveLink } from '../src/game/concept-graph.ts';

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
  assert.equal(auditLog.length,4);
  assert.equal(settlement.pressureDelta,-10);
  assert.equal(settlement.inspirationDelta,undefined);
  const web=roomPhase('pool',settlement);
  assert.equal(web.run.inspiration,0);
  assert.equal(guardSeasonSettlement(web,{inspirationDelta:1}).settlement.inspirationDelta,1);
  assert.equal(guardSeasonSettlement(web,{inspirationDelta:2}).settlement.inspirationDelta,undefined);
  assert.equal(guardSceneSettlement(run,{inspirationDelta:-1}).auditLog.length,1);
});
test('episode and season proposals share new growth limits while player confirmations stay independent',()=>{
  const state=roomPhase('pool');
  const {run}=state;
  run.web=reserveLink(run.web,'glass','light',run.slice);
  const scene=sceneGuardContext(run,3);
  const line=(from,to)=>({from,to,bridgeZh:'贴在一起'});
  const word=name=>({host:'water',name,p:2,k:1,m:7});
  const check=raw=>guardSceneSettlement(run,raw,scene).settlement;
  const first=check({links:[line('water','water'),line('water','light'),line('glass','water')],
    newLinks:[line('pain','light')],satellites:[word('潮声'),word('浪尖')]});
  assert.deepEqual(first.links,[line('glass','water')]);
  assert.equal(first.satellites.length,1);
  const second=check({links:[line('glass','touch')],newLinks:[line('pain','light')],satellites:[word('浪尖')]});
  assert.deepEqual(second.links,[line('pain','light')]);
  assert.equal(second.satellites.length,1);
  const third=check({links:[line('touch','name'),line('light','glass')],satellites:[word('水滴'),word('名字')]});
  assert.deepEqual(third.links,[line('light','glass')]);
  assert.equal(third.satellites,undefined);
  assert.deepEqual(third.reinforce,['name']);
  const end={...state,run:{...run,web:scene.web,turn:{...run.turn,growthQuota:scene.quota}}};
  const season=guardSeasonSettlement(end,{links:[line('touch','name')],satellites:[word('水滴')]});
  assert.equal(season.settlement.links,undefined);
  assert.equal(season.settlement.satellites,undefined);
  const onlyPaid=sceneGuardContext(run);
  guardSceneSettlement(run,{links:[line('light','glass')]},onlyPaid);
  const quiet={...state,run:{...run,web:onlyPaid.web}};
  assert.equal(guardSeasonSettlement(quiet,{links:[line('touch','name')]}).settlement.links.length,1);
  const single=guardSceneSettlement(run,{satellites:['小浪','潮声','水滴'].map(word)});
  assert.equal(single.settlement.satellites.length,2);
});

test('fruit names cannot bypass their events via promotion or a loop proposal',()=>{
  const state=roomPhase('office');
  state.run.web=addSatellite(state.run.web,'water',{name:'潮声',points:{p:2,k:3,m:7}},'event');
  for(const name of ['依恋','边界','远方','我是谁','自我']){
    const concept={name,p:0,k:10,m:30};
    const {settlement,auditLog}=guardSeasonSettlement(state,{
      promote:[{satellite:'潮声',...concept}],bud:{parents:['水','光'],theme:'光里',...concept}});
    assert.equal(settlement.growth,undefined);
    assert.equal(settlement.bud,undefined);
    assert.equal(auditLog.length,2);
  }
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

test('main star and bud names stay within 1-3 chars while satellites allow 2-5 char sensory phrases', () => {
  let state = roomPhase('office');
  state = {
    ...state,
    run: {
      ...state.run,
      web: addSatellite(state.run.web, 'water', { name: '等门外的脚步', points: { p: 2, k: 3, m: 7 } }, 'event'),
    },
  };
  // 4-char bud name is rejected
  const badBud = guardSeasonSettlement(state, {
    bud: { parents: ['水', '光'], name: '一起留存', p: 10, k: 10, m: 15, theme: '想把这份画纸留下来' },
  });
  assert.equal(badBud.settlement.bud, undefined);
  assert.ok(badBud.auditLog.some(line => line.includes('1～3 字')));

  // 4-char promote name and un-distilled >3-char satellite fallback are rejected
  const badPromote = guardSeasonSettlement(state, {
    promote: [
      { satellite: '等门外的脚步', name: '一起留存', p: 5, k: 10, m: 15 },
      { satellite: '等门外的脚步', p: 5, k: 10, m: 15 },
    ],
  });
  assert.equal(badPromote.settlement.growth, undefined);
  assert.equal(badPromote.auditLog.filter(line => line.includes('1～3 字')).length, 2);

  // Distilling to 1-3 chars passes, 1-3 char bud passes, and 4-5 char satellites still pass
  const ok = guardSeasonSettlement(state, {
    satellites: [{ host: '水', name: '微凉的波纹', p: 5, k: 2, m: 3 }],
    promote: [{ satellite: '等门外的脚步', name: '门声', p: 5, k: 10, m: 15 }],
    bud: { parents: ['水', '光'], name: '留念', p: 10, k: 10, m: 15, theme: '画纸记下此刻' },
  });
  assert.deepEqual(ok.auditLog, []);
  assert.equal(ok.settlement.satellites?.[0].concept.name, '微凉的波纹');
  assert.equal(ok.settlement.growth?.[0].concept.name, '门声');
  assert.equal(ok.settlement.bud?.concept.name, '留念');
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
  assert.deepEqual(local.run.web.satellites,web.run.web.satellites);
  assert.equal(local.run.web.nodes.glass.repeatCount,web.run.web.nodes.glass.repeatCount+1);
  const localScene=E.playScene(E.commitAction(E.startNewRun(),{kind:'room',room:'office'}));
  const end=E.enterWebStep(E.settleSlice(E.applyChoice(localScene,0)));
  assert.deepEqual(E.advanceSlice(end).run.web.satellites,end.run.web.satellites);
});
