import { withCarrier, paidCarry } from './carrier-fixture.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/game/engine-v3.ts';
import { parseGame } from '../src/game/save-v3.ts';
import { LocalWhisperProvider } from '../src/game/whisper.ts';
import { briefOf, capOf } from '../src/game/state.ts';
import { drawOutingItem, placement } from '../src/game/outings.ts';
import { readImpact } from '../src/game/action-cost.ts';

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
function atSlice(state, slice) {
  const cap = capOf(slice);
  const run = {...state.run, slice, cycle:E.cycleOfV3(slice), seasonBrief:briefOf(slice),
    vitals:{...state.run.vitals, hyd:cap, hydCap:cap, pressCap:cap, press:Math.min(cap, state.run.vitals.press)}};
  return {...state, run:{...run, inspiration:Math.max(0, E.inspirationSupply(run) - run.inspirationSpent)}};
}
const playRoom = state => E.playScene(E.commitAction(state, {kind:'room', room:'pool'}));
function waningWithDurableStar(slice) {
  const state = atSlice(E.startNewRun(), slice);
  // Keep a decay target alive so newly grown attachments on the instinct stars can be inspected.
  const glass = {...state.run.web.nodes.glass, intrinsic:{p:0,k:4,m:36}, bodyShield:120};
  return {...state, run:{...state.run, web:{...state.run.web, nodes:{...state.run.web.nodes, glass}}}};
}

test('custom replies resolve a live focus, fall back to their local branch, and reject out-of-range branches', () => {
  const office = open({kind:'room', room:'office'});
  const pick = {kind:'custom', text:'想陪她等这束光。'};
  for (const [nodeId, expected] of [[' （光） ', 'light'], ['unknown', 'glass'], [undefined, 'glass']]) {
    const chosen = roundTrip(E.applyChoice(office, pick, {...resolve, nodeId}));
    const turn = chosen.run.turn;
    assert.equal(turn.script.beats[2].choices[turn.choice].nodeId, expected);
    assert.equal(roundTrip(after(chosen)).run.snapshots.at(-1).nodeId, expected);
  }
  const full = E.commitAction(E.startNewRun(), {kind:'room', room:'pool'});
  const script = structuredClone(fork);
  script.beats[2].choices.push({label:'等一会儿', hint:'', nodeId:'light'});
  const scene = E.playScene(full, script);
  assert.equal(E.applyChoice(scene, pick, {...resolve, fixedChoice:2}), scene);
  assert.equal(E.applyChoice(scene, 2, resolve), scene);
});

test('season-end promotion shares one point with a breakthrough, including entry into Cycle 07', () => {
  const web = after(E.applyChoice(open(), 0, {...resolve, satellite:sat('萌芽')}));
  const source = owners(web).find(s => s.name === '萌芽');
  const promotion = {kind:'promote', satelliteId:source.id, concept:{name:'晚潮', points:{p:10,k:8,m:9}}};
  const promote = (state, inspirationDelta = 0) => roundTrip(E.advanceSlice(state, {growth:[promotion], inspirationDelta}));
  const earned = promote(web);
  assert.equal(earned.run.web.satellites[source.id].status, 'promoted');
  assert.equal(earned.run.inspirationBonus, 1);
  assert.equal(earned.run.inspiration, 1);
  assert.equal(E.advanceSlice(earned, {growth:[promotion]}), earned);

  const rewarded = {...web, run:{...web.run, inspiration:3, inspirationBonus:3}};
  const spent = roundTrip(E.addLink(rewarded, 'glass', 'light'));
  const next = promote(spent, 1).run;
  assert.deepEqual([next.inspirationCarried, next.inspirationBonus, next.inspiration], [1,1,2]);
  const absorbed = E.advanceSlice(web, {growth:[{...promotion, concept:{...promotion.concept, name:'水'}}]});
  assert.equal(absorbed.run.web.satellites[source.id].status, 'attached');
  assert.equal(absorbed.run.inspirationBonus, 0);

  const last = roundTrip(atSlice(web, 32));
  const waning = promote(last, 1).run;
  assert.equal(waning.web.satellites[source.id].status, 'promoted');
  assert.deepEqual([waning.cycle, waning.inspirationCarried, waning.inspirationBonus, waning.inspiration], [7,0,1,1]);
});

