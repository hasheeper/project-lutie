import test from 'node:test'
import assert from 'node:assert/strict'
import {readLoreBooks} from '@koma/protocol/lore-files'
import {fileURLToPath} from 'node:url'
import {compileWriterPreset} from '@koma/protocol'
import {extension as app} from '../dist-koma/lutie.koma-app/server/index.mjs'
import {writerAssembly} from '../src/koma-app/text-pipeline.ts'
import {ROOM_NAMES} from '../src/game/state.ts'
import * as E from '../src/game/engine-v3.ts'
import {addSatellite} from '../src/game/concept-graph.ts'
import {writerText} from '../src/llm/perception.ts'
import {ages,groundedChoices} from '../src/llm/prompts.ts'
import {lutieState,readMemory} from '../src/llm/state-vfs.ts'
import {projectState} from '@koma/protocol/state-vfs'
import {compileRoomSceneContext} from '../src/llm/context.ts'

const books=readLoreBooks(fileURLToPath(new URL('../dist-koma/lutie.koma-app/lorebooks/',import.meta.url)))
const writer=(state,event,call)=>app.agent.projectWriter(state,event,call,books)
const initial=()=>app.apply(app.initial(),'enterScene',{room:'dining'},'floor').state
const get=(assembly,book,id)=>assembly.loreBooks.find(b=>b.bookId===book).entries.find(e=>e.id===id)
function room(run) {return writerAssembly('opening',run,compileRoomSceneContext(run),[],'坐下来',undefined,books)}
const opening={action:'openScene',payload:{},clientRequestId:'a'}

test('GM and Writer read exactly the enabled habitat pages for each year at the window',()=>{
  const event={action:'whisper',payload:{input:'听得到吗？'}}
  const call={mode:'whisper',decision:'whisper',presetId:'whisper',brief:null}
  for(const [index,age] of ages.entries()) {
    const state=structuredClone(app.initial())
    state.game.run.cycle=index+1
    const assembly=writer(state,event,call)
    const gm=app.agent.projectContext(state,event,books)
    const notes=['window','year-'+(index+1),'senses'].map(id=>get(assembly,'habitat',id))
    assert.ok(notes[1].content.includes(age))
    assert.equal(notes[2].slot,'world_lore_after')
    assert.deepEqual(gm.世界书,notes.map(note=>note.content))
    const text=compileWriterPreset(assembly).messages.map(msg=>msg.content).join('\n')
    for(const note of notes) assert.equal(text.split(note.content).length,2)
  }
  const disabled=books.map(b=>b.scope==='primary'?{...b,enabled:false}:b)
  assert.deepEqual(app.agent.projectContext(app.initial(),event,disabled).世界书,[])
})

test('the current whisper leaves both views at the season boundary and open buds stay director-only',()=>{
  const game=E.recordWhisper(E.startNewRun(),'旧季暗号','旧季回应')
  const first=E.playScene(E.commitAction(game,{kind:'room',room:'pool'}))
  const settled=E.enterWebStep(E.settleSlice(E.applyChoice(first,0),[]))
  const season=app.agent.projectContext({game:settled},{action:'finishSceneSeason',payload:{}},books)
  assert.equal(JSON.stringify(season).split('旧季暗号').length,2)
  const state={game:E.commitAction(E.advanceSlice(settled),{kind:'room',room:'dining'})}
  const run=structuredClone(state.game.run)
  run.web.buds=[
    {id:'b1',status:'pending',theme:'导演待办',parentIds:['water','glass'],concept:{name:'波纹'}},
    {id:'b2',status:'crystallized',theme:'已兑现',parentIds:['name','touch'],concept:{name:'旧约'}},
  ]
  const gm=app.agent.projectContext({game:{...state.game,run}},opening,books)
  assert.deepEqual(gm.本季.星蕾,[run.web.buds[0]])
  assert.doesNotMatch(JSON.stringify(gm),/旧季暗号|旧季回应|已兑现/)
  const assembly=room(run)
  assert.equal(get(assembly,'memory','whispers').active,false)
  const sent=compileWriterPreset(assembly).messages.map(m=>m.content).join('\n')
  assert.doesNotMatch(sent,/旧季暗号|旧季回应|导演待办|已兑现/)
})

