import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../src/game/engine-v3.ts'
import { basePressure, floating, gmReliefLimit, interactionSurge, loadPlan, rebase, remainingFloating } from '../src/game/cognitive-load.ts'
import { addSatellite, connect, lightSeed, liveEdges, liveStars, narrativeLink, reinforce, reserveLink } from '../src/game/concept-graph.ts'
import { RETURN_EVENT } from '../src/game/event-director.ts'
import { parseGame } from '../src/game/save-v3.ts'
import { briefOf, capOf, ROOMS } from '../src/game/state.ts'
import { pressBand } from '../src/game/readings.ts'
import { guardSceneSettlement } from '../src/llm/cognition-guard.ts'
import { readMemory, lutieState } from '../src/llm/state-vfs.ts'
import { withCarrier, paidCarry } from './carrier-fixture.mjs'

const pool = {kind:'room',room:'pool'}
const solo = {kind:'outing',mode:'solo',dest:'street'}
const carry = {...solo,mode:'carry'}
const advance = state => E.advanceSlice(E.enterWebStep(state))
const reopen = state => parseGame(E.serializeGame(state))

function at(slice, state = E.startNewRun()) {
  const cap = capOf(slice)
  const run = {...state.run, slice, cycle:E.cycleOfV3(slice), seasonBrief:briefOf(slice),
    vitals:{...state.run.vitals,hyd:cap,hydCap:cap,pressCap:cap}}
  return {...state,run:{...run,inspiration:E.inspirationSupply(run),vitals:rebase(run,0)}}
}

function close(state, action, settlement) {
  const opened = E.playScene(E.commitAction(state,action,'narrative'))
  const afterBeat = opened.run.turn.script.beats.length-1
  const line = {speaker:'lutie',expression:'calm',text:'……听到了。'}
  const picked = E.applyChoice(E.setBeat(opened,afterBeat),0,{
    kind:'close',afterBeat,beats:[line],snapshotQuote:line.text,journal:{entry:line.text},settlement,
  })
  const result = E.settleSlice(picked)
  assert.equal(result.run.phase,'settle')
  return result
}

test('C4 eligibility costs nothing and the fruit raises the floor only after its event',()=>{
  const state = at(15)
  let web = state.run.web
  for (const id of ['pudding','pulse']) web = lightSeed(web,id,10,'pool')
  for (const [id,axis] of [['pain','boundary'],['name','attachment'],['glass','horizon']]) {
    web = reinforce(web,id,13)
    web.nodes[id].soilGene = {boundary:0,attachment:0,self:0,horizon:0,[axis]:1}
  }
  for (const a of Object.keys(web.nodes)) for (const b of Object.keys(web.nodes)) {
    if (liveEdges(web).length < 10) web = connect(web,a,b)
  }
  for (let i=0;i<17;i++) {
    const host = ['pudding','pulse','glass','name'][i%4]
    const points = host === 'pudding' ? {p:0,k:0,m:10} : {p:0,k:10,m:0}
    web = addSatellite(web,host,{name:'浮光'+i,points},'event')
  }
  state.run.web = web
  state.run.vitals = rebase(state.run,0)
  assert.deepEqual([liveStars(web).length,Object.keys(web.satellites).length,liveEdges(web).length,state.run.vitals.basePress],[8,17,10,14])
  for (const pressureDelta of [0,-6]) {
    const offered = reopen(close(state,pool,{pressureDelta}))
    assert.deepEqual([offered.run.vitals.basePress,offered.run.vitals.press],[14,14])
    assert.equal(offered.run.web.nodes.home,undefined)
    const bud = offered.run.web.buds.find(b=>b.fruitId==='home')
    const event = E.playScene(E.reserveBud(advance(offered),bud.id))
    const {run} = reopen(E.settleSlice(E.applyChoice(event,0)))
    assert.deepEqual([liveStars(run.web).length,Object.keys(run.web.satellites).length,liveEdges(run.web).length],[9,17,13])
    assert.deepEqual([run.vitals.basePress,run.vitals.press],[17,17])
    assert.equal(run.turn.voice.tier,2)
    assert.equal(E.commitAction(advance({...state,run}),pool).run.turn.voice.tier,3)
  }
})

