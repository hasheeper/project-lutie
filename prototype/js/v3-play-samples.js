import { durableItems } from './runtime/game/nursery-memory.js';
// Only the isolated acceptance route imports these saves. Actions after entry use the live engine.
import * as E from './runtime/game/engine-v3.js';
import { addSatellite, connect, reinforce, playerLink, semanticKey } from './runtime/game/concept-graph.js';

import { startTides } from './runtime/game/decay-v3.js';

const pool = {kind:'room', room:'pool'};
const play = (state, action=pool) => E.playScene(E.commitAction(state,action));
const close = state => E.enterWebStep(E.settleSlice(E.applyChoice(state,0),[]));
const withWeb = (s,web) => ({...s,run:{...s.run,web}});

function twoLoops(brewing) {
  let state=E.startNewRun(), web=state.run.web;
  for (const [a,b] of [['water','glass'],['glass','light'],['light','water'],['light','touch'],['touch','glass']]) web=connect(web,a,b);
  for (const id of ['water','glass','light','touch']) web=reinforce(web,id,brewing ? 2 : 4);
  state=withWeb(state,web);
  if (brewing) return state;
  for (const name of ['隔窗的回声','光触到的地方']) {
    state=close(play(state));
    const loop=E.collectEligibleLoops(state)?.candidates.find(l=>l.nodeIds.includes('glass') && l.nodeIds.includes('light'));
    if (!loop) throw new Error('Missing shared loop in the two-bud specimen');
    state=E.advanceSlice(state,[{key:loop.key,kind:'EMERGE',concept:{name,points:{p:8,k:8,m:21}},theme:'两束微光在玻璃深处相遇。'}]);
  }
  return state;
}
function carrierSample(opening = E.startNewRun()) {
  const back = E.soloOuting(opening, 'street');
  const item = back.run.items.at(-1);
  const returnScene = play(back, {kind:'room', room:item.room, itemId:item.id});
  return atSlice(10, E.advanceSlice(close(returnScene)));
}
function atSlice(slice, opening=E.startNewRun()) {
  let s=opening;
  while(s.run.slice<slice) s=E.advanceSlice(close(play(s)));
  return s;
}
// Finished real seasons supply the memories, history and decay report. Only the
// surviving specimens are arranged to make every sealed capacity/route inspectable.
function lastSeason(kind='canon', opening=E.startNewRun()) {
  let state=opening;
  while (state.run.phase!=='summary') {
    const action=state.run.slice===E.DEMO_START_SLICE ? {kind:'room',room:'office'} : state.run.slice===E.DEMO_START_SLICE+1 ? {kind:'room',room:'living'} : pool;
    state=E.advanceSlice(close(play(state,action)));
  }
  let web=E.startNewRun().run.web;
  const specimens=[
    ['ember','余温',{p:25,k:6,m:0}],['echo','回声',{p:4,k:25,m:0}],['tideline','潮痕',{p:22,k:8,m:0}],
  ];
  if(kind!=='still') specimens.push(['home','依恋',{p:5,k:0,m:42}],['freedom','远方',{p:5,k:0,m:42}]);
  if(kind==='wild') specimens.push(['twilight','玻璃上的指纹',{p:2,k:0,m:36}]);
  for (const [id,name,intrinsic] of specimens) {
    const fruit=['home','freedom'].includes(id);
    const node={...web.nodes.water,id,name,semanticKey:semanticKey(name),role:fruit?'fruit':'dynamic',
      intrinsic,parentIds:['glass','water'],isInstinctBase:false,repeatCount:fruit?3:0};
    web={...web,nodes:{...web.nodes,[id]:node},fruitMaturedAt:fruit?{...web.fruitMaturedAt,[id]:20}:web.fruitMaturedAt};
  }
  const history=state.run.history.map((h,i)=>i===5?{...h,outing:{dest:'shoal',mode:'carry'}}:h);
  return {...state,run:{...state.run,web,history}};
}
function populateArchiveRun(opening) {
  const actions = [
    { kind: 'outing', dest: 'street', mode: 'solo' },
    { kind: 'room', room: 'office' },
    { kind: 'outing', dest: 'shoal', mode: 'solo' },
    { kind: 'room', room: 'living' },
    { kind: 'room', room: 'pool' },
    { kind: 'outing', dest: 'institute', mode: 'solo' },
    { kind: 'room', room: 'dining' },
    { kind: 'room', room: 'pool' },
    { kind: 'outing', dest: 'street', mode: 'solo' },
    { kind: 'room', room: 'pool' },
    { kind: 'outing', dest: 'shoal', mode: 'solo' },
    { kind: 'room', room: 'support' },
  ];
  let s = opening;
  for (const action of actions) {
    if (s.run.phase === 'summary') break;
    if (action.mode === 'solo') {
      const back = E.soloOuting(s, action.dest);
      const item = back.run.items.at(-1);
      const room = back === s ? pool : {kind:'room', room:item.room, itemId:item.id};
      s = E.advanceSlice(close(play(back,room)));
      continue;
    }
    const next = E.commitAction(s, action);
    if (next === s) continue;
    s = E.advanceSlice(close(E.playScene(next)));
  }
  return s;
}
function archiveSample(scenario) {
  let previous;
  const spells=[['none',[]],['farewell',[]],['keep',['ember','echo','tideline']],['farewell',['home']],['release',[]],['none',[]],['none',['twilight']]];
  for(const [i,[intent,nodeIds]] of spells.entries()) {
    const opening=previous ? E.startNextRun(previous,[]) : E.startNewRun();
    const ticket=lastSeason(i===0?'still':i===spells.length-1?'wild':'canon', opening);
    previous=E.finalizeRun(ticket,{intent,nodeIds},i+1);

  }
  if(scenario==='cradle') return {initial:previous,cradle:true};
  let s=E.startNextRun(previous,previous.run.ending.coreIds);
  if(scenario==='reunion') {
    while(s.run.cycle<4) s=E.advanceSlice(close(play(s)));
    s=E.advanceSlice(close(play(s,{kind:'room',room:'office'})));
    return {initial:s,tab:'web'};
  }
  if(scenario==='submerged') return {initial:s,tab:'web'};
  s = populateArchiveRun(s);
  return {initial:s,tab:'archive',shelf:scenario==='archive'?undefined:scenario};
}
export function playSample(scenario) {
  if (scenario === 'nursery') {
    const initial = E.finalizeRun(lastSeason('still'), {intent:'none', nodeIds:['ember']}, 1);
    initial.run.ending.heirlooms = durableItems.map(({templateId}) => ({templateId, templateVersion:2}));
    return {initial, cradle:true};
  }
  if (['finale','finale-wild','finale-still'].includes(scenario)) return {initial:lastSeason(scenario.split('-')[1])};
  if (['archive','cabinet','canon','wild','cradle','submerged','reunion'].includes(scenario)) return archiveSample(scenario);
  if (scenario === 'carrier') return {initial:carrierSample()};
  const ageSlices = { 'growth-young':5, 'growth-year3':10, 'growth-mature':15, 'growth-waning':36, 'growth-last':42 };
  if (Object.hasOwn(ageSlices, scenario)) return {initial:atSlice(ageSlices[scenario])};
  if (scenario==='window') return {initial:E.startNewRun()};
  if (scenario==='buds' || scenario==='brewing') return {initial:twoLoops(scenario==='brewing'),tab:'web'};
  if (scenario==='promote-star' || scenario==='promote-edge') {
    let s=E.startNewRun(), web=s.run.web;
    web=addSatellite(web,'glass',{name:'掌心的暖',points:{p:12,k:0,m:0}},'event');
    web=playerLink(web,'glass','water',{zh:'贴近水面'});
    const edge=scenario==='promote-edge';
    const sat=Object.values(web.satellites).find(s=>edge ? s.attachment.kind==='edge' : s.name==='掌心的暖');
    s=E.applyChoice(play(withWeb(s,web)),0);
    const proposal={kind:'promote',satelliteId:sat.id,concept:{name:edge?'隔水相望':'掌心余温',points:{p:12,k:9,m:13}}};
    return {initial:s, settle:s=>E.settleSlice(s,[proposal]), promotion:true};
  }
  if (scenario==='decay-buds') {
    // Reflection must survive the forecast for the Fast lane to name new shields.
    let web=reinforce(twoLoops(false).run.web,'reflection',3);
    // Two performed pool scenes in this sample supply the impressions that take the first hit.
    for (const [originSlice,name] of [[5,'小影子'],[5,'两张脸'],[6,'浅台下'],[6,'伸手']]) {
      web=addSatellite(web,'reflection',{name,originSlice,points:{p:12,k:0,m:0}},'event');
    }
    const initial=withWeb(atSlice(33),web);
    // This fixture exercises the original v2 review-word flow on a restored game.
    const {knots, ...run}=initial.run;
    run.unresolvedLoads=run.unresolvedLoads.filter(l=>l.source!=='waning_knot');
    run.vitals={...run.vitals,knotFloat:undefined};
    return {initial:{...initial,run:{...run,tides:startTides(web,2)}},tab:'web'};
  }
  if (scenario==='decay' || scenario==='instinct') {
    // A small surviving colony at a real late-season boundary.
    let s=atSlice(scenario==='instinct' ? 42 : 37), web=E.startNewRun().run.web;
    web=playerLink(web,'name','glass',{zh:'记得你的名字'});
    web=addSatellite(web,'name',{name:'轻声回答',points:{p:0,k:0,m:12}},'event');
    if (scenario==='instinct') {
      web=reinforce(web,'water',2);
      web=addSatellite(web,'water',{name:'水里的名字',points:{p:0,k:12,m:0}},'event');
    }
    // Preserve the old direct-lethal / instinct-reset examples.
    const initial=withWeb(s,web);
    const {knots, ...run}=initial.run;
    run.unresolvedLoads=run.unresolvedLoads.filter(l=>l.source!=='waning_knot');
    run.vitals={...run.vitals,knotFloat:undefined};
    return {initial:{...initial,run:{...run,tides:startTides(web,2)}},tab:'web'};
  }
  if (scenario==='tools') {
    const prior=E.finalizeRun(lastSeason('still'),{intent:'none',nodeIds:[]},1);
    const profile={...prior.profile,researchFacts:['outing_strain','dried_out','cycle_7_decay']};
    let s=atSlice(13,carrierSample(E.startNextRun({...prior,profile},[])));
    s=E.soloOuting(s,'institute');
    return {initial:s,tab:'map'};
  }
  const s=E.startNewRun();
  if (['office','street','shoal','institute','solo'].includes(scenario)) {
    const action=scenario==='office' ? {kind:'room',room:'office'}
      : {kind:'outing',dest:scenario==='solo'?'street':scenario,mode:'solo'};
    return {initial:play(s,action)};
  }
  return {initial:s,tab:'map'};
}
