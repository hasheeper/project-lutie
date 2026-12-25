import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readLoreBooks} from '@koma/protocol/lore-files'
import {compileWriterPreset} from '@koma/protocol'
import {extension as app, modelSamples} from '../dist-koma/lutie.koma-app/server/index.mjs'
import {playSample} from '../prototype/js/v3-play-samples.js'
import {cameraPlace} from '../prototype/js/scene-backgrounds.js'
import * as E from '../src/game/engine-v3.ts'
import { parseGame } from '../src/game/save-v3.ts'
import {diffViewAnimations} from '../src/game/view-v3.ts'
import {guardSeasonSettlement,reviewWord} from '../src/llm/cognition-guard.ts'
import {budDirection,reunionDirection,waningDirection} from '../src/llm/prompts.ts'
import {deepWaning} from '../src/llm/persona-tiers.ts'
import {compileDirectorContext,compileSeasonIncrement} from '../src/llm/context.ts'
import {sliceTimeline} from '../src/game/season-v3.ts'

const books=readLoreBooks(fileURLToPath(new URL('../dist-koma/lutie.koma-app/lorebooks/',import.meta.url)))
const seed=name=>app.state.parse({game:playSample(name).initial,prologueSeen:true})
const review=nodeId=>({action:'lingerReview',payload:{nodeId}})
const opening={action:'openScene',payload:{}}
const recall={action:'respondScene',payload:{pick:{kind:'lookback'}}}
const writer=(s,e,call=app.agent.dispatch(s,e).writer)=>app.agent.projectWriter(s,e,call,books)
const commit=(s,e,data)=>app.state.parse(JSON.parse(JSON.stringify(
  app.apply(s,e.action,e.payload,'floor',data,'request').state)))
const enter=(s,payload)=>commit(s,{action:'enterScene',payload})
const open=(s,plan=writer(s,opening,modelSamples.gm.openScene.input))=>commit(s,opening,plan.decode(modelSamples.writer.opening).mutation.prepared)
const text=assembly=>compileWriterPreset(assembly).messages.map(m=>m.content).join('\n')

test('seasonal growth updates all frost indicators immediately without charging the first tide',()=>{
  let game=E.startNewRun()
  while(game.run.slice<=32) {
    const room=E.playScene(E.commitAction(game,{kind:'room',room:'pool'}))
    game=E.enterWebStep(E.settleSlice(E.applyChoice(room,0),[]))
    if(game.run.slice===32) break
    game=E.advanceSlice(game)
  }
  // Use the six initial stars to make a single reinforcement change the next casualty.
  const state=app.state.parse({game:{...game,run:{...game.run,web:E.startNewRun().run.web}},prologueSeen:true})
  assert.deepEqual(app.projectView(state).hud.decay.extinguishedNodeIds,['glass','name'])
  const event={action:'finishSceneSeason',payload:{}}
  const {mutation}=app.agent.tools.advance_season.execute(state,{reinforce:['glass']},event)
  const next=commit(state,event,mutation.prepared)
  const {slice,...forecast}=E.previewNextDecay(next.game)
  assert.equal(slice,33)
  assert.deepEqual(forecast.extinguishedNodeIds,['name'])
  assert.deepEqual(app.projectView(next).hud.decay,forecast)
  assert.equal(next.game.run.lastDecay,null)
})

