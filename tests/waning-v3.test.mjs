import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../src/game/engine-v3.ts'
import {birthStar, connect, liveEdges, newWeb, reinforce, starMetrics} from '../src/game/concept-graph.ts'
import {simulateDecay, startTides, wakeStar} from '../src/game/decay-v3.ts'
import {currentKnot, knotCandidates, knotChoice, knotLabels} from '../src/game/waning.ts'
import {parseWriterTurn} from '../src/llm/codec.ts'
import {writerAssembly} from '../src/koma-app/text-pipeline.ts'
import {rebase, basePressure, remainingFloating, loadPlan} from '../src/game/cognitive-load.ts'
import {actionProblem, entryAnchor} from '../src/game/action-cost.ts'
import {itemTarget} from '../src/game/outings.ts'
import {parseGame, serializeGame} from '../src/game/save-v3.ts'
import {sealCandidates} from '../src/game/profile-v3.ts'
import {endingSheet, localEndingOpening, localEndingClose} from '../src/game/endings.ts'
import {lostWords} from '../src/llm/perception.ts'
import {playSample} from '../prototype/js/v3-play-samples.js'
import {extension as app} from '../dist-koma/lutie.koma-app/server/index.mjs'

const pool = {kind:'room', room:'pool'}
function season(state, nodeId, index=0) {
  const opened=E.playScene(E.commitAction(state,nodeId ? {...pool,anchorNodeId:nodeId} : pool))
  const selected=E.applyChoice(opened,index)
  const forecast=E.previewNextDecay(selected)
  const settled=E.settleSlice(selected)
  if (state.run.slice>=33) assert.deepEqual(settled.run.lastDecay,forecast)
  return E.enterWebStep(settled)
}
function restore(state) {
  const saved=parseGame(serializeGame(state))
  assert.ok(saved, 'S'+state.run.slice+' '+state.run.phase)
  return saved
}
let before=E.startNewRun()
while (before.run.slice<32) before=E.advanceSlice(season(before),{})
before=season(before)

function chart(ids=['home']) {
  let web=newWeb()
  for (const id of ids) {
    const name=({home:'依恋',identity:'自我',wild:'水纹以外'})[id]
    const fruit=id!=='wild'
    web=birthStar(web,{name,points:{p:2,k:2,m:36}},'pool',['light','water'],28,1,{id,role:fruit?'fruit':'dynamic'})
    if (fruit) web.fruitMaturedAt[id]=28
    else web=reinforce(web,id,6)
  }
  return {...before,run:{...before.run,web}}
}
const firstAnchor=ids=>season(E.advanceSlice(chart(ids),{}),'home')

test('S32 proposal and S33 sole early anchor have separate eligibility and a shared quota',()=>{
  const early=restore(E.advanceSlice(chart(),{waningKnot:'home'}))
  assert.equal(currentKnot(early.run).slice,33)
  assert.deepEqual(knotCandidates(season(early,'home').run),[])
  const late=firstAnchor()
  assert.deepEqual(knotCandidates(late.run),[{nodeId:'home',slice:34,core:true,special:true}])
  for (const other of ['identity','wild']) {
    const double=firstAnchor(['home',other])
    assert.deepEqual(knotCandidates(double.run).map(k=>k.nodeId),[other])
    assert.equal(currentKnot(E.advanceSlice(double,{waningKnot:'home'}).run),undefined)
  }
  const missed=E.advanceSlice(late,{})
  assert.ok(!knotCandidates(season(missed).run).some(k=>k.special))
})