test('the last tide is marked only in the negative list, current player input survives masking',()=>{
  const state=structuredClone(app.initial()), run=state.game.run
  run.slice=34
  run.cycle=7
  run.web.nodes.bell={...run.web.nodes.water,id:'bell',alive:false,name:'银铃'}
  run.lastDecay={slice:33,extinguishedNodeIds:['bell'],extinguishedSatelliteIds:[]}
  run.items=[{id:'cup',name:'焦糖布丁',kind:'taste',templateId:'caramel-cup',room:'pool'}]
  run.whispersThisSlice=[{input:'银铃和焦糖布丁',reply:'银铃'}]
  const input='刚才说的银铃和焦糖布丁呢？'
  const assembly=writer(state,{action:'whisper',payload:{input}},{mode:'whisper',decision:'whisper',presetId:'whisper',brief:null})
  const lost=get(assembly,'memory','lost').content
  assert.match(lost,/银铃（上次退潮）/)
  const text=compileWriterPreset(assembly).messages.map(msg=>msg.content).join('\n')
  assert.ok(text.includes(input))
  assert.doesNotMatch(text.replace(input,'').replace(lost,''),/银铃|布丁|caramel-cup/)
})

test('recent episodes replay through current recognition and decay filters without altering the source or player input',()=>{
  const state=structuredClone(app.initial()), run=state.game.run
  run.cycle=7
  run.slice=34
  run.web.nodes.bell={...run.web.nodes.water,id:'bell',alive:false,name:'银铃'}
  run.items=[{id:'cup',name:'焦糖布丁',kind:'taste',templateId:'caramel-cup',room:'pool'}]
  const recent=[{episodeId:'a',digest:'留在桌边的银铃',quote:'那是焦糖布丁。'},
    {episodeId:'b',digest:'她说「先等等。」',quote:'先等等。'}]
  const input='还记得银铃和焦糖布丁吗？'
  const event={action:'whisper',payload:{input}}
  const call={mode:'whisper',decision:'whisper',presetId:'whisper',brief:null}
  const assembly=app.agent.projectWriter(state,event,call,books,recent)
  const shared=get(assembly,'memory','shared').content
  assert.match(shared,/留在桌边的/)
  assert.doesNotMatch(shared,/银铃|布丁/)
  const sent=compileWriterPreset(assembly).messages.map(m=>m.content).join('\n')
  assert.ok(sent.includes(input))
  assert.equal(sent.split('先等等。').length,2)
  const gm=app.agent.projectContext(state,event,books,recent)
  assert.ok(gm.经历.some(line=>line.includes('留在桌边的银铃') && line.includes('那是焦糖布丁。')))
  run.recognitions=[{templateId:'caramel-cup',itemId:'cup',memoryId:'m',floorId:'f'}]
  const after=app.agent.projectWriter(state,event,call,books,recent)
  assert.match(get(after,'memory','shared').content,/那是焦糖布丁。/)
  assert.doesNotMatch(get(after,'memory','shared').content,/银铃/)
})

test('pending links settle in place and expired or superseded hooks stay in LOD 2',()=>{
  const run=structuredClone(initial().game.run)
  const edge={id:'edge-test',ends:['name','touch'],status:'pending',createdSlice:5}
  run.web.edges[edge.id]=edge
  const path='/hooks/pending/'+edge.id
  const read=(input,lod)=>projectState(lutieState(run,{input}),{perspective:'gm',lod,paths:new Set([path])})
  assert.equal(read('',0)[0].value.pending.id,edge.id)
  edge.status='live'
  edge.bridgeZh='旧约'
  assert.deepEqual(read('',0),[])
  assert.deepEqual(read('',1),[])
  assert.ok(read('名字',1)[0].value.settled.includes('名字'))
  for (const status of ['broken','expired','split']) {
    edge.status=status
    assert.deepEqual(read('名字',1),[])
    assert.equal(read('名字',2)[0].value.edge.status,status)
  }
})

