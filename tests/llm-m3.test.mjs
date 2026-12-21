import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/game/engine-v3.ts';
import { addSatellite } from '../src/game/concept-graph.ts';
import { playSample } from '../prototype/js/v3-play-samples.js';
import { parseGame } from '../src/game/save-v3.ts';
import { createGame } from '../src/browser/store-v3.ts';
import { createStarWords } from '../prototype/js/star-words.js';

function playTo(slice) {
  let state = E.startNewRun();
  while (state.run.slice < slice && state.run.phase !== 'summary') {
    const opened = E.playScene(E.commitAction(state, {kind:'room', room:'pool'}));
    state = E.advanceSlice(E.enterWebStep(E.settleSlice(E.applyChoice(opened, 0))));
  }
  return state;
}
const line = {speaker:'lutie', expression:'calm', text:'这次，我记得。'};
const open = {id:'last', where:'窗边', beats:[{...line, choices:[{label:'留下',hint:''}]}]};
const choice = {intent:'keep', nodeIds:[]};
function lampSummary() {
  const state=playTo(43);
  const {web}=state.run;
  web.nodes.home={...web.nodes.water,id:'home',name:'依恋',semanticKey:'依恋',isInstinctBase:false,role:'fruit'};
  web.fruitMaturedAt.home=28;
  return state;
}
const restored = s => parseGame(JSON.stringify(s));

test('only newly grown surviving review satellites receive the requested name', () => {
  let state = playSample('decay-buds').initial;
  const web = addSatellite(state.run.web,'reflection',{name:'旧的重温',points:{p:10,k:0,m:0}},'review');
  state = {...state,run:{...state.run,web}};
  const oldId = Object.keys(web.satellites).at(-1);
  const reviewed = E.lingerReview(state,'reflection');
  const ids = reviewed.run.review.satelliteIds;
  assert.equal(ids.length,1);
  const {satelliteIds,...oldReview} = reviewed.run.review;
  const legacy = restored({...reviewed,run:{...reviewed.run,review:oldReview}});
  assert.ok(legacy);
  assert.equal(E.updateReviewLabel(legacy,satelliteIds,'迟到'),legacy);
  const foreign = Object.values(web.satellites).find(s=>s.source !== 'review');
  assert.equal(restored({...reviewed,run:{...reviewed.run,review:{...oldReview,satelliteIds:[foreign.id]}}}),null);
  const next = E.updateReviewLabel(restored(reviewed),[...ids,oldId],'凉意');
  assert.equal(next.run.web.satellites[oldId].name,'旧的重温');
  assert.equal(next.run.web.satellites[ids[0]].name,'凉意');
  assert.equal(next.run.web.satellites[ids[0]].shield,reviewed.run.web.satellites[ids[0]].shield);
  assert.equal(E.updateReviewLabel(next,ids,'凉意'),next);
  const lost = {...next,run:{...next.run,web:{...next.run.web,satellites:{...next.run.web.satellites,
    [ids[0]]:{...next.run.web.satellites[ids[0]],status:'lost'}}}}};
  assert.equal(E.updateReviewLabel(lost,ids,'迟到'),lost);
});

test('pending finale survives summary reload and clears exactly once on either opening', () => {
  const state = lampSummary();
  const reserved = restored(E.reserveEnding(state,choice,321));
  assert.deepEqual(reserved.run.pendingEnding,{choice,policyVersion:3,createdAt:321,allowLutieSpeech:true,
    endingGenre:'dialogue',tier:E.previewEnding(state,choice).tier,location:{kind:'room',room:'wetdeck'}});
  const cached = restored(E.cacheEndingBrief(reserved,{tone:'轻'}));
  const theatre = restored(E.beginEndingScene(cached,choice,321,open));
  assert.equal(theatre.run.pendingEnding,undefined);
  assert.deepEqual(theatre.run.turn.sceneBrief,{tone:'轻'});
  assert.equal(E.finalizeRun(cached,choice,322),cached);
  const end = restored(E.finalizeRun(cached,choice,321));
  assert.equal(end.run.pendingEnding,undefined);
  assert.equal(end.run.ending.completedAt,321);
  assert.equal(E.finalizeRun(end,choice,321),end);
  const bad = {...state.run.pendingEnding,choice,createdAt:-5};
  assert.equal(restored({...state,run:{...state.run,pendingEnding:bad}}),null);
  const first=E.startNewRun();
  assert.equal(restored({...first,run:{...first.run,pendingEnding:cached.run.pendingEnding}}),null);
});

