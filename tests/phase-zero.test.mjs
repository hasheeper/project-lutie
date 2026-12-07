import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/game/engine-v3.ts';
import { parseGame } from '../src/game/save-v3.ts';
import { LocalWhisperProvider } from '../src/game/whisper.ts';
import { briefOf, capOf } from '../src/game/state.ts';

const line = text => ({ speaker:'lutie', expression:'calm',text });
const fork = { id:'evening', where:'观察窗',beats:[line('水。'),line('亮。'),{...line('靠近吗？'),choices:[
  {label:'轻轻靠近',hint:'慢一点',nodeId:'water',tendency:'gentle'},{label:'打开灯',hint:'试一试',nodeId:'light',tendency:'bold'}]}] };
const sat = (name,nodeId='water') => ({nodeId,concept:{name,points:{p:900,k:10,m:1}}});
const resolve = {then:[line('看见了。')],close:[line('是你。')],snapshotQuote:'玻璃上有余温。',journal:{entry:'她记住了这次相处。'}};
const open = (action={kind:'room',room:'pool'})=>E.playScene(E.commitAction(E.startNewRun(),action),fork);
const after = scene => E.enterWebStep(E.settleSlice(scene));
const roundTrip = state => { const restored=parseGame(JSON.stringify(state));assert.deepEqual(restored,JSON.parse(JSON.stringify(state)));return restored; };
const total = p => p.p+p.k+p.m;
const owners = s => Object.values(s.run.web.satellites).filter(s=>s.source==='event');
const bud = {parentIds:['water','light','pain'],concept:{name:'斜光',points:{p:6,k:8,m:20}},theme:'玻璃外的晚潮。'};