test('one pending line becoming live and its single companion are charged once',()=>{
  const before = E.startNewRun().run.web
  const pending = reserveLink(before,'glass','light',5)
  assert.notEqual(pending,before)
  assert.equal(interactionSurge(before,pending),0)
  const live = narrativeLink(pending,'glass','light','一束光',5)
  assert.equal(liveEdges(live).length,liveEdges(before).length+1)
  assert.equal(interactionSurge(pending,live),2*(1.5+.5)/2)
  assert.equal(interactionSurge(live,reinforce(live,'glass')),0)
})

test('first air transitions select the authored card even with a previous map cue',()=>{
  let state = E.startNewRun()
  assert.notEqual(state.run.activeEventCue?.eventId,'fixed-still-water-heartbeat')
  for (const [air,id] of [['mist','fixed-mist-window-canvas'],['tide','fixed-tide-rogue-glow'],['still','fixed-still-water-heartbeat']]) {
    state = reopen(E.selectAir(state,air))
    assert.equal(state.run.activeEventCue.eventId,id)
    assert.equal(E.commitAction(state,{kind:'room',room:state.run.activeEventCue.room},'narrative').run.turn.eventId,id)
  }
})

test('the map includes dehydration and the immediate first solo surge is never digested twice',()=>{
  const state = E.startNewRun()
  state.run.vitals.hyd = 21
  const living = {kind:'room',room:'living'}
  const expected = E.forecastAction(state,living).impact
  const dry = close(state,living,{})
  assert.equal(dry.run.vitals.hyd,0)
  assert.equal(dry.run.vitals.press/100,expected.pressureFill)
  assert.equal(dry.run.unresolvedLoads[0].source,'thirst')
  const back = E.soloOuting(E.startNewRun(),'street','narrative')
  const quiet = close(back,pool,{resolveLoadIds:['first_solo']})
  assert.equal(floating(quiet.run.vitals),Math.round(15*.45))
  assert.ok(quiet.run.history[0].changes.some(text=>text.includes('已化解')))
})

test('the map and settlement use one frozen digestion pass, bounded GM relief and physical hydration',()=>{
  const state = E.startNewRun()
  const v = state.run.vitals
  v.press = v.basePress + 40
  const forecast = E.forecastAction(state,pool).impact
  assert.equal(forecast.pressureFill,(v.basePress+18)/100)
  assert.equal(E.commitAction(state,pool).run.vitals.press,v.press)
  assert.equal(floating(close(state,pool,{pressureDelta:-6}).run.vitals),12)
  const angry = close(state,pool,{pressureDelta:999,hydDelta:-999})
  assert.equal(floating(angry.run.vitals),Math.round(18+12*.81))
  assert.equal(angry.run.vitals.hyd,90)
  assert.equal(floating(close(state,pool,{pressureDelta:-999}).run.vitals),8)
  assert.equal(E.settleSlice(angry),angry)
  const actual=close(state,pool,{satellites:[{nodeId:'water',concept:{name:'短波',points:{p:10,k:0,m:0}}}]})
  assert.equal(floating(actual.run.vitals),Math.round(18+.75*.81))
})