test('new player links retain their birth slice through retitling, saves and the next season', () => {
  const state = E.selectAir(E.startNewRun(), 'tide');
  const linked = E.addLink(state, 'light', 'glass');
  const edge = Object.values(linked.run.web.edges).find(e => !state.run.web.edges[e.id]);
  assert.equal(edge.bornSlice, state.run.slice);
  const renamed = roundTrip(E.updateEdgeBridge(linked, edge.id, '光贴着玻璃'));
  const scene = E.playScene(E.commitAction(renamed, {kind:'room', room:'pool'}));
  const web = roundTrip(after(E.applyChoice(scene, 0)));
  const currentLinks = s => E.readGame(s).edges.filter(e => e.bornSlice === s.run.slice).map(e => e.id);
  assert.deepEqual(currentLinks(web), [edge.id]);
  const next = roundTrip(E.advanceSlice(web));
  assert.deepEqual(currentLinks(next), []);
  assert.equal(next.run.web.edges[edge.id].bornSlice, state.run.slice);

  const legacy = structuredClone(web);
  delete legacy.run.web.edges[edge.id].bornSlice;
  assert.deepEqual(currentLinks(roundTrip(legacy)), []);
  for (const invalid of [-1, 1.5, '5']) {
    legacy.run.web.edges[edge.id].bornSlice = invalid;
    assert.equal(parseGame(JSON.stringify(legacy)), null);
  }
});

test('external scenes use local protected cameras through replay and place souvenirs at the destination room slot', () => {
  const fresh = E.startNewRun();
  // Reserve the first pool slot with a conch.
  const resident = drawOutingItem('shoal', 'solo', {slice:6, heldItems:[]});
  const unlocked = withCarrier(fresh);
  const state = {...unlocked, run:{...unlocked.run, items:[resident,...unlocked.run.items]}};
  const action = {kind:'outing', dest:'street', mode:'carry'};
  const prelude = paidCarry(state,action.dest);
  const local = E.playScene(prelude);
  const base = local.run.turn.script.outingItem;
  const external = roundTrip(E.playScene(prelude, fork));
  const location = {kind:'outing', dest:'street'};
  assert.equal(external.run.turn.script.id, local.run.turn.script.id);
  assert.deepEqual(E.readGame(external).scene.location, location);
  const souvenir = {...base, name:'纸风车', room:resident.room};
  const chosen = E.applyChoice(external, 0, {...resolve, outingItem:souvenir});
  const settled = roundTrip(after(chosen));
  const memory = settled.run.snapshots.at(-1);
  assert.deepEqual(memory.location, location);
  assert.equal(memory.replay.sceneId, local.run.turn.script.id);
  const item = settled.run.items.at(-1);
  assert.equal(item.room, resident.room);
  assert.deepEqual(item.at, placement(resident.room, 1));
  assert.notDeepEqual(item.at, resident.at);
  assert.deepEqual([item.id,item.templateId,item.dest,item.mode], [base.id,base.templateId,base.dest,base.mode]);
  const sameRoom = E.applyChoice(external, 0, {...resolve, outingItem:{...souvenir, room:base.room}});
  assert.deepEqual(sameRoom.run.turn.script.outingItem.at, base.at);

  const solo = E.playScene(E.commitAction(state, {...action, mode:'solo'}), fork);
  assert.deepEqual(E.readGame(solo).scene.location, {kind:'window'});
  {
    const visit = E.commitAction(atSlice(fresh, 35), {kind:'room', room:'office'});
    const actual = E.playScene(visit, fork);
    const authored = E.playScene(visit);
    assert.ok(authored.run.turn.script.id.startsWith('wane-'));
    assert.equal(actual.run.turn.script.id, fork.id);
    assert.deepEqual(E.readGame(actual).scene.location, {kind:'room',room:'office'});
    assert.deepEqual(E.readGame(authored).scene.location, {kind:'window'});
  }
});

