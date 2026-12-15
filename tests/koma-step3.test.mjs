import test from 'node:test';
import assert from 'node:assert/strict';
import { extension as app } from '../dist-koma/lutie.koma-app/server/index.mjs';
import { compileWriterPreset } from '@koma/protocol';
import { parsePresentation } from '../src/koma-app/text-pipeline.ts';
import { DEFAULT_WRITER_PRESET } from '../src/llm/preset.ts';
import { compileDirectorContext, compileSeasonIncrement } from '../src/llm/context.ts';
import { galgameStyle, roomVoice } from '../src/llm/prompts.ts';

const options = '<choices>[{"label":"碰一下杯沿","hint":"听声音"}]</choices>';
const texts = {
  brief:'<scene_brief>{"focus":"光","direction":"看杯底的光","relatedStars":["光"],"tone":"轻声"}</scene_brief>',
  opening:'<beat speaker="inner">我把杯子放下。</beat><beat speaker="lutie">光到了。</beat>'+options,
  continue:'<beat speaker="lutie">这里也亮了。</beat>'+options,
  close:'<beat speaker="lutie">下次见。</beat><snapshot>下次见。</snapshot><journal>她放下杯子。</journal>',
  'scene-settlement':'<scene_settle>{"focusStar":"光"}</scene_settle>',
};
function fixture() {
  let state=app.initial();
  const calls=[];
  // This fixture exercises deterministic game convergence. The host's actual tool loop is covered in Vitest.
  async function issue(action,payload={},id=action,{raw,gmSuggestClose,mode:requestedMode}={}) {
    const event={action,payload,clientRequestId:id};
    const policy=app.agent.dispatch(state,event);
    let prepared;
    if (policy.lane==='direct_writer' || policy.stopAfter==='run_writer') {
      const mode=action==='openScene'?'opening':policy.writer?.mode ?? requestedMode ?? 'continue';
      const request=policy.writer ?? {presetId:mode,mode,decision:mode,brief:mode==='opening'
        ? {focus:'光',relatedStars:['光'],direction:'看杯底的光',tone:'轻声',gmSuggestClose}
        : gmSuggestClose ? {gmSuggestClose} : null};
      const preset=app.agent.projectWriter(state,event,request);
      calls.push({lane:policy.lane,presetId:mode,messages:compileWriterPreset(preset).messages});
      prepared=preset.decode(raw ?? texts[mode]).mutation.prepared;
    } else if(policy.lane==='agent') {
      const input=action==='commit_scene_settlement' ? {focusStar:'光',title:'窗边',
        episodes:[{id:'ep-1',title:'窗边',startTurn:1,endTurn:state.game.run.turn.decisions.length+1,
          summary:'她放下杯子。',deltas:[]}]} : {};
      prepared=app.agent.tools[policy.stopAfter].execute(state,input,event).mutation.prepared;
    }
    state=app.state.parse(JSON.parse(JSON.stringify(app.apply(state,action,payload,'floor-'+id,prepared,id).state)));
    return state.game.run;
  }
  return {issue,calls,get run(){return state.game.run},get state(){return state}};
}
test('Hosted carry outings lock one paid script and one local decision through checkpoint restores',()=>{
  const start=app.initial();
  const apply=(state,action,payload={})=> {
    assert.equal(app.agent.dispatch(state,{action,payload}).lane,'reducer');
    const result=app.apply(state,action,payload);
    return app.state.parse(JSON.parse(JSON.stringify(result.state)));
  };
  for (const dest of ['street','shoal','institute']) {
    const trip={dest,mode:'carry'};
    const paid=apply(start,'departOuting',trip);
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
      assert.deepEqual(items,[turn.script.outingItem]);
      assert.equal(history[0].itemId,items[0].id);
      assert.equal(snapshots[0].replay.choice.index,pick);
      assert.equal(snapshots[0].quote,turn.script.beats.at(-1).choices[pick].snapshotQuote);
      assert.equal(snapshots[0].location.kind,'outing');
      assert.throws(()=>apply(settled,'completeOuting'));
      const web=apply(settled,'openSceneWeb');
      const next=apply(web,'finishSceneSeasonLocally');
      assert.equal(next.game.run.slice,start.game.run.slice+1);
      assert.deepEqual(next.game.run.items,items);
      assert.throws(()=>apply(next,'departOuting',trip));
    }
  }
});
test('Hosted solo outings run as same-slice errands with annual cap and immediate carry into rooms',async()=>{
  const start=app.initial();
  const apply=(state,action,payload={})=> {
    assert.equal(app.agent.dispatch(state,{action,payload}).lane,'reducer');
    const result=app.apply(state,action,payload);
    return { state: app.state.parse(JSON.parse(JSON.stringify(result.state))), result: result.result };
  };
  for (const [dest,templateId,room] of [['street','caramel-cup','dining'],['shoal','sand-glass','office'],['institute','mimic-sample','support']]) {
    const {state:brought,result}=apply(start,'departOuting',{dest,mode:'solo'});
    const run=brought.game.run;
    assert.equal(run.phase,start.game.run.phase);
    assert.equal(run.slice,start.game.run.slice);
    assert.equal(run.turn,null);
    assert.equal(run.vitals.hyd,start.game.run.vitals.hyd);
    assert.equal(run.vitals.press,start.game.run.vitals.press+8);
    assert.equal(run.items.length,1);
    assert.equal(run.items[0].templateId,templateId);
    assert.equal(run.items[0].room,room);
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
  // Carrying the same-slice brought item keeps Writer masked until recognized, while GM sees the errand.
  await f.issue('enterScene',{room:'dining',itemId:f.run.items[0].id},'enter-1');
  const gmBeforeOpen=compileDirectorContext({version:3,run:f.run,profile:{cabinet:[],researchFacts:[],canonArchive:{},wildArchive:[]}});
  assert.equal(gmBeforeOpen.本季.本季独行?.带回,'法叶街的焦糖布丁');
  await f.issue('openScene',{},'open-1');
  assert.doesNotMatch(JSON.stringify(f.calls.at(-1).messages),/焦糖布丁|caramel-cup/);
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
  vitals.press=6;
  vitals.hyd=60;
  assert.ok(depart('carry'));
  vitals.hydCap=85;
  assert.throws(()=>depart('solo'));
  assert.throws(()=>depart('carry'));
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
  const system = f.calls.at(-1).messages.filter(m=>m.role==='system').map(m=>m.content);
  for (const layer of DEFAULT_WRITER_PRESET.filter(p=>p.enabled && p.id!=='eventCadence')) {
    assert.ok(system.includes(layer.content), layer.id);
  }
  assert.ok(system.includes(galgameStyle));
  assert.ok(system.includes(roomVoice.split('\n').slice(0,3).join('\n')));
  assert.doesNotMatch(system.join('\n'), /6～9|300～500|4～6 轮|当前为第 5 轮/);
});
test('Explicit typed farewells commission a closing on the GM lane and keep the original player input',async()=>{
  for (const text of ['结束这一幕','收拾东西送她回池边']) {
    const f=fixture();
    await f.issue('enterScene',{room:'dining'});
    const opening=await f.issue('openScene');
    const payload={pick:{kind:'custom',text}};
    await assert.rejects(f.issue('respondScene',payload,'wrong-mode'));
    const closed=await f.issue('respondScene',payload,'typed-close',{mode:'close'});
    const call=f.calls.at(-1);
    assert.equal(call.lane,'agent');
    assert.equal(call.presetId,'close');
    assert.ok(call.messages.findLast(m=>m.role==='user').content.startsWith(text));
    assert.ok(call.messages.at(-1).content.includes('<think_format>'));
    assert.equal(closed.turn.closingDecisionId,'typed-close');
    assert.equal(closed.turn.decisions.at(-1).label,text);
    assert.deepEqual(closed.turn.script.beats.at(-1).choices,opening.turn.script.beats.at(-1).choices);
    await f.issue('commit_scene_settlement',{decisionId:'typed-close'});
    assert.equal((await f.issue('completeScene',{decisionId:'typed-close'})).phase,'settle');
  }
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
  assert.ok(messages.at(-1).content.includes('<think_format>'));
  const payload={decisionId:'bye'};
  const [first,second]=notesFirst?['commit_scene_settlement','completeScene']:['completeScene','commit_scene_settlement'];
  await assert.rejects(f.issue('completeScene',{decisionId:'另一轮'}));
  await f.issue(first,payload);assert.equal(f.run.phase,'theatre');assert.equal(f.run.snapshots.length,0);
  await f.issue(second,payload);assert.equal(f.run.phase,'settle');assert.equal(f.run.snapshots.length,1);
  assert.equal(f.run.snapshots[0].quote,'下次见。');
  await assert.rejects(f.issue(second,payload));
});

test('greetWhisper uses fast whisper lane at most once per slice, keeps old saves valid, and choices expose think', async () => {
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

test('whisper routes to writer profile with anti-cliche guidance while review stays on fast and close preserves full cue template', async () => {
  const { reviewAssembly } = await import('../src/koma-app/text-pipeline.ts');
  const f = fixture();
  const whisperAssembly = app.agent.projectWriter(
    f.state,
    { action: 'whisper', payload: { input: '听得见吗？' } },
    { presetId: 'whisper', mode: 'whisper', decision: 'whisper', brief: null },
  );
  assert.equal(whisperAssembly.preset.generationProfileRef, 'whisper_writer');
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
  assert.match(closeAssembly.format, /body="rest" glow="steady"/);
  const tail = closeAssembly.preset.sequence.find(n => n.id === 'direction');
  assert.match(tail?.text ?? '', /每幕保留完整表演差分/);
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
  assert.match(outingMessages, /绝不要凭空猜出还没人教过你的正式名称/);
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