const config = {mode:'online',providers:[{id:'p',name:'测试',protocol:'openai',baseUrl:'https://example.test',apiKey:'fixture',model:'m'}],
  slots:Object.fromEntries(['fast','gm','writer'].map(role=>[role,{providerId:'p',model:role}])),stylePrompt:'',regexRules:[]};
const briefText='<scene_brief>{"focus":"水","relatedStars":["水"],"direction":"水声","tone":"静"}</scene_brief>';
const forkText='<beat speaker="lutie">水声。</beat><choices>[{"label":"留下","hint":"一起听"}]</choices>';
const closeText='<beat speaker="lutie">风正路过。</beat><snapshot>风正路过。</snapshot><journal>她听见了。</journal>';
const reply = content => Response.json({choices:[{message:{content}}]});
const tick = () => new Promise(resolve=>setTimeout(resolve,4));
async function until(check) {
  for (let n=0;n<200;n++) { if (check()) return; await tick(); }
  assert.fail('operation did not settle');
}

test('short words and ending note require their own nonempty blocks; growth cannot enter a finale', async () => {
  const {parseEdgeText,parseReviewWord,parseEndingArchiveNote} = await import('../src/llm/parser.ts');
  assert.equal(parseEdgeText('<edge_text>彼此听见</edge_text>'),'彼此听见');
  assert.equal(parseReviewWord('<review_word>余音</review_word>'),'余音');
  for (const text of ['','<edge_text> </edge_text>','<edge_text><beat>余音</beat></edge_text>'])
    assert.throws(()=>parseEdgeText(text),SyntaxError);
  assert.throws(()=>parseReviewWord('<edge_text>余音</edge_text>'),SyntaxError);
  assert.deepEqual(parseEndingArchiveNote('<scene_settle>{"gmNote":"留灯","inspirationDelta":12}</scene_settle>'),{gmNote:'留灯'});
  assert.throws(()=>parseEndingArchiveNote('<scene_settle>{"gmNote":" "}</scene_settle>'),SyntaxError);
});

test('late shot is stable from prelude to replay, and retired lookback cannot replace ordinary dialogue', async () => {
  const {sceneLocation}=await import('../src/game/scenes-v3.ts');
  const {compileRoomSceneContext}=await import('../src/llm/context.ts');
  const state=playTo(42);
  const base=E.commitAction(state,{kind:'room',room:'pool'});
  const deck=E.commitAction(state,{kind:'room',room:'wetdeck'});
  const deckScript={...open,id:'wetdeck-42',where:'浅水平台'};
  const deckScene=E.playScene(E.cacheSceneBrief(deck,{tone:'静'}),deckScript);
  assert.equal(deckScene.run.turn.script.id,'wetdeck-42');
  assert.equal(E.canRecallAtWindow(deckScene.run),false);
  for (const {run} of [deck,deckScene]) {
    assert.deepEqual(sceneLocation(run.turn,8),{kind:'room',room:'wetdeck'});
    assert.equal(compileRoomSceneContext(run).地点,'浅水平台');
    assert.equal(compileRoomSceneContext(run).原本想去,undefined);
  }
  const authored=E.playScene(deck);
  assert.match(authored.run.turn.script.id,/^wane-/);
  assert.equal(compileRoomSceneContext(authored.run).原本想去,'浅水平台');
  const scene=E.playScene(E.cacheSceneBrief(base,{tone:'静'}),open);
  assert.deepEqual(sceneLocation(base.run.turn,8),{kind:'window'});
  assert.equal(compileRoomSceneContext(base.run).地点,'主水池');
  const response={kind:'close',afterBeat:0,beats:[line],snapshotQuote:line.text,journal:{entry:'听到了。'},settlement:{}};
  const narrated=E.applyChoice(scene,{kind:'custom',text:E.LOOKBACK_INTENT},response);
  assert.equal(narrated.run.caseRecalled,false);
  const recalled=E.applyLookbackChoice(scene,response);
  assert.equal(recalled,scene);
  const sealed=E.settleSlice(narrated);
  assert.deepEqual(sealed.run.snapshots.at(-1).location,{kind:'window'});
  assert.equal(sealed.run.snapshots.at(-1).replay.decisions[0].label,E.LOOKBACK_INTENT);
  assert.equal(sealed.run.lastDecay.slice,42);
});