test('first solo preempts all seven rooms and all climates once per run, including delayed and late returns',()=>{
  const arrived = E.soloOuting(E.startNewRun(),'street','narrative')
  assert.deepEqual([arrived.run.vitals.basePress,arrived.run.vitals.press],[26,41])
  assert.equal(arrived.run.activeEventCue.eventId,RETURN_EVENT)
  for (const room of Object.keys(ROOMS)) for (const air of ['still','mist','tide']) {
    const entered = reopen(E.commitAction(E.selectAir(arrived,air),{kind:'room',room},'narrative'))
    assert.equal(entered.run.turn.eventId,RETURN_EVENT)
    assert.equal(entered.run.firstSolo,'pending')
  }
  const next = advance(close(at(11,arrived),pool,{}))
  assert.equal(next.run.firstSolo,'completed')
  assert.ok(next.run.unresolvedLoads.some(load=>load.id==='first_solo'))
  assert.ok(!next.profile.seenEventIds?.includes(RETURN_EVENT))
  assert.notEqual(E.commitAction(next,pool,'narrative').run.turn.eventId,RETURN_EVENT)
  assert.equal(E.restartObservation(next).run.firstSolo,'unseen')
  assert.equal(E.soloOuting(E.restartObservation(next),'shoal').run.firstSolo,'pending')
  for (const slice of [33,37,38,42]) {
    const quiet = at(slice)
    assert.equal(E.forecastAction(quiet,carry).allowed,false)
    assert.equal(E.forecastAction(quiet,solo).allowed,true)
    const back = E.soloOuting(quiet,'street')
    assert.equal(back.run.slice,slice)
    assert.equal(back.run.web,quiet.run.web)
    const scene = E.playScene(E.commitAction(back,pool))
    assert.equal(scene.run.turn.script.id,RETURN_EVENT)
    const settled = reopen(E.settleSlice(E.applyChoice(scene,0)))
    assert.equal(settled.run.firstSolo,'completed')
    assert.equal(settled.run.unresolvedLoads.some(l=>l.id==='first_solo'),false)
    if (slice===42) assert.equal(advance(settled).run.phase,'summary')
  }
  assert.equal(pressBand({press:18,pressCap:25}),'lively')
  assert.equal(pressBand({press:19,pressCap:25}),'strained')
})

test('comfort and in-room recognition are separate evidence, with benefits from the next visit only',()=>{
  const back = E.soloOuting(E.startNewRun(),'street','narrative')
  const itemId = back.run.items[0].id
  const dining = {kind:'room',room:'dining',itemId}
  assert.equal(loadPlan(back.run,'outing',solo).stimulus,18)
  assert.equal(readMemory(back.run,{},'gm').loads[0].id,'first_solo')
  assert.deepEqual(readMemory(back.run,{},'writer').loads,[])
  assert.equal([...lutieState(back.run)].find(n=>n.path==='/loads/first_solo').persist().weight,16)
  for (const comfort of [false,true]) for (const recognize of [false,true]) {
    const settled = reopen(close(back,dining,{
      ...(comfort && {resolveLoadIds:['first_solo']}), ...(recognize && {recognizedItemId:itemId}),
    }))
    assert.equal(settled.run.turn.loadPlan.digestion,.55*.6)
    assert.equal(settled.run.firstSolo,'completed')
    assert.equal(settled.run.unresolvedLoads.length,comfort ? 0 : 1)
    const next = advance(settled)
    assert.equal(loadPlan(next.run,'outing',solo).stimulus,recognize ? 6 : 18)
    assert.equal(loadPlan(next.run,'dining').digestion,.55*.6+(recognize ? .15 : 0))
    assert.equal(E.forecastAction(next,carry).allowed,false)
    assert.equal(E.forecastAction(at(10,next),carry).allowed,false)
    const projected = E.forecastAction(next,solo,'narrative').impact
    const second = E.soloOuting(next,'street','narrative')
    assert.equal(second.run.vitals.press,Math.round(projected.pressureFill*100))
    assert.equal(second.run.vitals.press-next.run.vitals.press,recognize ? 5 : 15)
  }
  const entered = E.commitAction(back,dining,'narrative')
  const {settlement,auditLog} = guardSceneSettlement(entered.run,{
    pressureDelta:90, hydDelta:-90, resolveLoadIds:['first_solo','invented','first_solo'],
    flagAcuteLoad:{eventId:RETURN_EVENT,evidenceTurn:1,unsettled:true},
  })
  assert.equal(auditLog.length,2)
  assert.deepEqual(settlement,{pressureDelta:12,hydDelta:-10,resolveLoadIds:['first_solo']})
})

test('new carry is retired and a restored trip keeps its water even at low hydration',()=>{
  const ready = reopen(withCarrier())
  assert.equal(ready.run.cycle,3)
  assert.equal(ready.run.recognitions.length,1)
  for (const patch of [{firstSolo:'pending'},{firstSolo:'unseen'},{recognitions:[]},{cycle:2},{cycle:7},{cycle:8}]) {
    const state = {...ready,run:{...ready.run,...patch}}
    assert.equal(E.commitAction(state,carry),state)
  }
  ready.run.vitals.hyd = 1
  assert.equal(E.commitAction(ready,carry,'narrative'),ready)
  const trip = paidCarry(ready,carry.dest,'narrative')
  assert.deepEqual(trip.run.vitals,ready.run.vitals)
  const chosen = E.applyChoice(E.playScene(trip),0)
  assert.deepEqual(chosen.run.vitals,ready.run.vitals)
  const settled = reopen(E.settleSlice(chosen))
  assert.equal(settled.run.vitals.hyd,1)
  assert.equal(settled.run.unresolvedLoads.filter(l=>l.source==='first_carry').length,1)
  assert.equal(E.forecastAction(advance(settled),carry).allowed,false)
})

