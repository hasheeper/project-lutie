import { withCarrier, paidCarry } from './carrier-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import * as E from '../src/game/engine-v3.ts';
import { narrativeLink, nodeWord, reserveLink, starMetrics } from '../src/game/concept-graph.ts';
import { loadPlan, remainingFloating } from '../src/game/cognitive-load.ts';
import { entryDelta } from '../src/game/action-cost.ts';
import { drawOutingItem, placement, canCarryItem } from '../src/game/outings.ts';
import { placeOf } from '../src/game/growth.ts';
import { briefOf } from '../src/game/state.ts';
import { parseGame } from '../src/game/save-v3.ts';
import { simulateDecay } from '../src/game/decay-v3.ts';
import { scanLoops } from '../src/game/loops.ts';
import { guardSceneSettlement as guard } from '../src/llm/cognition-guard.ts';
import { compileDirectorContext, compileWhisperContext, compileRoomSceneContext, compileEndingContext, compileWordContext, compileSeasonIncrement, gmItemContext, writerText } from '../src/llm/context.ts';
import { parseWhisper } from '../src/llm/codec.ts';
const start=()=>E.selectAir(E.startNewRun(),'tide');
const next=s=>E.advanceSlice(E.enterWebStep(s),{});
const local=(s,action,rules)=>E.settleSlice(E.applyChoice(E.playScene(action.mode === 'carry' ? paidCarry(s,action.dest,rules) : E.commitAction(s,action,rules)),0));
const pool={kind:'room',room:'pool'};
const pair={from:'light',to:'glass',bridgeZh:'隔窗暖。'};
function closing(s, action, engine=E) {
  let state=engine.playScene(engine.commitAction(s,action,'narrative'));
  const afterBeat=state.run.turn.script.beats.length-1;
  state=engine.setBeat(state,afterBeat);
  return engine.applyChoice(state,0,{kind:'close',afterBeat,beats:[{speaker:'lutie',text:'甜晃。',expression:'calm'}],
    snapshotQuote:'布丁在晃。',journal:{entry:'把布丁端到她面前。'},settlement:null});
}
function settle(s,raw,floor) {
  const {settlement}=guard(s.run,raw);
  return E.settleSlice(E.supplySceneSettlement(s,s.run.turn,settlement),undefined,floor);
}
const saved=s=>parseGame(JSON.stringify(s));
const edges=s=>Object.values(s.run.web.edges);

test('pending has no topology or metrics, survives crossing a season, materializes once on its original id',()=>{
  const a=start(), p=E.addLink(a,'light','glass',undefined,'narrative');
  const e=edges(p).at(-1);
  assert.deepEqual(e,{id:e.id,ends:['glass','light'],status:'pending',createdSlice:a.run.slice});
  assert.equal(p.run.inspirationSpent,a.run.inspirationSpent+1);
  assert.equal(E.addLink(p,'glass','light'),p);
  assert.deepEqual(scanLoops(p.run.web),scanLoops(a.run.web));
  assert.deepEqual(starMetrics(a.run.web,'light'),starMetrics(p.run.web,'light'));
  assert.deepEqual(E.diffAnimations(a,p),[]);
  const end=E.enterWebStep(local(p,pool,'narrative'));
  assert.equal(E.addLink(E.requestSeasonEnd(end),'glass','water',undefined,'narrative').run.web,end.run.web);
  const b=E.advanceSlice(end,{}), ready=closing(b,pool);
  assert.equal(compileSeasonIncrement(b.run).新连线.length,0);
  const duplicate={...pair,from:pair.to,to:pair.from};
  const {settlement,auditLog}=guard(ready.run,{links:[pair],newLinks:[duplicate]});
  assert.equal(settlement.links.length,1);assert.equal(auditLog.length,1);
  const done=settle(ready,{newLinks:[pair]});
  const live=done.run.web.edges[e.id];
  assert.equal(live.status,'live');assert.equal(live.bridgeZh,'隔窗暖');
  assert.equal(live.createdSlice,a.run.slice);assert.equal(live.bornSlice,b.run.slice);
  assert.equal(done.run.inspirationSpent,b.run.inspirationSpent);
  assert.equal(done.run.web.satellites[live.satelliteId].attachment.edgeId,e.id);
  assert.deepEqual(E.diffAnimations(ready,done).find(e=>e.type==='graph_changed').addedEdgeIds,[e.id]);
  assert.deepEqual(compileSeasonIncrement(done.run).新连线.map(x=>x.id),[e.id]);
  assert.equal(guard(done.run,{links:[duplicate]}).settlement.links,undefined);
  assert.equal(narrativeLink(done.run.web,'glass','light','第二次',b.run.slice),done.run.web);
  for (const state of [p,done]) assert.deepEqual(saved(state),JSON.parse(JSON.stringify(state)));
  assert.equal(narrativeLink(a.run.web,'light','glass','新光',5).edges[e.id].createdSlice,5);
  for(const same of [a.run.web,p.run.web]) {
    const w=narrativeLink(same,'glass','light','同季',5);
    assert.equal(w.edges[e.id].bornSlice,w.edges[e.id].createdSlice);
  }
});

