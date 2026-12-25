import test from 'node:test';
import assert from 'node:assert/strict';
import {extension as app} from '../dist-koma/lutie.koma-app/server/index.mjs';
import {settlePromises,validPromises} from '../src/game/promises.ts';
import {openingQuery,recallFor,searchHistory} from '../src/llm/recall.ts';
import {elapsedLabel} from '../src/game/season-v3.ts';
import {readMemory} from '../src/llm/state-vfs.ts';
import {briefOf, capOf} from '../src/game/state.ts';
import {eventById} from '../src/game/event-director.ts';
import {startNewRun} from '../src/game/engine-v3.ts';
import {readLoreBooks} from '@koma/protocol/lore-files';
import {fileURLToPath} from 'node:url';
import {compileWriterPreset} from '@koma/protocol';
import {lostWords, writerText} from '../src/llm/perception.ts';
import {compileRoomSceneContext} from '../src/llm/context.ts';
import {writerAssembly} from '../src/koma-app/text-pipeline.ts';
import {projectBooks} from '../src/koma-app/lorebooks.ts';
import {knotChoiceRule, knotResolvedCue} from '../src/llm/prompts.ts';

const state=startNewRun().run;
const label='答应以后陪她去灯塔';
const action=(quote=label,custom=false)=>({beats:[{speaker:'lutie',text:'我想去灯塔。'},{speaker:'yuma',text:label}],
  decisions:[{afterBeat:0,index:0,label:quote,custom}]});
const change=(quote=label,status='open',id)=>({quote,id,status,turn:2,speaker:'player',keywords:['灯塔']});
const memory=(run,replay)=>({id:'memory-'+run.runIndex+'-'+run.slice,slice:run.slice,anchorKeys:[],nodeId:'water',quote:'窗上的灯',replay});

test('commitments require a real matching decision and retain proof when a wish becomes mutual',()=>{
  for (const q of ['不答应陪她去灯塔','我没答应去灯塔','他说「答应去灯塔」','答应去灯塔吗？','我答应过去灯塔吗','随便看看灯塔']) {
    assert.deepEqual(settlePromises(state,action(q,true),[change(q)]).rows,[]);
  }
  assert.deepEqual(settlePromises(state,action(),[{...change(),speaker:'yuma'}]).rows,[]);
  const scene=action();
  const wish={...change(scene.beats[0].text),speaker:'lutie',turn:1};
  const open=settlePromises(state,scene,[wish]).rows[0];
  assert.equal(open.kind,'wish');
  const {rows}=settlePromises(state,scene,[wish,change(label,'open',open.id)]);
  assert.equal(rows[0].kind,'promise');
  assert.deepEqual(rows[0].evidence.map(e=>e.origin),['character_wish','player_option']);
  assert.equal(validPromises(rows,[memory(state,scene)]),true);
  const next={...state,promises:rows,slice:state.slice+1};
  const echo=change('还记得灯塔吗？','echoed',open.id);
  const echoed=settlePromises(next,action(echo.quote,true),[echo,echo]).rows;
  assert.equal(echoed[0].evidence.length,3);
  assert.equal(echoed[0].evidence.at(-1).origin,'player_input');
  for (const [q,status] of [['我们终于到了灯塔','fulfilled'],['取消去灯塔的约定','cancelled']]) {
    const result=settlePromises({...next,promises:echoed,slice:next.slice+1},action(q,true),[change(q,status,open.id)]).rows;
    assert.equal(result[0].status,status);
    assert.equal(result.length,1);
    assert.deepEqual(settlePromises({...next,promises:result},action(echo.quote),[echo]).rows,result);
  }
});

const testWritersRoom = {
  rejectedDraft: '平庸初稿：隔窗发呆。无冲突，毙掉。',
  privateHook: '围绕灯塔约定起手。',
  twoSides: '露缇认真提起灯塔；Yuma 停下来接话。',
};