test('online insight and reunion keep their event identity, memories and one deterministic effect', async t => {
  const {compileRoomSceneContext}=await import('../src/llm/context.ts');
  const {runSceneOpeningBrief}=await import('../src/llm/gm-agent.ts');
  const state=playTo(33), web=state.run.web;
  const core={id:'previous',runIndex:1,name:'潮声',isWild:true,isMind:true,soilGene:web.nodes.water.soilGene,
    parentAnchors:['水','光'],snapshot:{quote:'只有档案知道的旧对话'},createdAt:3};
  const reunion={...state,profile:{...state.profile,cabinet:[core]},run:{...state.run,runIndex:2,
    cradle:[{coreId:core.id,status:'ready_to_awaken',usedAnchors:[]}]}};
  const coming=E.reserveReunion(reunion,core.id);
  let gm;
  t.mock.method(globalThis,'fetch',async(_,init)=>{gm=JSON.parse(JSON.parse(init.body).messages[1].content);return reply(briefText);});
  await runSceneOpeningBrief(config,coming);
  assert.equal(gm.晶核.snapshot.quote,core.snapshot.quote);
  assert.ok(gm.当下活锚点.includes('水'));
  const writer=JSON.stringify(compileRoomSceneContext(E.cacheSceneBrief(coming,{focus:core.name,relatedStars:['水',core.id],
    direction:core.snapshot.quote,tone:core.name,archiveId:core.id}).run));
  assert.ok(!writer.includes(core.snapshot.quote) && !writer.includes(core.id));
  const wanted={parentIds:['water','light'],concept:{name:'轻碰',points:{p:20,k:10,m:2}},theme:'两束光靠近'};
  const planted=E.addBud({...state,run:{...state.run,phase:'web_step'}},wanted);
  const bud=planted.run.web.buds.at(-1);
  const reserved=E.reserveBud({...planted,run:{...planted.run,phase:'brief'}},bud.id);
  assert.deepEqual(compileRoomSceneContext(reserved.run).顿悟.亲星,['水','光']);
  for (const [pre,id] of [[coming,'reunion-'+core.id],[reserved,bud.eventId]]) {
    const playing=E.playScene(E.cacheSceneBrief(pre,{tone:'静'}),open);
    assert.equal(playing.run.turn.script.id,id);
    const closed=E.applyChoice(playing,0,{kind:'close',afterBeat:0,beats:[line],snapshotQuote:'新词',journal:{entry:'记下了'},settlement:{}});
    const done=E.settleSlice(closed);
    assert.equal(done.run.lastDecay.slice,pre.run.slice);
    assert.equal(E.settleSlice(done),done);
    if (pre===coming) assert.equal(done.run.cradle[0].status,'awakened');
    else assert.equal(done.run.web.buds.at(-1).status,'crystallized');
  }
});

