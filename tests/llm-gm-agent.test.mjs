import assert from 'node:assert/strict';
import test from 'node:test';
import {emptyConfig} from '../src/browser/preferences.ts';
import * as E from '../src/game/engine-v3.ts';
import {runSceneOpeningBrief, runSceneSettlement, runSeasonProcessing} from '../src/llm/gm-agent.ts';
import {requestSceneOpening,requestSceneTurn} from '../src/llm/writer-fast.ts';
import {parseWriterTurn} from '../src/llm/parser.ts';

const cfg=emptyConfig(); cfg.mode='online'; cfg.stylePrompt='文笔私用风格';
cfg.providers=[{id:'p',name:'mock',protocol:'openai',baseUrl:'https://example.test',apiKey:'mock',model:'m'}];
for (const [role,slot] of Object.entries(cfg.slots)) Object.assign(slot,{providerId:'p',model:role});
const brief='<scene_brief>{"focus":"水","relatedStars":["水"],"direction":"停在杯边","tone":"静"}</scene_brief>';
const fork='<beat speaker="lutie" expr="unknown">水声？</beat><choices>[{"label":"等一等","hint":"一起听","hyd":100}]</choices>';
const close='<beat speaker="inner">我坐了一会儿。</beat><snapshot>水声？</snapshot><journal>听见了。</journal>';
function stub(t,queue){
  const requests=[];
  t.mock.method(globalThis,'fetch',async(_,init)=>{
    requests.push(JSON.parse(init.body));
    assert.ok(queue.length,'unexpected model request');
    const content=queue.shift();
    return Response.json({choices:[{message:{content}}],candidates:[{content:{parts:[{text:content}]}}]});
  });
  return requests;
}
const tool=(name,args)=>'<tool>'+JSON.stringify({name,args})+'</tool>';
test('GM can search beyond three requests with multi-tool results and per-call progress',async t=>{
  const names=['水','光','玻璃','触碰'],calls=names.map(n=>tool('inspect_stars',{names:[n]}));
  calls[1]+=tool('trace_links',{names:['水'],depth:2});
  const requests=stub(t,[...calls,brief]),labels=[];
  const r=await runSceneOpeningBrief(cfg,E.startNewRun(),undefined,l=>labels.push(l));
  assert.equal('arc' in r.value,false);
  assert.equal(r.value.focus,'水');assert.equal(r.diagnostic.toolTrace.length,5);assert.equal(labels.length,5);
  assert.equal(requests.length,5);
  assert.ok(requests.every(r=>!r.messages[0].content.includes(cfg.stylePrompt) && !r.tools && !r.response_format));
  assert.ok(requests[4].messages.some(m=>m.role==='assistant'));
});
test('consecutive identical calls force submission; Gemini maps prior answers to model',async t=>{
  const call=tool('inspect_stars',{names:['水']});
  const requests=stub(t,[call,call,brief]);
  const gem=structuredClone(cfg);gem.providers[0].protocol='gemini';
  const r=await runSceneOpeningBrief(gem,E.startNewRun());
  assert.equal(r.diagnostic.toolTrace.length,1);assert.match(requests[2].contents.at(-1).parts[0].text,/最终/);
  assert.equal(requests[2].contents[1].role,'model');
});
test('writer rebuilds precisely the saved conversation and GM receives the actual close and selections',async t=>{
  const requests=stub(t,[fork,fork,close,close,'<scene_settle>{"pressureDelta":14}</scene_settle>','<season_settlement>{}</season_settlement>']);
  let s=E.cacheSceneBrief(E.commitAction(E.startNewRun(),{kind:'room',room:'office'}),{focus:'玻璃',relatedStars:['水']});
  const {value:script}=await requestSceneOpening(cfg,s.run);
  assert.equal(script.beats[0].expression,undefined);assert.equal(script.beats[0].choices[0].hyd,undefined);
  s=E.playScene(s,script);
  const pick={kind:'custom',text:'  轻轻敲一下  '};
  s=E.applyChoice(s,pick,(await requestSceneTurn(cfg,s.run,pick)).value);
  assert.ok(requests[1].messages.at(-1).content.startsWith('Yuma 此刻的言行意图：<interactive_input>'+pick.text+'</interactive_input>'));
  const {value}=await requestSceneTurn(cfg,s.run,0);
  const restored=E.restoreGame(E.serializeGame(s));
  await requestSceneTurn(cfg,restored.run,0);
  assert.deepEqual(requests[2],requests[3]);assert.ok(requests[2].messages.some(m=>m.content===pick.text));
  assert.ok(requests[0].messages[0].content.includes(cfg.stylePrompt));
  s=E.applyChoice(s,0,value);
  const {value:settlement}=await runSceneSettlement(cfg,s);
  assert.equal(settlement.pressureDelta,12);assert.ok(requests[4].messages[1].content.includes('我坐了一会儿。'));
  assert.ok(requests[4].messages[1].content.includes(pick.text));
  s=E.enterWebStep(E.settleSlice(E.supplySceneSettlement(s,s.run.turn,settlement)));
  await runSeasonProcessing(cfg,s);
  assert.ok(!requests[5].messages[0].content.includes(cfg.stylePrompt));
});
test('damaged writer structure requests technical repair, optional cues never do',()=>{
  assert.throws(()=>parseWriterTurn(fork+close),SyntaxError);
  assert.throws(()=>parseWriterTurn('<beat speaker="unknown">水</beat>'+close),SyntaxError);
  assert.throws(()=>parseWriterTurn('<beat speaker="lutie">坏'+fork),SyntaxError);
  assert.throws(()=>parseWriterTurn(close,true),SyntaxError);
});