test('a reserved bud can delay the reunion but cannot consume it, even across a checkpoint',()=>{
  const settled = E.enterWebStep(close(E.startNewRun(),pool,{}))
  const seeded = E.addBud(settled,{parentIds:['water','light'],concept:{name:'薄雾',points:{p:10,k:10,m:10}},theme:'雾气'})
  const arrived = E.soloOuting(E.advanceSlice(seeded,{}),'street')
  const bud = arrived.run.web.buds[0]
  const played = E.playScene(E.reserveBud(arrived,bud.id))
  const next = reopen(advance(E.settleSlice(E.applyChoice(played,0))))
  assert.equal(next.run.slice,arrived.run.slice+1)
  assert.equal(next.run.firstSolo,'pending')
  assert.equal(next.run.activeEventCue.eventId,RETURN_EVENT)
  assert.equal(close(next,pool,{}).run.firstSolo,'completed')
})

test('three 38-slice routes keep pressure bounded, recover in quiet water and preserve all memories',()=>{
  for (const route of ['pool','routine','travel']) {
    let game = E.startNewRun()
    let overloads = 0
    let trips = 0
    for (let slice=5;slice<=42;slice++) {
      assert.equal(game.run.slice,slice)
      let action = pool
      if (route==='routine') {
        const room = ['living','dining','pool'][(slice-5)%3]
        if (E.forecastAction(game,{kind:'room',room}).allowed) action = {kind:'room',room}
      }
      if (route==='travel') {
        if (slice===5) {
          game = E.soloOuting(game,'street')
          action = {kind:'room',room:'dining',itemId:game.run.items[0].id}
        }
        const dest = {10:'street',15:'shoal',21:'institute',27:'shoal'}[slice]
        if (dest) {
          game = E.soloOuting(game,dest)
          if (game.run.items.at(-1)?.slice===slice) trips++
        }
      }
      game = E.selectAir(game,action.room==='pool' ? 'still' : 'mist')
      const scene = E.playScene(E.commitAction(game,action))
      const settled = reopen(E.settleSlice(E.applyChoice(scene,0)))
      const {run} = settled
      assert.equal(run.phase,'settle')
      assert.equal(run.vitals.basePress,basePressure(run))
      if (run.unresolvedLoads.some(l=>l.source==='waning_knot')) assert.equal(run.vitals.basePress,Math.ceil(run.vitals.pressCap*.83))
      else assert.ok(run.vitals.basePress <= Math.round(run.vitals.pressCap*.72))
      assert.ok(run.vitals.press>=run.vitals.basePress && run.vitals.press<=run.vitals.pressCap)
      if (pressBand(run.vitals)==='overload') overloads++
      game = advance(settled)
    }
    assert.equal(game.run.phase,'summary')
    assert.equal(game.run.history.length,38)
    assert.equal(game.run.snapshots.length,38)
    assert.equal(trips,route==='travel' ? 4 : 0)
    if (route!=='travel') assert.equal(overloads,0)
    assert.notEqual(pressBand(game.run.vitals),'overload')
  }
})