async function flowFor(initial, action='default') {
  const {createSeasonFlow}=await import('../prototype/js/season-flow.js');
  const game=createGame({initial}); game.setConfig(config);
  const stage={dataset:{route:'manual'}}, failures=[];
  const gate={record(){},recover:async (_,id,input)=>{failures.push(input);return action;}};
  const presence={showTransition:()=>({hide(){},freeze(){},activity(){}}),showDialogLoading(){},clearDialogLoading(){},hide(){}};
  const flow=createSeasonFlow({store:{get:()=>'observe'},AgentPresence:presence},game,gate,stage);
  return {game,flow,stage,failures,run:()=>game.select(s=>s.run)};
}
test('sealing reload skips cached GM, and each of the three default paths preserves its own progress',async t=>{
  const summary=lampSummary(), queue=[];
  t.mock.method(globalThis,'fetch',async()=>{
    assert.ok(queue.length,'unexpected model request');
    const value=queue.shift(); return value ? reply(value) : new Response('',{status:503});
  });
  const a=await flowFor(summary);
  queue.push(briefText,null);
  await a.flow.beginEnding(choice,111);
  assert.equal(a.run().turn.sceneBrief.localEnding,true);
  a.game.update(s=>E.setBeat(s,s.run.turn.script.beats.length-1));
  await a.flow.pick({kind:'close'});
  const closing=a.run().turn.script;
  a.game.update(s=>E.setBeat(s,closing.beats.length+closing.exitChoice.then.length-1));
  a.game.update(E.settleSlice);
  assert.equal(a.run().ending.completedAt,111);
  assert.deepEqual(a.run().ending.beats,a.run().ending.stage.fallbackBeats);
  const cached=restored(E.cacheEndingBrief(E.reserveEnding(summary,choice,112),{tone:'静'}));
  const b=await flowFor(cached); queue.push(forkText,forkText,null);
  await b.flow.beginEnding(choice,112);
  await b.flow.pick(0);
  await b.flow.pick({kind:'custom',text:'还在。'});
  const branch=b.run().turn.script.beats.at(-1).choices[b.run().turn.choice];
  assert.deepEqual(branch.then,E.previewEnding(summary,choice).fallbackBeats);
  b.game.update(s=>E.setBeat(s,s.run.turn.script.beats.length+branch.then.length-1));
  b.game.update(E.settleSlice);
  assert.deepEqual(b.run().ending.decisions.map(d=>d.label),['留下','还在。']);
  const c=await flowFor(cached); queue.push(forkText,closeText,null);
  await c.flow.beginEnding(choice,112); await c.flow.pick(0);
  c.stage.dataset.route='play'; c.flow.sync(); await tick();
  assert.equal(c.failures.length,0);
  c.game.update(E.settleSlice);
  await until(()=>c.run().ending);
  assert.equal(c.run().ending.gmNote,undefined);
  assert.equal(c.run().ending.beats.at(-1).text,'风正路过。');
  assert.deepEqual(c.run().web,summary.run.web);
  assert.deepEqual(c.run().history,summary.run.history);
  assert.equal(c.failures.length,1);assert.deepEqual(queue,[]);
});

function wordChart(storage) {
  const initial = playSample('decay-buds').initial;
  const game = createGame({initial:{...initial,run:{...initial.run,inspirationBonus:3,inspiration:3}},storage});
  assert.ok(game.setConfig(config));
  const run = () => game.select(s => s.run);
  const gate = {pending:false, action:'retry', calls:[], async recover(...args) {
    this.calls.push(args[2]);
    return this.action;
  }};
  const notice = {addEventListener(_,click) { this.click = click; }};
  const words = createStarWords(game,gate);
  words.attach(notice);
  function review() {
    game.update(s => E.lingerReview(s,'reflection'),true);
    const ids=run().review.satelliteIds;
    words.review('reflection',ids);
    return ids;
  }
  return {game,gate,run,words,notice,review};
}