test('the special question survives a guard. Only a confirmed release unbinds it',()=>{
  const open=restore(E.advanceSlice(firstAnchor(),{waningKnot:'home'}))
  const guarded=restore(E.lingerReview(open,'home'))
  assert.equal(E.lingerReview(guarded,'home'),guarded)
  assert.ok(currentKnot(guarded.run))
  assert.ok(guarded.run.vitals.press>=Math.ceil(.83*guarded.run.vitals.pressCap))
  const full=rebase(guarded.run,19)
  assert.deepEqual(rebase({...guarded.run,vitals:full}),full)
  assert.equal(full.press,full.pressCap)
  const kept=restore(season(guarded,'home'))
  assert.deepEqual(kept.run.lastDecay.guardedNodeIds,['home'])
  assert.equal(kept.run.web.nodes.home.bodyShield,guarded.run.web.nodes.home.bodyShield+2)
  assert.equal(kept.run.waningAnchors.length,1)
  assert.equal(E.settleSlice(kept),kept)
  const released=restore(season(guarded,'home',1))
  assert.equal(released.run.waningAnchors.length,0)
  assert.deepEqual(released.run.lastDecay.guardedNodeIds,[])
  assert.deepEqual(released.run.lastDecay.releasedNodeIds,['home'])
  assert.equal(released.run.waningReliefStacks,1)
  assert.ok(released.run.vitals.press<guarded.run.vitals.press)
  assert.equal(released.run.review.kind,'guard')
  assert.equal(restore(E.advanceSlice(released,{})).run.waningReliefStacks,1)
  const held=restore(season(guarded,'home',2))
  assert.ok(currentKnot(held.run))
  assert.equal(held.run.waningAnchors.length,1)
  assert.equal(held.run.web.nodes.home.bodyShield,guarded.run.web.nodes.home.bodyShield)
})

test('free-text release requires the exact player line in the cited turn',()=>{
  const {run}=E.commitAction(E.advanceSlice(chart(),{waningKnot:'home'}),{...pool,anchorNodeId:'home'})
  const decision=(label,quote=label,custom=true)=>knotChoice({...run,turn:{...run.turn,decisions:[{custom,label}]}},
    {turn:2,choice:'release',quote})
  assert.equal(decision('我决定放手。'),'release')
  assert.equal(decision('放手吗？'),undefined)
  assert.equal(decision('不想放手','放手'),undefined)
  assert.equal(decision('放手','放手',false),undefined)
})

test('dormant links need both ends and expired ice consumes no new lethal slot',()=>{
  const web=connect(chart(['home','identity']).run.web,'home','identity')
  const plan={...startTides(web),defense:999}
  const cleared=simulateDecay(web,39,null,plan)
  assert.equal(cleared.report.extinguishedNodeIds.length,3)
  const damaged=simulateDecay(cleared.web,41,null,plan)
  assert.deepEqual(damaged.report.frozenNodeIds.sort(),['home','identity'])
  const iced=damaged.web
  const linked=w=>liveEdges(w).some(e=>e.ends.includes('identity') && e.ends.includes('home'))
  assert.ok(lostWords({...before.run,cycle:8,web:iced}).includes('依恋'))
  assert.equal(linked(iced),false)
  const single=wakeStar(iced,'home')
  assert.equal(linked(single),false)
  assert.equal(linked(wakeStar(single,'identity')),true)
  const final=simulateDecay(iced,42,null,plan)
  assert.equal(final.report.expiredNodeIds.length,2)
  assert.equal(new Set(final.report.brokenEdgeIds).size,final.report.brokenEdgeIds.length)
  assert.ok(Object.values(final.web.nodes).every(n=>!n.frozenSlice))
})

test('each forecast survives a save, two actions can coexist, and a missed tide permits a rescue',()=>{
  let state=restore(E.advanceSlice(firstAnchor(['home','identity']),{}))
  const guarded=restore(E.lingerReview(state,'home'))
  const both=restore(season(guarded,'identity'))
  assert.deepEqual(both.run.lastDecay.guardedNodeIds,['home','identity'])
  for (const id of both.run.lastDecay.guardedNodeIds) assert.ok(both.run.web.nodes[id].bodyShield>=2)
  assert.equal(E.lingerReview(both,'identity'),both)
  state=E.advanceSlice(both,{})
  while(!state.run.web.nodes.home.frozenSlice && state.run.slice<42) state=restore(E.advanceSlice(season(state),{}))
  assert.ok(state.run.web.nodes.home.frozenSlice)
  const awake=restore(E.lingerReview(state,'home'))
  assert.equal(awake.run.web.nodes.home.frozenSlice,undefined)
  assert.ok(awake.run.web.nodes.home.bodyShield>=2)
  assert.deepEqual(season(awake).run.lastDecay.awakenedNodeIds,['home'])
  for(let x=E.advanceSlice(chart([]),{});x.run.phase!=='summary';) x=restore(E.advanceSlice(season(x),{}))
})

