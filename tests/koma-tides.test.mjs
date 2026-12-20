import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readLoreBooks} from '@koma/protocol/lore-files'
import {compileWriterPreset} from '@koma/protocol'
import {extension as app, modelSamples} from '../dist-koma/lutie.koma-app/server/index.mjs'
import {playSample} from '../prototype/js/v3-play-samples.js'
import {cameraPlace} from '../prototype/js/scene-backgrounds.js'
import * as E from '../src/game/engine-v3.ts'
import {diffViewAnimations} from '../src/game/view-v3.ts'
import {guardSeasonSettlement,reviewWord} from '../src/llm/cognition-guard.ts'
import {budDirection,reunionDirection,waningDirection} from '../src/llm/prompts.ts'
import {deepWaning} from '../src/llm/persona-tiers.ts'
import {compileSeasonIncrement} from '../src/llm/context.ts'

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
      brief:{focus:secret,relatedStars:['水',secret],tone:secret,direction:secret}})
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

test('only an eligible, confirmed lookback changes the case flag and its current Writer projection',()=>{
  const early=open(enter(seed('decay'),{room:'pool'}))
  assert.throws(()=>app.agent.dispatch(early,recall))
  const current=open(enter(seed('growth-last'),{room:'pool'}))
  const typed={...recall,payload:{pick:{kind:'custom',text:E.LOOKBACK_INTENT}}}
  const typedPlan=writer(current,typed,modelSamples.gm.respondScene.input)
  const next=commit(current,typed,typedPlan.decode(modelSamples.writer.continue).mutation.prepared)
  assert.equal(app.projectView(next).chamber.canRecallAtWindow,true)
  assert.ok(!next.game.run.caseRecalled)
  const plan=writer(next,recall)
  assert.ok(text(plan).includes(deepWaning))
  assert.ok(!text(plan).includes(waningDirection))
  assert.match(text(plan),/已在池边提起水箱回望/)
  assert.throws(()=>plan.decode(''))
  assert.ok(!next.game.run.caseRecalled)
  const done=commit(next,recall,plan.decode(modelSamples.writer.continue).mutation.prepared)
  assert.equal(done.game.run.caseRecalled,true)
  assert.equal(app.projectView(done).chamber.canRecallAtWindow,false)
  assert.throws(()=>app.agent.dispatch(done,recall))
  assert.equal(done.game.run.turn.decisions.at(-1).label,E.LOOKBACK_INTENT)
  assert.deepEqual(done.game.run.vitals,current.game.run.vitals)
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
