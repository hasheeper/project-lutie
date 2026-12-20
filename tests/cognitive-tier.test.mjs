import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { compileWriterPreset } from '@koma/protocol'
import { readLoreBooks } from '@koma/protocol/lore-files'
import { emptyConfig } from '../src/browser/preferences.ts'
import * as game from '../src/game/engine-v3.ts'
import { birthStar, connect } from '../src/game/concept-graph.ts'
import { computeCognitiveTier, personaSignals, sceneVoice } from '../src/game/cognitive-tier.ts'
import { parseGame } from '../src/game/save-v3.ts'
import { deepWaning, earlyDialogue, personaText, waningDirection } from '../src/llm/persona-tiers.ts'
import { roomPrompt } from '../src/llm/prompts.ts'
import { compileRoomSceneContext, compileWhisperContext } from '../src/llm/context.ts'
import { requestSceneOpening, requestWhisperReply } from '../src/llm/writer-fast.ts'
import { guardSeasonSettlement } from '../src/llm/cognition-guard.ts'
import { writerAssembly } from '../src/koma-app/text-pipeline.ts'
import { readMemory } from '../src/llm/state-vfs.ts'

const pool = {kind:'room', room:'pool'}
const archetypes = ['none', ...personaSignals]
function grown() {
  const state = game.startNewRun()
  let web = state.run.web
  for (const [id,name] of [['a','回声'],['b','晚霞'],['c','晴天']]) {
    web = birthStar(web,{name,points:{p:0,k:5,m:25}},'pool',['water'],10,1,{id})
    web = connect(web,'water',id)
  }
  web = connect(web,'light','b')
  return {...state,run:{...state.run,web,slice:15,cycle:4,inspiration:1}}
}

test('tier follows the live graph, year ceiling and surviving crystallized concepts',()=>{
  const fresh=game.startNewRun().run
  assert.equal(computeCognitiveTier(fresh),1)
  const {run}=grown()
  for(const [i,expected] of [0,1,2,3,3,3,3,3].entries()) {
    assert.equal(computeCognitiveTier({...run,cycle:i+1}),expected)
  }
  const edges=Object.values(run.web.edges)
  edges.at(-1).status='pending'
  assert.equal(computeCognitiveTier(run),2)
  edges.at(-1).status='live'
  for (const id of ['b','c']) {
    run.web.nodes[id].intrinsic={p:25,k:0,m:0}
  }
  run.web.satellites={}
  assert.equal(computeCognitiveTier(run),2)
  run.web.buds=[{status:'crystallized',concept:{name:'晚霞'}}]
  assert.equal(computeCognitiveTier(run),3)
  run.web.buds[0].concept.name='已经退去'
  assert.equal(computeCognitiveTier(run),2)
  run.web.nodes.a.alive=false
  assert.equal(computeCognitiveTier(run),1)
})

test('two adjacent eligible votes lock the branch, a skipped season clears it, saves retain the voice',()=>{
  assert.deepEqual(personaSignals,['candid','clingy'])
  function season(state, vote) {
    const room = game.commitAction(state,pool,'narrative')
    const ready = game.applyChoice(game.playScene(room),0)
    const web = game.enterWebStep(game.settleSlice(ready,[]))
    const checked = guardSeasonSettlement(web,{personaSignal:vote})
    return game.advanceSlice(web,vote ? checked.settlement : undefined)
  }
  const one = season(grown(),'candid')
  assert.equal(one.run.persona.pendingCandidate,'candid')
  assert.equal(season(one).run.persona.pendingCandidate,undefined)
  assert.deepEqual(season(one,'retired').run.persona,{archetype:'none'})
  const changed = season(one,'clingy')
  assert.equal(changed.run.persona.archetype,'none')
  assert.equal(changed.run.persona.pendingCandidate,'clingy')
  assert.equal(season(changed,'clingy').run.persona.archetype,'clingy')
  const two=season(parseGame(JSON.stringify(one)),'candid')
  assert.equal(two.run.persona.archetype,'candid')
  assert.equal(season(season(two,'clingy'),'clingy').run.persona.archetype,'candid')
  assert.equal(readMemory(two.run,{},'gm').persona.archetype,'candid')
  assert.equal(readMemory(two.run,{},'writer').persona,undefined)
  const old=game.commitAction(grown(),pool)
  delete old.run.persona
  delete old.run.turn.voice
  const loaded=parseGame(JSON.stringify(old))
  assert.equal(loaded.run.persona.archetype,'none')
  assert.equal(loaded.run.turn.voice.tier,3)
})

