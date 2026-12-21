import test from 'node:test';
import assert from 'node:assert/strict';
import {extension as app} from '../dist-koma/lutie.koma-app/server/index.mjs';
import {settlePromises,validPromises} from '../src/game/promises.ts';
import {openingQuery,recallFor,searchHistory} from '../src/llm/recall.ts';
import {elapsedLabel} from '../src/game/season-v3.ts';
import {readMemory} from '../src/llm/state-vfs.ts';
import {startNewRun} from '../src/game/engine-v3.ts';
import {readLoreBooks} from '@koma/protocol/lore-files';
import {fileURLToPath} from 'node:url';
import {compileWriterPreset} from '@koma/protocol';
import {writerText} from '../src/llm/perception.ts';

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
  assert.doesNotMatch(writerText(waning,'停靠的客轮'),/客轮/);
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
      },
    },
  };
  assert.equal(writerText(run,'静水恒温 · 浅水平台 · 形态介于水母与少女之间'),'静水恒温 · 浅水平台 · 形态介于水母与少女之间');
  assert.equal(writerText(run,'反手覆住她变轻的手背，共同记下这颗伴星'),'反手覆住她变轻的手背，共同记下这颗伴星');
  assert.doesNotMatch(writerText(run,'桌上的餐具还带着暖意，远处停着客轮'),/餐具|暖意|客轮/);
})
