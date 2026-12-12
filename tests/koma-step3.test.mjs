import test from 'node:test';
import assert from 'node:assert/strict';
import { extension as app } from '../dist-koma/lutie.koma-app/server/index.mjs';
import { compileWriterPreset } from '@koma/protocol';
import { parsePresentation } from '../src/koma-app/text-pipeline.ts';
import { DEFAULT_WRITER_PRESET } from '../src/llm/preset.ts';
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
      prepared=app.agent.tools[policy.stopAfter].execute(state,{focusStar:'光'},event).mutation.prepared;
    }
    state=app.state.parse(JSON.parse(JSON.stringify(app.apply(state,action,payload,'floor-'+id,prepared,id).state)));
    return state.game.run;
  }
  return {issue,calls,get run(){return state.game.run}};
}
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