test('unknown saved branches and candidates fall back without changing the frozen tier or tide',()=>{
  const room = game.commitAction(grown(),pool)
  const neutral = {archetype:'none'}
  const frozen = {tier:2, waning:true, archetype:'none'}
  for (const persona of [
    {archetype:'retired',updatedAtSlice:14},
    {archetype:'none',pendingCandidate:'retired',updatedAtSlice:14},
    {archetype:'free text',pendingCandidate:'candid',updatedAtSlice:14},
  ]) {
    room.run.persona = persona
    room.run.turn.voice = {...frozen,archetype:'retired'}
    const loaded = parseGame(JSON.stringify(room))
    assert.deepEqual(loaded.run.persona,neutral)
    assert.deepEqual(loaded.run.turn.voice,frozen)
    assert.deepEqual(readMemory(loaded.run,{},'gm').persona,neutral)
    assert.deepEqual(personaText(loaded.run),personaText({...loaded.run,turn:{voice:frozen}}))
    assert.deepEqual(parseGame(JSON.stringify(loaded)),loaded)
  }
  room.run.persona = {archetype:'clingy',updatedAtSlice:14}
  const restored = parseGame(JSON.stringify(room))
  assert.deepEqual(restored.run.persona,room.run.persona)
  assert.deepEqual(restored.run.turn.voice,frozen)
  room.run.turn.voice.tier = 4
  assert.equal(parseGame(JSON.stringify(room)),null)
})

test('the YAML controls the base traits and compiles only the performance fields',()=>{
  const source = readFileSync(new URL('../characters/lutie/profile.yaml',import.meta.url),'utf8')
  const {character,writer} = parse(source)
  const generated = JSON.parse(readFileSync(new URL('../src/llm/persona.generated.json',import.meta.url),'utf8'))
  assert.deepEqual(generated.writer,writer)
  assert.deepEqual(generated.template.baseTiers,character.personality.performance.baseTiers)
  for (const trait of Object.values(character.personality.acg_traits)) {
    assert.ok(!JSON.stringify(generated).includes(trait))
  }
  const {run} = grown()
  run.persona = {archetype:'candid'}
  const pack = personaText(run)
  const base = character.personality.base_traits.map(trait=>trait.description).join('\n')
  const assembly = writerAssembly('opening',run,{},[],'')
  const text = compileWriterPreset(assembly).messages.map(message=>message.content).join('\n')
  assert.equal(text.includes(base),generated.template.baseTiers.includes(pack.tier))
  assert.ok(text.includes(writer.room))
  assert.ok(text.includes(pack.examples))
  assert.doesNotMatch(text,/\{\{\w+\}\}/)
  assert.doesNotMatch(JSON.stringify(pack),/Lutie_heterogeneity_guidelines|background_story|memory_crystal|core_settings|<planning>|<exp-think>/)
  assert.equal(personaText(run,true).description.includes(base),false)
  assert.equal(personaText(run,true).examples,'')
})