test('only the second receipt commits a promise, including after restoring pending settlement',()=>{
  for (const first of ['completeScene','commit_scene_settlement']) {
    let s=app.initial();
    const apply=(action,payload={},raw,id=action)=>{
      const event={action,payload,clientRequestId:id};
      let prepared;
      if (raw) {
        const policy=app.agent.dispatch(s,event);
        const request=policy.writer ?? {presetId:'opening',mode:'opening',decision:'opening',
          brief:{writersRoom:testWritersRoom,focus:'光',relatedStars:['光'],direction:'看看窗外',tone:'轻声'}};
        prepared=app.agent.projectWriter(s,event,request).decode(raw).mutation.prepared;
      }
      if (action==='commit_scene_settlement') {
        const proposal={title:'灯塔',promises:[change()],episodes:[{id:'a',title:'灯塔',summary:'约好去灯塔',startTurn:1,endTurn:3,deltas:[]}]};
        prepared=app.agent.tools[action].execute(s,proposal,event).mutation.prepared;
      }
      s=app.state.parse(JSON.parse(JSON.stringify(app.apply(s,action,payload,'floor-'+id,prepared,id).state)));
    };
    apply('enterScene',{room:'dining'});
    apply('openScene',{},'<beat speaker="lutie">我想去灯塔。</beat><choices>[{"label":"'+label+'","hint":"许诺"}]</choices>');
    apply('respondScene',{pick:0},'<beat speaker="lutie">拉钩。</beat><choices>[{"label":"挥手","hint":"回应"}]</choices>');
    apply('respondScene',{pick:{kind:'close'}},'<beat speaker="lutie">下次见。</beat><snapshot>拉钩。</snapshot><journal>她伸出了小指。</journal>','bye');
    apply(first,{decisionId:'bye'});
    assert.equal(s.game.run.promises,undefined);
    apply(first==='completeScene'?'commit_scene_settlement':'completeScene',{decisionId:'bye'});
    const {promises}=s.game.run;
    assert.equal(promises.length,1);
    assert.equal(promises[0].evidence[0].memoryId,s.game.run.snapshots[0].id);
    const node=[...app.agent.stateVfs(s)].find(n=>n.path==='/promises/'+promises[0].id);
    assert.equal(node.hook,'open');
    assert.equal(node.read[2]().kind,'promise');
    assert.throws(()=>apply('completeScene',{decisionId:'bye'}));
  }
});

test('retrieves performed lines across paraphrases and blocks duplicate Lens and receded paths',()=>{
  const replay={...action(),beats:[{speaker:'lutie',text:'我想去灯塔。'},{speaker:'lutie',text:'那艘客轮停在灯塔旁。'}]};
  const photo=memory(state,replay);
  const run={...state,snapshots:[photo]};
  const source={episodeId:'ref',title:'海边',checkpointId:'a',startTurn:1,endTurn:2,summary:'靠岸',digest:'灯塔',quote:photo.quote,
    paths:['/graph/satellites/a'],scenePaths:['/memories/'+photo.id]};
  const found=searchHistory(run,'轮船',[source]);
  assert.equal(found.length,1);
  assert.match(found[0].text,/露缇：那艘客轮/);
  assert.equal(found[0].endTurn,2);
  assert.deepEqual(searchHistory(run,'轮船',[source],[{target:'episode',mode:'suppress',id:'ref'}]),[]);
  const waning={...run,cycle:8,web:{...run.web,satellites:{a:{name:'海边看客轮',status:'lost'}}}};
  assert.equal(searchHistory(waning,'轮船',[source])[0].blurred,true);
  assert.doesNotMatch(writerText(waning,'海边看客轮'),/海边看客轮/);
  assert.equal(writerText(waning,'停靠的客轮'),'停靠的客轮');
  assert.deepEqual(searchHistory(run,'未曾发生的野餐'),[]);
});

