import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readLoreBooks} from '@koma/protocol/lore-files'
import {compileWriterPreset} from '@koma/protocol'
import {extension as app, modelSamples} from '../dist-koma/lutie.koma-app/server/index.mjs'
import {playSample} from '../prototype/js/v3-play-samples.js'
import {endingCamera} from '../prototype/js/ending-exhibit.js'
import {archiveDirection,endingDirection,endingOpeningDirection,ritualFormat,stillWaterOpeningDirection} from '../src/llm/prompts.ts'
import {buildRitualCot} from '../src/llm/preset.ts'
import {replayBeats} from '../prototype/js/memory-record.js'
import {diffViewAnimations} from '../src/game/view-v3.ts'
import {ROOM_NAMES} from '../src/game/state.ts'
import {DESTINATIONS} from '../src/game/outings.ts'

const books=readLoreBooks(fileURLToPath(new URL('../dist-koma/lutie.koma-app/lorebooks/',import.meta.url)))
const seed=(name='finale')=>app.state.parse({game:playSample(name).initial,prologueSeen:true})
const roundTrip=s=>app.state.parse(JSON.parse(JSON.stringify(s)))
const apply=(s,action,payload={},data)=>app.apply(s,action,payload,'floor',data,'request')
const reserve=(s,intent,nodeIds)=>roundTrip(apply(s,'reserveEnding',{intent,nodeIds}).state)
const closing={pick:{kind:'close'}}
const decision={decisionId:'request'}
const submit='commit_scene_settlement'
const note={gmNote:'尾声批注'}
function perform(s,action,payload={},place) {
  const event={action,payload}
  const policy=app.agent.dispatch(s,event)
  const request=policy.writer ?? modelSamples.gm[action].input
  const assembly=app.agent.projectWriter(s,event,request,books)
  if (place) {
    const projected=app.agent.projectContext(s,event,books)
    const context=projected.场景
    const habitat=assembly.loreBooks.find(b=>b.bookId==='habitat').entries.filter(e=>e.active)
    assert.deepEqual(projected.世界书,habitat.map(e=>e.content))
    assert.equal(habitat.length,place==='shoal'?2:3)
    const sent=compileWriterPreset(assembly).messages.map(m=>m.content).join('\n')
    assert.ok(sent.includes(endingDirection) && sent.includes(context.语气))
    assert.ok(sent.includes('意向：'+context.意向))
    assert.ok(sent.includes('封存的星：'+(context.封存的星.join('、')||'空封')))
    assert.equal(context.留影.length,context.体裁==='montage' ? 3 : 0)
    for (const card of context.留影) assert.ok(sent.includes(card.来源+' · '+card.文字))
    assert.doesNotMatch(sent,/原本打算去主水池|\[object Object\]/)
    const locations=habitat.filter(e=>e.folderPath[0]==='观察舱分区')
    assert.deepEqual(locations.map(e=>e.id),place==='shoal'?[]:[place])
    if (place==='shoal') assert.ok(sent.includes('此刻身在'+context.地点+'。'))
    else assert.equal(sent.split(locations[0].content).length,2)
    assert.equal(context.隔窗,place==='window')
    if (place!=='window') assert.doesNotMatch(sent,/^  glass:/m)
  }
  const finale=s.game.run.pendingEnding ?? s.game.run.turn?.finale
  const sample=modelSamples.writer[request.mode]
  if (finale?.allowLutieSpeech===false) assert.throws(()=>assembly.decode(sample),/禁止输出/)
  const {mutation}=assembly.decode(modelSamples.writer[assembly.preset.generationProfileRef ?? request.mode])
  return roundTrip(apply(s,action,payload,mutation.prepared).state)
}

test('seal validates eligibility, number, identity, carry trip and mature fruit before creating a reservation',()=>{
  const s=seed()
  for (const ids of [['home','ember'],['home','freedom'],['water'],['echo','echo'],['unknown','ember'],['pain','echo','ember','tideline']])
    assert.throws(()=>reserve(s,'keep',ids))
  assert.deepEqual(reserve(s,'keep',['echo']).game.run.pendingEnding.choice.nodeIds,['echo'])
  assert.throws(()=>reserve(seed('finale-still'),'reverse',[]))
  const unripe=structuredClone(s)
  delete unripe.game.run.web.fruitMaturedAt.freedom
  assert.throws(()=>reserve(unripe,'release',[]))
  const solo=structuredClone(s)
  solo.game.run.history.find(h=>h.outing?.dest==='shoal').outing.mode='solo'
  assert.throws(()=>reserve(solo,'release',[]))
  const pending=reserve(s,'keep',['home'])
  assert.throws(()=>reserve(pending,'keep',['home']))
  assert.throws(()=>reserve(pending,'release',[]))
  assert.throws(()=>apply(pending,'finishSceneNotesLocally',{decisionId:'wrong'}))
  assert.equal(app.projectView(pending).chamber.pendingEnding.location.room,'wetdeck')
  assert.equal(pending.game.profile.cabinet.length,0)
})

