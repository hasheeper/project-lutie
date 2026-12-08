import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanModelText, normalizeBeat, parseLooseJson, parseWhisper, runWithFormatRepair } from '../src/llm/parser.ts';
import { BODY_CUES, EXPRESSIONS, validBeat } from '../src/game/providers.ts';
import { emptyConfig } from '../src/browser/preferences.ts';
import { compileEventChronicle, compileWhisperContext } from '../src/llm/context.ts';
import { startNewRun } from '../src/game/engine-v3.ts';

test('cleaning preserves rule order, skips one bad regex, and strips truncated thinking',()=>{
  const rules=['[','旧','声'].map((pattern,i)=>({pattern,enabled:true,name:'规则'+i,replacement:i===1?'声':'新'}));
  assert.deepEqual(cleanModelText('<think>旧</think>旧<think>尾',rules),{text:'新',warnings:['已跳过无效正则 · 规则0']});
  assert.deepEqual(parseLooseJson('\x60\x60\x60json\n{"s":",}","list":[1,],}\n\x60\x60\x60'),{s:',}',list:[1]});
});

test('all expression and body cues round trip; damaged optional cues require no repair',()=>{
  for(const [i,expr] of EXPRESSIONS.entries()){
    const attrs={expr,body:BODY_CUES[i],glow:'pulse',glass:true,water:'warm'};
    const reply=parseWhisper('<cue>'+JSON.stringify(attrs)+'</cue><lutie>还在</lutie>');
    assert.deepEqual(reply,{expression:expr,body:attrs.body,glow:'pulse',glassTouch:true,water:'warm',text:'还在'});
  }
  const defaults={text:'水',expression:'calm',glow:'steady',glassTouch:false,water:'none'};
  for(const cue of ['','<cue>坏</cue>','<cue>{"expr":"bad","water":9}</cue>']) assert.deepEqual(parseWhisper(cue+'<lutie>水</lutie>'),defaults);
  assert.throws(()=>parseWhisper('<lutie>没有结束'),SyntaxError);
  const beat=normalizeBeat({speaker:'inner',expr:'bad',body:'bad',glow:'bad',glass:'maybe'},'留影');
  assert.deepEqual(beat,{speaker:'inner',expression:'calm',text:'留影'});assert.ok(validBeat(beat));
  assert.throws(()=>normalizeBeat({speaker:'other'},'声'),SyntaxError);
});

test('repair uses fast or the initiating slot, traces both attempts and stops on transport failure',async t=>{
  const c=emptyConfig();c.mode='online';
  c.providers=[{id:'p',name:'P',protocol:'openai',baseUrl:'https://example.test',apiKey:'mock',model:'writer'}];
  c.slots.writer.providerId='p';
  const models=[], replies=[];
  t.mock.method(globalThis,'fetch', async(_,init)=>{
    models.push(JSON.parse(init.body).model);
    return replies.length ? Response.json({choices:[{message:{content:replies.shift()}}]}) : new Response('故障',{status:500});
  });
  const attempt=()=>runWithFormatRepair(c,{role:'writer',raw:'丢失标签',elapsedMs:4},parseWhisper,'<lutie>正文</lutie>');
  replies.push('<lutie>仍记得</lutie>');const ok=await attempt();
  assert.equal(ok.value.text,'仍记得');assert.equal(ok.diagnostic.repairTrace.length,1);assert.deepEqual(models,['writer']);
  c.slots.fast={providerId:'p',model:'fast'};
  replies.push('仍然坏','依旧坏');
  await assert.rejects(attempt(),e=>e.kind==='parse'&&e.diagnostic.repairTrace.length===2);
  assert.deepEqual(models,['writer','fast','fast']);
  await assert.rejects(attempt(),e=>e.kind==='http'&&e.diagnostic.repairTrace[0].status===500);
});

test('perceived memories join by slice, include season promotions, and distinguish buying from accompanying',()=>{
  const run=structuredClone(startNewRun().run);
  run.cycle=7;
  const star=Object.values(run.web.nodes)[0];
  run.web.nodes.old={...star,id:'old',name:'银铃',alive:false};
  run.web.nodes.new={...star,id:'new',name:'回声',bornSlice:6};
  run.web.satellites.promoted={name:'近音',status:'promoted',promotedTo:'new'};
  run.history=[{slice:5,room:'outing',outing:{mode:'solo',dest:'street'},itemId:'bell',quote:'街头灯海',gained:[],lost:[]},
    {slice:6,room:'outing',outing:{mode:'carry',dest:'shoal'},choice:'看潮',gained:[],lost:[]}];
  run.items=[{id:'bell',name:'铜哨',kind:'sound',room:'pool',tags:[]}];
  run.snapshots=[{slice:5,quote:'街头灯海'},{slice:6,quote:'银铃晃了一下'}];
  run.whispersThisSlice=[{input:'碰过银铃吗',reply:'银铃很凉'}];
  const ctx=compileWhisperContext(run,'','回声');
  assert.equal(ctx.共同经历.length,2);assert.match(ctx.共同经历[0],/观察窗.*铜哨/);
  assert.doesNotMatch(ctx.共同经历[0],/街头灯海/);assert.match(ctx.共同经历[1],/提箱.*浅滩.*回声/);
  assert.doesNotMatch(JSON.stringify([ctx.共同经历,ctx.这一季说过的话]),/银铃/);
  assert.ok(ctx.已经想不起的词.includes('银铃'));assert.deepEqual(ctx.想起的词,['回声']);
  assert.match(ctx.身边的东西[0],/振动/);assert.deepEqual(compileEventChronicle(run),ctx.共同经历);
  assert.equal(parseWhisper('<lutie>银铃</lutie>').text,'银铃');
});