test('the room prefix survives a changed input, a new direction and a turn-local note',()=>{
  const catalog=readLoreBooks(fileURLToPath(new URL('../dist-koma/lutie.koma-app/lorebooks/',import.meta.url)));
  const start=app.initial();
  const entered=app.apply(start,'enterScene',{room:'dining'},'in',undefined,'in').state;
  const event={action:'openScene',payload:{},clientRequestId:'first'};
  const brief={writersRoom:testWritersRoom,focus:'光',relatedStars:['光'],direction:'看看窗外',tone:'轻声'};
  const open=app.agent.projectWriter(entered,event,{presetId:'opening',mode:'opening',decision:'opening',brief},catalog);
  const script=open.decode('<beat speaker="lutie">我看看。</beat><choices>[{"label":"靠近一点","hint":"陪伴"}]</choices>');
  const state=app.apply(entered,event.action,{},'opening',script.mutation.prepared,'first').state;
  const whisper={action:'whisper',payload:{input:'隔窗问一句'}};
  const greeting={action:'greetWhisper',payload:{reason:'season'}};
  for (const [ev,mode] of [[whisper,'direct'],[greeting,undefined]]) {
    const policy=app.agent.dispatch(start,ev);
    assert.equal(policy.lane,'direct_writer');
    assert.equal(app.agent.projectWriter(start,ev,policy.writer,catalog).askGM,mode);
  }
  function assemble(input,protocol) {
    const ev={action:'respondScene',payload:{pick:{kind:'custom',text:input}}};
    const request={presetId:'continue',mode:'continue',decision:'continue',brief:{...brief,direction:input}};
    const zone={...state.zone,injections:[{turn:2,text:'本轮场记'+input}]};
    const draft=app.agent.projectWriter({...state,zone},ev,request,catalog);
    assert.equal(draft.askGM,'planning');
    return compileWriterPreset(draft,protocol).messages;
  }
  const fixed={action:'respondScene',payload:{pick:0}};
  const policy=app.agent.dispatch(state,fixed);
  assert.equal(policy.lane,'direct_writer');
  assert.equal(app.agent.projectWriter(state,fixed,policy.writer,catalog).askGM,'planning');
  for (const protocol of ['openai','google','anthropic']) {
    const a=assemble('杯沿的光',protocol),b=assemble('玻璃和水',protocol);
    const last=a.findLastIndex(row=>row.role==='user');
    assert.equal(a.findIndex((row,i)=>row.content!==b[i].content),last);
    assert.match(a[last].content,/本轮场记杯沿的光/);
  }
});

test('a fixed option or an opening stays in the background unless it names the past or an open promise',()=>{
  const replay={...action(),beats:[{speaker:'lutie',text:'我想去灯塔。'},{speaker:'lutie',text:'研究员认输了，那就去灯塔。'}]};
  const photo=memory(state,replay);
  const run={...state,snapshots:[photo]};
  assert.deepEqual(recallFor(run,'看看灯塔','choice'),[]);
  assert.equal(recallFor(run,'还记得灯塔吗','choice').length,1);
  assert.equal(recallFor(run,'灯塔','free').length,1);
  assert.deepEqual(recallFor(run,'研究员认输','free'),[]);
  assert.deepEqual(recallFor(run,'灯塔','opening'),[]);
  const promise={id:'p',kind:'promise',status:'open',summary:'去灯塔',keywords:['灯塔'],evidence:[{memoryId:photo.id,turn:2}]};
  assert.equal(recallFor({...run,promises:[promise]},'灯塔','opening').length,1);
  assert.deepEqual(recallFor({...run,promises:[{...promise,status:'fulfilled'}]},'灯塔','opening'),[]);
});

test('shared history reads as elapsed time and keeps only recent lines verbatim for the Writer',()=>{
  assert.deepEqual([0,1,3,6,12].map(gap=>elapsedLabel(20,20-gap)),['这一季','前阵子','大半年前','一两年前','好几年前']);
  const photo=memory(state,action());
  const run={...state,snapshots:[photo]};
  const later=(gap)=>({...run,slice:photo.slice+gap});
  assert.match(searchHistory(later(6),'灯塔')[0].text,/^\[一两年前\]/);
  const near=readMemory(later(1),{},'writer').experiences[0];
  assert.match(near,/^前阵子 · .*窗上的灯/);
  const far=readMemory(later(6),{},'writer').experiences[0];
  assert.match(far,/^一两年前 · /);
  assert.doesNotMatch(far,/窗上的灯/);
  assert.match(readMemory(later(6),{},'gm').experiences[0],/^第\d年（一两年前） · .*窗上的灯/);
  const lens=[{target:'path',mode:'emphasize',id:'/memories/'+photo.id}];
  assert.match([...readMemory(later(6),{lens},'writer').foreground,...readMemory(later(6),{lens},'writer').experiences].join('\n'),/窗上的灯/);
});