test('fifteen still seasons pay alternate base points and bound pending links through reload and air changes',()=>{
  let state=E.startNewRun();
  const advance=s=>saved(next(settle(closing(s,pool),{})));
  while (state.run.slice<15) state=advance(state);
  const pairs=[['glass','light'],['water','glass'],['light','touch'],['glass','touch'],['water','touch']];
  const pending=s=>edges(s).filter(e=>e.status==='pending');
  let received=0;
  for (let slice=15;slice<30;slice++) {
    const {run}=state;
    assert.equal(run.slice,slice);
    assert.equal(run.inspiration-run.inspirationCarried,slice%2);
    received+=run.inspiration-run.inspirationCarried;
    const tide=saved(E.selectAir(state,'tide'));
    assert.equal(tide.run.inspiration,run.inspiration+1);
    state=saved(E.selectAir(tide,'still'));
    assert.equal(state.run.inspiration,run.inspiration);
    const count=pending(state).length;
    const linked=E.addLink(state,...pairs[count],undefined,'narrative');
    if (count===4 || !run.inspiration) assert.equal(linked,state);
    else assert.equal(pending(linked).length,count+1);
    assert.ok(linked.run.inspiration>=0 && linked.run.inspiration<=4);
    state=advance(linked);
  }
  assert.equal(received,8);
  assert.equal(pending(state).length,4);
  // An older web can contain more than four paid links. All five remain editable.
  const web=state.run.web;
  const id='edge-'+web.nextId++;
  web.edges[id]={id,ends:['touch','water'],status:'pending',createdSlice:28};
  state=saved(state);
  assert.equal(pending(state).length,5);
  assert.equal(compileDirectorContext(state).待印证.length,4);
  assert.equal(E.readGame(state).edges.filter(e=>e.status==='pending').length,5);
  assert.equal(E.addLink(state,'pain','glass',undefined,'narrative'),state);
  const four=saved(E.withdrawLink(state,id));
  assert.equal(E.addLink(four,'touch','water',undefined,'narrative'),four);
  const first=pending(four)[0];
  const released=saved(E.withdrawLink(four,first.id));
  assert.equal(released.run.inspiration,state.run.inspiration);
  assert.equal(released.run.inspirationSpent,state.run.inspirationSpent);
  assert.equal(E.withdrawLink(released,first.id),released);
  assert.equal(E.withdrawLink(released,edges(released).find(e=>e.status==='live').id),released);
  const replaced=saved(E.addLink(released,...first.ends,undefined,'narrative'));
  assert.equal(pending(replaced).length,4);
  assert.equal(replaced.run.web.edges[first.id],undefined);
  assert.equal(replaced.run.inspiration,released.run.inspiration-1);
  const locked=E.requestSeasonEnd(E.enterWebStep(settle(closing(replaced,pool),{})));
  assert.equal(E.withdrawLink(locked,pending(locked)[0].id),locked);
});