test('Hosted guard reply is tied to one target, uses no regular greeting slot and expires on entry',()=>{
  const game=E.advanceSlice(firstAnchor(),{})
  const start=app.state.parse({game,prologueSeen:true})
  const reviewed=app.apply(start,'lingerReview',{nodeId:'home'}).state
  const payload={reason:'anchor_guard',runIndex:1,slice:34,nodeId:'home'}
  const reply=(s,p=payload)=>app.apply(s,'greetWhisper',p,'floor',{text:'……暖。'},'request')
  for(const patch of [{runIndex:2},{nodeId:'light'},{slice:33}]) assert.throws(()=>reply(reviewed,{...payload,...patch}))
  const answered=reply(reviewed)
  assert.equal(answered.facts.eventOrigin,'anchor_guard')
  const saved=restore(answered.state.game)
  assert.equal(saved.run.whispersThisSlice.at(-1).source,'anchor_guard')
  assert.equal(E.canProactiveGreet(saved.run,'season'),true)
  assert.throws(()=>reply(answered.state))
  const entered=app.apply(reviewed,'enterScene',{room:'pool'},'floor').state
  assert.throws(()=>reply(entered))
})

test('no surviving candidates allows a base echo with two parents and an independent cabinet ID',()=>{
  let state=E.advanceSlice(chart([]),{})
  while(state.run.phase!=='summary') state=E.advanceSlice(season(state),{})
  const web=reinforce(state.run.web,'water',3)
  state={...state,run:{...state.run,web}}
  const echo=sealCandidates(state.run,0).find(c=>c.id==='echo-water')
  assert.deepEqual(echo.core.parentAnchors.sort(),['光','触碰'].sort())
  const archived=restore(E.finalizeRun(state,{intent:'none',nodeIds:[echo.id]},123))
  const start=restore(E.startNextRun(archived,[echo.core.id]))
  const opened=E.playScene(E.commitAction(start,{kind:'room',room:'wetdeck'}))
  const next=restore(E.advanceSlice(E.enterWebStep(E.settleSlice(E.applyChoice(opened,0)))))
  assert.equal(next.run.cradle[0].status,'awakened')
  assert.equal(next.run.web.nodes.water.isInstinctBase,true)
  assert.equal(next.run.waningReliefStacks,undefined)
})

test('wild direction persists through the opening, action, save and archive. C has no voice',()=>{
  const initial=playSample('finale-wild').initial
  const choice={intent:'none',nodeIds:['twilight']}
  for (const wildStyle of ['A','B','C','D']) {
    const reserved=restore(E.cacheEndingBrief(E.reserveEnding(initial,choice,123),{wildStyle}))
    const sheet=endingSheet(reserved)
    const first=restore(E.beginEndingScene(reserved,choice,123,localEndingOpening(sheet)))
    const opened=E.setBeat(first,2)
    const closed=restore(E.applyChoice(opened,1,localEndingClose(sheet,sheet.actions[1],2)))
    const last=closed.run.turn.script.beats.length+closed.run.turn.script.beats.at(-1).choices[1].then.length-1
    const archived=restore(E.settleSlice(E.setBeat(closed,last)))
    assert.equal(archived.run.ending.stage.wildStyle,wildStyle)
    assert.equal(archived.run.ending.decisions[0].label,sheet.actions[1])
    if(wildStyle==='C') {
      assert.equal(archived.run.ending.beats.some(b=>b.speaker==='lutie'),false)
      const forged=structuredClone(first)
      forged.run.turn.finale.allowLutieSpeech=true
      assert.equal(parseGame(serializeGame(forged)),null)
    }
  }
})

test('the wild threshold is inclusive and only applies to a natural ending',()=>{
  const state=playSample('finale-wild').initial
  const {web}=state.run
  for(const id of ['home','freedom','twilight']) web.nodes[id].intrinsic={p:2,k:2,m:36}
  web.nodes.home.repeatCount=9
  web.nodes.twilight.repeatCount=12
  assert.ok(Math.abs(starMetrics(web,'twilight').reinforcement-1.3*starMetrics(web,'home').reinforcement)<1e-8)
  const ending=intent=>E.previewEnding(state,{intent,nodeIds:[]}).stageId
  assert.equal(ending('none'),'UNCLASSIFIED')
  assert.equal(ending('farewell'),'LETTING_GO')
  assert.equal(ending('keep'),'PRIVATE_GARDEN')
  assert.equal(ending('release'),'FOG_SEA')
  web.nodes.twilight.repeatCount--
  assert.equal(ending('none'),'LETTING_GO')
})