for (const [sample,intent,ids,stage,place,first] of [
  ['finale-still','none',[],'STILL_WATER','window',true],
  ['finale','farewell',[],'LETTING_GO','window',false],
  ['finale','keep',['ember','echo','tideline'],'PRIVATE_GARDEN','wetdeck',true],
  ['finale','release',['echo','ember'],'FOG_SEA','shoal',false],
  ['finale-wild','farewell',['twilight'],'LETTING_GO','window',true],
  ['finale-wild','none',['twilight'],'UNCLASSIFIED','window',false],
]) test('Hosted '+stage+' projects one real location and archives once, player first: '+first,()=>{
  const initial=seed(sample)
  const pending=reserve(initial,intent,ids)
  const {createdAt}=pending.game.run.pendingEnding
  const shot=app.projectView(pending).chamber.pendingEnding.location
  const start=perform(pending,'openEnding',{},place)
  assert.equal(start.game.run.pendingEnding,undefined)
  assert.deepEqual(app.projectView(start).hud.scene.location,shot)
  const second=perform(start,'respondScene',{pick:0},place)
  const dialogue=intent==='keep'
  if (!dialogue) {
    assert.throws(()=>perform(start,'respondScene',closing))
    assert.throws(()=>perform(start,'respondScene',{pick:{kind:'custom',text:'还在吗'}}))
    assert.throws(()=>perform(start,'respondScene',{pick:2}))
  }
  const close=dialogue ? perform(second,'respondScene',closing,place) : second
  assert.equal(close.game.run.turn.settlement,null)
  assert.equal(!!close.game.run.turn.script.exitChoice,dialogue)
  assert.deepEqual(app.agent.pending(close),{action:submit,...decision})
  const event={action:submit,payload:decision}
  const policy=app.agent.dispatch(close,event)
  assert.ok(policy.task.includes(archiveDirection))
  assert.equal(app.agent.projectContext(close,event).本场.轮次.length,dialogue ? 3 : 2)
  const tool=app.agent.tools[submit]
  const mock=modelSamples.gm[policy.sampleId ?? submit]
  assert.equal(mock.tool,submit)
  assert.ok(tool.taskSchema(close).safeParse(mock.input).success)
  assert.deepEqual(Object.keys(tool.taskSchema(close).shape),['gmNote','runChronicle'])
  for (const invalid of [{},{gmNote:' '},{...note,episodes:[]},{...note,pressureDelta:1}]) {
    assert.equal(tool.taskSchema(close).safeParse(invalid).success,false)
    assert.throws(()=>tool.execute(close,invalid,event))
    assert.throws(()=>apply(close,submit,decision,invalid))
  }
  const mutation=tool.execute(close,note,event).mutation
  const send=s=>apply(s,submit,decision,mutation.prepared)
  const confirm=s=>apply(s,'completeScene',decision)
  const early=first ? confirm(close) : send(close)
  const intermediate=roundTrip(early.state)
  assert.equal(intermediate.game.run.ending,null)
  assert.equal(!!intermediate.game.run.turn.journalRequested,first)
  assert.equal(!!app.agent.pending(intermediate),first)
  assert.throws(()=>first?confirm(intermediate):send(intermediate))
  const late=first ? send(intermediate) : confirm(intermediate)
  const archived=roundTrip(late.state)
  const {run,profile}=archived.game
  assert.equal(run.phase,'summary')
  assert.equal(run.turn,null)
  assert.equal(run.ending.stage.stageId,stage)
  assert.equal(run.ending.completedAt,createdAt)
  assert.equal(run.ending.gmNote,note.gmNote)
  assert.deepEqual((first?late:early).result.recap,{title:run.ending.stage.title,overview:note.gmNote,episodes:[]})
  if(!first) {
    assert.equal(early.result.awaitingConfirmation,true)
    assert.equal(late.result.settlementFloorId,'floor')
  }
  assert.equal(run.ending.decisions.length,dialogue ? 2 : 1)
  assert.equal(replayBeats(run.ending).length,run.ending.beats.length+run.ending.decisions.length)
  assert.equal(endingCamera(run.ending,{get:()=>app.projectView(archived).hud}),place==='window'?'pool':place)
  assert.equal(app.projectView(archived).hud.finale.ending.stage.stageId,stage)
  for(const [state,phase] of [[initial,'待凝晶'],[pending,'尾声已预约'],[start,'尾声进行中'],[archived,'已归档']]) {
    const {meta,label}=app.projectSaveSummary(state)
    const location=state===initial ? '观察窗' : ROOM_NAMES[place] ?? DESTINATIONS[place] ?? '观察窗'
    assert.equal(meta.placeLabel,location)
    assert.equal(meta.phaseLabel,phase)
    assert.ok(label.includes('第 '+run.runIndex+' 周目 · '+location+' · '+phase))
  }
  assert.ok(app.projectSaveSummary(archived).label.includes(run.ending.stage.title))
  assert.deepEqual([...Object.values(profile.canonArchive).flat(),...profile.wildArchive],[run.ending])
  assert.equal(profile.wildArchive.length,Number(stage==='UNCLASSIFIED'))
  assert.equal(profile.cabinet.length,ids.length)
  for(const core of profile.cabinet) assert.equal(core.createdAt,createdAt)
  assert.deepEqual({...run,ending:null},initial.game.run)
  assert.throws(()=>confirm(archived))
  assert.throws(()=>send(archived))
  assert.throws(()=>reserve(archived,intent,ids))
})