test('guard conserves 16 integer points, with deterministic ties, zero fallback and strict finite non-negative input',()=>{
  const {run}=start();
  for (const [points,expected] of [[{p:1,k:1,m:1},[6,5,5]],[{p:1,k:2,m:3},[3,5,8]],
    [{p:Number.MAX_VALUE,k:Number.MAX_VALUE,m:0},[8,8,0]],[{p:0,k:Number.MIN_VALUE,m:0},[0,16,0]],
    [{p:0,k:0,m:0},[8,8,0]]]) {
    const accepted=guard(run,{newLinks:[{...pair,points}]}).settlement.links[0];
    assert.deepEqual(Object.values(accepted.points),expected);
    const web=narrativeLink(run.web,accepted.from,accepted.to,accepted.bridgeZh,5,accepted.points);
    const sat=web.satellites[Object.values(web.edges).at(-1).satelliteId];
    assert.deepEqual(Object.values(sat.contribution),expected);assert.equal(sat.shield,2);
  }
  for(const points of [null,{}, {p:1,k:1}, {p:-1,k:1,m:1},{p:NaN,k:0,m:1},{p:1,k:Infinity,m:0}]) {
    const checked=guard(run,{links:[{...pair,points}]});
    assert.equal(checked.settlement.links,undefined);assert.equal(checked.auditLog.length,1);
  }
  const weights=[0,Number.MIN_VALUE,0.1,1,Number.MAX_VALUE];
  for (const p of weights) for (const k of weights) for (const m of weights) {
    const [link]=guard(run,{links:[{...pair,points:{p,k,m}}]}).settlement.links;
    const allocated=Object.values(link.points);
    assert.ok(allocated.every(n=>Number.isInteger(n) && n>=0));
    assert.equal(allocated.reduce((sum,n)=>sum+n,0),16);
  }
  assert.equal(nodeWord('湿凉。'),'湿凉');
  assert.equal(nodeWord('窗外有光，窗前有水，轻轻晃动。'),undefined);
});

test('extinction archives the pending edge; instinct reset preserves it; legacy long text and seed edges round-trip',()=>{
  const s=start(), web=reserveLink(s.run.web,'glass','light',5);
  const before=Object.values(web.edges).at(-1);
  const result=simulateDecay(web,42);
  assert.equal(result.web.edges[before.id].status,'expired');
  assert.ok(!result.report.brokenEdgeIds.includes(before.id));
  const instinct=reserveLink(web,'water','touch',5), id=Object.values(instinct.edges).at(-1).id;
  const reset=simulateDecay({...instinct,nodes:{...instinct.nodes,water:{...instinct.nodes.water,repeatCount:4}}},42);
  assert.ok(reset.report.resetInstinctIds.includes('water'));assert.equal(reset.web.edges[id].status,'pending');
  for (const patch of [{bornSlice:5},{bridgeZh:'偷跑'},{createdSlice:6},{createdSlice:undefined}]) {
    assert.equal(saved({...s,run:{...s.run,web:{...web,edges:{...web.edges,[before.id]:{...before,...patch}}}}}),null);
  }
  const old=structuredClone(s), base=edges(old)[0];base.bridgeZh='暖灯照着书页，指尖按上去，纸也是暖的。';
  for(const status of ['live','broken','split']) {base.status=status;assert.deepEqual(saved(old).run.web.edges[base.id],base);}
});