test('indirect old-item fallback requires confirmation, limits mature-fruit rescue to once, and keeps direct carry open',()=>{
  // Acquire and recognize two genuine outing keepsakes before S33, then let their direct targets fade.
  let run28=E.startNewRun()
  while (run28.run.slice<28) run28=E.advanceSlice(season(run28),{})
  const recognizedIds=[]
  for (const dest of ['street','shoal']) {
    run28=E.soloOuting(run28,dest)
    const item=run28.run.items.at(-1)
    const opened=E.playScene(E.commitAction(run28,{kind:'room',room:item.room,itemId:item.id}))
    const settled=E.settleSlice(E.applyChoice(opened,0))
    recognizedIds.push({id:item.id,target:settled.run.snapshots.at(-1)?.nodeId})
    run28=E.advanceSlice(E.enterWebStep(settled),{})
  }
  while (run28.run.slice<32) run28=E.advanceSlice(season(run28),{})
  run28=season(run28)
  let web=run28.run.web
  for (const [id,name] of [['home','依恋'],['identity','自我']]) {
    web=birthStar(web,{name,points:{p:2,k:2,m:36}},'pool',['light','water'],28,1,{id,role:'fruit'})
    web.fruitMaturedAt[id]=28
  }
  web=reinforce(reinforce(reinforce(web,'glass',3),'name',3),'pain',3)
  // Mark both items' direct targets dead while keeping historical edges to home, identity, and glass.
  const targets=run28.run.items.slice(0,2)
  assert.equal(targets.every(it=>run28.run.recognitions.some(r=>r.itemId===it.id)),true)
  const directIds=targets.map(it=>itemTarget(it))
  for (const tid of directIds) {
    if (!web.nodes[tid]) web=birthStar(web,{name:tid,points:{p:6,k:6,m:6}},'pool',['water'],28,1,{id:tid})
    web=connect(connect(connect(web,tid,'home'),tid,'identity'),tid,'glass')
    web={...web,nodes:{...web.nodes,[tid]:{...web.nodes[tid],alive:false,bodyShield:0}},
      pendingReveal:web.pendingReveal.filter(id=>id!==tid)}
  }
  for (const e of Object.values(web.edges)) {
    if (e.ends.some(id=>directIds.includes(id))) web={...web,edges:{...web.edges,[e.id]:{...e,status:'broken'}}}
  }
  for (const s of Object.values(web.satellites)) {
    const dead=s.attachment.kind==='star' ? directIds.includes(s.attachment.starId) : web.edges[s.attachment.edgeId]?.status!=='live'
    if (dead && s.status==='attached') web={...web,satellites:{...web.satellites,[s.id]:{...s,status:'lost',shield:0}}}
  }
  const [itemA,itemB]=targets
  const s33=restore(E.advanceSlice({...run28,run:{...run28.run,web}},{}))
  const firstTarget=entryAnchor(s33.run,{...pool,itemId:itemA.id,confirmedNodeId:'home'})
    ?? entryAnchor(s33.run,{...pool,itemId:itemA.id,confirmedNodeId:'identity'})
  assert.ok(firstTarget?.indirect && ['home','identity'].includes(firstTarget.nodeId))
  const firstFruit=firstTarget.nodeId
  const otherFruit=firstFruit==='home' ? 'identity' : 'home'
  assert.ok(actionProblem(s33.run,{...pool,itemId:itemA.id}))
  assert.ok(actionProblem(s33.run,{...pool,itemId:itemA.id,confirmedNodeId:'glass'}))
  assert.equal(actionProblem(s33.run,{...pool,itemId:itemA.id,confirmedNodeId:firstFruit}),undefined)
  const opened=E.playScene(E.commitAction(s33,{...pool,itemId:itemA.id,confirmedNodeId:firstFruit}))
  const settled=restore(E.enterWebStep(E.settleSlice(E.applyChoice(opened,0))))
  assert.equal(settled.run.indirectFruitUsed,true)
  assert.equal(settled.run.waningAnchors.find(a=>a.nodeId===firstFruit)?.indirect,true)

  const s34=restore(E.advanceSlice(settled,{}))
  assert.ok(s34.run.web.nodes[otherFruit].alive)
  assert.equal(entryAnchor(s34.run,{...pool,itemId:itemB.id,confirmedNodeId:otherFruit}),undefined)
  assert.ok(actionProblem(s34.run,{...pool,itemId:itemB.id,confirmedNodeId:otherFruit}))
  const secondTarget=entryAnchor(s34.run,{...pool,itemId:itemB.id,confirmedNodeId:'glass'})
  assert.equal(secondTarget?.nodeId,'glass')
  assert.equal(actionProblem(s34.run,{...pool,anchorNodeId:otherFruit}),undefined)
  const direct=restore(season(s34,otherFruit))
  assert.ok(direct.run.waningAnchors.some(a=>a.nodeId===otherFruit && !a.indirect))
})