test('review requires a forecast hit, spends one opportunity, preserves the scene and uses only Fast for new shields',()=>{
  const state=seed('decay-buds'), event=review('reflection')
  const onStage=open(enter(state,{room:'pool'}))
  for(const e of [review('water'),review('missing'),review('constructor'),{...event,payload:{nodeId:'reflection',label:'越权'}}]) {
    assert.throws(()=>app.agent.dispatch(onStage,e))
    assert.throws(()=>commit(onStage,e))
  }
  const preset=writer(onStage,event)
  assert.equal(preset.preset.generationProfileRef,'fast')
  assert.equal(preset.publication,undefined)
  assert.deepEqual(preset.history,[])
  assert.doesNotMatch(text(preset),/\[object Object\]|<choices>|"星"/)
  for(const raw of ['', '无标签', '<review_word>凉</review_word>', '<review_word>123</review_word>',
    '<review_word>一个超长的名字</review_word>', '<review_word><b>冰凉</b></review_word>', modelSamples.writer.fast]) {
    const result=commit(onStage,event,preset.decode(raw).mutation.prepared)
    const {run}=result.game
    assert.deepEqual(result.zone,onStage.zone)
    assert.deepEqual(run.turn,onStage.game.run.turn)
    assert.equal(run.review.kind,'grow_shield')
    assert.equal(run.review.added,2)
    assert.deepEqual(run.review.satelliteIds.map(id=>run.web.satellites[id].shield),[2,2])
    for(const id of run.review.satelliteIds) assert.equal(run.web.satellites[id].name,raw===modelSamples.writer.fast?'余温':'倒影的重温')
    assert.throws(()=>app.agent.dispatch(result,event))
    assert.throws(()=>commit(result,event))
  }
  state.game.run.web.nodes.reflection.bodyShield=4
  assert.equal(app.agent.dispatch(state,event).lane,'reducer')
  const fixed=commit(state,event).game.run
  assert.equal(fixed.review.kind,'repair_body')
  assert.equal(fixed.web.nodes.reflection.bodyShield,6)
  const late=seed('decay'), lethal=review('glass')
  assert.equal(app.agent.dispatch(late,lethal).lane,'reducer')
  const protectedState=commit(late,lethal)
  assert.equal(protectedState.game.run.review.kind,'block_lethal')
  assert.ok(!app.projectView(protectedState).hud.decay.extinguishedNodeIds.includes('glass'))
})

test('review placeholders surviving the tide can only be renamed to visible short words',()=>{
  const s=seed('decay-buds'), event=review('reflection')
  const next=commit(s,event,writer(s,event).decode('').mutation.prepared)
  const [satellite]=next.game.run.review.satelliteIds
  const run=next.game.run
  assert.ok(compileSeasonIncrement(run).待点化.some(item=>item.id===satellite))
  run.web.nodes.faded={...run.web.nodes.glass,name:'消逝',alive:false}
  assert.equal(reviewWord(run,'消逝'),undefined)
  for(const name of ['消逝','太长不能用的名字','微光']) {
    const {settlement}=guardSeasonSettlement(next.game,{rename:[{satellite,name}]})
    assert.equal(settlement.rename?.[0]?.name,name==='微光'?name:undefined)
  }
})

test('bud and reunion keep their event identity, use the window once and isolate the cabinet from the Writer',()=>{
  for(const kind of ['bud','reunion']) {
    const s=seed(kind==='bud'?'buds':'reunion'), {run}=s.game
    const bud=run.web.buds[0], coreId=run.cradle[0]?.coreId
    const payload=bud?{budId:bud.id}:{coreId}
    assert.throws(()=>enter(s,{...payload,room:'pool'}))
    assert.throws(()=>enter(s,coreId?{coreId:'absent'}:{budId:'absent'}))
    if(coreId) assert.throws(()=>enter(seed('submerged'),payload))
    const reserved=enter(s,payload)
    assert.throws(()=>enter(reserved,payload))
    assert.equal(app.projectView(reserved).chamber.turn.special.kind,kind)
    assert.equal(reserved.zone.title,bud?'星蕾顿悟':'晶核重逢')
    const context=app.agent.projectContext(reserved,opening,books)
    assert.equal(context.场景.地点,'观察窗')
    const secret='前世柜藏批注'
    reserved.zone.injections.push({turn:1,text:secret})
    const plan=writer(reserved,opening,{...modelSamples.gm.openScene.input,
      brief:{writersRoom:{rejectedDraft:'平庸初稿：跳过。',privateHook:secret,twoSides:secret},focus:secret,relatedStars:['水',secret],tone:secret,direction:secret}})
    const body=text(plan)
    assert.deepEqual(context.世界书,plan.loreBooks[0].entries.filter(e=>e.active).map(e=>e.content))
    const places=plan.loreBooks[0].entries.filter(e=>e.active && e.folderPath.includes('观察舱分区'))
    assert.deepEqual(places.map(e=>e.id),['window'])
    assert.equal(body.split(places[0].content).length,2)
    if(bud) {
      assert.ok(body.includes(budDirection) && body.includes(bud.concept.name) && body.includes(bud.theme))
    } else {
      assert.equal(context.晶核.id,coreId)
      assert.ok(context.当下活锚点.length)
      assert.ok(body.includes(reunionDirection))
      for(const word of [secret,context.晶核.name,context.晶核.snapshot.quote]) assert.ok(!body.includes(word),word)
    }
    const opened=open(reserved,plan)
    assert.equal(opened.game.run.turn.script.id,bud?.eventId ?? 'reunion-'+coreId)
    assert.deepEqual(app.projectView(opened).hud.scene.location,{kind:'window'})
  }
})