test('standalone seasonal GM sees the chosen replies when a persona signal is eligible', async t => {
  const vote = '<season_settlement>{"personaSignal":"clingy"}</season_settlement>';
  const requests = stub(t, [vote, vote]);
  const entered = E.commitAction(E.startNewRun(), {kind:'room',room:'pool'}, 'narrative');
  entered.run.turn.voice.tier = 3;
  const opening = parseWriterTurn(fork, true);
  const scene = E.playScene(entered, {id:'choice',where:'观察窗',beats:opening.beats});
  const input = {kind:'custom',text:'你来决定敲几下吧。'};
  const ready = E.applyChoice(scene, input, {...parseWriterTurn(close),afterBeat:0,settlement:{}});
  const state = E.enterWebStep(E.settleSlice(ready, []));
  const result = await runSeasonProcessing(cfg, state);
  const rounds = JSON.parse(requests[0].messages[1].content).本场.轮次;
  assert.equal(rounds[1].玩家, input.text);
  assert.equal(rounds[1].对白[0].text, '我坐了一会儿。');
  assert.equal(rounds[0].对白[0].choices, undefined);
  assert.equal(result.value.personaSignal, 'clingy');

  state.run.persona = {archetype:'candid'};
  const locked = await runSeasonProcessing(cfg, state);
  assert.equal(JSON.parse(requests[1].messages[1].content).本场, undefined);
  assert.equal(locked.value.personaSignal, undefined);
});

test('confirmed season resumes once on restore; an earlier same-slice response can never advance the restored game',async t=>{
  const {createGame}=await import('../src/browser/store-v3.ts');
  const {createSeasonFlow}=await import('../prototype/js/season-flow.js');
  const scene=E.playScene(E.commitAction(E.startNewRun(),{kind:'room',room:'pool'}));
  const web=E.enterWebStep(E.settleSlice(E.applyChoice(scene,0)));
  const game=createGame({initial:web});game.setConfig(cfg);assert.ok(game.saveSlot('slot-1'));
  const pending=[], notices=[];
  const calls=t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>pending.push(memo=>resolve(Response.json({
    choices:[{message:{content:'<season_settlement>'+JSON.stringify({nextSeasonMemo:memo})+'</season_settlement>'}}]})))));
  const overlay={activity(){},hide(){},freeze(){}};
  const L={store:{get:()=>'web'},AgentPresence:{showTransition:()=>overlay,hide(){},clearDialogLoading(){}},Web:{close(){}}};
  const flow=createSeasonFlow(L,game,{record:(...a)=>notices.push(a),recover:()=>assert.fail('unexpected recovery')},{dataset:{route:'play'}});
  const until=async fn=>{for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,3));}assert.fail('condition did not settle');};
  flow.sync();assert.equal(calls.mock.callCount(),0);
  const first=flow.finish();assert.equal(flow.finish(),first);
  await until(()=>pending.length===1);
  assert.ok(game.select(s=>s.run.turn.seasonEndRequested));assert.ok(game.saveSlot('slot-2'));
  game.load('slot-1');pending.shift()('迟到');
  await first;assert.equal(game.select(s=>s.run.nextSeasonMemo),undefined);
  assert.equal(game.select(s=>s.run.turn.seasonEndRequested),undefined);
  game.load('slot-2');flow.sync();flow.sync();
  await until(()=>pending.length===1);
  pending.shift()('仍在窗边');await until(()=>game.select(s=>s.run.slice===web.run.slice+1));
  assert.equal(calls.mock.callCount(),2);assert.equal(game.select(s=>s.run.nextSeasonMemo),'仍在窗边');
  assert.equal(notices.length,1);
});