test('opening recall admits only evidence of a present keepsake, a matching event or an open commitment',()=>{
  const photo=(id,text)=>({...memory(state,{beats:[{speaker:'lutie',text}]}),id,quote:text})
  const item={id:'cup',templateId:'caramel-cup',name:'焦糖布丁浅杯',room:'dining'}
  const base={...state,items:[item],recognitions:[{itemId:'cup',templateId:item.templateId}],
    snapshots:[photo('sweet','焦糖布丁浅杯底下还有点甜。'),photo('noise','水流和管道的声音。'),
      photo('motion','露缇停下动作侧耳去听。'),photo('event','那晚的以太列车汽笛听起来特别远。')]}
  const search=turn=>{
    const run={...base,turn:{target:'living',script:null,...turn}}
    return recallFor(run,openingQuery(run),'opening').map(row=>row.id)
  }
  assert.deepEqual(search({}),[])
  assert.deepEqual(search({target:'dining'}),[])
  assert.deepEqual(search({target:'dining',presentedItemId:item.id}),['/memories/sweet'])
  assert.deepEqual(search({eventId:'fixed-fog-sea-ferry'}),['/memories/event'])
  const run={...base,turn:{target:'living',script:null,eventId:'fixed-fog-sea-ferry'}}
  assert.deepEqual(recallFor(run,openingQuery(run),'opening',[],[{target:'path',id:'/memories/event',mode:'suppress'}]),[])
})

