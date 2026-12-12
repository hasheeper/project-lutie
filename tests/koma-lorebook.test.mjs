import test from 'node:test'
import assert from 'node:assert/strict'
import {readLoreBooks} from '@koma/protocol/lore-files'
import {fileURLToPath} from 'node:url'
import {compileWriterPreset} from '@koma/protocol'
import {extension as app} from '../dist-koma/lutie.koma-app/server/index.mjs'
import {writerAssembly} from '../src/koma-app/text-pipeline.ts'
import {ROOM_NAMES} from '../src/game/state.ts'
import {ages} from '../src/llm/prompts.ts'
import {compileRoomSceneContext} from '../src/llm/context.ts'

const books=readLoreBooks(fileURLToPath(new URL('../dist-koma/lutie.koma-app/lorebooks/',import.meta.url)))
const writer=(state,event,call)=>app.agent.projectWriter(state,event,call,books)
const initial=()=>app.apply(app.initial(),'enterScene',{room:'dining'},'floor').state
const get=(assembly,book,id)=>assembly.loreBooks.find(b=>b.bookId===book).entries.find(e=>e.id===id)
function room(run) {return writerAssembly('opening',run,compileRoomSceneContext(run),[],'坐下来',undefined,books)}
const opening={action:'openScene',payload:{},clientRequestId:'a'}

test('installed work sends complete current-room facts once and omits empty memories and objects',()=>{
  const s=initial(),run=s.game.run
  const assembly=writer(s,opening,{presetId:'opening',mode:'opening',decision:'opening',brief:{focus:'光',relatedStars:['光'],direction:'轻叩两下',tone:'轻声'}})
  assert.deepEqual(assembly.loreBooks.map(b=>b.scope),['primary','auxiliary','auxiliary'])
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
  assert.match(scene.find(e=>e.id==='brief').text,/本轮焦点：光[\s\S]*演出方向：轻叩两下/)
  for(const [book,id] of [['norrens','objects'],['memory','links'],['memory','lost'],['memory','shared']]) {
    const entry=get(assembly,book,id)
    assert.equal(entry.active,false)
    assert.ok(entry.reason);assert.ok(!('content' in entry))
  }
  const w=writer(app.initial(),{action:'whisper',payload:{input:'嗯'},clientRequestId:'w'},
    {mode:'whisper',decision:'whisper',presetId:'whisper',brief:null})
  assert.ok(get(w,'habitat','window').active)
  assert.equal(w.loreBooks.find(b=>b.bookId==='memory').entries.filter(e=>e.active).length,0)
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
  assert.ok(objects.active);assert.match(objects.content,/递到面前.*琥珀色/)
  assert.doesNotMatch(objects.content,/布丁|cup-1|caramel-cup/)
  const known={...run,recognitions:[{templateId:item.templateId,itemId:item.id,memoryId:'m',floorId:'f'}]}
  assert.match(get(room(known),'norrens','objects').content,/焦糖布丁/)
  const late=room({...known,cycle:7,web:{...known.web,nodes:{...known.web.nodes,pudding:{alive:false,name:'布丁'}}}})
  assert.match(get(late,'memory','lost').content,/避开：布丁/)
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
  const args={presetId:'opening',mode:'opening',decision:'opening',brief:{focus:'光',relatedStars:['光'],direction:'谈谈海路',tone:'轻声'}}
  assert.ok(!get(writer(state,opening,args),'norrens','mist-sea').active)
  assert.ok(get(writer(next,opening,args),'norrens','mist-sea').active)
})

test('each room has one physical habitat note, one age note and the matching camera and channel mask',()=>{
  const brief={focus:'光',relatedStars:['光'],direction:'看光',tone:'轻声'}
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
    const gm=app.agent.projectContext(state,opening).场景
    assert.equal(gm.地点,name)
    assert.equal(gm.隔窗,false)
    const {value,mutation}=assembly.decode(raw)
    assert.equal(value.beats[0].glassTouch,false)
    const opened=app.apply(state,'openScene',{},'start',mutation.prepared).state
    const scene=app.projectView(opened).hud.scene
    assert.equal(scene.where,name)
    assert.equal(scene.beats[0].glassTouch,false)
    assert.deepEqual(scene.location,key==='pool'?{kind:'window'}:{kind:'room',room:key})
    if(key==='office') {
      assert.equal(gm.同室,true)
      assert.match(get(assembly,'habitat',key).content,/已经离水/)
      const late={...state,game:{...state.game,run:{...state.game.run,cycle:7}}}
      const window=writer(late,opening,call)
      assert.ok(get(window,'habitat','window').active && !get(window,'habitat','office').active)
      assert.equal(window.decode(raw).value.beats[0].glassTouch,true)
    }
  }
})