test('inventory, presentation and first recognition use distinct evidence, per instance and template',()=>{
  const trip={kind:'outing',dest:'street',mode:'solo'};
  const ready = withCarrier();
  const offline=local(ready,{...trip,mode:'carry'}), online=local(start(),trip,'narrative');
  assert.ok(Object.values(offline.run.web.satellites).some(s=>s.catalyst?.targetId==='book'));
  for(const mode of ['solo','carry']) {
    const initial = mode === 'carry' ? ready : start();
    const s=local(initial,{...trip,mode},'narrative');
    assert.equal(s.run.items.length,initial.run.items.length+1);
    assert.deepEqual(s.run.recognitions,initial.run.recognitions);
    assert.equal(Object.values(s.run.web.satellites).some(sat=>sat.catalyst && !initial.run.web.satellites[sat.id]),false);
  }
  const s=next(online), item=s.run.items[0], action={kind:'room',room:'dining',itemId:item.id};
  const empty=closing(s,{...action,itemId:undefined});
  assert.equal(gmItemContext(empty.run)[0].本场展示,false);
  assert.equal(settle(empty,{recognizedItemId:item.id}).run.recognitions,undefined);
  const first=closing(s,action);
  assert.equal(gmItemContext(first.run).find(i=>i.id===item.id).展示经历,'首次');
  assert.match(compileRoomSceneContext(first.run).身边的东西[0],/^Yuma 递到面前的东西：.*琥珀晕/);
  assert.doesNotMatch(compileRoomSceneContext(empty.run).身边的东西[0],/递到面前/);
  assert.equal(guard(first.run,{recognizedItemId:'wrong'}).settlement.recognizedItemId,undefined);
  const done=settle(first,{recognizedItemId:item.id,satellites:[{host:'光',name:'甜晃',p:1,k:0,m:0}]},'floor-1');
  const proof={templateId:item.templateId,itemId:item.id,memoryId:done.run.snapshots.at(-1).id,floorId:'floor-1'};
  assert.deepEqual(done.run.recognitions,[proof]);assert.deepEqual(saved(done).run.recognitions,[proof]);
  assert.equal(done.run.web.nodes.pudding?.alive,true);
  assert.deepEqual(done.run.web.nodes.pudding.intrinsic,{p:10,k:20,m:0});
  assert.ok(Object.values(done.run.web.edges).some(e=>e.status==='live' && e.ends.includes('pudding') && e.ends.includes('water')));
  assert.ok(done.run.history.at(-1).gained.includes('pudding'));
  assert.equal(done.run.history.at(-1).presentedItemId,item.id);
  const again=closing(next(done),action);assert.equal(gmItemContext(again.run)[0].展示经历,'再次');
  assert.deepEqual(settle(again,{recognizedItemId:item.id,satellites:[{host:'光',name:'水',p:2,k:0,m:0}]}).run.recognitions,[proof]);
  const twin={...item,id:'second-cup'};
  const other=E.commitAction({...next(done),run:{...next(done).run,items:[item,twin]}},{...action,itemId:twin.id},'narrative');
  const twinInfo=gmItemContext(other.run).find(i=>i.id===twin.id);
  assert.equal(twinInfo.展示经历,'首次');assert.equal(twinInfo.已认识,true);
  const prism={...item,templateId:'lamp-prism',id:'prism-one',room:'living',name:'橱窗的七色小棱镜'};
  const lens={...prism,templateId:'field-scope',id:'prism-two',name:'屋顶的观天镜片'};
  const knownPrism={...first.run,items:[prism,lens],recognitions:[{...proof,templateId:prism.templateId,itemId:prism.id}],
    turn:{...first.run.turn,target:'living',itemId:lens.id,presentedItemId:lens.id}};
  const lensInfo=gmItemContext(knownPrism).find(i=>i.id===lens.id);
  assert.equal(lensInfo.已认识,false);assert.equal(lensInfo.展示经历,'首次');
  const prismView=JSON.stringify(compileRoomSceneContext(knownPrism));
  assert.match(prismView,/棱镜/);assert.doesNotMatch(prismView,/观天镜片/);
  const legacy={...first.run,history:[...first.run.history,{slice:first.run.slice-1,room:'dining'}]};
  assert.equal(gmItemContext(legacy)[0].展示经历,'unknown');
  const unseen=local(next(offline),{kind:'room',room:'living'},'narrative');
  assert.equal(unseen.run.history.at(-1).presentedItemId,null);assert.deepEqual(unseen.run.recognitions,offline.run.recognitions);
  assert.ok(!unseen.run.turn.script.id.startsWith('item-'));
  const wet={...s,run:{...s.run,items:[{...item,room:'pool'}]}};
  assert.equal(E.commitAction(wet,{...action,room:'pool'},'narrative').run.turn.presentedItemId,item.id);
  assert.equal(E.commitAction({...wet,run:{...wet.run,cycle:7}},{...action,room:'pool'},'narrative').run.turn.presentedItemId,null);
  const secret={...first.run,turn:{...first.run.turn,sceneBrief:{direction:item.name,debug:'secret'}},
    whispersThisSlice:[{input:item.name,reply:'布丁'}]};
  const views=[compileRoomSceneContext(secret),compileWordContext(secret,['water']),compileWhisperContext(secret,'dining','布丁'),
    compileEndingContext({run:secret},{title:'回望布丁',keySnapshots:[{quote:item.name}],toneGuardrail:'布丁',visualTheme:'海'})];
  for(const view of views) assert.doesNotMatch(JSON.stringify(view),/布丁|pudding|caramel-cup|secret/);
  assert.match(JSON.stringify(views[0]),/琥珀晕/);
  assert.match(JSON.stringify(compileRoomSceneContext(again.run)),/布丁/);
  const lost={...again.run,cycle:7,web:{...again.run.web,nodes:{...again.run.web.nodes,pudding:{alive:false,name:'布丁'}}}};
  const {已经想不起的词,...positive}=compileRoomSceneContext(lost);
  assert.ok(已经想不起的词.includes('布丁'));assert.doesNotMatch(JSON.stringify(positive),/布丁/);
  assert.equal(parseWhisper('<lutie>布丁</lutie>').text,'布丁');
});