const testWritersRoom = {
  rejectedDraft: '平庸初稿：隔窗发呆。无戏，毙掉。',
  privateHook: '用眼前光线变化带出具体互动反差。',
  twoSides: '露缇顺着光斑试探；Yuma 停手观察她的反应。',
}

test('Lens applies only to masked facts and never drops the loss boundary, including in late cycles',()=>{
  for(const cycle of [7,8]) {
    const state=structuredClone(initial()),run=state.game.run
    run.cycle=cycle
    run.slice=cycle===7?34:39
    run.web.nodes.bell={...run.web.nodes.water,id:'bell',alive:false,name:'银铃'}
    run.items=[{id:'cup',name:'焦糖布丁',kind:'taste',templateId:'caramel-cup',room:'dining'}]
    const recent=[{episodeId:'old',digest:'一场旧事',quote:'银铃旁的焦糖布丁。'}]
    const call={mode:'opening',decision:'opening',presetId:'opening',brief:{writersRoom:testWritersRoom,focus:'光',relatedStars:['光'],tone:'轻声',direction:'看杯子'}}
    const project=lens=>app.agent.projectWriter({...state,zone:{...state.zone,lens}},opening,call,books,recent)
    const target={target:'episode',id:'old'}
    const focus=project([{...target,mode:'emphasize',hint:'再看银铃与焦糖布丁'}])
    const notes=focus.slots.gm_notes.map(n=>n.text).join('')
    assert.match(notes,/一场旧事/)
    assert.doesNotMatch(notes,/银铃|布丁/)
    assert.equal(get(focus,'memory','shared').active,false)
    const quiet=project([{...target,mode:'de_emphasize'}])
    assert.match(get(quiet,'memory','shared').content,/背景 · 一场旧事/)
    assert.equal(get(project([{...target,mode:'suppress'}]),'memory','shared').active,false)
    const blocked=project([{target:'book',id:'memory',mode:'suppress'}])
    assert.ok(get(blocked,'memory','lost').content.includes('银铃'))
    assert.equal(get(blocked,'memory','shared').active,false)
    assert.equal(get(project([{target:'book',id:'norrens',mode:'select'}]),'norrens','mist-sea').active,true)
    const huge=Array.from({length:100},(_,i)=>({episodeId:String(i),digest:'旧事'+i,quote:'很长的记忆'.repeat(30)+i}))
    const memory=readMemory(run,{recent:huge},'writer')
    assert.ok(memory.used.history<=800)
    assert.ok(memory.experiences.length<huge.length)
  }
})

test('the actual Writer frame budgets old losses and impressions across the foreground and books',()=>{
  const s=initial(), run=s.game.run
  run.cycle=7
  run.slice=34
  for (const id of ['water','glass','light','touch']) {
    for (let i=0;i<9;i++) {
      run.web=addSatellite(run.web,id,{name:'微澜'+id+i,points:{p:12,k:0,m:0}},'event')
    }
  }
  const focus=Object.values(run.web.satellites).find(s=>s.name==='微澜glass0')
  s.zone.lens=[{target:'path',id:'/graph/satellites/'+focus.id,mode:'emphasize'}]
  const ids=[]
  for (let i=0;i<30;i++) {
    const id='lost-'+i
    run.web.satellites[id]={...focus,id,status:'lost',name:'雾滴'+String(i).padStart(2,'0')}
    ids.push(id)
  }
  run.web.nodes.bell={...run.web.nodes.glass,id:'bell',alive:false,name:'银铃'}
  run.lastDecay={slice:33,extinguishedNodeIds:[],extinguishedSatelliteIds:ids}
  const brief={writersRoom:testWritersRoom,focus:'水',relatedStars:['光','触碰','玻璃'],direction:'看水纹',tone:'轻声'}
  const assembly=writer(s,opening,{presetId:'opening',mode:'opening',decision:'opening',brief})
  const sent=compileWriterPreset(assembly).messages.map(m=>m.content).join('\n')
  const lost=get(assembly,'memory','lost').content
  assert.ok(lost.includes('银铃') && !lost.includes('雾滴29'))
  assert.equal(lost.match(/雾滴\d+/g).length,17)
  assert.doesNotMatch(writerText(run,'雾滴29'),/雾滴29/)
  const seen=sent.match(/微澜[a-z]+\d/g)
  assert.ok(seen.includes(focus.name))
  assert.equal(seen.length,4)
  assert.equal(new Set(seen).size,seen.length)
  for(const id of ['water','glass','light','touch']) assert.ok(seen.filter(w=>w.includes(id)).length<=2)
  assert.equal(readMemory(run,{},'gm').common.已经想不起的词.length,31)
})