test('voluntary release spares life_shock while natural loss triggers it, and relief stacks scale base and surge',()=>{
  let web=chart(['home','identity']).run.web
  web=reinforce(reinforce(reinforce(web,'glass',3),'name',3),'pain',3)
  const s33=restore(E.advanceSlice({...before,run:{...before.run,web}},{waningKnot:'home'}))
  const released=restore(season(s33,'home',1))
  assert.deepEqual(released.run.lastDecay.extinguishedNodeIds,['home'])
  assert.deepEqual(released.run.lastDecay.releasedNodeIds,['home'])
  assert.equal(released.run.waningReliefStacks,1)
  assert.equal(released.run.unresolvedLoads.some(l=>l.source==='life_shock'),false)

  // If another star extinguishes naturally in the same tide as a release, life_shock still triggers.
  const sameTide=restore(season(E.advanceSlice(chart(['home','identity']),{waningKnot:'home'}),'home',1))
  assert.ok(sameTide.run.lastDecay.releasedNodeIds.includes('home'))
  assert.ok(sameTide.run.lastDecay.extinguishedNodeIds.length>1)
  assert.equal(sameTide.run.unresolvedLoads.some(l=>l.source==='life_shock'),true)

  const base0=basePressure({...released.run,waningReliefStacks:0})
  const base1=basePressure({...released.run,waningReliefStacks:1})
  const base2=basePressure({...released.run,waningReliefStacks:2})
  assert.equal(base1,Math.round(base0*0.82))
  assert.equal(base2,Math.round(base0*0.82*0.82))
  const p0=loadPlan({...released.run,waningReliefStacks:0},'wetdeck')
  const p1=loadPlan({...released.run,waningReliefStacks:1},'wetdeck')
  const p2=loadPlan({...released.run,waningReliefStacks:2},'wetdeck')
  assert.ok(remainingFloating(p2,8,0,6)<=remainingFloating(p1,8,0,6) && remainingFloating(p1,8,0,6)<remainingFloating(p0,8,0,6))
  assert.equal(remainingFloating({...p0,floating:10,digestion:0},0,-6,0),remainingFloating({...p1,floating:10,digestion:0},0,-6,0))

  // A subsequent natural loss still raises life_shock because the earlier release does not mask it.
  let cur=E.advanceSlice(released,{})
  while(cur.run.slice<42 && !cur.run.unresolvedLoads.some(l=>l.source==='life_shock')) {
    cur=restore(season(cur))
    if (!cur.run.unresolvedLoads.some(l=>l.source==='life_shock') && cur.run.slice<42) cur=E.advanceSlice(cur,{})
  }
  assert.ok(cur.run.unresolvedLoads.some(l=>l.source==='life_shock'))
})

test('S42 last-chance thaw and guard round-trip into summary with zero remaining frost',()=>{
  let state=firstAnchor(['home','identity'])
  while(state.run.slice<41) {
    state=E.advanceSlice(state,{})
    if (state.run.slice<41 && state.run.web.nodes.home.frozenSlice) state=E.lingerReview(state,'home')
    state=season(state)
  }
  // Ensure home enters S42 frosted from S41 so S42 is the final rescue window.
  let s41=state
  if (!s41.run.web.nodes.home.frozenSlice) {
    s41={...s41,run:{...s41.run,web:{...s41.run.web,nodes:{...s41.run.web.nodes,
      home:{...s41.run.web.nodes.home,alive:true,bodyShield:0,frozenSlice:41}}},
      lastDecay:{...s41.run.lastDecay,slice:41,frozenNodeIds:[...new Set([...s41.run.lastDecay.frozenNodeIds,'home'])]}}}
  }
  const s42=restore(E.advanceSlice(s41,{}))
  assert.equal(s42.run.slice,42)
  assert.equal(s42.run.web.nodes.home.frozenSlice,41)
  const rescued=restore(E.lingerReview(s42,'home'))
  assert.equal(rescued.run.web.nodes.home.frozenSlice,undefined)
  const settled=restore(season(rescued))
  assert.ok(settled.run.web.nodes.home.alive && !settled.run.web.nodes.home.frozenSlice)
  assert.ok(Object.values(settled.run.web.nodes).every(n=>!n.frozenSlice))
  const summary=restore(E.advanceSlice(settled,{}))
  assert.equal(summary.run.phase,'summary')
  assert.equal(E.previewNextDecay(summary),null)
})