test('local takeovers preserve the reservation, performed lines and player input, without fabricating a GM note',()=>{
  const reserved=reserve(seed(),'keep',['home'])
  const local=apply(reserved,'finishSceneNotesLocally', {decisionId:'local/floor'})
  const record=roundTrip(local.state).game.run.ending
  assert.equal(record.completedAt,reserved.game.run.pendingEnding.createdAt)
  assert.deepEqual(record.beats,record.stage.fallbackBeats)
  assert.ok(record.beats.every(beat=>!beat.glassTouch))
  const opened=perform(reserved,'openEnding')
  assert.throws(()=>apply(opened,'respondSceneLocally',{pick:{kind:'custom',text:'继续'}}))
  const failed=roundTrip(apply(opened,'respondSceneLocally',{pick:{kind:'close'}}).state)
  assert.equal(app.agent.pending(failed),undefined)
  const finished=apply(failed,'finishSceneNotesLocally',{decisionId:'local/request'})
  const ending=roundTrip(finished.state).game.run.ending
  assert.equal(ending.decisions[0].label,'合上手记')
  assert.deepEqual(ending.beats.map(beat=>beat.text),[...opened.game.run.turn.script.beats,...record.beats].map(beat=>beat.text))
  const closingState=perform(opened,'respondScene',closing)
  const waiting=roundTrip(apply(closingState,'completeScene',decision).state)
  const saved=apply(waiting,'finishSceneNotesLocally',decision)
  assert.deepEqual(saved.result.recap.episodes,[])
  assert.equal(roundTrip(saved.state).game.run.ending.gmNote,undefined)
  assert.throws(()=>apply(saved.state,submit,decision,note))
})