test('Hosted and standalone Writer messages carry one voiceprint, visible anatomy and tiered examples',async t=>{
  const books = readLoreBooks('lorebooks')
  const {writer,character} = parse(readFileSync(new URL('../characters/lutie/profile.yaml',import.meta.url),'utf8'))
  const neutral = personaText(grown().run,true).sections.find(section=>section.id==='tone').text
  const config = emptyConfig()
  config.mode = 'online'
  config.providers = [{id:'p',name:'mock',protocol:'openai',baseUrl:'https://example.test',apiKey:'mock',model:'m'}]
  for (const [model,slot] of Object.entries(config.slots)) Object.assign(slot,{providerId:'p',model})
  const sent = []
  const join = messages => messages.map(message => message.content).join('\n')
  t.mock.method(globalThis,'fetch',async (_,init)=>{
    const {model,messages} = JSON.parse(init.body)
    sent.push(join(messages))
    const content = model === 'writer'
      ? '<beat speaker="lutie">光</beat><choices>[{"label":"光","hint":"光"}]</choices>'
      : '<lutie>啊</lutie>'
    return Response.json({choices:[{message:{content}}]})
  })
  const count = (text,part) => text.split(part).length-1
  function checkVoiceprint(sections,tier) {
    const voice = sections.filter(section=>section.id==='voiceprint')
    assert.equal(voice.length,1)
    assert.equal(voice[0].text,writer.voiceprint)
    const cognition = sections[sections.indexOf(voice[0])+1]
    assert.equal(cognition.id,'cognition')
    assert.ok(cognition.text.includes('零一二三'[tier]+'阶'))
  }
  function checkExamples(text,guide,examples) {
    assert.equal(count(text,guide),examples ? 1 : 0)
    if (!examples) return
    assert.equal(count(text,examples),1)
    const afterGuide = text.indexOf(guide) + guide.length
    assert.ok(text.slice(afterGuide).trimStart().startsWith(examples))
  }
  for (const [cycle,tier] of [[1,0],[2,1],[3,2],[4,3],[7,3],[8,2],[8,1],[8,0]]) {
    const state = grown()
    state.run.cycle = cycle
    state.run.persona = {archetype:'candid'}
    if (cycle === 8 && tier === 2) Object.values(state.run.web.edges).at(-1).status = 'broken'
    if (cycle === 8 && tier === 1) state.run.web = game.startNewRun().run.web
    if (cycle === 8 && tier === 0) state.run.web.edges = {}
    const {run} = game.commitAction(state,pool)
    const pack = personaText(run)
    const window = personaText(run,true)
    assert.equal(pack.tier,tier)
    assert.equal(window.tier,tier)
    checkVoiceprint(pack.sections,tier)
    checkVoiceprint(window.sections,tier)
    const rooms = ['opening','continue','close'].map(mode => {
      const assembly = writerAssembly(mode,run,compileRoomSceneContext(run),[],'',null,books)
      checkVoiceprint(assembly.preset.sequence,tier)
      return join(compileWriterPreset(assembly).messages)
    })
    const windowSlots = Object.fromEntries(window.sections.map(({id,text})=>[id,text]))
    for (const slot of ['cognition','tone','waning']) {
      assert.doesNotMatch(windowSlots[slot] ?? '',/你|我|\{\{subject\}\}/)
    }
    assert.equal(Boolean(windowSlots.waning),cycle>=7)
    const roomWaning = pack.sections.find(section=>section.id==='waning')?.text ?? ''
    assert.equal(Boolean(roomWaning),cycle>=7)
    if (cycle >= 7 && tier <= 1) {
      assert.equal(roomWaning, deepWaning)
      assert.equal(windowSlots.waning, deepWaning)
      assert.ok(!roomWaning.includes(waningDirection))
    } else if (cycle >= 7) {
      assert.ok(roomWaning.includes(waningDirection))
      assert.equal(windowSlots.waning, waningDirection)
    }
    for (const line of [...pack.examples.split('\n'), ...(windowSlots.examples ?? '').split('\n')]) {
      if (line.startsWith('露缇：')) assert.doesNotMatch(line, /这边/)
    }
    const whisper = writerAssembly('whisper',run,compileWhisperContext(run,'pool','光'),[],'光',null,books)
    checkVoiceprint(whisper.preset.sequence,tier)
    await requestSceneOpening(config,run)
    await requestWhisperReply(config,run,'pool','光')
    assert.equal(sent.length,2)
    rooms.push(sent.shift())
    const windows = [join(compileWriterPreset(whisper).messages),sent.shift()]
    for (const text of [...rooms,...windows]) {
      assert.equal(count(text,writer.voiceprint),1)
      for (const feature of ['半透明水母伞帽','细长触须','蓝绿渐变凝胶长发','随呼吸与情绪','离水拟态双腿']) {
        assert.equal(count(text,feature),1,feature)
      }
      assert.doesNotMatch(text,/寿命|晶核|<char_example>|\{\{\w+\}\}|用户|我（Yuma）|你是露缇/)
    }
    for (const text of rooms) {
      assert.ok(text.includes(writer.room))
      assert.match(text,/旁白叙述中的第一人称「我」固定指.*Yuma（对白内各角色正常自称）/)
      checkExamples(text,writer.exampleGuide,pack.examples)
      assert.ok(!pack.sections.some(section=>section.id==='common'))
      for (const {description} of character.personality.base_traits) {
        assert.equal(count(text,description),Number(cycle<7 && character.personality.performance.baseTiers.includes(tier)))
      }
      for (const line of earlyDialogue.split('\n').filter(Boolean)) {
        assert.equal(count(text,line.split('：')[1]),Number(tier<2 && cycle<7))
      }
    }
    for (const text of windows) {
      assert.ok(text.includes(writer.whisper))
      assert.ok(text.includes(window.description))
      assert.ok(!text.includes(pack.examples))
      checkExamples(text,writer.whisperExampleGuide,windowSlots.examples)
      assert.ok(!text.includes(writer.whisperExamples))
      assert.ok(!text.includes(writer.exampleGuide))
      assert.equal(count(text,writer.whisperResponse),1)
      assert.ok(!text.includes(neutral))
      assert.doesNotMatch(text,/一个短音|只用单音|极短尾音|轻呼吸尾音/)
    }
  }
})