test('Writer paraphrased knot choices enforce probe -> confirmation -> commit arc, allow mind-change, and stay save-compatible',()=>{
  const s33=restore(E.advanceSlice(chart(['home']),{waningKnot:'home'}))
  const entered=E.commitAction(s33,{...pool,anchorNodeId:'home'},'narrative')
  const raw=`<beat speaker="inner"><text>水光轻轻晃了一下。</text><lutie_cue expr="calm"/></beat>
<choices>[
  {"label":"顺着她停住的手势，试着把那截线接上","hint":"先往留住的方向聊聊","tendency":"gentle","think":"calm","knot":"keep"},
  {"label":"叫她先松开手，不必再硬把整件事塞进心里","hint":"先往放下的方向试探","tendency":"gentle","think":"sad","knot":"release"},
  {"label":"先陪她静静看一会儿水波","hint":"暂不急着表态","tendency":"guide","think":"calm"}
]</choices>`
  const parsed=parseWriterTurn(raw,true,true,true)
  assert.equal(parsed.kind,'continue')
  assert.equal(parsed.beats.at(-1).choices.length,3)
  assert.equal(parsed.beats.at(-1).choices[0].knot,'keep')
  assert.equal(parsed.beats.at(-1).choices[1].knot,'release')
  assert.equal(parsed.beats.at(-1).choices[2].knot,undefined)

  // Turn 0 (opening): forbids opening questionnaire and asks for exploratory probe choices
  const openAssembly=writerAssembly('opening',entered.run,{},[],'在主水池开始这次相处。')
  assert.match(openAssembly.format,/心结初步试探选项/)
  assert.match(openAssembly.format,/围绕「依恋」的心结/)
  assert.ok(openAssembly.preset.sequence.some(n=>n.id==='direction' && n.text.includes('禁抛留放问卷')))

  const opened=restore(E.playScene(entered,{id:'room-pool-33',where:'观察窗',beats:parsed.beats}))
  function suggestRelease(game) {
    const state={game:E.setBeat(game,game.run.turn.script.beats.length-1),prologueSeen:true}
    const event={action:'respondScene',payload:{pick:1}}
    const policy=app.agent.dispatch(state,event)
    assert.equal(policy.lane,'direct_writer')
    const writer=app.agent.projectWriter(state,event,policy.writer)
    return writer.decode(raw+'<suggest_close>true</suggest_close>').mutation.prepared.suggestClose
  }
  assert.equal(suggestRelease(opened),false)
  const view=E.readGame(opened)
  assert.deepEqual(view.scene.knot,{nodeId:'home',name:'依恋'})
  assert.equal(view.scene.choices[0].knot,'keep')
  assert.equal(view.scene.choices[0].knotStage,'probe')
  assert.equal(view.scene.choices[1].knot,'release')
  assert.equal(view.scene.choices[1].knotStage,'probe')
  assert.equal(view.scene.choices[2].knot,undefined)

  // Picking Option 3 (neutral) on Turn 0 keeps the knot in probe stage
  const afterNeutral=restore(E.applyChoice(opened,2,{
    kind:'continue',afterBeat:0,
    beats:[{speaker:'inner',text:'池水静了一拍。',choices:parsed.beats.at(-1).choices}],
  }))
  assert.equal(knotChoice(afterNeutral.run),undefined)
  assert.equal(E.readGame(afterNeutral).scene.choices[1].knotStage,'probe')

  // Turn 1 after probing release: demands reluctance/pushback with a concrete past detail + commit choices
  const probeReleaseAssembly=writerAssembly('continue',opened.run,{},[],view.scene.choices[1].label,undefined,[],undefined,undefined,{stage:'probe',action:'release'})
  assert.match(probeReleaseAssembly.format,/心结最终抉择选项/)
  const trial=probeReleaseAssembly.preset.sequence.find(n=>n.id==='direction').text
  assert.match(trial,/释放阻力与反问周旋/)
  assert.match(trial,/露缇不应立刻顺从/)
  assert.match(probeReleaseAssembly.format,/暂不附 <suggest_close>/)

  // Turn 1 after probing keep: demands bodily-strain pushback & anchor-trimming negotiation + commit choices
  const probeKeepAssembly=writerAssembly('continue',opened.run,{},[],view.scene.choices[0].label,undefined,[],undefined,undefined,{stage:'probe',action:'keep'})
  assert.match(probeKeepAssembly.format,/心结最终抉择选项/)
  assert.ok(probeKeepAssembly.preset.sequence.some(n=>n.id==='direction' && n.text.includes('留存吃力与减负周旋')))

  // Turn 1 after free text before probing: demands pushback and upgrades to commit choices
  const probeFreeAssembly=writerAssembly('continue',opened.run,{},[],'先别硬撑着记了',undefined,[],undefined,undefined,{stage:'free'})
  assert.match(probeFreeAssembly.format,/心结最终抉择选项/)
  assert.ok(probeFreeAssembly.preset.sequence.some(n=>n.id==='direction' && n.text.includes('必有反问周旋')))
  const afterFree=restore(E.applyChoice(opened,{kind:'custom',text:'先别硬撑着记了'},{
    kind:'continue',afterBeat:0,
    beats:[{speaker:'lutie',text:'那以前画册里说好的呢？',choices:[
      {label:'只留住那页白雪就好',hint:'把远景收轻',knot:'keep'},
      {label:'画册和约定都由我替你收着',hint:'给你留个托底',knot:'release'},
      {label:'再陪她聊聊画册里的事',hint:'暂不定案'},
    ]}],
  }))
  assert.equal(knotChoice(afterFree.run),undefined)
  assert.equal(E.readGame(afterFree).scene.choices[0].knotStage,'commit')
  assert.equal(E.readGame(afterFree).scene.choices[1].knotStage,'commit')

  // Probing release does NOT lock the knot; upgrades Turn 1 end choices to commit
  const afterProbe=restore(E.applyChoice(opened,1,{
    kind:'continue',afterBeat:0,
    beats:[{speaker:'lutie',text:'那以前说好的，是不是就全没了？',choices:[
      {label:'不记整张地图了，只留住这一角',hint:'减负留住核心',knot:'keep'},
      {label:'那些旧事我替你记着，你先松手',hint:'回应她的担心',knot:'release'},
      {label:'再和她多说几句从前的事',hint:'先不定案'},
    ]}],
  }))
  assert.equal(afterProbe.run.turn.decisions[0].knot,'release')
  assert.equal(afterProbe.run.turn.decisions[0].knotStage,'probe')
  assert.equal(knotChoice(afterProbe.run),undefined)
  assert.equal(suggestRelease(afterProbe),true)
  assert.equal(E.readGame(afterProbe).scene.choices[0].knotStage,'commit')
  assert.equal(E.readGame(afterProbe).scene.choices[1].knotStage,'commit')

  // Closing early right after a probe does NOT accidentally release the star
  const closedAfterProbe=restore(E.closeSceneWithResponse(afterProbe,'合上手记',{
    kind:'close',afterBeat:1,beats:[{speaker:'inner',text:'我先合上了手记。'}],
    snapshotQuote:'下次再聊。',journal:{entry:'今天没有急着定下来。'},settlement:{},
  }))
  assert.equal(knotChoice(closedAfterProbe.run),undefined)

  // Turn 2: committing release resolves the knot with honest emptiness cue (forbidding platitudes and paper-crease self-mockery) and strips stray knot choices
  const commitReleaseAssembly=writerAssembly('continue',afterProbe.run,{},[],'那些旧事我替你记着，你先松手',undefined,[],undefined,undefined,{stage:'commit',action:'release'})
  assert.doesNotMatch(commitReleaseAssembly.format,/心结最终抉择选项/)
  const release=commitReleaseAssembly.preset.sequence.find(n=>n.id==='direction').text
  assert.match(release,/讲通后的真正放手.*安静的空缺感/)
  assert.match(release,/不让露缇直接用嘴汇报心理变化/)
  assert.doesNotMatch(release,/干巴巴地吐槽|自嘲/)
  const afterRelease=restore(E.applyChoice(afterProbe,1,{
    kind:'continue',afterBeat:1,
    beats:[{speaker:'inner',text:'水面平静下来，空出了一小块安静的余白。',choices:[{label:'陪她多坐一会儿',hint:'安静待着',knot:'keep'}]}],
  }))
  assert.equal(afterRelease.run.turn.decisions[1].knot,'release')
  assert.equal(afterRelease.run.turn.decisions[1].knotStage,'commit')
  assert.equal(knotChoice(afterRelease.run),'release')
  assert.equal(afterRelease.run.turn.script.beats.at(-1).choices.some(c=>c.knot),false)

  // Turn 2 mind-change: player probed release on Turn 0, heard pushback, then committed keep on Turn 2
  const commitKeepAssembly=writerAssembly('continue',afterProbe.run,{},[],'不记整张地图了，只留住这一角',undefined,[],undefined,undefined,{stage:'commit',action:'keep'})
  assert.doesNotMatch(commitKeepAssembly.format,/心结最终抉择选项/)
  assert.ok(commitKeepAssembly.preset.sequence.some(n=>n.id==='direction' && n.text.includes('减负留存')))
  const afterKeep=restore(E.applyChoice(afterProbe,0,{
    kind:'close',afterBeat:1,
    beats:[{speaker:'inner',text:'我按住她的手背，只把那一小角留下来。'}],
    snapshotQuote:'留下来了。',journal:{entry:'把最核心的那一小块牵挂留在了身边。'},settlement:{},
  }))
  assert.equal(afterKeep.run.turn.decisions[1].knot,'keep')
  assert.equal(afterKeep.run.turn.decisions[1].knotStage,'commit')
  assert.equal(knotChoice(afterKeep.run),'keep')
  const settled=restore(E.settleSlice(E.setBeat(afterKeep,2)))
  assert.equal(settled.run.knots.at(-1).outcome,'keep')
  assert.ok(settled.run.waningAnchors.some(a=>a.nodeId==='home'))

  // Legacy decision without knotStage still resolves via knot / knotLabels
  const legacyByField={...opened.run,turn:{...opened.run.turn,decisions:[{afterBeat:0,index:1,label:'松开手',knot:'release'}]}}
  assert.equal(knotChoice(legacyByField),'release')
  const legacyByLabel={...opened.run,turn:{...opened.run.turn,decisions:[{afterBeat:0,index:1,label:knotLabels.release}]}}
  assert.equal(knotChoice(legacyByLabel),'release')

  // Non-knot scenes strip hallucinated knot and knotStage fields
  const normalEntered=E.commitAction(E.advanceSlice(chart(['home']),{}),pool)
  const normalOpened=E.playScene(normalEntered,{id:'room-pool-33',where:'观察窗',beats:parsed.beats})
  assert.equal(normalOpened.run.turn.script.beats.at(-1).choices.some(c=>c.knot || c.knotStage),false)
})