test('nextRun seats zero to three cabinet IDs and a restart rebuilds only this opening',()=>{
  const sealed=seed('cradle')
  const ids=sealed.game.profile.cabinet.map(core=>core.id)
  for(const coreIds of [ids.slice(0,4),['ember'],[ids[0],ids[0]]]) {
    assert.throws(()=>apply(sealed,'nextRun',{coreIds}))
  }
  for(const count of [0,1,2,3]) {
    const coreIds=ids.slice(ids.length-count)
    const next=apply(sealed,'nextRun',{coreIds})
    assert.equal(next.runStart,true)
    const opening=roundTrip(next.state)
    assert.deepEqual(opening.game.profile,sealed.game.profile)
    assert.deepEqual(opening.game.run.cradle,coreIds.map(coreId=>({coreId,status:'submerged',usedAnchors:[]})))
    assert.throws(()=>apply(opening,'nextRun',{coreIds}))
    const payload={id:'ether_tuning_fork'}
    assert.equal(app.agent.dispatch(opening,{action:'claimInstrument',payload}).lane,'reducer')
    for(const bad of [{id:'constructor'},{id:'local_mist_seat'},{...payload,free:true}]) {
      assert.throws(()=>apply(opening,'claimInstrument',bad))
    }
    const claimed=roundTrip(opening)
    assert.deepEqual(claimed.game.run.research,{eligible:[],claimed:[]})
    assert.throws(()=>apply(claimed,'claimInstrument',payload))
    const restart=apply(claimed,'newObservation')
    assert.equal(restart.kind,'reset')
    assert.deepEqual(roundTrip(restart.state).game,opening.game)
    assert.equal(restart.state.game.run.runIndex,8)
  }
  assert.deepEqual(apply(sealed,'newObservation').state.game,apply(sealed,'nextRun',{coreIds:[]}).state.game)
  const old=app.initial()
  old.game.profile=structuredClone(sealed.game.profile)
  const repaired=apply(roundTrip(old),'newObservation').state.game
  assert.equal(repaired.run.runIndex,8)
  assert.deepEqual(repaired.run.research.eligible,[])
  const current=seed('submerged')
  current.game.profile.researchFacts.push('dried_out')
  const reset=apply(current,'newObservation').state.game
  assert.deepEqual(reset.run.research.eligible,[])
  assert.deepEqual(reset.profile,current.game.profile)
})

test('empty Writer effects use only accepted touches for both the snapshot and the cradle',()=>{
  const sealed=seed('cradle')
  const coreId=sealed.game.profile.cabinet[0].id
  const start=roundTrip(apply(sealed,'nextRun',{coreIds:[coreId]}).state)
  const opened=perform(roundTrip(apply(start,'enterScene',{room:'pool'}).state),'openScene')
  const close=perform(opened,'respondScene',closing)
  const base=modelSamples.gm[submit].input
  const episode=base.episodes[0]
  for (const [changes,valid] of [
    [{reinforce:['玻璃','glass']},true],
    [{links:[{from:'light',to:'glass',bridgeZh:'窗上的光'}]},true],
    [{links:[{from:'glass',to:'missing',bridgeZh:'窗上的光'}]},false],
    [{},false],
  ]) {
    const prepared={...base,episodes:[{...episode,...changes}]}
    for (const first of [submit,'completeScene']) {
      const second=first===submit?'completeScene':submit
      const half=roundTrip(apply(close,first,decision,first===submit?prepared:undefined).state)
      assert.deepEqual(half.game.run.cradle,start.game.run.cradle)
      const final=roundTrip(apply(half,second,decision,second===submit?prepared:undefined).state)
      const {run}=final.game
      assert.equal(run.cradle[0].status,valid?'awakened':'submerged')
      assert.deepEqual(run.cradle[0].usedAnchors,valid?['玻璃']:[])
      assert.equal(run.snapshots.at(-1).anchorKeys.includes('玻璃'),valid)
      assert.equal(run.turn.resonance?.nodeId,valid?'glass':undefined)
      if (valid) {
        const star=run.web.nodes[run.cradle[0].awakenedNodeId]
        assert.ok(Object.values(run.web.edges).some(edge=>edge.ends.includes(star.id) && edge.ends.includes('glass')))
      }
    }
  }
})

for(const playerFirst of [false,true]) test('final GM focus consumes one ordinary anchor after both receipts, player first: '+playerFirst,()=>{
  const sealed=seed('cradle')
  const coreId=sealed.game.profile.cabinet[0].id
  const start=roundTrip(apply(sealed,'nextRun',{coreIds:[coreId]}).state)
  const entered=roundTrip(apply(start,'enterScene',{room:'dining'}).state)
  assert.throws(()=>apply(entered,'claimInstrument',{id:'ether_tuning_fork'}))
  const opened=perform(entered,'openScene')
  const replied=perform(opened,'respondScene',{pick:0})
  const close=perform(replied,'respondScene',closing)
  const confirm=s=>roundTrip(apply(s,'completeScene',decision).state)
  const send=s=>roundTrip(apply(s,submit,decision,{...modelSamples.gm[submit].input,focusStar:'glass'}).state)
  const half=playerFirst?confirm(close):send(close)
  assert.deepEqual(half.game.run.cradle,start.game.run.cradle)
  const final=playerFirst?send(half):confirm(half)
  const {run}=final.game
  assert.deepEqual(run.turn.resonance,{coreId,anchor:'玻璃',nodeId:'glass'})
  assert.deepEqual(run.cradle[0].usedAnchors,['玻璃'])
  assert.equal(run.cradle[0].status,'awakened')
  assert.equal(run.history.at(-1).nodeId,'glass')
  assert.equal(Object.values(run.web.satellites).filter(s=>s.source==='old_dream').length,0)
  const events=diffViewAnimations(app.projectView(half).hud,app.projectView(final).hud)
  assert.deepEqual(events.filter(e=>e.type==='core_resonance').map(e=>e.kind),['deja_vu','awakened'])
  assert.throws(()=>confirm(final))
  assert.throws(()=>send(final))
  assert.deepEqual(apply(final,'newObservation').state.game,start.game)
})

