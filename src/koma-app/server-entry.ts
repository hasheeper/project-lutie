import { nurseryLaunch, temperature, traceSchema } from './nursery.ts'
import { answerWindow } from '../game/nursery-encounter.ts'
export { modelSamples } from './model-samples.ts'
export { inspector } from './inspector.ts'
import { activateLore, addNote, enterZone, advanceZone, leaveZone } from '@koma/protocol/zone'
import { describePlayer, settlementDeltas } from './inspector.ts'
import { guardSceneDelivery } from './scene-settlement.ts'
import { metadata,slotIds } from '../browser/store-v3.ts'
import { afterDepletion, basePressure } from '../game/cognitive-load.ts'
import { outingBase } from '../game/outing-load.ts'
import { actionPhase } from '../game/action-cost.ts'
import { CLOSE_SCENE_LABEL, sceneRecordTitle, sceneSelection } from '../game/scenes-v3.ts'
import { endingLocation, endingSheet } from '../game/endings.ts'
import { findEndingRecord } from '../game/chronicle.ts'
import { ROOM_NAMES, isRoom } from '../game/state.ts'
import { DESTINATIONS, OUTING_MODES } from '../game/outings.ts'
import { actionPolicies, settlement, decision, greetReasonSchema, invalid, materialize, sceneAction, specialTitle, whisperCombinedText, whisperReplySchema } from './game-actions.ts'
import { director } from './director.ts'
import { defineKomaApp, z, loreRef, lensEntry, zoneRef, zoneState, type EpisodeStep, type Json } from '@koma/protocol'
import { startNewRun, startNextRun, restartObservation, selectAir, addLink, withdrawLink, advanceSlice, settleSlice, supplySceneSettlement, readGame, canRecallAtWindow, companionshipOf, type GameV3, type ProactiveGreetReason } from '../game/engine-v3.ts'
import { compileNurseryConfig, validNurseryTank } from '../game/nursery.ts'
import { parseGame } from '../game/save-v3.ts'
import { guardSceneSettlement, guardSeasonSettlement } from '../llm/cognition-guard.ts'
const state = z.object({
  game: z.unknown().transform((value, ctx) => {
    const game = parseGame(JSON.stringify(value))
    if (game) return game
    ctx.addIssue({ code: 'custom', message: '无效的作品检查点' })
    return z.NEVER
  }),
  prologueSeen: z.boolean(),
  zone: zoneState.nullable().optional(),
})
type State = z.infer<typeof state>
function localEndingId({game,zone}:State) {
  return 'local/'+(zone?.zoneId ?? game.run.pendingEnding!.createdAt)
}
function project(state: State) {
  const {game,prologueSeen} = state
  const { run } = game
  const pending = run.pendingEnding && endingSheet(game)
  const {
    slice,
    cycle,
    runIndex,
    phase,
    air,
    vitals,
    seasonBrief,
    items,
    history,
    peakNodes,
    caseRecalled,
    research,
    inspiration,
    review,
    activeEventCue,
  } = run
  return {
    hud: readGame(game, true),
    prologueSeen,
    chamber: {
      nurseryTank: run.nurseryTank,
      nurseryMemory: run.nurseryMemory,
      tuningRemainders: run.tuningRemainders,
      constitution: run.constitution,
      firstSolo: run.firstSolo,
      seenRunEventIds: run.seenRunEventIds,
      recognitions: run.recognitions ?? [],
      unresolvedLoads: run.unresolvedLoads,
      // The location of the thirst star affects inheritance, not its weight.
      dryBase: actionPhase(phase) ? basePressure(afterDepletion(run, undefined)) : undefined,
      outingBases: actionPhase(phase) ? Object.fromEntries(
        (Object.keys(DESTINATIONS) as (keyof typeof DESTINATIONS)[]).map(dest => [dest, {
          solo: outingBase(run, {mode:'solo', dest}, true),
        }])
      ) : {},
      slice,
      cycle,
      runIndex,
      phase,
      air,
      vitals,
      seasonBrief,
      items,
      history: history.map(entry => {
        if ((entry.choice || '').trim() !== CLOSE_SCENE_LABEL) return entry
        const snap = (entry.id && run.snapshots.find(m => m.id === entry.id))
          || run.snapshots.find(m => m.slice === entry.slice && m.room === entry.room)
          || run.snapshots.find(m => m.slice === entry.slice)
        return { ...entry, choice: sceneRecordTitle(entry.choice, snap?.replay?.decisions) }
      }),
      peakNodes,
      caseRecalled,
      research,
      inspiration,
      inspirationSpent:run.inspirationSpent, inspirationBonus:run.inspirationBonus, inspirationCarried:run.inspirationCarried,
      seasonEndRequested:!!run.turn?.seasonEndRequested,
      review, waningReliefStacks:run.waningReliefStacks,
      lastDecay: run.lastDecay,
      activeEventCue,
      canRecallAtWindow:canRecallAtWindow(run),
      whispersThisSlice: run.whispersThisSlice ?? [],
      proactiveGreetSlice: run.proactiveGreetSlice ?? null,
      proactiveGreetSlots: run.proactiveGreetSlots ?? null,
      companionship: companionshipOf(run),
      pendingEnding: pending && {...run.pendingEnding, title:pending.title, visualTheme:pending.visualTheme,
        location:endingLocation(pending), decisionId:localEndingId(state)},
      turn: run.turn ? {
        finale:run.turn.finale, anchor:run.turn.anchor,
        special:run.turn.special,
        specialLocation:run.turn.specialLocation,
        outing:run.turn.outing,
        eventId:run.turn.eventId,
        target:run.turn.target, before:run.turn.before, script:run.turn.script, beat:run.turn.beat, choice:run.turn.choice,
        decisions:run.turn.decisions, presentedItemId:run.turn.presentedItemId, closingDecisionId:run.turn.closingDecisionId,
        externalScript:run.turn.externalScript, journalRequested:run.turn.journalRequested,
      } : null,
      web: {
        satellites: Object.fromEntries(
          Object.entries(run.web.satellites).filter(([, s]) => s.status === 'attached' && s.catalyst),
        ),
      },
    },
  }
}
export type SurfaceView = ReturnType<typeof project>
const empty = z.strictObject({})
const dial = z.number().min(0).max(1)
const nurseryDraft = z.union([
  z.strictObject({ skipped: z.literal(true) }),
  z.strictObject({
    substrate: z.string(), decorId: z.string(), sampleId: z.string(), firstGesture: z.string(),
    flow: dial, lumen: dial, temperature, version: z.literal(2).optional(),
  }).refine(validNurseryTank),
])
const nextRunPayload = z.strictObject({
  coreIds: z.array(z.string().min(1)).max(3),
  nursery: nurseryDraft.optional(), trace: traceSchema.optional(),
})
export const extension = defineKomaApp<State>({
  appId: 'lutie',
  publicActivity: {
    actions: ['openScene', 'openEnding', 'finishSceneSeason'],
    agent: 'prepare',
    tools: {
      inspect_stars: 'stars',
      trace_links: 'links',
      recall_snapshots: 'memories',
      read_episode: 'episodes',
      run_writer: 'perform',
      advance_season: 'season',
    },
  },
  saveSlots:slotIds,
  projectSaveSummary({game}) {
    const meta=metadata(game,'online')
    const label=['第 '+meta.runIndex+' 周目',meta.placeLabel,meta.phaseLabel,meta.endingTitle,
      '第 '+meta.cycle+' 年','第 '+meta.slice+' 切面'].filter(Boolean).join(' · ')
    return {label,excerpt:meta.excerpt,meta}
  },
  state,
  initial: () => ({ game: startNewRun(), prologueSeen: false }),
  projectView: (s) => JSON.parse(JSON.stringify(project(s))),
  projectReplay: (s, id) => {
    const memory = s.game.run.snapshots.find(m => m.id === id)
    if (memory?.replay) return memory.replay
    const ending = findEndingRecord(s.game.profile, id)
    return ending ? JSON.parse(JSON.stringify(ending)) : undefined
  },
  sceneFactsVersion: 1,
  activeZone: s => s.zone ? zoneRef.parse(s.zone) : null,
  agent: director,
  describePlayer,
  requiresModels: ['enterScene'],
  settlement,
  actionPolicies,
  stateOnlyActions: ['prologueSeen','completeScene','openSceneWeb','claimInstrument','lingerReview',
    'departOuting','chooseOuting','addLink','withdrawLink','selectAir','advanceSeason','nextRun','openNursery','answerWindow',
    'activateLoreEntry','appendZoneNote','curateSceneContext'],
  floorActions: ['reserveEnding','enterScene','settleScene','commit_scene_settlement','finishSceneNotesLocally','completeOuting'],
  internalActions: ['settleScene','advanceSeason','commit_scene_settlement','appendZoneNote','activateLoreEntry','curateSceneContext'],
  apply(s, action, payload, floorId, prepared, requestId) {
    action = sceneAction(action)
    if (action === 'curateSceneContext') {
      if (!s.zone) throw Error('调焦需要激活的场景')
      const lens = lensEntry.array().parse(prepared)
      return {state:{...s,zone:{...s.zone,lens}},result:null}
    }
    if (action === 'activateLoreEntry') {
      const ref=loreRef.parse(prepared)
      if (!s.zone) throw Error('本场没有此导演词条')
      return {state:{...s,zone:activateLore(s.zone,ref)},result:null}
    }
    if (action === 'appendZoneNote') {
      const text = z.string().trim().min(1).parse(prepared)
      if (!s.zone) throw Error('场记需要激活的场景')
      return {state: {...s, zone:addNote(s.zone,text)}, result:null}
    }
    const local=action==='finishSceneNotesLocally'
    const localOpening=local && !!s.game.run.pendingEnding
    if (localOpening && decision.parse(payload).decisionId !== localEndingId(s)) return invalid()
    const delivery = action==='commit_scene_settlement' && !s.game.run.turn?.finale
      ? guardSceneDelivery(s.game.run,prepared) : undefined
    const episodes: EpisodeStep<State>[] = []
    const next=materialize(s.game,action,payload,prepared,requestId,floorId,delivery?.settlement,
      (episode,game)=>episodes.push({...episode,after:{...s,game}}))
    if(next) {
      if(next===s.game) return invalid()
      const turn=next.run.turn
      if (action === 'claimInstrument') return {state:{...s,game:next},result:null,display:{label:'申领科研仪器'}}
      if (action === 'lingerReview') return {state:{...s,game:next},result:null,display:{label:next.run.review?.kind==='guard'?'续护':'驻留温习'}}
      if (action === 'departOuting' || action === 'chooseOuting' || action === 'completeOuting') {
        if (action === 'departOuting' && !turn) {
          const item = next.run.items.at(-1)
          if (!item || item.mode !== 'solo' || !item.dest) throw Error('缺少本次独行带回的信物')
          const route = DESTINATIONS[item.dest] + ' · ' + OUTING_MODES.solo
          return {
            state: { ...s, game: next, zone: null },
            result: { item: { id: item.id, name: item.name, room: item.room, kind: item.kind, ...(item.templateId && { templateId: item.templateId }) } },
            display: {
              label: '独行归来',
              summary: [route + '，带回「' + item.name + '」，已放在' + ROOM_NAMES[item.room] + '。'],
            },
          }
        }
        if (!turn?.outing || !turn.script?.outingItem) throw Error('缺少本次外出记录')
        const {dest,mode} = turn.outing
        const item = turn.script.outingItem
        const route = DESTINATIONS[dest] + ' · ' + OUTING_MODES[mode]
        const display = action === 'completeOuting'
          ? {label: '外出归来', summary: [route + '，带回「' + item.name + '」，已放在' + ROOM_NAMES[item.room] + '。']}
          : {label: turn.decisions?.at(-1)?.label ?? route}
        return {state:{...s,game:next,zone:null},result:null,display}
      }
      const stage=endingSheet(next) ?? next.run.ending?.stage
      const title=stage?.title ?? (turn?.special ? specialTitle(next,turn.special) : turn && isRoom(turn.target) ? ROOM_NAMES[turn.target] : s.zone?.title)
      const entering=action==='enterScene' || action==='reserveEnding'
      const opening=action==='openScene' || action==='openEnding'
      const labels:Record<string,string>={enterScene:'前往'+title,openScene:title+'开场',respondScene:'场内回应',
        reserveEnding:'凝晶',openEnding:'尾声开场',
        completeScene:'手记确认',commit_scene_settlement:'场后复盘',openSceneWeb:'星图',finishSceneSeason:'季末总结',whisper:'观察窗低语',greetWhisper:'露缇主动轻语'}
      const carried=next.run.items.find(i=>i.id===turn?.presentedItemId)
      const localClose=action==='respondSceneLocally'
      const responseTurn=action==='respondScene' || localClose
      const greetDisplayTexts: Record<ProactiveGreetReason, string> = {
        anchor_guard:'护住念头，露缇在水边回应',
        season: '新季初醒，露缇隔窗打招呼',
        hover_glass: '在玻璃前静停，露缇贴窗开口',
        outing_return: '独行带回新信物，露缇游近窗边开口',
        after_scene: '场后回到窗前，露缇轻声补话',
      }
      const greeting = action === 'greetWhisper' ? greetReasonSchema.parse(payload).reason : undefined
      const displayText=action==='enterScene' || action==='openScene' ? '前往'+title+(carried?' · 携带'+carried.name:'') :
        action==='whisper' ? z.object({input:z.string()}).parse(payload).input :
        greeting ? greetDisplayTexts[greeting] :
        responseTurn ? turn?.decisions?.at(-1)?.label : undefined
      const response=action==='whisper' || action==='greetWhisper' ? whisperCombinedText(whisperReplySchema.parse(prepared)) : undefined
      let zone = s.zone
      if (entering && floorId && title) {
        zone = enterZone(floorId,title)
      } else if (zone && (opening || responseTurn || localOpening)) {
        zone = advanceZone(zone)
      } else if (next.run.phase !== 'theatre' && next.run.phase !== 'prelude') {
        zone = null
      }
      const leaving = localOpening || (responseTurn && !!turn?.closingDecisionId)
      const joined=action==='commit_scene_settlement' || action==='completeScene' || local
      const memory=joined && next.run.phase==='settle' ? next.run.snapshots.find(m=>!s.game.run.snapshots.some(old=>old.id===m.id)) : undefined
      const ending=next.run.ending
      const finished=!!memory || (!s.game.run.ending && !!ending)
      const season = action === 'finishSceneSeason' || action === 'finishSceneSeasonLocally'
      const memo = next.run.nextSeasonMemo !== s.game.run.nextSeasonMemo ? next.run.nextSeasonMemo : undefined
      const recap = stage && (local || action==='commit_scene_settlement')
        ? {title:stage.title, overview:ending ? ending.gmNote ?? '尾声摘句 · '+(ending.snapshotQuote ?? ending.beats.at(-1)!.text)
          : turn!.settlement!.gmNote!, episodes:[]}
        : action === 'commit_scene_settlement'
        ? delivery?.recap
        : local ? {title:'本场留影',episodes:[{id:'local',title:'本场留影',startTurn:1,
          endTurn:(turn?.decisions?.length ?? 0)+1,summary:'沿用这次演出的手记。',
          ...(memory?.quote && {highlight:memory.quote}),deltas:settlementDeltas(s.game.run,next.run)}]}
        : season ? {
          title:'季末总结',
          overview:[memo ?? `第 ${s.game.run.slice} 切面的观测已结束。`,
            ...settlementDeltas(s.game.run,next.run).map(({label,value})=>`[${label}] ${value}`)].join('\n\n'),
          episodes:[],
        } : undefined
      const result: Json = joined || season ? {
        ...(recap && {recap}),
        ...(localOpening && {closingDecisionId:localEndingId(s)}),
        ...(action === 'commit_scene_settlement' && !finished && {awaitingConfirmation:true}),
        ...(finished && action === 'completeScene' && floorId && {settlementFloorId:floorId}),
      } : action==='whisper' || action==='greetWhisper' ? {reply:prepared!} : localClose ? {closingDecisionId:turn!.closingDecisionId!} : null
      const exit = zone && leaving ? leaveZone(zone) : undefined
      const ref = zone && (entering || opening || responseTurn || localOpening) ?
        exit?.reference ?? {...zoneRef.parse(zone),phase:entering ? 'enter' as const : 'turn' as const} : undefined
      const side = local ? 'local' : action===settlement.confirm ? 'confirm' : 'submit'
      return {state:{...s,game:next,...(zone !== undefined && {zone:exit ? exit.state : zone})},result,
        facts:{
          ...(ref && {zone:ref}),
          ...(leaving && {closes:localOpening ? localEndingId(s) : turn!.closingDecisionId!}),
          ...(joined && {settlement:{decisionId:decision.parse(payload).decisionId,side,pending:!finished}}),
          ...(greeting && greeting !== 'hover_glass' && {eventOrigin:greeting}),
          ...(recap && {recap}),
        },
        sceneJoined:joined && finished,
        source:season ? 'season' : finished && ending ? 'run' : finished ? 'scene' : 'action',
        ...(episodes.length && {episodes}),
        display:{label:local?'本地手记':localClose?'本地收尾':season?'季末总结':labels[action],
          ...(localClose && {summary:sceneSelection(turn?.script,turn?.choice)?.then?.map(beat=>beat.text)}),
          ...(season && {featured:true}),
          ...(displayText && {text:displayText}),...(response && {response})}}
    }
    if(action==='retrySceneNotes' && s.game.run.turn?.journalRequested) return {state:s,result:null,kind:'read'}
    if (['addLink','withdrawLink','selectAir','settleScene','advanceSeason'].includes(action)) {
      let game: GameV3
      let label: string
      if (action === 'addLink') {
        const {from,to} = z.strictObject({from:z.string(),to:z.string()}).parse(payload)
        game = addLink(s.game,from,to,undefined,'narrative')
        label = '牵起待印证的星线'
      } else if (action === 'withdrawLink') {
        const {edgeId} = z.strictObject({edgeId:z.string().min(1)}).parse(payload)
        game = withdrawLink(s.game,edgeId)
        label = '松开待印证的星线'
      } else if (action === 'selectAir') {
        const {air} = z.strictObject({air:z.enum(['still','mist','tide'])}).parse(payload)
        game = selectAir(s.game,air)
        label = '调整舱内工况'
      } else if (action === 'advanceSeason') {
        const raw = z.record(z.string(),z.json()).parse(payload)
        game = advanceSlice(s.game,guardSeasonSettlement(s.game,raw).settlement)
        label = '季末观测'
      } else {
        const turn = s.game.run.turn
        if (!turn || turn.settlement !== null || !floorId) throw new z.ZodError([])
        const raw = z.record(z.string(),z.json()).parse(payload)
        const accepted = guardSceneSettlement(s.game.run,raw)
        const ready = supplySceneSettlement(s.game,turn,accepted.settlement,floorId)
        game = ready.run.phase === 'settle' ? ready : settleSlice(ready,undefined,floorId)
        if (game.run.phase !== 'settle') throw new z.ZodError([])
        label = '本场相处留影'
      }
      if (game === s.game) throw new z.ZodError([])
      return {state:{...s,game,...(action==='settleScene'||action==='advanceSeason'?{zone:null}:{})},result:null,display:{label},
        source:action==='advanceSeason'?'season':action==='settleScene'?'scene':'action'}
    }
    if (action === 'answerWindow') {
      const {gesture, echo} = z.strictObject({gesture:z.string(), echo:z.enum(['player','lutie'])}).parse(payload)
      const game = answerWindow(s.game, gesture, echo)
      if (game === s.game) return invalid()
      return {state:{...s,game},result:null,display:{label:'隔窗回应'}}
    }
    if (action === 'nextRun' || action === 'openNursery') {
      const launch = action === 'openNursery' ? nurseryLaunch(s.game, payload) : undefined
      const { coreIds, nursery, trace } = launch ? { ...launch, nursery: launch.draft } : nextRunPayload.parse(payload)
      if (trace && (!nursery || !('version' in nursery) || nursery.version !== 2)) return invalid()
      const game = startNextRun(s.game, coreIds, nursery && compileNurseryConfig(nursery, trace, prepared))
      if (game === s.game) return invalid('封存后可从静置柜选择至多三枚不同的晶核')
      return { state: { ...s, game, zone:null }, runStart: true, result: null, display: { label: '下一次观察' } }
    }
    empty.parse(payload)
    if (action === 'continue') return { state: s, result: null, kind: 'read' }
    if (action === 'newObservation') {
      const game = restartObservation(s.game)
      return { state: {...s,game,zone:null}, result: null, kind: 'reset' }
    }
    if (action === 'prologueSeen')
      return {
        state: { ...s, prologueSeen: true },
        kind: s.prologueSeen ? 'read' : 'commit',
        result: null,
        display: { label: '序章完成' },
      }
    throw new z.ZodError([])
  },
})