test('a reunion follows a reachable living anchor and retains only current scene directions',()=>{
  for (const low of [false,true]) {
    const s=seed('reunion')
    const {run}=s.game
    run.web.nodes.glass.place='living'
    run.vitals.hyd=low?8:run.vitals.hydCap
    const coreId=run.cradle[0].coreId
    const location={kind:'room',room:low?'wetdeck':'living'}
    assert.deepEqual(app.projectView(s).hud.cradle[0].location,location)
    const reserved=enter(s,{coreId})
    const pool=E.commitAction(s.game,{kind:'room',room:'pool'})
    assert.deepEqual(reserved.game.run.turn.loadPlan,pool.run.turn.loadPlan)
    assert.equal(reserved.game.run.vitals.hyd,pool.run.vitals.hyd)
    const {晶核:core}=app.agent.projectContext(reserved,opening,books)
    const privateHook='只有那封旧信能解开的谜。'
    reserved.zone.injections.push({turn:1,text:'掌心先停下来。'+core.snapshot.quote})
    const plan=writer(reserved,opening,{...modelSamples.gm.openScene.input,brief:{
      writersRoom:{rejectedDraft:'放下第一稿。',privateHook,twoSides:'两人各自想了一会儿。'},
      focus:'她忽然慢了半拍。',tone:'轻快',relatedStars:['水',core.name],
      direction:'我把笔搁下。'+privateHook+'想起了'+core.name+'。'}})
    const sent=text(plan)
    for(const word of ['掌心先停下来','我把笔搁下','她忽然慢了半拍','轻快']) assert.ok(sent.includes(word),word)
    for(const word of [core.name,core.snapshot.quote,privateHook]) assert.ok(!sent.includes(word),word)
    assert.deepEqual(plan.loreBooks[0].entries.filter(e=>e.active && e.folderPath.includes('观察舱分区')).map(e=>e.id),[location.room])
    assert.deepEqual(app.projectView(open(reserved,plan)).hud.scene.location,location)
    const local=E.settleSlice(E.applyChoice(E.playScene(reserved.game),0))
    assert.deepEqual(local.run.snapshots.at(-1).location,location)
    assert.equal(local.run.cradle[0].status,'awakened')
  }
})

test('retired lookback is unavailable, including at the last window',()=>{
  const early=open(enter(seed('decay'),{room:'pool'}))
  assert.throws(()=>app.agent.dispatch(early,recall))
  const current=open(enter(seed('growth-last'),{room:'pool'}))
  const typed={...recall,payload:{pick:{kind:'custom',text:E.LOOKBACK_INTENT}}}
  const typedPlan=writer(current,typed,modelSamples.gm.respondScene.input)
  const next=commit(current,typed,typedPlan.decode(modelSamples.writer.continue).mutation.prepared)
  assert.equal(app.projectView(next).chamber.canRecallAtWindow,false)
  assert.ok(!next.game.run.caseRecalled)
  assert.throws(()=>app.agent.dispatch(next,recall))
  assert.doesNotMatch(text(typedPlan),/已在池边提起水箱回望/)
})