test('non-STILL_WATER endings ground GM and Writer in 8-year memories, separate Yuma vs Lutie lost words, and use buildRitualCot without duplicating ritualFormat',()=>{
  const base=seed('finale-wild')
  const promiseLine='我答应下次还一起吃法叶街的焦糖布丁、翻雪夜绘本'
  // Base already has 38 snapshots (slices 5..42). Put an extinguished Year-2 star + recognized item + verified promise on slice 6 (outside .slice(-16)), plus one unrecognized item.
  const snapshots=base.game.run.snapshots.map(s=>s.slice===6 ? {
    ...s,
    id:'memory-1-6',
    nodeId:'pudding',
    room:'dining',
    quote:'那年下午在餐桌前一起数焦糖布丁上的琥珀光。',
    anchorKeys:['焦糖布丁'],
    replay:{
      sceneId:'room-dining-6',
      where:'餐厨',
      choice:{index:0,label:promiseLine},
      beats:[
        {speaker:'inner',text:'餐桌前摆着法叶街的焦糖布丁。'},
        {speaker:'inner',text:'她顺着焦糖的暖香点了点头。'},
      ],
      decisions:[{afterBeat:0,index:0,label:promiseLine,custom:true}],
    },
  } : s)
  const history=base.game.run.history.map(h=>h.slice===6 ? {
    ...h,
    id:'memory-1-6',
    room:'dining',
    presentedItemId:'item-known-pudding',
    quote:'那年下午在餐桌前一起数焦糖布丁上的琥珀光。',
  } : h)
  const enriched=app.state.parse({
    ...base,
    game:{
      ...base.game,
      run:{
        ...base.game.run,
        web:{
          ...base.game.run.web,
          nodes:{
            ...base.game.run.web.nodes,
            pudding:{
              ...base.game.run.web.nodes.twilight,
              id:'pudding',name:'焦糖布丁',semanticKey:'焦糖布丁',role:'dynamic',alive:false,bornSlice:6,parentIds:['water','glass'],
            },
          },
        },
        items:[
          ...base.game.run.items,
          {id:'item-known-pudding',templateId:'caramel-cup',templateVersion:2,name:'法叶街的焦糖布丁',kind:'taste',room:'dining',source:'outing',dest:'street',mode:'solo',slice:6,originLabel:'法叶街甜食铺',tags:['pudding'],at:[0,0,0]},
          {id:'item-secret-glass',templateId:'glass-float',templateVersion:2,name:'套着旧麻绳的玻璃浮球',kind:'touch',room:'pool',source:'outing',dest:'shoal',mode:'solo',slice:12,originLabel:'西北迷雾浅滩',tags:['float'],at:[0,0,0]},
        ],
        history,
        recognitions:[
          ...(base.game.run.recognitions ?? []),
          {templateId:'caramel-cup',itemId:'item-known-pudding',memoryId:'memory-1-6'},
        ],
        promises:[
          ...(base.game.run.promises ?? []),
          {id:'promise-6-2-0-player',kind:'promise',summary:promiseLine,keywords:['焦糖布丁','绘本'],status:'open',evidence:[{memoryId:'memory-1-6',slice:6,turn:2,origin:'player_input',status:'open'}]},
        ],
        snapshots,
      },
    },
  })
  const wildPending=reserve(enriched,'none',['twilight'])
  const openEvent={action:'openEnding',payload:{}}
  const gmPolicy=app.agent.dispatch(wildPending,openEvent)
  assert.ok(gmPolicy.task.includes(endingOpeningDirection))
  assert.doesNotMatch(gmPolicy.task,/避开近两三场刚用过的物件与动作/)
  const gmCtx=app.agent.projectContext(wildPending,openEvent,books)
  assert.ok(gmCtx.本局事实摘要,'GM openEnding receives 本局事实摘要 for non-STILL_WATER endings')
  assert.ok(gmCtx.本局事实摘要.核心星来历,'GM fact summary includes core star origin')
  assert.ok(gmCtx.本局事实摘要.本局实录留影.some(s=>s.原句.includes('焦糖布丁')),'early snapshots are retained beyond slice(-16)')
  assert.ok(gmCtx.本局事实摘要.约定与兑现.some(p=>p.摘要.includes('焦糖布丁')))

  const customOpenRequest={
    ...modelSamples.gm.openEnding.input,
    brief:{
      ...modelSamples.gm.openEnding.input.brief,
      wildStyle:'A',
      focus:'翻开记着法叶街的焦糖布丁与旧约的那一页观测本',
      direction:'Yuma 翻到记着焦糖布丁与套着旧麻绳的玻璃浮球的旧页，静静看着水光。',
    },
  }
  const openAsm=app.agent.projectWriter(wildPending,openEvent,customOpenRequest,books)
  const openSent=compileWriterPreset(openAsm).messages.map(m=>m.content).join('\n')
  assert.ok(openSent.includes('Yuma 的八年手记实录'))
  assert.ok(openSent.includes('焦糖布丁'),'Yuma notebook and brief keep lost words intact for Yuma perspective')
  assert.ok(openSent.includes(promiseLine))
  assert.doesNotMatch(openSent,/玻璃浮球|glass-float|item-secret-glass/,'unrecognized items remain strictly masked')
  const openFormat=ritualFormat(true,false,false)
  assert.equal(openSent.split(openFormat).length,2,'ritualFormat is not duplicated into twoStepCot')
  const openCot=openAsm.preset.sequence.find(n=>n.id==='twoStepCot')
  assert.ok(openCot && openCot.kind==='text' && openCot.text===buildRitualCot(true,false,false))
  assert.match(openCot.text,/<think_format>[\s\S]*<planning>/)

  // Opening beats mentioning a word Lutie lost (焦糖布丁) stay intact for Yuma on closing turn
  const openingXml=[
    '<beat speaker="inner"><text>我翻开观测本，停在记着焦糖布丁和雪夜旧约的那一页。</text><lutie_cue expr="calm" body="sway" glow="steady" water="none" glass="false"/></beat>',
    '<choices>[{"label":"把记着焦糖布丁的那页折个角","hint":"留住具体旧事"},{"label":"合上本子安静守一会儿","hint":"把话留在当下"}]</choices>',
  ].join('\n')
  const opened=roundTrip(apply(wildPending,'openEnding',{},openAsm.decode(openingXml).mutation.prepared).state)
  const closeEvent={action:'respondScene',payload:{pick:0}}
  const closePolicy=app.agent.dispatch(opened,closeEvent)
  const closeAsm=app.agent.projectWriter(opened,closeEvent,closePolicy.writer,books)
  const closeSent=compileWriterPreset(closeAsm).messages.map(m=>m.content).join('\n')
  assert.ok(closeSent.includes('记着焦糖布丁和雪夜旧约'),'closing chat_history preserves Yuma notebook words')
  assert.ok(closeSent.includes('把记着焦糖布丁的那页折个角'),'closing choice input preserves Yuma notebook words')
  const closeCot=closeAsm.preset.sequence.find(n=>n.id==='twoStepCot')
  assert.ok(closeCot && closeCot.kind==='text' && closeCot.text===buildRitualCot(false,false,false))

  // STILL_WATER remains strictly zero-memory & silent
  const stillPending=reserve(seed('finale-still'),'none',[])
  const stillPolicy=app.agent.dispatch(stillPending,openEvent)
  assert.ok(stillPolicy.task.includes(stillWaterOpeningDirection))
  assert.ok(!stillPolicy.task.includes(endingOpeningDirection))
  assert.equal(app.agent.projectContext(stillPending,openEvent,books).本局事实摘要,undefined)
  const stillAsm=app.agent.projectWriter(stillPending,openEvent,modelSamples.gm.openEnding.input,books)
  const stillSent=compileWriterPreset(stillAsm).messages.map(m=>m.content).join('\n')
  assert.ok(!stillSent.includes('Yuma 的八年手记实录'))
  const stillCot=stillAsm.preset.sequence.find(n=>n.id==='twoStepCot')
  assert.ok(stillCot && stillCot.kind==='text' && stillCot.text===buildRitualCot(true,true,true))
  assert.ok(stillCot.text.includes('无声尾声校准') && !stillCot.text.includes('[LOOP: 露缇]'))
})