test('old first-slice V3 checkpoint runs all 42 offline seasons; the ten late tides stay on settlement',()=>{
  const old=E.startNewRun();
  let s=saved({...old,run:{...old.run,slice:1,cycle:1,seasonBrief:briefOf(1)}});
  const tides=[];
  for(let slice=1;slice<=42;slice++) {
    assert.equal(s.run.slice,slice);
    const settled=local(s,pool);
    if(settled.run.lastDecay?.slice===slice) tides.push(slice);
    s=saved(E.advanceSlice(E.enterWebStep(settled)));
    assert.ok(s);
  }
  assert.equal(s.run.phase,'summary');
  assert.equal(s.run.snapshots.length,42);
  assert.deepEqual(tides,Array.from({length:10},(_,i)=>33+i));
});

test('reverse or repeated attempts at an occupied pair keep spare inspiration intact in both modes',()=>{
  const s=start(), budget={...s,run:{...s.run,inspirationBonus:3,inspiration:4}};
  const p=E.addLink(budget,'light','glass',undefined,'narrative');
  assert.equal(p.run.inspiration,3);
  for(const rules of [undefined,'narrative'])
    for(const [a,b] of [['glass','light'],['light','glass'],['light','light'],['unknown','glass'],['water','light']])
      assert.equal(E.addLink(p,a,b,undefined,rules),p);
  const end=E.requestSeasonEnd(E.enterWebStep(local(p,pool)));
  assert.ok(end.run.inspiration>0);
  assert.equal(E.addLink(end,'touch','water',undefined,'narrative'),end);
});