test('Turn 1 resumes without futures and resolves only the played branch, including a custom reply',()=>{
  const scene=roundTrip(open());assert.equal(E.applyChoice(scene,0),scene);
  assert.equal(E.readGame(scene).scene.choices[0].tendency,'gentle');
  const pick={kind:'custom',text:'一起听海。'.repeat(100)};
  const chosen=roundTrip(E.applyChoice(scene,pick,{...resolve,pressureDelta:100,satellite:sat('澜纹')}));
  assert.equal(chosen.run.turn.choice,2);
  assert.equal(chosen.run.turn.script.beats[2].choices[1].then,undefined);
  assert.equal(chosen.run.vitals.press,chosen.run.vitals.basePress);
  assert.equal(after(chosen).run.vitals.press,after(E.applyChoice(scene,pick,{...resolve,pressureDelta:12,satellite:sat('澜纹')})).run.vitals.press);
  const chilled=E.applyChoice(scene,pick,{...resolve,pressureDelta:-111});
  assert.equal(chilled.run.vitals.press,chilled.run.vitals.basePress);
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
test('Turn 3 keeps all valid satellites, pool entries, buds, notes and the memo, and clears the whisper basket', t => {
  const warn = t.mock.method(console, 'warn', () => {});
  const whisper = {input:'听到了吗'.repeat(50),reply:'……听见了。'.repeat(250)};
  const initial = roundTrip(E.recordWhisper(E.startNewRun(),whisper.input,whisper.reply));
  assert.deepEqual(initial.run.whispersThisSlice, [{...whisper,source:'player'}]);
  const scene=E.playScene(E.commitAction(initial,{kind:'room',room:'pool'}),fork);
  const web=roundTrip(after(E.applyChoice(scene,0,{...resolve,satellite:sat('余温')})));
  const old=owners(web)[0], pool=Array.from({length:7}, (_, index) =>
    ({id:'pool-'+index,nodeIds:['glass','pain'],note:'水下留有余温'.repeat(60)}));
  const memo='记得窗边的温度'.repeat(50), note='玻璃会留下温度。'.repeat(50);
  const settled=roundTrip(E.advanceSlice(web,{growth:[{kind:'add_satellite',...sat('坏指向','no-star')},
    ...['蓝','青','绿'].map(name=>({kind:'add_satellite',...sat(name,' （水） ')})),
    {kind:'add_link',from:'光',to:'玻璃',bridgeZh:'光贴着玻璃'}],
    satellites:[sat('深青')], reinforce:['触碰','光'], links:[{from:'water',to:'glass',bridgeZh:'洗过玻璃'}],
    bud,brewingPool:[{...pool[0],nodeIds:['no-star','water']}, ...pool],
    nextSeasonMemo:memo,notes:[{nodeId:'glass',text:note}],
    rename:[{satelliteId:old.id,name:'退潮的余温'}]}));
  assert.equal(owners(settled).length, owners(web).length + 4);
  assert.equal(settled.run.web.satellites[old.id].name,'退潮的余温');
  assert.equal(settled.run.web.nodes.light.repeatCount, web.run.web.nodes.light.repeatCount + 1);
  for (const title of ['光贴着玻璃','洗过玻璃']) {
    const edge = Object.values(settled.run.web.edges).find(edge=>edge.bridgeZh === title);
    assert.equal(edge.bornSlice, web.run.slice);
    assert.equal(edge.bridgeEn, undefined);
  }
  assert.equal(settled.run.inspiration, 0);
  assert.ok(warn.mock.calls.some(call => call.arguments[1].field === 'add_satellite'));
  assert.ok(warn.mock.calls.some(call => call.arguments[1].field === 'brewingPool'));
  assert.equal(settled.run.web.buds.length,1);assert.deepEqual(E.readGame(settled).brewingPool,pool);
  assert.equal(E.readGame(settled).nodes.find(n=>n.id==='glass').yumaNote,note);
  assert.deepEqual(settled.run.whispersThisSlice,[]);assert.equal(settled.run.nextSeasonMemo,memo);
  const withBud=E.addBud(web,bud);
  assert.equal(E.addBud(withBud,{...bud,concept:{...bud.concept,name:'第二个'}}),withBud);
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
  assert.deepEqual(Object.values(settled.run.web.satellites).filter(s=>s.attachment.starId===star.id).map(s=>s.name),['潮边']);
  const duplicateProposal = {...grow,concept:{...grow.concept,name:'（水的）'}};
  const duplicate=E.advanceSlice(web,{growth:[duplicateProposal]});
  assert.equal(duplicate.run.web.nodes.water.repeatCount,web.run.web.nodes.water.repeatCount+1);
  assert.equal(duplicate.run.web.satellites[source.id].status,'attached');
  const full=structuredClone(web);for(let i=Object.keys(full.run.web.nodes).length;i<42;i++){
    const id='star-'+i;full.run.web.nodes[id]={...full.run.web.nodes.glass,id,name:id,semanticKey:'star'+i};
  }
  const companions = Array.from({length:5}, (_, i) => ({name:'潮声'+i,points:{p:10,k:0,m:0}}));
  const expanded = roundTrip(E.advanceSlice(full,{growth:[{...grow, companions}]}));
  const promoted = expanded.run.web.satellites[source.id].promotedTo;
  assert.equal(Object.keys(expanded.run.web.nodes).length,43);
  assert.deepEqual(Object.values(expanded.run.web.satellites).filter(s=>s.attachment.starId===promoted).map(s=>s.name),
    companions.map(c=>c.name));
});
test('a restored Turn 2 can grow review shields independently of its ordinary companion count', () => {
  const state = atSlice(E.startNewRun(), 33);
  const scene = E.playScene(E.commitAction(state, {kind:'room', room:'pool'}), fork);
  const chosen = E.applyChoice(scene, 0, {...resolve, satellite:sat('同季的普通伴星')});
  const online = roundTrip({...chosen, run:{...chosen.run, turn:{...chosen.run.turn, growthQuota:{added:8,promoted:false}}}});
  const reviewed = roundTrip(E.lingerReview(online, 'water', '温热的边缘'));
  assert.equal(reviewed.run.review.added, 2);
  assert.equal(reviewed.run.turn.growthQuota.added, 8);
  const found = state => Object.values(state.run.web.satellites).filter(s=>s.source==='review' && s.status==='attached');
  const next = roundTrip(E.advanceSlice(after(reviewed), {satellites:[sat('轻轻想起'),sat('第二次想起'),sat('第三次想起')]}));
  assert.equal(owners(next).length, 4);
  assert.equal(found(next).length, 2);
  assert.equal(E.lingerReview(next, 'water', '第二回重温'), next);
});
test('explicit Cycle 07 and 08 growth coexists with decay and lets the player spend inspiration', t => {
  const warn = t.mock.method(console, 'warn', () => {});
  for (const slice of [33, 38]) {
    const state = waningWithDurableStar(slice);
    // Start with a season reward. A legacy scene grant in the save must be ignored.
    state.run.inspiration = state.run.inspirationBonus = 1;
    const room = E.commitAction(state, {kind:'room', room:'pool'});
    const scene = E.playScene(room, opening);
    const response = {...closing, afterBeat:0, settlement:{
      inspirationDelta:3, gmNote:'雨还没有停。', reinforce:['光','no-star'],
      satellites:[sat('逆潮一'),sat('逆潮二'),sat('逆潮三'),sat('水','光'),
        {nodeId:'water',concept:{name:'坏权重',points:{p:Infinity,k:0,m:0}}}],
      links:[{from:'light',to:'touch',bridgeZh:'光在指尖晃了一下'}],
    }};
    const closed = roundTrip(E.applyChoice(scene, 0, response));
    const web = roundTrip(after(E.setBeat(closed, 2)));
    assert.equal(web.run.lastDecay.slice, slice);
    assert.ok(web.run.lastDecay.hitNodeIds.length);
    assert.equal(web.run.inspiration, 1);
    assert.equal(web.run.inspirationBonus, 1);
    assert.equal(web.run.turn.growthQuota.added, 3);
    assert.deepEqual(owners(web).map(sat=>sat.name), ['逆潮一','逆潮二','逆潮三']);
    assert.equal(web.run.web.nodes.water.repeatCount, 1);
    assert.equal(web.run.snapshots[0].gmNote, response.settlement.gmNote);
    assert.ok(E.readGame(web).edges.some(edge => edge.bridgeZh === '光在指尖晃了一下' && edge.bornSlice === slice));
    const spent = roundTrip(E.addLink(web, 'water', 'touch'));
    assert.deepEqual([spent.run.inspiration, spent.run.inspirationSpent], [0,1]);
    const inputs = owners(spent).map(sat => ({
      kind:'promote', satelliteId:sat.id, concept:{name:'新' + sat.name,points:{p:15,k:12,m:3}},
    }));
    const next = roundTrip(E.advanceSlice(spent, {growth:[{...inputs[0],satelliteId:'missing'}, ...inputs], inspirationDelta:1}));
    assert.equal(owners(next).filter(sat=>sat.status==='promoted').length, 0);
    assert.deepEqual([next.run.inspirationCarried,next.run.inspirationBonus,next.run.inspiration], [0,1,1]);
    assert.deepEqual(next.run.lastDecay, web.run.lastDecay);
    assert.equal(E.selectAir(next, next.run.air === 'tide' ? 'still' : 'tide').run.inspiration, 1);
  }
  assert.ok(warn.mock.calls.some(call=>call.arguments[1].field==='satellites'));
  assert.ok(warn.mock.calls.some(call=>call.arguments[1].reason==='promotion is closed during waning'));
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
test('GM reunion decisions respect the cradle and an already awakened crystal, including late reunions',()=>{
  const web=after(E.applyChoice(open(),0,resolve)),slice=15;
  const core={id:'old',runIndex:1,name:'晚潮',isWild:true,isMind:true,soilGene:web.run.web.nodes.glass.soilGene,
    parentAnchors:['水','光'],snapshot:{quote:'我听见了。'},createdAt:2};
  const state={...web,profile:{...web.profile,cabinet:[core]},run:{...web.run,runIndex:2,slice,cycle:E.cycleOfV3(slice),
    cradle:[{coreId:'old',status:'submerged',usedAnchors:[]}]}};
  const next=roundTrip(E.advanceSlice(state,{reunion:{coreId:'old',ready:true}}));
  assert.ok(E.readGame(next).cradle[0].reunionAvailable);
  const awakened={...state,run:{...state.run,cradle:[{coreId:'old',status:'awakened',usedAnchors:[],awakenedNodeId:'glass'}]}};
  assert.equal(E.advanceSlice(awakened,{reunion:{coreId:'old',ready:false}}).run.cradle[0].status,'awakened');
  for (const slice of [33,38]) {
    const waiting = roundTrip(E.advanceSlice(atSlice(state,slice),{reunion:{coreId:'old',ready:true}}));
    assert.ok(E.readGame(waiting).cradle[0].reunionAvailable);
    const scene = roundTrip(E.playScene(E.reserveReunion(waiting, 'old')));
    const settled = roundTrip(E.settleSlice(E.applyChoice(scene, 0)));
    assert.equal(settled.run.cradle[0].status,'awakened');
    assert.equal(settled.run.web.nodes[settled.run.cradle[0].awakenedNodeId].name, '晚潮');
    assert.equal(settled.run.lastDecay.slice, slice+1);
  }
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

const option = (label, nodeId = 'light') => ({ label, nodeId, hint: '' });
const ask = (text, choices) => ({ ...line(text), choices });
const opening = { id: 'glass-window', where: '观察窗', beats: [ask('靠近吗？', [option('好')])] };
const continuation = { kind: 'continue', afterBeat: 0, beats: [line('慢一些。'),
  ask('你听见什么？', ['风', '水', '脚步', '雨'].map(label => ({label, hint:''})))] };
const closing = { kind: 'close', afterBeat: 2, beats: [line('听见了。'), line('我也在。')],
  snapshotQuote: '我也在。', journal: { entry: '她一直听着。' } };
const free = { kind: 'custom', text: '是窗外的潮声。' };

test('scene briefs survive reloads and online choices preview fixed room and climate costs', () => {
  const state = E.selectAir(E.startNewRun(), 'tide');
  const action = {kind:'room', room:'office'};
  const paid = E.commitAction(state, action);
  const script = {...opening, beats:[ask('靠近吗？', [
    {label:'好',hint:'抬头',tendency:'gentle'}, {label:'再等会儿',hint:'轻一点',tendency:'guide'},
  ])]};
  const brief = {mood:'雨声很轻', details:[{position:[1,2], silence:null},false]};
  const active = roundTrip(E.playScene(paid, script, brief));
  assert.deepEqual(active.run.turn.sceneBrief, brief);
  brief.details[0].position[0] = 9;
  assert.equal(active.run.turn.sceneBrief.details[0].position[0], 1);
  for (const broken of [[], {date:new Date()}, {nested:[{heat:Infinity}]}]) {
    assert.equal(E.playScene(paid, script, broken), paid);
  }
  const forecast = E.forecastAction(state, action).impact;
  const final = {...paid.run.vitals, press: paid.run.vitals.basePress + Math.round(6 * 1.35 * 1.5)};
  for (const [index, choice] of E.readGame(active).scene.choices.entries()) {
    assert.equal(choice.tendency, script.beats[0].choices[index].tendency);
    assert.deepEqual(choice.impact, readImpact(paid.run.vitals, paid.run.vitals, final));
    assert.deepEqual([choice.impact.hydrationFill, choice.impact.pressureFill], [forecast.hydrationFill, forecast.pressureFill]);
  }
  const response = {...closing, afterBeat:0, settlement:{pressureDelta:12.5}};
  const closed = roundTrip(E.applyChoice(active, {kind:'custom',text:'慢慢来。'.repeat(80)}, response));
  assert.deepEqual(closed.run.turn.sceneBrief, active.run.turn.sceneBrief);
  const settled = roundTrip(E.settleSlice(E.setBeat(closed, 2)));
  assert.equal(settled.run.vitals.press, settled.run.vitals.basePress + Math.round((6+12)*1.35*1.5));
  assert.equal(settled.run.vitals.hyd, paid.run.vitals.hyd);
});

test('late insight still grants its milestone while satellite promotion is closed', () => {
  let state = waningWithDurableStar(36);
  for (let i = 0; i < 3; i++) {
    const end = after(E.applyChoice(playRoom(state), 0));
    const incoming = {...bud, companions:[{name:'熟悉的节奏',points:{p:10,k:0,m:0}}], parentIds:['water','light','touch'], concept:{name:'新蕾'+i,points:{p:12,k:12,m:1}}};
    state = roundTrip(E.advanceSlice(end, {bud:incoming}));
    assert.equal(state.run.web.buds.length, i+1);
    assert.ok(E.readGame(state).buds.every(bud=>bud.available));
  }
  assert.equal(state.run.cycle, 8);
  const id = state.run.web.buds[0].id;
  const reserved = roundTrip(E.reserveBud(state, id));
  const hatched = roundTrip(after(E.applyChoice(E.playScene(reserved), 0)));
  assert.equal(hatched.run.web.buds.find(bud=>bud.id===id).status, 'crystallized');
  assert.equal(hatched.run.inspiration, 1);
  assert.equal(hatched.run.lastDecay.slice, state.run.slice);
  const candidate = Object.values(hatched.run.web.satellites).find(sat=>sat.source==='emergence' && sat.status==='attached');
  const growth = [{kind:'promote',satelliteId:candidate.id,concept:{name:'迟来的回声',points:{p:12,k:8,m:9}}}];
  const next = roundTrip(E.advanceSlice(hatched,{growth,inspirationDelta:1}));
  assert.equal(next.run.web.satellites[candidate.id].status,'attached');
  assert.deepEqual([next.run.inspirationCarried,next.run.inspirationBonus,next.run.inspiration], [0,0,0]);
});

test('staged choices persist their positions and charge only once when the journal and settlement are both ready', async () => {
  const { replayBeats } = await import('../prototype/js/memory-record.js');
  const state = E.startNewRun();
  const start = roundTrip(E.playScene(E.commitAction(state, { kind: 'room', room: 'office' }), opening));
  const continued = roundTrip(E.applyChoice(start, free, continuation));
  assert.equal(continued.run.turn.beat, 1);
  assert.deepEqual(continued.run.vitals, start.run.vitals);
  assert.deepEqual(continued.run.web, start.run.web);
  assert.equal(continued.run.snapshots.length, 0);
  assert.deepEqual(continued.run.turn.decisions, [{ afterBeat: 0, index: 1, label: free.text, custom: true }]);
  assert.equal(E.applyChoice(continued, free, continuation), continued);
  assert.equal(E.applyChoice(continued, 3, closing), continued);
  assert.equal(E.settleSlice(continued), continued);
  const second = roundTrip(E.setBeat(continued, 2));
  assert.equal(E.readGame(second).scene.choices.length, 4);
  const pending = roundTrip(E.applyChoice(second, 3, closing));
  assert.equal(pending.run.turn.beat, 3);
  assert.equal(pending.run.turn.settlement, null);
  assert.equal(E.settleSlice(pending), pending);
  assert.deepEqual(pending.run.vitals, start.run.vitals);
  assert.deepEqual(pending.run.web, start.run.web);
  assert.equal(E.applyChoice(pending, 3, closing), pending);
  const { createGame } = await import('../src/browser/store-v3.ts');
  const store = createGame({initial:pending});
  assert.equal(store.currentMeta.excerpt, '听见了。');
  assert.ok(store.saveSlot('slot-1'));
  assert.ok(store.load('slot-1'));
  assert.equal(store.select(s => E.supplySceneSettlement(s, pending.run.turn, {}) === s), true);
  const result = { nodeId: '（光）', pressureDelta: 4, satellite: sat('雨落在窗上') };
  assert.equal(E.supplySceneSettlement(pending, start.run.turn, result), pending);
  assert.equal(E.supplySceneSettlement(pending, pending.run.turn, {pressureDelta:Infinity}), pending);
  const last = roundTrip(E.setBeat(pending, 4));
  const requested = roundTrip(E.settleSlice(last));
  assert.equal(requested.run.turn.journalRequested, true);
  assert.equal(E.settleSlice(requested), requested);
  assert.equal(E.setBeat(requested, 3), requested);
  assert.equal(E.supplySceneSettlement(requested, pending.run.turn, result), requested, 'a pre-reload result is stale');
  const settled = roundTrip(E.supplySceneSettlement(requested, requested.run.turn, result));
  const early = roundTrip(E.applyChoice(second, 3, { ...closing, settlement:result }));
  assert.equal(E.settleSlice(early), early);
  assert.deepEqual(E.settleSlice(E.setBeat(early, 4)).run.snapshots, settled.run.snapshots);
  assert.equal(settled.run.phase, 'settle');
  assert.equal(settled.run.snapshots.length, 1);
  assert.equal(settled.run.history.length, 1);
  const memory = settled.run.snapshots[0];
  assert.equal(memory.nodeId, 'light');
  assert.equal(memory.quote, closing.snapshotQuote);
  assert.deepEqual(replayBeats(memory.replay).map(b => b.text),
    ['靠近吗？', free.text, '慢一些。', '你听见什么？', '雨', '听见了。', '我也在。']);
  assert.equal(owners(settled).filter(s => s.name === '雨落在窗上').length, 1);
  const neutral = E.settleSlice(E.supplySceneSettlement(last, last.run.turn, {}));
  assert.equal(settled.run.vitals.press - settled.run.vitals.basePress, Math.round((6 + 4 + 3 * .5) * .6 * 1.35));
  assert.equal(neutral.run.vitals.press, neutral.run.vitals.basePress + Math.round(6 * .6 * 1.35));
  assert.equal(E.supplySceneSettlement(settled, requested.run.turn, result), settled);
  assert.equal(E.settleSlice(settled), settled);
});

test('validated open, continue, close and ending text have no beat count limit', () => {
  const prelude = E.commitAction(E.startNewRun(), {kind:'room', room:'pool'});
  for (const n of [1, 12]) {
    const beats = Array.from({length:n}, (_, i) => i === n - 1 ? opening.beats[0] : line('开场' + i));
    const opened = roundTrip(E.playScene(prelude, {...opening, beats}));
    const choice = E.setBeat(opened, n - 1);
    const request = {kind:'continue', afterBeat:n - 1, beats};
    const again = roundTrip(E.applyChoice(choice, 0, request));
    assert.equal(again.run.turn.beat, n);
    assert.equal(E.applyChoice(again, 0, request), again);
    const lastFork = E.setBeat(again, 2 * n - 1);
    const close = E.applyChoice(lastFork, free, {...closing, afterBeat:2 * n - 1,
      beats:Array.from({length:n}, () => line('晚安。')), settlement:{}});
    const end = roundTrip(E.settleSlice(E.setBeat(close, 3 * n - 1)));
    assert.equal(end.run.snapshots[0].replay.beats.length, 3 * n);
  }
  for (const beats of [[], [line(' ')], [opening.beats[0], line('后来。')], [ask('问', [])]]) {
    assert.equal(E.playScene(prelude, {...opening, beats}), prelude);
  }
  const start = E.playScene(prelude, opening);
  for (const response of [{...continuation, beats:[]}, {...closing, afterBeat:0, beats:[]},
    {...closing, afterBeat:0, beats:[opening.beats[0]]}, {...closing, afterBeat:0, journal:{entry:[]}}]) {
    assert.equal(E.applyChoice(start, 0, response), start);
  }
});

test('interactive finale resumes both halves in the theatre and archives one transcript without ordinary seasonal effects', async () => {
  const { replayBeats } = await import('../prototype/js/memory-record.js');
  let state = E.startNewRun();
  while (state.run.phase !== 'summary') {
    const scene = E.playScene(E.commitAction(state, { kind: 'room', room: 'pool' }));
    state = E.advanceSlice(after(E.applyChoice(scene, 0)));
  }
  const selection = { intent:'none', nodeIds:[] };
  // A saved multi-turn finale keeps its original interaction contract.
  state.run.pendingEnding={choice:selection,policyVersion:2,createdAt:123};
  const brief = {intention:'仍在窗边', detail:{voices:['露缇','尤玛']}};
  const active = roundTrip(E.beginEndingScene(state, selection, 123, opening, brief));
  assert.deepEqual(active.run.turn.sceneBrief, brief);
  assert.equal(E.finalizeRun(active, selection, 124), active);
  const next = roundTrip(E.applyChoice(active, 0, continuation));
  const closed = roundTrip(E.applyChoice(E.setBeat(next, 2), free, closing));
  assert.equal(closed.run.ending, null);
  const end = roundTrip(E.settleSlice(E.setBeat(closed, 4)));
  const record = end.run.ending;
  assert.equal(end.run.phase, 'summary');
  assert.equal(end.run.turn, null);
  assert.deepEqual(end.run.history, state.run.history);
  assert.deepEqual(end.run.web, state.run.web);
  assert.deepEqual(end.run.vitals, state.run.vitals);
  assert.deepEqual(end.profile.canonArchive[record.stage.stageId], [record]);
  assert.deepEqual(record.journal, closing.journal);
  assert.equal(record.snapshotQuote, closing.snapshotQuote);
  assert.deepEqual(replayBeats(record).map(b => b.text), ['靠近吗？', '好', '慢一些。', '你听见什么？', free.text, '听见了。', '我也在。']);
  assert.equal(E.settleSlice(end), end);
  const restoredSlot = {...E.setBeat(closed, 4), profile:end.profile};
  assert.deepEqual(E.settleSlice(restoredSlot).profile, end.profile);
  const deferred = roundTrip(E.applyChoice(E.setBeat(next, 2), free, {...closing, settlement:null}));
  const readyToClose = roundTrip(E.setBeat(deferred, 4));
  const waiting = roundTrip(E.settleSlice(readyToClose));
  assert.equal(waiting.run.turn.settlement, null);
  assert.equal(waiting.run.turn.journalRequested, true);
  assert.deepEqual(waiting.run.turn.sceneBrief, brief);
  assert.equal(waiting.run.ending, null);
  assert.equal(E.supplySceneSettlement(waiting, deferred.run.turn, {gmNote:'过时'}), waiting);
  const result = {gmNote:'她在最后一幕留了一盏灯。', inspirationDelta:7, satellites:[sat('不入星图')]};
  const finished = roundTrip(E.supplySceneSettlement(waiting, waiting.run.turn, result));
  assert.deepEqual(finished.run.ending, {...record, gmNote:result.gmNote, runChronicle:finished.run.ending.runChronicle});
  assert.ok(finished.run.ending.runChronicle?.headline.includes(result.gmNote));
  assert.deepEqual(finished.run.web, end.run.web);
  assert.equal(finished.run.inspiration, end.run.inspiration);
  assert.deepEqual(finished.profile.canonArchive[record.stage.stageId], [finished.run.ending]);
  const early = roundTrip(E.supplySceneSettlement(deferred, deferred.run.turn, result));
  assert.equal(early.run.ending, null);
  assert.deepEqual(E.settleSlice(E.setBeat(early, 4)).profile, finished.profile);
  for (const size of [1, 12]) {
    const film = Array.from({length:size}, () => line('余音'));
    assert.deepEqual(roundTrip(E.finalizeRun(state, selection, 123, film)).run.ending.beats, film);
  }
  const archived = structuredClone(end);
  const old = {...record, stage:{...record.stage, stageId:'NORLENS', title:'献给诺伦斯'}};
  delete old.decisions;
  archived.profile.canonArchive.NORLENS = [old];
  archived.run.ending = old;
  assert.deepEqual(roundTrip(archived).run.ending, old);
});

test('old V3 single-choice memories and a paused retired visit survive loading', async () => {
  const { replayBeats } = await import('../prototype/js/memory-record.js');
  const old = E.playScene(paidCarry(withCarrier(),'institute'));
  const paid = old.run.vitals;
  const stored = structuredClone(old);
  stored.run.institute = {reports:{3:'report',5:null,7:null}, supportLevel:1, scrutiny:1};
  stored.run.turn.script.id = 'institute-3';
  const resumed = parseGame(JSON.stringify(stored));
  assert.deepEqual(resumed.run.institute, E.startNewRun().run.institute);
  assert.equal(resumed.run.phase, 'prelude');
  const scene = E.playScene(resumed);
  assert.deepEqual(scene.run.vitals, paid);
  assert.equal(scene.run.turn.script.id, 'outing-institute-carry');
  const chosen = structuredClone(E.applyChoice(scene, 0));
  delete chosen.run.turn.decisions;
  const replay = roundTrip(E.settleSlice(roundTrip(chosen))).run.snapshots.at(-1).replay;
  const legacy = structuredClone(replay);
  delete legacy.decisions;
  assert.deepEqual(replayBeats(legacy), replayBeats(replay));
});