test('ConsoleMap renders cleanly during web_step without throwing on false waning optional chain', async () => {
  const { installConsoleMap } = await import('../prototype/js/console-map.js')
  const webStepRun = { ...chart(['home']).run, phase: 'web_step' }
  const stubSlot = () => ({
    innerHTML: '',
    get childElementCount() { return this.innerHTML ? 1 : 0 },
    addEventListener() {},
    querySelector() { return null },
    querySelectorAll() { return [] },
    firstElementChild: null,
  })
  const left = stubSlot()
  const right = stubSlot()
  const L = {
    store: { get: k => (k === 'mode' ? 'map' : ''), on() {} },
    Icons: { ui: () => '', sense: () => '', forItem: () => '' },
    Rooms: {
      ROOMS: [],
      shut: () => [false, false, false, false],
      chosen: () => ({ key: 'pool', index: 0 }),
      roomKeys: () => ['pool'],
      selectedItem: () => null,
      selectedTarget: () => null,
      outingForecast: () => null,
    },
    Waning: { get: () => ({ slice: 37, guardUsed: false, targets: [{ id: 'home', name: '依恋', anchored: false, guarded: false, frozen: false, risk: 1, knot: false, shield: 4, attached: 0, changes: [] }], items: [] }) },
    Vitals: { paintPreview() {} },
  }
  installConsoleMap(L, { get: () => webStepRun, subscribe() {} }, {
    canVisit: () => true,
    forecast: () => ({ hydAt: 25, impact: {} }),
    checkOuting: () => ({ allowed: false }),
    outingForecast: () => ({ allowed: false }),
  })
  L.ConsoleMap.attach(left, right)
  assert.doesNotThrow(() => L.ConsoleMap.render())
  assert.ok(left.innerHTML.includes('本季调度已完成'))
  assert.ok(right.innerHTML.includes('本季行动已结束'))
})