test('word failures queue on the chart, yield to the main dialog and retry only the missing write', async t => {
  const data = new Map();
  let writable = true, requests = 0;
  const storage = {getItem:k=>data.get(k) ?? null,removeItem:k=>data.delete(k),setItem(k,v) {
    if (!writable) throw Error('disk full');
    data.set(k,v);
  }};
  const {game,gate,run,notice,review} = wordChart(storage);
  t.mock.method(globalThis,'fetch',async () => {
    requests++;
    return requests === 1 ? new Response('',{status:503}) : reply('<review_word>微凉</review_word>');
  });
  const ids=review();
  await until(()=>!notice.hidden);
  gate.pending = true;
  await notice.click();
  assert.deepEqual(gate.calls,[]);
  gate.pending = false;
  writable = false;
  gate.action = 'retry';
  await notice.click();
  assert.equal(game.saveFailed,true);
  assert.equal(notice.hidden,false);
  writable = true;
  await notice.click();
  assert.equal(requests,2);
  assert.equal(notice.hidden,true);
  assert.deepEqual(ids.map(id => run().web.satellites[id].name),['微凉','微凉']);
  assert.equal(run().inspirationSpent,0);
  assert.deepEqual(gate.calls,['温习短词','温习短词']);
});

test('same-slice load, target loss and confirmed season end discard late star words and failed notices', async t => {
  let resolve, fetchSignal;
  t.mock.method(globalThis,'fetch',(_,init) => {
    fetchSignal = init.signal;
    return new Promise(done => { resolve=done; });
  });
  for (const change of ['load','target','season']) {
    const {game,run,gate,notice,review}=wordChart();
    const ids=review();
    const label=run().web.satellites[ids[0]].name;
    await until(()=>Boolean(resolve));
    if (change === 'load') {
      assert.ok(game.saveSlot('slot-1') && game.load('slot-1'));
    } else if (change === 'target') {
      game.update(s=>({...s,run:{...s.run,review:null}}));
    } else {
      game.update(s=>E.enterWebStep(E.settleSlice(E.applyChoice(E.playScene(E.commitAction(s,{kind:'room',room:'pool'})),0))));
      assert.equal(run().phase,'web_step');
      assert.equal(fetchSignal.aborted,false);
      game.update(E.requestSeasonEnd);
    }
    assert.equal(fetchSignal.aborted,true,change);
    resolve(change === 'season' ? new Response('',{status:503}) : reply('<review_word>迟来的词</review_word>'));
    resolve=null;
    await tick();
    assert.equal(run().web.satellites[ids[0]].name,label);
    assert.equal(notice.hidden,true);
    assert.deepEqual(gate.calls,[]);
  }
});

test('offline or online finale reload waits for the last page and archives precisely once',async t=>{
  const summary=lampSummary();
  const scene=E.beginEndingScene(summary,choice,113,open,{tone:'静'});
  const closed=E.applyChoice(scene,0,{kind:'close',afterBeat:0,beats:[line],snapshotQuote:line.text,
    journal:{entry:'手边还有水声。'},settlement:null});
  let requests=0;
  t.mock.method(globalThis,'fetch',async (_,init)=>{
    requests++;
    const [system,user]=JSON.parse(init.body).messages;
    assert.ok(!system.content.includes('inspect_stars'));
    const input=JSON.parse(user.content);
    assert.deepEqual(Object.keys(input).sort(),['对白','本局事实摘要','选择']);
    assert.equal(input.选择[0].label,'留下');
    return reply('<scene_settle>{"gmNote":"这次，她记得。","reinforce":["水"]}</scene_settle>');
  });
  for (const online of [false,true]) for (const requested of [false,true]) {
    const {game,flow,stage,run,failures}=await flowFor(restored(requested ? E.settleSlice(closed) : closed));
    if (!online) game.setConfig({...config,mode:'offline'});
    stage.dataset.route='play';
    flow.sync();
    await until(()=>requested ? run().ending : run().turn.settlement!==null);
    if (!requested) {
      assert.equal(run().phase,'theatre');
      assert.equal(run().ending,null);
      game.update(E.settleSlice);
    }
    flow.sync();
    assert.equal(run().ending.gmNote,online ? '这次，她记得。' : undefined);
    assert.deepEqual(run().ending.decisions.map(d=>d.label),['留下']);
    assert.deepEqual(run().web,summary.run.web);
    assert.equal(game.select(s=>Object.values(s.profile.canonArchive).flat().length+s.profile.wildArchive.length),1);
    assert.deepEqual(failures,[]);
  }
  assert.equal(requests,2);
});