test('static, Vite distribution and installed server share verified bytes and deterministic state, view and diff at each action',async()=>{
  const root=new URL('../',import.meta.url), pack=new URL('dist-koma/lutie.koma-app/',root);
  const manifest=JSON.parse(await readFile(new URL('manifest.json',pack)));
  const shared=manifest.entries.shared;
  const prefix='prototype/js/runtime/';
  for (const name of ['game/engine-v3.js','game/view-v3.js','game/save-v3.js','llm/codec.js']) assert.ok(shared[prefix+name]);
  for(const [name,digest] of Object.entries(shared)) for(const base of [pack,root,new URL('dist/',root)]) {
    assert.equal(createHash('sha256').update(await readFile(new URL(name,base))).digest('hex'),digest,name);
  }
  const [a,b]=await Promise.all([root,pack].map(base=>import(new URL(prefix+'game/engine-v3.js',base))));
  const applied=await import(new URL('server/index.mjs',pack));
  let left=a.startNewRun(), right=applied.extension.initial().game;
  for(const step of [(e,s)=>e.selectAir(s,'tide'),(e,s)=>e.addLink(s,'light','glass',undefined,'narrative'),
    (e,s)=>e.commitAction(s,{kind:'outing',dest:'street',mode:'solo'},'narrative'),(e,s)=>e.playScene(s),
    (e,s)=>e.applyChoice(s,0),(e,s)=>e.settleSlice(s),(e,s)=>e.enterWebStep(s),(e,s)=>e.advanceSlice(s,{}),
    (e,s)=>closing(s,{kind:'room',room:'dining',itemId:s.run.items[0].id},e),
    (e,s)=>e.settleSlice(e.supplySceneSettlement(s,s.run.turn,{links:[pair],recognizedItemId:s.run.items[0].id}),undefined,'floor-parity')]) {
    const l=step(a,left),r=step(b,right);
    assert.deepEqual(l,r);assert.deepEqual(a.readGame(l),b.readGame(r));assert.deepEqual(a.diffAnimations(left,l),b.diffAnimations(right,r));
    left=l;right=r;
  }
  assert.ok(right.run.recognitions[0].floorId);
  for (const rel of [
    'prototype/index.html',
    'prototype/js/runtime/system-panel.js',
    'prototype/js/runtime/hosted/bridge-client.js',
    'prototype/js/runtime/audio/core/worklets/dattorro-reverb.js',
    'prototype/vendor/lxgw-wenkai-screen-1.7.0/lxgwwenkaigbscreen.css',
    'prototype/vendor/koma-live/player.js',
    'prototype/works/lutie/koma-work.json',
    'design-studio/overview.js',
    'design-studio/space.mjs',
    'design-studio/vendor/three.module.js',
    'references/audio/music/title-raindrop.webm',
    'references/game-hud/portrait-transparent.webp',
    'references/game-hud/guests/researcher.webp',
    'references/game-hud/guests/courier.webp',
    'references/game-hud/guests/vendor.webp',
    'references/game-hud/guests/felinid.webp',
    'references/game-hud/guests/envoy.webp',
    'references/game-hud/backgrounds/observation/plates.json',
    'references/game-hud/title/title-loop.webm',
    'presentation/cover.webp',
  ]) {
    await access(new URL(rel, pack));
  }
  const hudEntries = await readdir(new URL('references/game-hud', pack), { recursive: true });
  assert.ok(!hudEntries.some(name => /\.(png|psd)$/i.test(name)), 'standalone pack should omit unreferenced PNG/PSD drafts');
  await assert.rejects(() => access(new URL('prototype/studio-shots.html', pack)));
  await assert.rejects(() => access(new URL('prototype/works/lutie/slices/.rig-draft.json', pack)));
});