test('Turn 1 resumes without futures and resolves only the played branch, including a custom reply',()=>{
  const scene=roundTrip(open());assert.equal(E.applyChoice(scene,0),scene);
  assert.equal(E.readGame(scene).scene.choices[0].tendency,'gentle');
  const pick={kind:'custom',text:'一起听海。'};
  const chosen=roundTrip(E.applyChoice(scene,pick,{...resolve,pressureDelta:100,satellite:sat('澜纹')}));
  assert.equal(chosen.run.turn.choice,2);
  assert.equal(chosen.run.turn.script.beats[2].choices[1].then,undefined);
  const neutral=E.applyChoice(scene,pick,resolve);
  assert.equal(chosen.run.vitals.press,Math.min(chosen.run.vitals.pressCap,neutral.run.vitals.press+5));
  const chilled=E.applyChoice(scene,pick,{...resolve,pressureDelta:-111});
  assert.equal(chilled.run.vitals.press,Math.max(chilled.run.vitals.basePress,neutral.run.vitals.press-5));
  assert.ok(Math.abs(total(owners(chosen)[0].contribution)-15)<1e-6);
  assert.equal(E.applyChoice(chosen,pick,resolve),chosen);
  const web=roundTrip(after(chosen)), memory=web.run.snapshots.at(-1);
  assert.equal(memory.replay.choice.label,pick.text);assert.equal(memory.quote,resolve.snapshotQuote);
  assert.equal(memory.replay.beats.at(-1).text,'是你。');
});
test('invalid scripts and resolutions cannot strand the cursor or introduce payable model effects',()=>{
  const seed=E.commitAction(E.startNewRun(),{kind:'room',room:'pool'});
  const invalid=structuredClone(fork);invalid.beats[2].choices[0].tendency='unknown';
  assert.equal(E.playScene(seed,invalid),seed);
  const edit=structuredClone(fork);Object.assign(edit.beats[2].choices[0],{hyd:-10000,press:1000,effects:[{kind:'light',nodeId:'pudding'}]});
  const scene=E.playScene(seed,edit);assert.equal(E.applyChoice(scene,0,{...resolve,then:[],close:[]}),scene);
  const safe=E.applyChoice(scene,0,resolve);
  assert.deepEqual(safe.run.vitals,E.applyChoice(E.playScene(seed),0).run.vitals);
  assert.ok(!safe.run.turn.script.beats[2].choices[0].effects.some(e=>e.nodeId==='pudding'));
  const broken=structuredClone(safe); delete broken.run.turn.script.beats[2].choices[0].then;
  assert.equal(parseGame(JSON.stringify(broken)),null);
});
test('Turn 2 outing keeps local origin and seeds while accepting a new keepsake',()=>{
  const scene=open({kind:'outing',dest:'street',mode:'solo'});
  const current=after(E.applyChoice(scene,1,{...resolve,outingItem:{name:'盐纸',kind:'touch',room:'office',tags:['纸']}}));
  const item=roundTrip(current).run.items.at(-1);assert.equal(item.name,'盐纸');assert.equal(item.dest,'street');
  assert.equal(item.mode,'solo');assert.ok(item.templateId);
});
test('Turn 3 shares the season quota, accepts an open-graph bud, memo and Yuma notes, and clears the whisper basket',()=>{
  let initial=E.recordWhisper(E.startNewRun(),'听到了吗','……听见了。');
  let scene=E.playScene(E.commitAction(initial,{kind:'room',room:'pool'}),fork);
  const web=roundTrip(after(E.applyChoice(scene,0,{...resolve,satellite:sat('余温')})));
  const old=owners(web)[0], pool=[{id:'pool-a',nodeIds:['glass','pain'],note:'水下留有余温'}];
  const settled=roundTrip(E.advanceSlice(web,{growth:[{kind:'add_satellite',...sat('坏指向','no-star')},
    ...['蓝','青','绿'].map(name=>({kind:'add_satellite',...sat(name,' （水） ')}))],
    bud,brewingPool:pool,nextSeasonMemo:'记得窗边的温度',notes:[{nodeId:'glass',text:'玻璃会留下温度。'}],
    rename:[{satelliteId:old.id,name:'退潮的余温'}]}));
  assert.equal(owners(settled).length,2);assert.equal(settled.run.web.satellites[old.id].name,'退潮的余温');
  assert.equal(settled.run.web.buds.length,1);assert.deepEqual(E.readGame(settled).brewingPool,pool);
  assert.equal(E.readGame(settled).nodes.find(n=>n.id==='glass').yumaNote,'玻璃会留下温度。');
  assert.deepEqual(settled.run.whispersThisSlice,[]);assert.equal(settled.run.nextSeasonMemo,'记得窗边的温度');
  const withBud=E.addBud(web,bud);assert.equal(E.addBud(withBud,{...bud,concept:{...bud.concept,name:'第二个'}}),withBud);
  assert.equal(E.addBud(web,{...bud,parentIds:['water','missing']}),web);
});
test('promotion clamps intrinsic weight and uses its requested bridge and companions; lexical duplicates reinforce',()=>{
  const web=after(E.applyChoice(open(),0,{...resolve,satellite:sat('萌芽')}));
  const source=owners(web)[0];
  const grow={kind:'promote',satelliteId:source.id,bridgeZh:'曾经想起',concept:{name:'晚潮',points:{p:1,k:1,m:1}},
    companions:[{name:'潮边',points:{p:1,k:0,m:0}}]};
  const settled=roundTrip(E.advanceSlice(web,{growth:[grow,grow]}));
  const star=Object.values(settled.run.web.nodes).find(n=>n.name==='晚潮');
  assert.equal(total(star.intrinsic),25);assert.ok(Object.values(settled.run.web.edges).some(e=>e.bridgeZh===grow.bridgeZh));
  assert.deepEqual(Object.values(settled.run.web.satellites).filter(s=>s.attachment.starId===star.id).map(s=>s.name),['潮边','晚潮的第一眼']);
  const duplicateProposal = {...grow,concept:{...grow.concept,name:'（水的）'}};
  const duplicate=E.advanceSlice(web,{growth:[duplicateProposal]});
  assert.equal(duplicate.run.web.nodes.water.repeatCount,web.run.web.nodes.water.repeatCount+1);
  assert.equal(duplicate.run.web.satellites[source.id].status,'attached');
  const full=structuredClone(web);for(let i=Object.keys(full.run.web.nodes).length;i<42;i++){
    const id='star-'+i;full.run.web.nodes[id]={...full.run.web.nodes.glass,id,name:id,semanticKey:'star'+i};
  }
  assert.equal(Object.keys(E.advanceSlice(full,{growth:[grow]}).run.web.nodes).length,42);
});
test('a review taken after Turn 2 and restored from disk consumes the same seasonal satellite allowance', () => {
  const initial = E.startNewRun();
  const slice = 33, cap = capOf(slice);
  const state = {...initial, run:{...initial.run, slice, cycle:E.cycleOfV3(slice), seasonBrief:briefOf(slice),
    inspiration:0, vitals:{...initial.run.vitals, hyd:cap, hydCap:cap, press:0, pressCap:cap, basePress:0}}};
  const scene = E.playScene(E.commitAction(state, {kind:'room', room:'pool'}), fork);
  const chosen = E.applyChoice(scene, 0, resolve);
  const reviewed = roundTrip(E.lingerReview(chosen, 'water', '温热的边缘'));
  assert.ok(reviewed.run.review.added > 0);
  assert.equal(reviewed.run.turn.growthQuota.added, reviewed.run.review.added);
  const settled = roundTrip(E.advanceSlice(after(reviewed), {growth:[
    {kind:'add_satellite', ...sat('轻轻想起')}, {kind:'add_satellite', ...sat('第二次想起')},
  ]}));
  assert.equal(Object.values(settled.run.web.satellites).filter(s => s.source === 'review').length, 2);
});
test('waning settlement only grows a repair satellite on the reviewed live star',()=>{
  const before=after(E.applyChoice(open(),0,resolve)),slice=34,cap=capOf(slice);
  const run={...before.run,slice,cycle:E.cycleOfV3(slice),seasonBrief:briefOf(slice),review:{slice,nodeId:'water',kind:'repair_body'},
    turn:{...before.run.turn,growthQuota:{added:0,promoted:false}},vitals:{...before.run.vitals,hyd:cap,press:0,pressCap:cap,hydCap:cap,basePress:0}};
  const state={...before,run}, growth=[{kind:'add_satellite',...sat('越界','light')},{kind:'add_satellite',...sat('修补')},
    {kind:'reinforce',nodeId:'light'},{kind:'promote',satelliteId:owners(before)[0]?.id,concept:bud.concept}];
  const next=E.advanceSlice(state,{growth,bud});assert.equal(next.run.web.buds.length,0);
  const repairs=Object.values(next.run.web.satellites).filter(s=>s.source==='review');
  assert.equal(repairs.length,1);assert.equal(repairs[0].name,'修补');
  assert.equal(next.run.web.nodes.light.repeatCount,run.web.nodes.light.repeatCount);
});
test('the fast lane can abort whispers and replace a live bridge without changing topology or vitals',async()=>{
  const abort=new AbortController();abort.abort();await assert.rejects(new LocalWhisperProvider().reply('水',{},abort.signal),{name:'AbortError'});
  const state=E.startNewRun(),edge=Object.values(state.run.web.edges)[0];
  const next=roundTrip(E.updateEdgeBridge(state,edge.id,'被听见的光'));
  assert.equal(next.run.web.edges[edge.id].bridgeZh,'被听见的光');assert.deepEqual(next.run.vitals,state.run.vitals);
  assert.equal(E.updateEdgeBridge(state,'unknown','回声'),state);
  const invalids=[{nextSeasonMemo:9},{brewingPool:[{id:'a',nodeIds:['missing','water'],note:'纹'}]},{whispersThisSlice:[{input:'x',reply:0}]}];
  for(const patch of invalids)assert.equal(parseGame(JSON.stringify({...state,run:{...state.run,...patch}})),null);
  const bad=structuredClone(state);bad.run.web.nodes.water.yumaNote={};assert.equal(parseGame(JSON.stringify(bad)),null);
});
test('GM reunion decisions respect the cradle, the eligible years and an already awakened crystal',()=>{
  const web=after(E.applyChoice(open(),0,resolve)),slice=15;
  const core={id:'old',runIndex:1,name:'晚潮',isWild:true,isMind:true,soilGene:web.run.web.nodes.glass.soilGene,
    parentAnchors:['水','光'],snapshot:{quote:'我听见了。'},createdAt:2};
  const state={...web,profile:{...web.profile,cabinet:[core]},run:{...web.run,runIndex:2,slice,cycle:E.cycleOfV3(slice),
    cradle:[{coreId:'old',status:'submerged',usedAnchors:[]}]}};
  const next=roundTrip(E.advanceSlice(state,{reunion:{coreId:'old',ready:true}}));
  assert.ok(E.readGame(next).cradle[0].reunionAvailable);
  const awakened={...state,run:{...state.run,cradle:[{coreId:'old',status:'awakened',usedAnchors:[],awakenedNodeId:'glass'}]}};
  assert.equal(E.advanceSlice(awakened,{reunion:{coreId:'old',ready:false}}).run.cradle[0].status,'awakened');
  assert.equal(E.advanceSlice({...state,run:{...state.run,slice:33,cycle:7}},{reunion:{coreId:'old',ready:true}}).run.cradle[0].status,'submerged');
});
test('review uses a supplied local label and model input cannot mutate a committed scene',()=>{
  const base=E.startNewRun(), state={...base,run:{...base.run,slice:33,cycle:7}};
  const next=E.lingerReview(state,'water','仍有潮声');
  assert.ok(Object.values(next.run.web.satellites).some(s=>s.source==='review' && s.name==='仍有潮声'));
  const scene=open(), response=structuredClone(resolve), chosen=E.applyChoice(scene,0,response);
  response.then[0].text='later mutation';
  assert.equal(chosen.run.turn.script.beats[2].choices[0].then[0].text,resolve.then[0].text);
  const tiny=E.applyChoice(scene,0,{...resolve,satellite:{nodeId:'water',concept:{name:'极微',points:{p:Number.MIN_VALUE,k:0,m:0}}}});
  assert.equal(total(owners(roundTrip(tiny))[0].contribution),10);
});