test('legacy migration preserves floating pressure and supplies a missed reunion without a retroactive cost',()=>{
  const old = E.soloOuting(E.startNewRun(),'street','narrative')
  delete old.run.unresolvedLoads
  delete old.run.firstSolo
  Object.assign(old.run.vitals,{basePress:7,press:15})
  const migrated = reopen(old)
  assert.equal(migrated.run.firstSolo,'pending')
  assert.deepEqual(migrated.run.unresolvedLoads,[])
  assert.equal(floating(migrated.run.vitals),8)
  assert.deepEqual(reopen(migrated),migrated)
  const legacy = E.commitAction(E.startNewRun(),pool)
  delete legacy.run.turn.loadPlan
  delete legacy.run.unresolvedLoads
  delete legacy.run.firstSolo
  Object.assign(legacy.run.vitals,{basePress:6,press:56})
  const restored = reopen(legacy)
  const chosen = E.applyChoice(E.playScene(restored),0)
  const done = E.settleSlice(chosen,[])
  assert.equal(floating(done.run.vitals),15)
  assert.equal(basePressure(done.run),done.run.vitals.basePress)
})

test('high-pressure entry unlocks stronger GM relief caps and scales with waning pressCap',()=>{
  assert.equal(gmReliefLimit({press:50,pressCap:100}),10)
  assert.equal(gmReliefLimit({press:75,pressCap:100}),18)
  assert.equal(gmReliefLimit({press:100,pressCap:100}),22)
  assert.equal(gmReliefLimit({press:45,pressCap:55}),10)
  assert.equal(gmReliefLimit({press:55,pressCap:55}),12)
  const strained = E.startNewRun()
  strained.run.vitals.press = 85
  const sPlan = loadPlan(strained.run,'pool')
  assert.equal(sPlan.reliefCap,18)
  const enteredStrained = reopen(E.commitAction(strained,pool,'narrative'))
  assert.equal(enteredStrained.run.turn.loadPlan.reliefCap,18)
  assert.equal(guardSceneSettlement(enteredStrained.run,{pressureDelta:-30}).settlement.pressureDelta,-18)
  const soothed = close(strained,pool,{pressureDelta:-30})
  assert.equal(floating(soothed.run.vitals),Math.max(0,Math.round((85-strained.run.vitals.basePress)*.45 - 18)))

  const over = E.startNewRun()
  over.run.vitals.press = 100
  const enteredOver = reopen(E.commitAction(over,pool,'narrative'))
  assert.equal(enteredOver.run.turn.loadPlan.reliefCap,22)
  assert.equal(guardSceneSettlement(enteredOver.run,{pressureDelta:-40}).settlement.pressureDelta,-22)
})

test('waning caps use floor, resize only the floating part once and leave the pre-tide contract intact',()=>{
  for (const [slice,limit] of [[33,40],[34,33],[35,26],[36,19],[37,12],[38,9]]) {
    const {run}=at(slice)
    assert.equal(basePressure({...run,unresolvedLoads:[{weight:200}]}),limit)
    const tide={...run,air:'tide'}
    for(const room of ['pool','wetdeck']) assert.equal(loadPlan(tide,room).digestion,.15)
    const plan={...loadPlan(tide,'wetdeck'),seasonal:2,floating:10}
    const c=run.vitals.pressCap/100
    assert.equal(plan.capacityScale,c)
    assert.equal(plan.multiplier,1.5*(slice<38 ? 1.15 : 1))
    assert.equal(remainingFloating(plan,4,6,10),Math.round(8.5+(2+4+6+3)*plan.multiplier*c+2*c))
    assert.equal(remainingFloating(plan,0,-6),Math.round(8.5+2*plan.multiplier*c+2*c-6*Math.max(.4,c)))
  }
  const old={floating:10,stimulus:2,multiplier:2.1,digestion:0,seasonal:1}
  assert.equal(remainingFloating(old,4,-6,10),Math.round(10+16*2.1+1-6))
  const settled=close(at(32),pool,{})
  settled.run.vitals=rebase(settled.run,40)
  const next=advance(settled)
  assert.equal(floating(next.run.vitals),34)
  assert.deepEqual(reopen(next).run.vitals,next.run.vitals)
  assert.equal(loadPlan(next.run,'pool').floating,34)
})

test('C8 still water and active relief settle maximum floating pressure in two visits',()=>{
  const {run}=at(38)
  const plan={...loadPlan({...run,air:'still'},'pool'),seasonal:0,floating:16}
  const first=remainingFloating(plan,0,-6)
  const second=remainingFloating({...plan,floating:first},0,-6)
  assert.deepEqual([first+9,second+9],[14,9])
  assert.equal(pressBand({press:second+9,pressCap:25}),'calm')
})