test('glass repetition stays in the last user frame and yields to the player',()=>{
  const {run}=E.commitAction(E.startNewRun(),{kind:'room',room:'pool'})
  run.snapshots=[1,2].map(slice=>({slice,id:'m'+slice,room:'pool',quote:'她敲了两下玻璃。'}))
  const assemble=(mode,input)=>writerAssembly(mode,run,compileRoomSceneContext(run),[],input,undefined,books)
  for(const mode of ['opening','continue']) {
    const plan=assemble(mode,'听一听')
    assert.ok(plan.format.includes(groundedChoices))
    const messages=compileWriterPreset(plan).messages
    assert.equal(messages.at(-1).role,'user')
    assert.match(messages.at(-1).content,/不必重复「[^」]*敲玻璃/)
    assert.match(messages.at(-1).content,/无需在正文里反向强调未做该动作/)
    assert.ok(!messages.slice(0,-1).some(m=>m.content.includes('不必重复「敲玻璃')))
  }
  const text=plan=>compileWriterPreset(plan).messages.map(m=>m.content).join('\n')
  assert.doesNotMatch(text(assemble('continue','再敲一下玻璃')),/不必重复「[^」]*敲玻璃/)
  run.turn.target='living'
  assert.doesNotMatch(text(assemble('opening','听一听')),/不必重复「[^」]*敲玻璃/)
})

test('the full directory survives six-node scene framing and uses the same qualitative grades on both sides',()=>{
  const state=structuredClone(initial()), run=state.game.run
  const nodes=run.web.nodes
  nodes.echo={...nodes.light,id:'echo',name:'回声',intrinsic:{p:0,k:0,m:25}}
  nodes.glass.intrinsic={p:20,k:20,m:0}
  const gm=app.agent.projectContext(state,opening,books)
  assert.equal(gm.活星.length,7)
  const assembly=room(run)
  const words=get(assembly,'memory','known').content
  for(const [name,grade] of [['回声','心智觉醒'],['玻璃','熟悉渐丰'],['水','初生朦胧']]) {
    assert.equal(gm.活星.find(s=>s.名称===name).质地,grade)
    assert.ok(words.includes(grade+'（'+name))
  }
  assert.doesNotMatch(words,/20|intrinsic|echo|spectrum/)
})