test('room dialogue stays frozen through restore, while window voice follows the current graph',()=>{
  const young=game.startNewRun().run
  const earlyScenes = earlyDialogue.split('\n\n')
  assert.equal(earlyScenes.length,2)
  assert.match(earlyScenes[0],/影子/)
  assert.match(earlyScenes[1],/手.*凉/)
  const whispers = personaText(young,true).sections.find(section=>section.id==='examples').text
  assert.deepEqual(whispers.split('\n\n').map(scene=>scene.split('\n').length),[2,2])
  assert.ok(!roomPrompt(4,'').includes(earlyDialogue))
  assert.equal(personaText(young).examples,earlyDialogue)
  assert.equal(personaText({...young,cycle:1}).examples,earlyDialogue)
  for (const archetype of archetypes) {
    const state=grown()
    state.run.persona={archetype}
    const entered=game.commitAction(state,pool)
    const pack=personaText(entered.run)
    const {run}=parseGame(JSON.stringify(entered))
    const low={...run,web:young.web}
    for (const mode of ['opening','continue','close']) {
      const assembly=writerAssembly(mode,low,{},[],'')
      const text=compileWriterPreset(assembly).messages.map(m=>m.content).join('\n')
      assert.ok(text.includes(pack.examples))
      assert.ok(text.includes(pack.description))
      assert.ok(text.includes(assembly.format))
      assert.ok(!text.includes('<char_example>'))
    }
    assert.ok(roomPrompt(low.cycle,'',personaText(low)).includes(pack.examples))
    assert.equal(personaText(low,true).description,personaText(young,true).description)
    const window=writerAssembly('whisper',run,{},[],'')
    const text=compileWriterPreset(window).messages.map(m=>m.content).join('\n')
    assert.ok(text.includes(personaText(run,true).description))
    assert.ok(!text.includes(pack.examples))
  }
})

function dialogue(run) {
  const lines=personaText(run).examples.split('\n').filter(Boolean)
  for (const line of lines) assert.match(line,/^(?:Yuma|露缇)：[^<>]+$/u)
  const replies=lines.filter(line=>line.startsWith('露缇：'))
  assert.ok(replies.length)
  return replies.join('\n')
}

