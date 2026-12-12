export { modelSamples } from './model-samples.ts'
export { inspector } from './inspector.ts'
import { describePlayer, sceneRecap, settlementDeltas } from './inspector.ts'
import { metadata,slotIds } from '../browser/store-v3.ts'
import { defaultSceneClosing } from '../game/scenes-v3.ts'
import { ROOM_NAMES, isRoom } from '../game/state.ts'
import { materialize, sceneAction } from './game-actions.ts'
import { director } from './director.ts'
import { defineKomaApp, z, loreRef, zoneRef, zoneState, type Json } from '@koma/protocol'
import { startNewRun, startNextRun, selectAir, addLink, advanceSlice, settleSlice, supplySceneSettlement, readGame, type GameV3 } from '../game/engine-v3.ts'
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
function project({ game, prologueSeen }: State) {
  const { run } = game
  const {
    slice,
    cycle,
    runIndex,
    phase,
    air,
    vitals,
    seasonBrief,
    items,
    snapshots,
    history,
    peakNodes,
    caseRecalled,
    research,
    inspiration,
    review,
  } = run
  return {
    hud: readGame(game),
    prologueSeen,
    chamber: {
      slice,
      cycle,
      runIndex,
      phase,
      air,
      vitals,
      seasonBrief,
      items,
      snapshots,
      history,
      peakNodes,
      caseRecalled,
      research,
      inspiration,
      inspirationSpent:run.inspirationSpent, inspirationBonus:run.inspirationBonus, inspirationCarried:run.inspirationCarried,
      seasonEndRequested:!!run.turn?.seasonEndRequested,
      review,
      whispersThisSlice: run.whispersThisSlice ?? [],
      turn: run.turn && isRoom(run.turn.target) && !run.turn.finale ? {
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
export const extension = defineKomaApp<State>({
  appId: 'lutie',
  saveSlots:slotIds,
  projectSaveSummary({game}) {
    const meta=metadata(game,'online')
    const place=meta.phase==='web_step' ? '星图' : meta.phase==='settle' ? '场后复盘'
      : game.run.turn?.script?.where.replace(/^\d+\s*/u,'') || '观察窗'
    return {label:'第 '+meta.cycle+' 年 · 第 '+meta.slice+' 切面 · '+place,excerpt:meta.excerpt,meta}
  },
  state,
  initial: () => ({ game: startNewRun(), prologueSeen: false }),
  projectView: (s) => JSON.parse(JSON.stringify(project(s))),
  activeZone: s => s.zone ? zoneRef.parse(s.zone) : null,
  agent: director,
  describePlayer,
  requiresModels: ['enterScene'],
  floorActions: ['enterScene','settleScene','commit_scene_settlement','finishSceneNotesLocally'],
  internalActions: ['settleScene','advanceSeason','commit_scene_settlement','appendZoneNote','activateLoreEntry'],
  apply(s, action, payload, floorId, prepared, requestId) {
    action = sceneAction(action)
    if (action === 'activateLoreEntry') {
      const ref=loreRef.parse(prepared)
      if (!s.zone) throw Error('本场没有此导演词条')
      const active=s.zone.activeLore ?? []
      if(active.some(e=>e.bookId===ref.bookId && e.entryId===ref.entryId)) return {state:s,result:null}
      return {state:{...s,zone:{...s.zone,activeLore:[...active,{...ref,turn:s.zone.zoneTurn+1}]}},result:null}
    }
    if (action === 'appendZoneNote') {
      const text = z.string().trim().min(1).parse(prepared)
      if (!s.zone) throw Error('场记需要激活的场景')
      const note = {turn: s.zone.zoneTurn + 1, text}
      return {state: {...s, zone: {...s.zone, injections:[...s.zone.injections, note]}}, result:null}
    }
    const next=materialize(s.game,action,payload,prepared,requestId,floorId)
    if(next) {
      if(next===s.game) throw new z.ZodError([])
      const turn=next.run.turn
      const title=turn && isRoom(turn.target) ? ROOM_NAMES[turn.target] : s.zone?.title
      const labels:Record<string,string>={enterScene:'前往'+title,openScene:title+'开场',respondScene:'场内回应',
        completeScene:'手记确认',commit_scene_settlement:'场后复盘',openSceneWeb:'星图',finishSceneSeason:'季末总结',whisper:'观察窗低语'}
      const carried=next.run.items.find(i=>i.id===turn?.presentedItemId)
      const localClose=action==='respondSceneLocally'
      const responseTurn=action==='respondScene' || localClose
      const displayText=action==='enterScene' || action==='openScene' ? '前往'+title+(carried?' · 携带'+carried.name:'') :
        action==='whisper' ? z.object({input:z.string()}).parse(payload).input :
        responseTurn ? turn?.decisions?.at(-1)?.label : undefined
      const response=action==='whisper' ? z.object({text:z.string()}).parse(prepared).text : undefined
      let zone = s.zone
      if (action === 'enterScene' && floorId && title) {
        zone = {zoneId:floorId, title, zoneTurn:0, injections:[]}
      } else if (zone && (action === 'openScene' || responseTurn)) {
        zone = {...zone, zoneTurn:zone.zoneTurn + 1}
      } else if (next.run.phase !== 'theatre' && next.run.phase !== 'prelude') {
        zone = null
      }
      const leaving = responseTurn && !!turn?.closingDecisionId
      const local=action==='finishSceneNotesLocally'
      const joined=action==='commit_scene_settlement' || action==='completeScene' || local
      const memory=joined && next.run.phase==='settle' ? next.run.snapshots.find(m=>!s.game.run.snapshots.some(old=>old.id===m.id)) : undefined
      const season = action === 'finishSceneSeason' || action === 'finishSceneSeasonLocally'
      const memo = next.run.nextSeasonMemo !== s.game.run.nextSeasonMemo ? next.run.nextSeasonMemo : undefined
      const recap = action === 'commit_scene_settlement'
        ? sceneRecap(prepared, (s.game.run.turn?.decisions?.length ?? 0)+1)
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
        ...(action === 'commit_scene_settlement' && !memory && {awaitingConfirmation:true}),
        ...(memory && action === 'completeScene' && floorId && {settlementFloorId:floorId}),
      } : action==='whisper' ? {reply:prepared!} : localClose ? {closingDecisionId:turn!.closingDecisionId!} : null
      return {state:{...s,game:next,...(zone !== undefined && {zone:leaving ? null : zone})},result,
        display:{label:local?'本地手记':localClose?'本地收尾':season?'季末总结':labels[action],
          ...(localClose && {summary:defaultSceneClosing.beats.map(beat=>beat.text)}),
          ...(zone && (responseTurn || ['enterScene','openScene'].includes(action)) && {zone:zoneRef.parse(zone)}),
          ...(season && {featured:true}),
          ...(displayText && {text:displayText}),...(response && {response})}}
    }
    if(action==='retrySceneNotes' && s.game.run.turn?.journalRequested) return {state:s,result:null,kind:'read'}
    if (['addLink','selectAir','settleScene','advanceSeason'].includes(action)) {
      let game: GameV3
      let label: string
      if (action === 'addLink') {
        const {from,to} = z.strictObject({from:z.string(),to:z.string()}).parse(payload)
        game = addLink(s.game,from,to,undefined,'narrative')
        label = '牵起待印证的星线'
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
      return {state:{...s,game,...(action==='settleScene'||action==='advanceSeason'?{zone:null}:{})},result:null,display:{label}}
    }
    if (action === 'nextRun') {
      const { coreIds } = z.strictObject({ coreIds: z.array(z.string()).max(3) }).parse(payload)
      const game = startNextRun(s.game, coreIds)
      if (game === s.game) throw new z.ZodError([])
      return { state: { ...s, game, zone:null }, runStart: true, result: null, display: { label: '下一次观察' } }
    }
    empty.parse(payload)
    if (action === 'continue') return { state: s, result: null, kind: 'read' }
    if (action === 'newObservation') {
      const game = s.game.run.ending ? startNextRun(s.game,[]) : {...startNewRun(),profile:s.game.profile}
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