test('room entry pays hydration only and room stimulus follows climate at settlement',()=>{
  const run={...start().run,seasonBrief:{modifiers:{}}};
  const deltas={
    pool:[[100,0],[100,0],[100,0]], wetdeck:[[24,2],[24,3],[24,4]],
    office:[[-18,5],[-6,8],[-12,12]], bedroom:[[-24,0],[-8,0],[-16,0]],
    support:[[-21,8],[-7,14],[-14,20]],
    living:[[-33,3],[-11,5],[-22,8]], dining:[[-33,3],[-11,5],[-22,8]],
  };
  for (const [room,expected] of Object.entries(deltas)) {
    assert.deepEqual(['still','mist','tide'].map(air=>{
      const current={...run,air};
      const fee=entryDelta(current,{kind:'room',room});
      assert.equal(fee.press,undefined);
      return [fee.hyd,remainingFloating(loadPlan(current,room))];
    }),expected,room);
  }
  assert.equal(placeOf('bedroom'),'living');
  assert.equal(placeOf('wetdeck'),'living');
  const mist={...run,air:'mist',research:{claimed:['local_mist_seat']},seasonBrief:{modifiers:{poolRefillBonus:8,shoreHydMul:1.5}}};
  assert.equal(entryDelta(mist,{kind:'room',room:'wetdeck'}).hyd,24);
  assert.equal(entryDelta(mist,{kind:'room',room:'bedroom'}).hyd,-10);
  for (const hydCap of [70,55,40]) {
    const state={run:{...run,vitals:{...run.vitals,hyd:0,hydCap}}};
    const allowed=room=>E.forecastAction(state,{kind:'room',room}).allowed;
    assert.equal(allowed('office'),hydCap>=55);
    assert.equal(allowed('bedroom'),false);
    assert.equal(allowed('wetdeck'),true);
  }
});

test('cross-room presentation preserves the original shelf, save, replay and recognition evidence',()=>{
  const items=[];
  for (const dest of ['shoal','street','institute']) for (const mode of ['solo','carry']) {
    for (;;) {
      const item=drawOutingItem(dest,mode,{slice:5,heldItems:items});
      if (items.some(i=>i.templateId===item.templateId)) break;
      items.push(item);
    }
  }
  assert.equal(items.length,20);
  for (const [room,ids,at] of [
    ['wetdeck',['ocean-shell','glass-float','ether-sand','sound-box','nacre-shell','waterproof-marker'],[-2.30,0.73,0.175]],
    ['bedroom',['lamp-prism','picture-leaf','field-scope','herbarium-press','moisture-blanket'],[5.82,0.60,2.66]],
  ]) {
    assert.deepEqual(placement(room,0),at);
    const state=structuredClone(start());
    state.run.items=structuredClone(items);
    for (const item of items) {
      const action={kind:'room',room,itemId:item.id};
      assert.equal(canCarryItem({...item,templateId:undefined},room),item.room===room);
      assert.equal(canCarryItem(item,item.room),true);
      assert.equal(E.forecastAction(state,action).allowed,ids.includes(item.templateId));
      if (!ids.includes(item.templateId)) {
        assert.equal(E.commitAction(state,action,'narrative'),state);
        continue;
      }
      const first=saved(closing(state,action));
      assert.equal(first.run.turn.presentedItemId,item.id);
      const object=compileRoomSceneContext(first.run).身边的东西.find(s=>s.includes('递到面前'));
      assert.ok(object && !object.includes(item.name));
      assert.equal(gmItemContext(first.run).find(i=>i.id===item.id).展示经历,'首次');
      const done=saved(settle(first,{recognizedItemId:item.id},'proof'));
      assert.deepEqual(done.run.items,items);
      assert.equal(done.run.history.at(-1).presentedItemId,item.id);
      assert.deepEqual(done.run.snapshots.at(-1).location,{kind:'room',room});
      const again=closing(next(done),{...action,room:item.room});
      const fact=gmItemContext(again.run).find(i=>i.id===item.id);
      assert.equal(fact.展示经历,'再次');
      assert.equal(fact.已认识,true);
      const visible = compileRoomSceneContext(again.run).身边的东西;
      assert.ok(visible.some(s=>s.includes(writerText(again.run,item.name))),item.name+' / '+visible.join(' · '));
    }
  }
});