test('waning lost-word masking hides explicit dead concepts without collateral-masking habitat, anatomy, or player choice words',()=>{
  const run={
    ...state,
    cycle:8,
    slice:41,
    web:{
      ...state.web,
      nodes:{
        ...state.web.nodes,
        warmth:{...state.web.nodes.water,id:'warmth',alive:false,name:'暖意'},
        utensil:{...state.web.nodes.water,id:'utensil',alive:false,name:'餐具'},
      },
      satellites:{
        s1:{id:'s1',name:'茶壁润手背',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s2:{id:'s2',name:'封皮浅水痕',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s3:{id:'s3',name:'静水夜薄毯',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s4:{id:'s4',name:'歪水母便签',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s5:{id:'s5',name:'灯下相伴暖',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s6:{id:'s6',name:'同毯共慢拍',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s7:{id:'s7',name:'海边看客轮',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s8:{id:'s8',name:'温水拢手掌',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s9:{id:'s9',name:'铅笔小伞帽',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s10:{id:'s10',name:'暗槽映灯影',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s11:{id:'s11',name:'漏拍二十四下',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
        s12:{id:'s12',name:'贴窗听水声',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'water'}},
      },
    },
  };
  assert.equal(writerText(run,'静水恒温 · 浅水平台 · 形态介于水母与少女之间'),'静水恒温 · 浅水平台 · 形态介于水母与少女之间');
  assert.equal(writerText(run,'反手覆住她变轻的手背，共同记下这颗伴星'),'反手覆住她变轻的手背，共同记下这颗伴星');
  assert.equal(writerText(run,'薄下来的手掌把发光的小伞帽挪向灯影，跟到第四下隔窗听见细响'),'薄下来的手掌把发光的小伞帽挪向灯影，跟到第四下隔窗听见细响');
  assert.doesNotMatch(writerText(run,'桌上的餐具还带着暖意，远处是海边看客轮'),/餐具|暖意|海边看客轮/);
})

test('live edge bridgeZh survives lost duplicate satellite, static habitat stays unshredded, and unified Yuma ground truth + choice recall + slimmed prompts work across cycles',()=>{
  const catalog=readLoreBooks(fileURLToPath(new URL('../dist-koma/lutie.koma-app/lorebooks/',import.meta.url)));
  const replay={...action('答应以后一起去远方看灯塔',true),
    beats:[{speaker:'lutie',text:'想看那艘客轮。'},{speaker:'yuma',text:'答应以后一起去远方看灯塔'}]};
  const snowReplay={beats:[{speaker:'yuma',text:'画册里山顶盖着的白色叫雪。'},{speaker:'lutie',text:'以后去远方亲眼看看。'}],decisions:[]};
  const photo={...memory({...state,slice:12},replay),id:'memory-1-12',slice:12,nodeId:'home',quote:'那年晚上一起钻进同一条薄毯听鼓点。',anchorKeys:['依恋']};
  const snowPhoto={...memory({...state,slice:16},snowReplay),id:'memory-1-16',slice:16,nodeId:'freedom',quote:'画册里的雪山和列车都收进画册里了。',anchorKeys:['远方','白雪']};
  const run={
    ...state,
    cycle:7,
    slice:36,
    web:{
      ...state.web,
      nodes:{
        ...state.web.nodes,
        home:{...state.web.nodes.water,id:'home',name:'依恋',alive:true,bornSlice:12,isInstinctBase:false,role:'fruit',parentIds:['water','touch'],
          yumaNote:'在卧室里钻进同一条薄毯听鼓点，此后一直偏心守在身边。'},
        freedom:{...state.web.nodes.water,id:'freedom',name:'远方',alive:true,bornSlice:16,isInstinctBase:false,role:'fruit',parentIds:['water','glass'],
          yumaNote:'暖灯下翻看画册认出白雪，约好以后一起去远方亲眼看看。'},
        book:{...state.web.nodes.water,id:'book',name:'绘本',alive:false,bornSlice:6,isInstinctBase:false,role:'dynamic'},
        pain:{...state.web.nodes.water,id:'pain',name:'痛',alive:false,bornSlice:8,isInstinctBase:false,role:'dynamic'},
      },
      fruitMaturedAt:{home:12,freedom:16},
      edges:{
        e1:{id:'e1',ends:['home','touch'],bridgeZh:'同毯贴肩暖',status:'live',satelliteId:'sat-lost'},
        e2:{id:'e2',ends:['home','water'],bridgeZh:'一同想起',status:'live'},
      },
      satellites:{
        'sat-lost':{id:'sat-lost',name:'同毯贴肩暖',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'edge',edgeId:'e1'}},
        'sat-ship':{id:'sat-ship',name:'海边看客轮',status:'lost',shield:0,contribution:{p:1,k:0,m:0},attachment:{kind:'star',starId:'home'}},
      },
    },
    items:[{id:'secret-float',templateId:'glass-float',templateVersion:2,name:'套着旧麻绳的玻璃浮球',kind:'touch',room:'pool',source:'outing',dest:'shoal',mode:'solo',slice:12,tags:['float'],at:[0,0,0]}],
    snapshots:[photo,snowPhoto],
    knots:[{nodeId:'home',slice:35,core:true}],
    turn:{target:'pool',script:null,anchor:{nodeId:'home',kind:'concept',boundSlice:36}},
  };
  // 1. Live edge bridgeZh is not masked by its own lost duplicate satellite, and generic '一同想起' is excluded from Writer impressions
  assert.ok(!lostWords(run).includes('同毯贴肩暖'));
  assert.equal(writerText(run,'依恋 — 触碰：同毯贴肩暖'),'依恋 — 触碰：同毯贴肩暖');
  const ctx=compileRoomSceneContext(run);
  assert.ok(!ctx.相连的印象.some(line=>line.includes('一同想起')));

  // 2. Waning searchHistory keeps blurred:true while exposing Yuma's factual memory (still masking unrecognized items)
  const source={episodeId:'ref',title:'海边',checkpointId:'a',startTurn:1,endTurn:2,summary:'靠岸',digest:'灯塔与玻璃浮球',quote:photo.quote,
    paths:['/graph/satellites/sat-ship'],scenePaths:['/memories/'+photo.id]};
  const recalled=searchHistory(run,'轮船',[source]);
  assert.equal(recalled.length,1);
  assert.equal(recalled[0].blurred,true);
  assert.match(recalled[0].text,/事实核对 · Yuma 记得的原事/);
  assert.match(recalled[0].text,/想看那艘客轮/);
  assert.doesNotMatch(recalled[0].text,/玻璃浮球/);

  // 3. Choice recall triggers for distinctive learned star names ('远方') even without '以前/还记得'
  const choiceRecall=recallFor(run,'顺着她的话头继续聊远方的雪','choice');
  assert.ok(choiceRecall.length>=1 && choiceRecall.some(r=>r.text.includes('画册')));

  // 4. Static habitat & norrens lorebooks stay unshredded and include snowless-coast hard boundary
  assert.ok(ctx.Yuma记得的旧事,'Room context includes concise Yuma star ground truth');
  assert.ok(ctx.Yuma记得的旧事.来历.some(line=>line.includes('钻进同一条薄毯听鼓点')));
  assert.equal(ctx.Yuma记得的旧事.来历.length,1);
  assert.ok(ctx.Yuma记得的旧事.备查.some(line=>line.includes('暖灯下翻看画册认出白雪')));
  const projectedBooks=projectBooks(catalog,run,ctx,false);
  const senses=projectedBooks.find(b=>b.bookId==='habitat').entries.find(e=>e.id==='senses');
  const coast=projectedBooks.find(b=>b.bookId==='norrens').entries.find(e=>e.id==='coast');
  assert.match(senses.content,/绘本插画/);
  assert.match(senses.content,/痛觉/);
  assert.match(coast.content,/从未亲眼见过或亲手触碰过真雪/);

  // 5. C4 growth-year room with relatedStars=['远方'] also gets freedom yumaNote ground truth
  const growthRun={...run,cycle:4,slice:18,knots:[],turn:{target:'wetdeck',script:null,sceneBrief:{focus:'看海雾',direction:'海雾很低',tone:'轻',relatedStars:['远方']}}};
  const growthCtx=compileRoomSceneContext(growthRun);
  assert.ok(growthCtx.Yuma记得的旧事?.来历.some(line=>line.includes('暖灯下翻看画册认出白雪')));

  // 6. Writer assembly deduplicates knotChoiceRule (only in format, not direction), drops English galgameStyle, and frames 合上手记
  const openAsm=writerAssembly('opening',run,ctx,[],'在主水池开始这次相处。',undefined,catalog);
  const openSent=compileWriterPreset(openAsm).messages.map(m=>m.content).join('\n');
  assert.match(openSent,/Yuma 记得的本场相关旧事/);
  assert.match(openSent,/Yuma 记得的其他旧事/);
  assert.match(openSent,/避免口号式收束/);
  assert.match(openSent,/ACGN 官中口语感/);
  const dirNode=openAsm.preset.sequence.find(n=>n.id==='direction');
  assert.ok(dirNode && dirNode.kind==='text' && !dirNode.text.includes('心结初步试探选项'),'knotChoiceRule is not duplicated into direction');

  const closeAsm=writerAssembly('close',run,ctx,[],'合上手记',undefined,catalog);
  const closeSent=compileWriterPreset(closeAsm).messages.map(m=>m.content).join('\n');
  assert.match(closeSent,/系统收束意图：玩家准备结束本场相处/);
  assert.doesNotMatch(closeSent,/自然离场|收尾离场/);
  assert.match(closeSent,/原位安静收尾/);
  assert.match(closeSent,/从本场前文露缇对白中摘一句/);
  assert.match(openSent,/不从旁观者视角描述自己身上的光效/);
  assert.match(openSent,/单条只用台词或意图其中一种/);
  assert.match(openSent,/方向随当下气氛自由组合/);
  assert.doesNotMatch(dirNode.text,/轻轻逗她/);
  const contRun={...run,knots:[],turn:{...run.turn,script:{id:'s1',where:'主水池',beats:[
    {speaker:'lutie',text:'水波在晃。',choices:[{label:'「今天水流挺稳的」',hint:'随口搭话'},{label:'把坐垫铺在窗根',hint:'换个姿势陪她'}]},
  ]}}};
  const contAsm=writerAssembly('continue',contRun,ctx,[],'把坐垫铺在窗根',undefined,catalog);
  const contDir=contAsm.preset.sequence.find(n=>n.id==='direction');
  assert.ok(contDir && contDir.kind==='text' && contDir.text.includes('上一轮已给出的选项：「今天水流挺稳的」 / 把坐垫铺在窗根'));
  assert.match(knotChoiceRule('依恋',false,'commit'),/随晚潮淡忘/);
  assert.match(knotResolvedCue('release'),/安静的空缺感/);
  assert.match(knotResolvedCue('release'),/不让露缇直接用嘴汇报心理变化/);
})

test('C8 direct choices retain one line per living core and recall the outing wish only for travel intent',()=>{
  const base=app.initial();
  const slice=38, cap=capOf(slice);
  const card=eventById('fixed-light-brass-case');
  const star={...state.web.nodes.water,alive:true,isInstinctBase:false,bornSlice:16,parentIds:['water','light']};
  const freedom={...star,id:'freedom',name:'远方',role:'fruit',yumaNote:'第一次在画册里认出白雪。'};
  const wild={...star,id:'wild',name:'耐心',role:'dynamic',intrinsic:{p:0,k:0,m:25},yumaNote:'她等到灯塔亮了。'};
  const anchor={...star,id:'page',name:'书页',role:'dynamic',intrinsic:{p:6,k:0,m:0}};
  const snow={...memory({...state,slice:16},{beats:[{speaker:'lutie',text:'以后去远方亲眼看看。'}],decisions:[]}),
    nodeId:'freedom',quote:'以后去远方亲眼看看。'};
  const page={...memory({...state,slice:17}),nodeId:'water',anchorKeys:['page'],quote:'把那页折起来，下次接着看。'};
  const run={...state,cycle:8,slice,phase:'brief',seasonBrief:briefOf(slice),
    vitals:{...state.vitals,hydCap:cap,pressCap:cap,hyd:cap,press:0,basePress:0},
    activeEventCue:{eventId:card.id,room:'wetdeck',kind:card.kind,teaser:card.teaser},
    web:{...state.web,nodes:{...state.web.nodes,freedom,wild,page:anchor},fruitMaturedAt:{freedom:16}},
    waningAnchors:[{nodeId:'page',kind:'concept',boundSlice:35}],snapshots:[snow,page]};
  const entered=app.apply({...base,game:{...base.game,run}},'enterScene',{room:'wetdeck'},'enter',undefined,'enter').state;
  const brief={focus:'扶住手腕',relatedStars:['水'],direction:'她借腕起身。',tone:'迟疑',
    writersRoom:{rejectedDraft:'排除草稿甲',privateHook:'留在后台乙',twoSides:'双方构思丙'}};
  const opening=app.agent.projectWriter(entered,{action:'openScene',payload:{}},{presetId:'opening',mode:'opening',decision:'opening',brief});
  const options=['拿起便携玻璃盒带她出门','说起远方的雪','把玻璃盒擦干净'];
  const raw='<beat speaker="inner"><text>她游了过来。</text></beat><choices>'+JSON.stringify(options.map(label=>({label,hint:'试试看'})))+'</choices>';
  const opened=app.apply(entered,'openScene',{},'open',opening.decode(raw).mutation.prepared,'open').state;
  assert.equal(opened.game.run.turn.eventId,card.id);
  const frames=options.map((_,pick)=>{
    const event={action:'respondScene',payload:{pick}};
    const policy=app.agent.dispatch(opened,event);
    assert.equal(policy.lane,'direct_writer');
    const assembly=app.agent.projectWriter(opened,event,policy.writer);
    return {facts:assembly.slots.character_and_scene,recall:app.agent.searchMemory(opened,event,[],[])};
  });
  assert.deepEqual(frames[0].facts,frames[2].facts);
  const sent=JSON.stringify(frames[0].facts);
  assert.match(sent,/Yuma 记得的其他旧事.*第一次在画册里认出白雪/);
  assert.match(sent,/她等到灯塔亮了/);
  assert.match(sent,/把那页折起来/);
  assert.match(sent,/不必每场重复描写外貌/);
  assert.doesNotMatch(sent,/推进与收气|留在后台乙|她借腕起身/);
  assert.deepEqual(frames.map(f=>f.recall.length),[1,1,0]);
  assert.match(frames[0].recall[0].text,/以后去远方亲眼看看/);
  const lens=[{target:'path',id:'/graph/nodes/freedom',mode:'suppress'},{target:'path',id:'/memories/'+page.id,mode:'suppress'}];
  assert.deepEqual(recallFor(run,options[0],'choice',[],lens),[]);
  const filtered=compileRoomSceneContext(opened.game.run,'',[],lens).Yuma记得的旧事;
  assert.doesNotMatch(JSON.stringify(filtered),/画册|把那页折起来/);
  const frozen={...run,web:{...run.web,nodes:{...run.web.nodes,freedom:{...freedom,frozenSlice:37},wild:{...wild,alive:false}}}};
  assert.deepEqual(recallFor(frozen,options[0],'choice'),[]);
  assert.doesNotMatch(JSON.stringify(compileRoomSceneContext(frozen).Yuma记得的旧事),/远方|耐心/);
  const prop={...memory({...state,slice:19}),nodeId:'glass',quote:'拿起便携玻璃盒，看见里面一条很细的裂纹。'};
  const busy={...run,snapshots:[...run.snapshots,prop]};
  assert.deepEqual(recallFor(busy,options[0],'choice').map(hit=>hit.path),['/memories/'+snow.id]);
  assert.deepEqual(recallFor(busy,options[2],'choice'),[]);
  const old={...run,snapshots:[{...snow,quote:'窗子外头还有很远很远的地方。',replay:undefined}]};
  assert.match(recallFor(old,'带她出去看看','choice')[0].text,/很远很远/);
});

test('recognized room items carry familiarity cues and single-char keepsake targets never shred everyday prose',()=>{
  const base=startNewRun().run;
  const floatItem={id:'float-1',templateId:'glass-float',templateVersion:2,name:'套着旧麻绳的玻璃浮球',kind:'touch',room:'pool',tags:['float'],at:[0,0,0]};
  const stormItem={id:'storm-1',templateId:'storm-glass',templateVersion:2,name:'会随晴雨落雪的气象风暴瓶',kind:'ether',room:'office',tags:['wind'],at:[0,0,0]};
  const floatStar={...base.web.nodes.water,id:'float',name:'漂浮',isInstinctBase:false,alive:true};
  const poolRun={
    ...base,
    cycle:2,
    items:[floatItem,stormItem],
    recognitions:[{itemId:'float-1',templateId:'glass-float',slice:6,quote:'按不下去'}],
    web:{...base.web,nodes:{...base.web.nodes,float:floatStar}},
    turn:{target:'pool',script:null,sceneBrief:{focus:'水光捉迷藏',direction:'通风塔外隐约传来冷风呼声，气象风暴瓶在隔壁。',tone:'明快',relatedStars:['光']}},
  };
  const poolCtx=compileRoomSceneContext(poolRun);
  assert.match(poolCtx.身边的东西[0],/套着旧麻绳的玻璃浮球.*露缇早已认识并熟悉的旧物，已懂「漂浮」/);
  assert.match(poolCtx.起手.direction,/通风塔外隐约传来冷风呼声/);
  assert.doesNotMatch(poolCtx.起手.direction,/风暴瓶|storm-glass/);

  // In C7-C8, frosted or extinguished target stars must never claim Lutie still remembers them.
  const waningForgotten={
    ...poolRun,
    cycle:8,
    web:{...poolRun.web,nodes:{...poolRun.web.nodes,float:{...floatStar,alive:false}}},
  };
  assert.doesNotMatch(compileRoomSceneContext(waningForgotten).身边的东西[0],/早已认识并熟悉/);

  // Close-suggestion reminder stays quiet through T2 (completedTurns=2) and starts at T3 (completedTurns=3).
  const turnHistory=(count)=>Array.from({length:count},(_,i)=>[
    {role:'assistant',turn:i+1,content:'露缇：光在动。'},
    {role:'user',turn:i+2,content:'继续看'},
  ]).flat();
  const t2=writerAssembly('continue',poolRun,poolCtx,turnHistory(2),'继续看');
  const t3=writerAssembly('continue',poolRun,poolCtx,turnHistory(3),'继续看');
  assert.doesNotMatch(t2.preset.sequence.find(n=>n.id==='direction')?.text ?? '',/<suggest_close>/);
  assert.match(t3.preset.sequence.find(n=>n.id==='direction')?.text ?? '',/<suggest_close>/);
  assert.match(t3.format,/界面会自动亮起「合上手记」/);
  assert.match(t3.preset.sequence.find(n=>n.id==='visualNovelStyle')?.text ?? '',/允许 Yuma 顺着露缇的反应自然再接上一两句/);
});