test('new examples distinguish spoken replies, with a shared second tier and fading habits',()=>{
  const second=new Set(), mature=new Set(), window=new Set()
  const lateMature=new Set(), lateSecond=new Set(), echoes=new Set()
  for (const archetype of archetypes) {
    const {run}=grown()
    run.persona={archetype}
    second.add(dialogue({...run,cycle:3}))
    mature.add(dialogue(run))
    window.add(personaText(run,true).description)
    const late={...run,cycle:7}
    assert.equal(sceneVoice(late).archetype,archetype)
    lateMature.add(dialogue(late))
    Object.values(late.web.edges).at(-1).status='broken'
    assert.equal(sceneVoice(late).tier,2)
    assert.equal(sceneVoice(late).archetype,archetype)
    lateSecond.add(dialogue(late))
    echoes.add(personaText(late).description)
    const faded={...late,web:game.startNewRun().run.web}
    assert.equal(sceneVoice(faded).archetype,'none')
    assert.notEqual(personaText(faded).examples,earlyDialogue)
    assert.ok(dialogue(faded).length > 0)
  }
  assert.equal(second.size,1)
  assert.equal(new Set([...second,...mature]).size,1+archetypes.length)
  assert.equal(window.size,archetypes.length)
  assert.equal(lateSecond.size,1)
  assert.equal(new Set([...lateSecond,...lateMature]).size,1+archetypes.length)
  assert.equal(echoes.size,archetypes.length)
})

test('only a waning second tier keeps the branch echo, including at the window',()=>{
  const slots = (run,window=false) => Object.fromEntries(personaText(run,window).sections.map(({id,text})=>[id,text]))
  const second = slots({...grown().run,cycle:3})
  assert.ok(second.temperament)
  for (const archetype of archetypes) {
    const {run} = grown()
    run.persona = {archetype}
    const late = {...run,cycle:7}
    const mature = slots(run)
    assert.notEqual(slots(late).temperament,mature.temperament)
    assert.ok(slots(late).waning && slots(late,true).waning)
    assert.equal(slots(late,true).tone,slots(run,true).tone)
    Object.values(run.web.edges).at(-1).status = 'broken'
    assert.deepEqual(slots(run),second)
    assert.deepEqual(slots({...run,turn:{voice:{tier:2,archetype,waning:false}}}),second)
    const fading = slots(late)
    assert.ok(fading.temperament.startsWith(second.temperament))
    const echo = fading.temperament.slice(second.temperament.length)
    assert.equal(Boolean(echo),archetype!=='none')
    if (echo) {
      assert.doesNotMatch(echo,/我/)
      assert.equal(slots(late,true).tone,echo)
      assert.ok(!mature.temperament.includes(echo))
    }
    const faded = {...late,web:game.startNewRun().run.web}
    assert.equal(slots(faded).temperament,undefined)
    assert.equal(slots(faded).base,undefined)
    assert.ok(slots(faded).waning && slots(faded,true).waning)
    assert.equal(slots(faded,true).tone,slots(game.startNewRun().run,true).tone)
  }
})

test('late voice uses surviving learned minds and the opening network, with no crystal bypass',()=>{
  const {run}=grown()
  const late={...run,cycle:8,tides:{version:2,defense:40,learned:8}}
  assert.equal(computeCognitiveTier(late),3)
  assert.equal(computeCognitiveTier({...late,tides:{...late.tides,learned:9}}),2)
  assert.equal(computeCognitiveTier({...late,tides:{...late.tides,learned:19}}),1)
  const {web}=late
  for (const id of ['b','c']) web.nodes[id].intrinsic={p:25,k:0,m:0}
  web.satellites={}
  web.buds=[{status:'crystallized',concept:{name:'晚霞'}}]
  assert.equal(computeCognitiveTier({...late,cycle:6}),3)
  assert.equal(computeCognitiveTier({...late,cycle:7}),2)
  web.nodes.touch.intrinsic={p:0,k:0,m:30}
  assert.equal(computeCognitiveTier(late),2)
  for (const id of ['pain','glass','name','b','c']) web.nodes[id].alive=false
  assert.equal(computeCognitiveTier(late),1)
  web.nodes.a.alive=false
  assert.equal(computeCognitiveTier(late),0)
})