test('projected events follow engine events through a promotion, crystallization, awakening and a broken line',()=>{
  const buds=E.readGame(playSample('buds').initial)
  assert.deepEqual(diffViewAnimations({...buds,buds:[]},buds),[{type:'bud_ready',ids:buds.buds.map(b=>b.id)}])
  assert.deepEqual(diffViewAnimations({...buds,runIndex:buds.runIndex-1,buds:[]},buds),[])
  const seen=new Set()
  for(const name of ['promote-star','buds','reunion','decay']) {
    const {initial,settle}=playSample(name)
    const view=E.readGame(initial)
    let before=initial, after
    if(settle) after=settle(initial)
    else {
      const planned=name==='buds'?E.reserveBud(initial,view.buds[0].id)
        :name==='reunion'?E.reserveReunion(initial,view.cradle[0].coreId):E.commitAction(initial,{kind:'room',room:'pool'})
      before=E.applyChoice(E.playScene(planned),0)
      after=E.settleSlice(before,[])
    }
    const events=diffViewAnimations(E.readGame(before),E.readGame(after))
    assert.deepEqual(events,E.diffAnimations(before,after))
    assert.deepEqual(diffViewAnimations(E.readGame(after),E.readGame(after)),[])
    for(const e of events) {
      seen.add(e.type)
      if(e.promotions?.length) seen.add('promoted')
      if(e.outcome?.brokenEdgeIds.length) seen.add('broken')
    }
    assert.equal(cameraPlace(after.run.snapshots.at(-1)).place,name==='promote-star'?'主水池':'观察窗')
  }
  for(const type of ['graph_changed','promoted','decay_applied','broken','core_resonance']) assert.ok(seen.has(type),type)
})

test('GM receives accurate timeline, milestone transitions, player review and readable tide situation',()=>{
  const s32=sliceTimeline(32), s33=sliceTimeline(33), s37=sliceTimeline(37), s42=sliceTimeline(42)
  assert.equal(s32.transition,'enter_waning')
  assert.equal(s32.progressLabel,'第 6 年 · 本年第 6/6 季（全剧 32/42）')
  assert.match(s32.nextTransition,/切面 33.*第 7 年退潮期.*85/)
  assert.equal(s33.tideIndex,1)
  assert.equal(s37.transition,'enter_final_year')
  assert.equal(s42.transition,'enter_finale')
  assert.match(s42.nextTransition,/不存在切面 43.*凝晶终局/)

  let game=E.startNewRun()
  while(game.run.slice<32) {
    const room=E.playScene(E.commitAction(game,{kind:'room',room:'pool'}))
    game=E.advanceSlice(E.enterWebStep(E.settleSlice(E.applyChoice(room,0),[])))
  }
  const webStep32=E.enterWebStep(E.settleSlice(E.applyChoice(E.playScene(E.commitAction(game,{kind:'room',room:'pool'})),0),[]))
  const state32=app.state.parse({game:webStep32,prologueSeen:true})
  const seasonTask32=app.agent.dispatch(state32,{action:'finishSceneSeason',payload:{}}).task
  assert.match(seasonTask32,/第 6 年 · 本年第 6\/6 季（全剧 32\/42）/)
  assert.match(seasonTask32,/切面 33.*第 7 年退潮期/)
  const ctx32=compileDirectorContext(webStep32,{season:true})
  assert.match(ctx32.时序.跨季跃迁,/切面 33/)
  assert.match(ctx32.本季.增量.阶段节点,/切面 33/)

  const state33=seed('decay-buds')
  const reviewed=commit(state33,review('reflection'),writer(state33,review('reflection')).decode('').mutation.prepared)
  const opened33=enter(reviewed,{room:'pool'})
  const openTask33=app.agent.dispatch(opened33,opening).task
  assert.match(openTask33,/玩家本季已在星图上主动温习了「倒影」/)
  const ctx33=compileDirectorContext(opened33.game)
  assert.ok(ctx33.退潮局势)
  assert.match(ctx33.退潮局势.本季潮水,/尚未落下/)
  assert.match(ctx33.退潮局势.本季玩家温习,/倒影/)
  assert.ok(Array.isArray(ctx33.退潮局势.下潮预报.受冲刷))

  const lastGame=E.enterWebStep(E.settleSlice(E.applyChoice(E.playScene(E.commitAction(seed('growth-last').game,{kind:'room',room:'pool'})),0),[]))
  const state42=app.state.parse({game:lastGame,prologueSeen:true})
  const seasonTask42=app.agent.dispatch(state42,{action:'finishSceneSeason',payload:{}}).task
  assert.match(seasonTask42,/全剧 42\/42/)
  assert.match(seasonTask42,/不存在切面 43/)
  const ctx42=compileDirectorContext(lastGame,{season:true})
  assert.match(ctx42.退潮局势.本季潮水,/已落潮结算/)
  assert.ok(ctx42.本季.增量.退化 && Array.isArray(ctx42.本季.增量.退化.熄灭主星))
})