test('installed work sends complete current-room facts once and omits empty memories and objects',()=>{
  const s=initial(),run=s.game.run
  const assembly=writer(s,opening,{presetId:'opening',mode:'opening',decision:'opening',brief:{writersRoom:testWritersRoom,focus:'光',relatedStars:['光'],direction:'轻叩两下',tone:'轻声'}})
  assert.deepEqual(assembly.loreBooks.map(b=>b.bookId),['habitat','norrens','nova','memory'])
  assert.deepEqual(assembly.loreBooks.map(b=>b.scope),['primary','auxiliary','auxiliary','auxiliary'])
  const {entries,messages}=compileWriterPreset(assembly)
  for(const fact of [get(assembly,'habitat','dining').content,ages[run.cycle-1]]) {
    assert.equal(messages.filter(m=>m.content.includes(fact)).length,1)
  }
  for(const slot of ['world_lore_before','world_lore_after','character_and_scene']) {
    for(const item of entries.find(e=>e.marker===slot).items) {
      assert.doesNotMatch(item.text,/^\s*(?:\[|\{)|"起手"|\[object Object\]/u)
      assert.ok(item.text.trim())
    }
  }
  const scene=assembly.slots.character_and_scene
  assert.match(scene.find(e=>e.id==='brief').text,/眼前小事：光[\s\S]*现场状况：轻叩两下[\s\S]*气氛：轻声/)
  for(const [book,id] of [['norrens','objects'],['memory','links'],['memory','lost'],['memory','shared']]) {
    const entry=get(assembly,book,id)
    assert.equal(entry.active,false)
    assert.ok(entry.reason);assert.ok(!('content' in entry))
  }
  const w=writer(app.initial(),{action:'whisper',payload:{input:'嗯'},clientRequestId:'w'},
    {mode:'whisper',decision:'whisper',presetId:'whisper',brief:null})
  assert.ok(get(w,'habitat','window').active)
  assert.deepEqual(w.loreBooks.find(b=>b.bookId==='memory').entries.filter(e=>e.active).map(e=>e.id),['known'])
  assert.match(get(w,'memory','known').content,/初生朦胧（水、光、触碰、痛、玻璃、名字）/)
  assert.equal(compileWriterPreset(w).messages.filter(m=>m.content.includes(ages[run.cycle-1])).length,1)
  assert.ok(!get(w,'habitat','dining').active)
  const later=room({...run,cycle:5,turn:{...run.turn,target:'living'}})
  assert.ok(get(later,'habitat','living').active && get(later,'habitat','year-5').active)
  assert.ok(!get(later,'habitat','dining').active && !get(later,'habitat','year-2').active)
})
test('items expose sensory evidence until recognized and lost words only enter the negative boundary',()=>{
  const base=initial().game.run
  const item={id:'cup-1',kind:'taste',templateId:'caramel-cup',name:'焦糖布丁',tags:[],room:'dining',at:[0,0,0]}
  const run={...base,items:[item],turn:{...base.turn,presentedItemId:item.id}}
  const objects=get(room(run),'norrens','objects')
  assert.ok(objects.active);assert.match(objects.content,/递到面前.*琥珀晕/)
  assert.doesNotMatch(objects.content,/布丁|cup-1|caramel-cup/)
  const known={...run,recognitions:[{templateId:item.templateId,itemId:item.id,memoryId:'m',floorId:'f'}]}
  assert.match(get(room(known),'norrens','objects').content,/焦糖布丁/)
  const late=room({...known,cycle:7,web:{...known.web,nodes:{...known.web.nodes,pudding:{alive:false,name:'布丁'}}}})
  assert.match(get(late,'memory','lost').content,/已经想不起这些词：布丁/)
  const positive=late.loreBooks.flatMap(b=>b.entries.filter(e=>e.active && e.id!=='lost').map(e=>e.content))
  assert.doesNotMatch(positive.join('\n'),/布丁/)
})
test('only declared GM entries can be lit, once per zone and before the same Writer call',()=>{
  const state=initial(), tool=app.agent.tools.activate_lore_entry, ref={bookId:'norrens',entryId:'mist-sea'}
  assert.ok(app.agent.dispatch(state,opening).tools.includes('activate_lore_entry'))
  assert.throws(()=>tool.execute(state,{...ref,entryId:'unknown'},opening,books))
  assert.throws(()=>tool.execute(state,{...ref,entryId:'coast'},opening,books))
  assert.throws(()=>tool.execute(app.initial(),ref,opening,books))
  const m=tool.execute(state,ref,opening,books).mutation
  const next=app.apply(state,m.action,m.payload,undefined,m.prepared).state
  assert.equal(tool.execute(next,ref,opening,books).mutation,undefined)
  assert.deepEqual(app.state.parse(next).zone.activeLore,[{...ref,turn:1}])
  const args={presetId:'opening',mode:'opening',decision:'opening',brief:{writersRoom:testWritersRoom,focus:'光',relatedStars:['光'],direction:'谈谈海路',tone:'轻声'}}
  assert.ok(!get(writer(state,opening,args),'norrens','mist-sea').active)
  assert.ok(get(writer(next,opening,args),'norrens','mist-sea').active)
})

test('each room has one physical habitat note, one age note and the matching camera and channel mask',()=>{
  const brief={writersRoom:testWritersRoom,focus:'光',relatedStars:['光'],direction:'看光',tone:'轻声'}
  const call={presetId:'opening',mode:'opening',decision:'opening',brief}
  const raw='<beat speaker="lutie" glass="true">光。</beat><choices>[{"label":"伸手","hint":"触碰"}]</choices>'
  for(const [key,name] of Object.entries(ROOM_NAMES)) {
    const state=app.apply(app.initial(),'enterScene',{room:key},'entry').state
    assert.equal(state.zone.title,name)
    const assembly=writer(state,opening,call)
    const notes=assembly.loreBooks.find(book=>book.bookId==='habitat').entries.filter(e=>e.active)
    assert.deepEqual(notes.filter(e=>e.folderPath.includes('观察舱分区')).map(e=>e.id),[key])
    const text=compileWriterPreset(assembly).messages.map(m=>m.content).join('\n')
    for(const note of [get(assembly,'habitat',key),get(assembly,'habitat','year-2')])
      assert.equal(text.split(note.content).length,2,key)
    assert.ok(!assembly.slots.character_and_scene.some(item=>item.id==='place'))
    assert.equal(assembly.history.length,0)
    const projected=app.agent.projectContext(state,opening,books)
    assert.deepEqual(projected.世界书,notes.map(n=>n.content))
    const gm=projected.场景
    const acrossGlass=key==='pool'
    assert.equal(gm.地点,name)
    assert.equal(gm.隔窗,acrossGlass)
    const {value,mutation}=assembly.decode(raw)
    assert.equal(value.beats[0].glassTouch,acrossGlass)
    const opened=app.apply(state,'openScene',{},'start',mutation.prepared).state
    const scene=app.projectView(opened).hud.scene
    assert.equal(scene.where,name)
    assert.equal(scene.beats[0].glassTouch,acrossGlass)
    assert.deepEqual(scene.location,acrossGlass?{kind:'window'}:{kind:'room',room:key})
    if(key==='office') {
      assert.equal(gm.同室,true)
      assert.match(get(assembly,'habitat',key).content,/已经离水/)
      const late={...state,game:{...state.game,run:{...state.game.run,cycle:7}}}
      const office=writer(late,opening,call)
      assert.ok(get(office,'habitat','office').active && !get(office,'habitat','window').active)
      assert.equal(office.decode(raw).value.beats[0].glassTouch,false)
    }
  }
})

test('active event cards auto-light declared lore entries and surface Writer-visible scene premise',()=>{
  const base=initial()
  const state={
    ...base,
    game:{
      ...base.game,
      run:{
        ...base.game.run,
        cycle:3,
        air:'mist',
        turn:{...base.game.run.turn,target:'living',eventId:'fixed-fog-sea-ferry'},
      },
    },
  }
  const args={presetId:'opening',mode:'opening',decision:'opening',brief:{writersRoom:testWritersRoom,focus:'光',relatedStars:['光'],direction:'听远处的低鸣',tone:'轻声'}}
  const assembly=writer(state,opening,args)
  assert.equal(get(assembly,'norrens','mist-sea').active,true)
  const premise=assembly.slots.character_and_scene.find(item=>item.id==='event-premise')
  assert.ok(premise && premise.text.includes('以太列车汽笛'))
  // Whisper on the observation window must not pull in scene event lore.
  const whisperAssembly=writer(state,{action:'whisper',payload:{input:'听见什么了？'},clientRequestId:'w-evt'},
    {mode:'whisper',decision:'whisper',presetId:'whisper',brief:null})
  assert.equal(get(whisperAssembly,'norrens','mist-sea').active,false)
})

test('nova macro-world book stays dormant by default and activates selectively via GM tool',()=>{
  const state=initial(), tool=app.agent.tools.activate_lore_entry
  const args={presetId:'opening',mode:'opening',decision:'opening',brief:{writersRoom:testWritersRoom,focus:'水',relatedStars:['水'],direction:'聊起港口访客',tone:'轻声'}}
  const baseline=writer(state,opening,args)
  const nova=baseline.loreBooks.find(b=>b.bookId==='nova')
  assert.ok(nova && nova.entries.length >= 8)
  assert.equal(nova.entries.filter(e=>e.active).length,0)

  const lit=tool.execute(state,{bookId:'nova',entryId:'felinid'},opening,books).mutation
  const next=app.apply(state,lit.action,lit.payload,undefined,lit.prepared).state
  const updated=writer(next,opening,args)
  assert.equal(get(updated,'nova','felinid').active,true)
  assert.match(get(updated,'nova','felinid').content,/渔猫族/)
  assert.equal(get(updated,'nova','arcadia').active,false)
})

test('habitat/early-years stays dormant by default and auto-lights for cohabitation event cards',()=>{
  const base=initial()
  const args={presetId:'opening',mode:'opening',decision:'opening',brief:{writersRoom:testWritersRoom,focus:'触碰',relatedStars:['触碰'],direction:'在门框边量身高',tone:'轻快'}}
  const baseline=writer(base,opening,args)
  assert.equal(get(baseline,'habitat','early-years').active,false)

  const state={
    ...base,
    game:{
      ...base.game,
      run:{
        ...base.game.run,
        cycle:4,
        turn:{...base.game.run.turn,target:'living',eventId:'fixed-doorframe-pencil-marks'},
      },
    },
  }
  const active=writer(state,opening,args)
  assert.equal(get(active,'habitat','early-years').active,true)
  const premise=active.slots.character_and_scene.find(item=>item.id==='event-premise')
  assert.ok(premise && premise.text.includes('铅笔短杠'))
  const whisperAssembly=writer(state,{action:'whisper',payload:{input:'在看什么？'},clientRequestId:'w-early'},
    {mode:'whisper',decision:'whisper',presetId:'whisper',brief:null})
  assert.equal(get(whisperAssembly,'habitat','early-years').active,false)
})

test('habitat/diet-taste and norrens/faye-sweets stay dormant by default and auto-light on dining routine events',()=>{
  const base=initial()
  const args={presetId:'opening',mode:'opening',decision:'opening',brief:{writersRoom:testWritersRoom,focus:'水',relatedStars:['水'],direction:'一起吃晚餐',tone:'轻声'}}
  const baseline=writer(base,opening,args)
  assert.equal(get(baseline,'habitat','diet-taste').active,false)
  assert.equal(get(baseline,'norrens','faye-sweets').active,false)

  const state={
    ...base,
    game:{
      ...base.game,
      run:{
        ...base.game.run,
        cycle:3,
        turn:{...base.game.run.turn,target:'dining',eventId:'fixed-faye-street-amber'},
      },
    },
  }
  const active=writer(state,opening,args)
  assert.equal(get(active,'habitat','diet-taste').active,true)
  assert.equal(get(active,'norrens','faye-sweets').active,true)
  const premise=active.slots.character_and_scene.find(item=>item.id==='event-premise')
  assert.ok(premise && premise.text.includes('牛皮纸袋'))
  const whisperAssembly=writer(state,{action:'whisper',payload:{input:'闻到香味了？'},clientRequestId:'w-diet'},
    {mode:'whisper',decision:'whisper',presetId:'whisper',brief:null})
  assert.equal(get(whisperAssembly,'habitat','diet-taste').active,false)
  assert.equal(get(whisperAssembly,'norrens','faye-sweets').active,false)
})