test('directorSeeds stay GM-only and separate from player-facing nextSeasonMemo while C7-8 unbinds Writer tone',()=>{
  const base=seed('decay-buds')
  const entered=enter(base,{room:'pool'})
  // Verify Writer C7-8 visualNovelStyle uses late-game restrained weight instead of growth-stage light tone
  const c7Assembly=writer(entered,opening,modelSamples.gm.openScene.input)
  const c7Text=text(c7Assembly)
  assert.match(c7Text,/晚年基调/)
  assert.doesNotMatch(c7Text,/轻松日常基调/)
  assert.doesNotMatch(c7Text,/平庸初稿/)
  assert.match(c7Text,/faire avancer l'échange de façon naturelle et vivante/)
  assert.match(c7Text,/避免同义改写或重复上一轮选项/)

  // Continue turns drop verbose opening direction while keeping focus and tone for atmosphere continuity
  const openRaw='<beat speaker="inner"><text>水汽温和。</text><lutie_cue expr="calm"/></beat><choices>[{"label":"陪她坐一会儿","hint":"顺着眼前"}]</choices>'
  const openPrepared=c7Assembly.decode(openRaw).mutation.prepared
  const afterOpen=app.apply(entered,'openScene',{},'f-open',openPrepared,'open-1').state
  const contAssembly=writer(afterOpen,{action:'respondScene',payload:{pick:0}},{presetId:'continue',mode:'continue',decision:'continue',brief:null})
  const contBrief=contAssembly.slots.character_and_scene.find(i=>i.id==='brief')?.text ?? ''
  assert.match(contBrief,/眼前小事：/)
  assert.match(contBrief,/气氛：/)
  assert.doesNotMatch(contBrief,/现场状况：/)

  const roomDone=E.playScene(E.commitAction(base.game,{kind:'room',room:'pool'}))
  const webGame=E.enterWebStep(E.settleSlice(E.applyChoice(roomDone,0),[]))
  const settled=app.state.parse({game:webGame,prologueSeen:true})

  // Commit season settlement with both player-facing nextSeasonMemo and private directorSeeds
  const seedText='旧门框与手心凉意对照：趁她还清醒把习惯再做一遍。'
  const memoText='第七年第一潮落下，屋里安静了许多。'
  const toolRes=app.agent.tools.advance_season.execute(
    settled,
    { nextSeasonMemo: memoText, directorSeeds: [seedText, '  ', '第二颗私密种子'] },
    { action:'finishSceneSeason', payload:{}, clientRequestId:'s' },
  )
  const applied=app.apply(settled,'finishSceneSeason',{},'s',toolRes.mutation.prepared,'s')
  assert.equal(applied.state.game.run.nextSeasonMemo, memoText)
  assert.deepEqual(applied.state.game.run.directorSeeds, [seedText, '第二颗私密种子'])
  // Player-facing recap MUST contain nextSeasonMemo and MUST NOT leak directorSeeds
  assert.match(applied.result.recap.overview, /第七年第一潮落下/)
  assert.doesNotMatch(applied.result.recap.overview, /旧门框与手心凉意对照|第二颗私密种子/)
  // GM context receives directorSeeds under 本季.戏剧种子, while Writer never sees it
  const gmNext=compileDirectorContext(applied.state.game)
  assert.deepEqual(gmNext.本季.戏剧种子, [seedText, '第二颗私密种子'])
  const enteredNext=enter(applied.state,{room:'pool'})
  assert.doesNotMatch(text(writer(enteredNext,opening,modelSamples.gm.openScene.input)), /旧门框与手心凉意对照|第二颗私密种子/)
  // Saves with directorSeeds and legacy saves without directorSeeds/seenRunEventIds both parse cleanly
  const withSeeds = parseGame(JSON.stringify(applied.state.game))
  assert.deepEqual(withSeeds?.run.directorSeeds, [seedText, '第二颗私密种子'])
  const legacyObj = JSON.parse(JSON.stringify(applied.state.game))
  delete legacyObj.run.directorSeeds
  delete legacyObj.run.seenRunEventIds
  assert.ok(parseGame(JSON.stringify(legacyObj)))
})
