import { z, type Json, type ZoneState } from '@koma/protocol'
import {
  applyChoice,
  reserveBud,
  reserveReunion,
  reserveEnding,
  beginEndingScene,
  closeSceneWithResponse,
  commitAction,
  soloOuting,
  playScene,
  setBeat,
  settleSlice,
  supplySceneSettlement,
  enterWebStep,
  requestSeasonEnd,
  advanceSlice,
  claimInstrument,
  PROACTIVE_GREET_REASONS,
  recordWhisper,
  recordProactiveWhisper,
  type EpisodeObserver,
  type SceneSettlement,
  type GameV3,
} from '../game/engine-v3.ts'
import type { SceneBrief, SceneResponse } from '../game/core-types.ts'
import { isRoom } from '../game/state.ts'
import { currentName } from '../game/concept-graph.ts'
import { instrumentNames } from '../game/profile-v3.ts'
import { DESTINATIONS, OUTING_MODES, type Destination, type OutingMode } from '../game/outings.ts'
import { sceneSetting } from '../llm/context.ts'
import type { SliceScript } from '../game/providers.ts'
import { localSceneClosing, sceneBeats, sceneSelection } from '../game/scenes-v3.ts'
import { guardSeasonSettlement, reviewWord } from '../llm/cognition-guard.ts'
import { lingerReview, reviewPlan } from '../game/decay-v3.ts'
import { localEndingClose, twoBeat, endingSheet, finalizeRun, finishEndingScene } from '../game/endings.ts'

export type WorkState = { game: GameV3; prologueSeen: boolean; zone?: ZoneState | null }
export const invalid = (message = '当前场景状态无法执行这一步'): never => {
  // The host distinguishes rejected actions from transport failures via instanceof Error.
  throw new z.ZodRealError([{code:'custom',path:[],message}])
}
export const pickSchema = z.strictObject({
  pick: z.union([
    z.int().nonnegative(),
    z.strictObject({ kind: z.literal('custom'), text: z.string().refine((s) => !!s.trim()) }),
    z.strictObject({ kind: z.literal('close') }),
  ]),
  fullSerial: z.boolean().optional(),
})
export const settlement = {
  submit:'commit_scene_settlement', confirm:'completeScene', localSubmit:'finishSceneNotesLocally', legacyQuotePrefix:'留影 · ',
}
export const actionPolicies = {
  openDining: {entryAction:'enterDining',reroll:true},
  openScene: {entryAction:'enterScene',reroll:true},
  commit_scene_settlement: {recapTool:'commit_scene_settlement'},
  finishSceneSeason: {recapTool:'advance_season'},
}
export const closeSceneLabel = '合上手记'
const empty = z.strictObject({})
const outingSchema = z.strictObject({
  dest: z.custom<Destination>(key => typeof key === 'string' && Object.hasOwn(DESTINATIONS, key)),
  mode: z.custom<OutingMode>(key => typeof key === 'string' && Object.hasOwn(OUTING_MODES, key)),
})
const outingChoice = z.strictObject({ pick: z.int().nonnegative() })
export const decision = z.strictObject({ decisionId: z.string().min(1) })
const chronicleEntrySchema = z.strictObject({
  index: z.int().min(1),
  keywords: z.array(z.string().trim().min(1)).min(1).max(5),
  story: z.string().trim().min(1),
})
export const runChronicleSchema = z.strictObject({
  headline: z.string().trim().min(1),
  entries: z.array(chronicleEntrySchema).max(12),
})
export const endingNote = z.strictObject({
  gmNote: z.string().trim().min(1),
  runChronicle: runChronicleSchema.optional(),
})
const seal = z.strictObject({
  intent:z.enum(['none','farewell','keep','release','reverse']),
  nodeIds:z.array(z.string().min(1)).max(3),
})
export const inputSchema = z.strictObject({ input: z.string().refine((x) => !!x.trim()) })
export const greetReasonSchema = z.union([
  z.strictObject({reason:z.literal('anchor_guard'),runIndex:z.int(),slice:z.int(),nodeId:z.string().min(1)}),
  z.strictObject({reason:z.enum(PROACTIVE_GREET_REASONS).exclude(['anchor_guard'])}),
])
export function checkedGreeting(game:GameV3,input:Json) {
  const event=greetReasonSchema.parse(input)
  const {run}=game
  if (event.reason==='anchor_guard' && (run.slice!==event.slice || run.runIndex!==event.runIndex ||
      run.review?.nodeId!==event.nodeId || run.review.replied)) return invalid()
  return event.reason
}
export const whisperReplySchema = z.object({ text: z.string(), followUp: z.string().optional() })
export const whisperCombinedText = (reply: { text: string; followUp?: string }) =>
  reply.followUp?.trim() ? `${reply.text.trim()} ${reply.followUp.trim()}` : reply.text.trim()
export const entrySchema = z.union([
  z.strictObject({room: z.custom<import('../game/state.ts').RoomId>(isRoom), itemId: z.string().min(1).optional(),
    anchorNodeId:z.string().min(1).optional(),confirmedNodeId:z.string().min(1).optional()}),
  z.strictObject({budId:z.string().min(1)}),
  z.strictObject({coreId:z.string().min(1)}),
])
const reviewSchema = z.strictObject({nodeId:z.string().min(1)})
const instrumentSchema = z.strictObject({
  id: z.custom<keyof typeof instrumentNames>(key => typeof key === 'string' && Object.hasOwn(instrumentNames,key)),
})
export function reviewTarget(game: GameV3, input: Json) {
  const { nodeId } = reviewSchema.parse(input)
  const plan = reviewPlan(game, nodeId)
  if (!plan?.hit) return invalid('当前星点无法驻留温习')
  return plan
}
export function specialTitle(game: GameV3, entry: {budId:string} | {coreId:string}) {
  if ('coreId' in entry) return '晶核重逢'
  const bud = game.run.web.buds.find(b => b.id === entry.budId)
  return bud?.fruitId ? '心智果实 · ' + currentName(bud.concept.name) : '星蕾顿悟'
}
// A replay of an already published dining response still carries the original action.
export const sceneAction = (action: string) => action === 'respondDining' ? 'respondScene' : action
export function room(game: GameV3, phase: string) {
  const turn = game.run.turn
  if (game.run.phase !== phase || !turn) return invalid()
  if (turn.finale) return turn.externalScript && phase === 'theatre' ? turn : invalid()
  if (turn.special) {
    if (turn.target !== (turn.special.kind === 'bud' ? 'bud_insight' : 'core_reunion')) return invalid()
  } else if (!isRoom(turn.target) || turn.rules !== 'narrative') return invalid()
  return turn
}

// A finale has two independent receipts, but no slice costs, growth or history entry.
function joinEnding(game: GameV3, action: string, prepared: Json | undefined) {
  const {run} = game
  const turn = run.turn!
  const branch = sceneSelection(turn.script, turn.choice)
  if (!turn.script || !branch || turn.beat !== sceneBeats(turn.script, branch).length - 1) return invalid()
  let note = turn.settlement
  if (action === 'completeScene') {
    if (turn.journalRequested || turn.closingDecisionId?.startsWith('local/')) return invalid()
    if (note === null) return {...game, run:{...run, turn:{...turn, journalRequested:true as const}}}
  } else {
    if (note !== null) return invalid()
    if (action === 'finishSceneNotesLocally') {
      if (!turn.journalRequested && !turn.closingDecisionId?.startsWith('local/')) return invalid()
      note = {}
    } else {
      if (turn.closingDecisionId?.startsWith('local/')) return invalid()
      note = endingNote.parse(prepared)
      if (!turn.journalRequested) return {...game, run:{...run, turn:{...turn, settlement:note}}}
    }
  }
  const ready = {...game, run:{...run, turn:{...turn, journalRequested:undefined, settlement:note}}}
  const archived = finishEndingScene(ready)
  return archived.run.ending ? archived : invalid()
}

function localClosing(game: GameV3): SceneResponse {
  const afterBeat = game.run.turn!.beat
  const beats = endingSheet(game)?.fallbackBeats
  if (!beats) return {...structuredClone(localSceneClosing(game.run)), afterBeat, settlement:null}
  const entry = beats.at(-1)!.text
  return {kind:'close', afterBeat, beats, snapshotQuote:beats.slice().reverse().find(b=>b.speaker==='lutie')?.text ?? entry,
    journal:{entry}, settlement:null}
}
export function materialize(
  game: GameV3,
  action: string,
  input: Json,
  prepared: Json | undefined,
  id: string | undefined,
  floor?: string,
  delivery?: SceneSettlement,
  onEpisode?: EpisodeObserver,
) {
  const { run } = game
  switch (action) {
    case 'claimInstrument': {
      const next = claimInstrument(game, instrumentSchema.parse(input).id)
      return next === game ? invalid('此刻无法申领这件仪器') : next
    }
    case 'reserveEnding':
      return reserveEnding(game, seal.parse(input), Date.now())
    case 'lingerReview': {
      const { node, kind } = reviewTarget(game, input)
      const word = kind === 'grow_shield' ? reviewWord(run, prepared) : undefined
      return lingerReview(game, node.id, word)
    }
    case 'departOuting': {
      const trip = outingSchema.parse(input)
      if (trip.mode === 'solo') {
        const brought = soloOuting(game, trip.dest, 'narrative')
        return brought === game ? invalid('当前无法独自出门') : brought
      }
      return invalid('当前仅支持独行采买')
    }
    case 'chooseOuting':
    case 'completeOuting': {
      const turn = run.turn
      if (run.phase !== 'theatre' || turn?.target !== 'outing' || !turn.script?.outingItem || turn.externalScript) return invalid()
      if (action === 'chooseOuting') {
        const next = applyChoice(game, outingChoice.parse(input).pick)
        return next === game ? invalid('无效的外出选择') : next
      }
      empty.parse(input)
      const choice = sceneSelection(turn.script, turn.choice)
      if (!choice) return invalid()
      const last = sceneBeats(turn.script, choice).length - 1
      const settled = settleSlice(setBeat(game, last))
      return settled.run.phase === 'settle' ? settled : invalid()
    }
    case 'enterScene': {
      const entry = entrySchema.parse(input)
      if ('budId' in entry) return reserveBud(game, entry.budId)
      if ('coreId' in entry) return reserveReunion(game, entry.coreId)
      return commitAction(game, { kind: 'room', ...entry }, 'narrative')
    }
    case 'openEnding':
    case 'openScene': {
      empty.parse(input)
      if (!prepared) return invalid()
      const { brief, beats, suggestClose } = prepared as unknown as {
        brief: SceneBrief; beats: SliceScript['beats']; suggestClose?: boolean
      }
      const pending = run.pendingEnding
      const stage = pending && endingSheet(game)
      if ((action === 'openEnding') !== !!stage) return invalid()
      const opened = pending && stage
        ? beginEndingScene(game, pending.choice, pending.createdAt, {id:'ending-'+stage.stageId,where:stage.title,beats,suggestClose}, brief)
        : playScene(game, {id:room(game,'prelude').target+'-'+run.slice,where:sceneSetting(run).地点,beats,suggestClose}, brief)
      if (opened === game) return invalid()
      return setBeat(opened, beats.length - 1)
    }
    case 'respondSceneLocally':
    case 'respondScene': {
      const { pick } = pickSchema.parse(input)
      const local=action==='respondSceneLocally'
      const turn=room(game,'theatre')
      const manualClose = typeof pick !== 'number' && pick.kind === 'close'
      const ritual=twoBeat(turn.finale)
      const chosen=typeof pick==='number' && turn.script?.beats.at(-1)?.choices?.[pick]
      if (ritual && !chosen) return invalid()
      const oldClose = ritual || !!chosen && chosen.intent==='close'
      if (local && !manualClose && !oldClose) return invalid()
      const response = local && ritual && chosen ? localEndingClose(endingSheet(game)!,chosen.label,turn.beat)
        : local ? localClosing(game) : prepared as unknown as SceneResponse
      if (!response || !id) return invalid()
      const reply = turn.finale && response.kind === 'close' ? {...response, settlement:null} : response
      let next: GameV3
      if (typeof pick !== 'number' && pick.kind === 'close') {
        if (reply.kind !== 'close') return invalid()
        next = closeSceneWithResponse(game,closeSceneLabel,reply)
      } else {
        if ((reply.kind === 'close') !== oldClose) return invalid()
        next = applyChoice(game,pick,reply)
      }
      if (next === game) return invalid()
      const t = next.run.turn!,
        script = t.script!
      const last = sceneBeats(script, sceneSelection(script, t.choice)).length - 1
      const end = setBeat(next, last)
      return reply.kind === 'close'
        ? { ...end, run: { ...end.run, turn: { ...end.run.turn!, closingDecisionId: local ? 'local/'+id : id } } }
        : end
    }
    case 'completeScene':
    case 'finishSceneNotesLocally':
    case 'commit_scene_settlement': {
      if (action === 'finishSceneNotesLocally' && run.pendingEnding) {
        const {choice, createdAt} = run.pendingEnding
        return finalizeRun(game, choice, createdAt)
      }
      const t = room(game, 'theatre'),
        { decisionId } = decision.parse(input)
      if (!t.closingDecisionId || t.closingDecisionId !== decisionId || (action === 'commit_scene_settlement' && !floor)) return invalid()
      if (t.finale) return joinEnding(game, action, prepared)
      if (action === 'completeScene') return settleSlice(game, undefined, floor, onEpisode)
      if (action === 'finishSceneNotesLocally') {
        if (!floor || t.settlement!==null || (!t.journalRequested && !decisionId.startsWith('local/'))) return invalid()
        const confirmed=t.journalRequested ? game : settleSlice(game,undefined,floor)
        const local = localSceneClosing(run)
        const enacted = decisionId.startsWith('local/') && sceneSelection(t.script,t.choice)?.snapshotQuote === local.snapshotQuote
        return supplySceneSettlement(confirmed,decisionId,enacted ? local.settlement : {},floor)
      }
      if (!delivery) return invalid()
      return supplySceneSettlement(game,decisionId,delivery,floor,onEpisode)
    }
    case 'openSceneWeb':
      empty.parse(input)
      return enterWebStep(game)
    case 'finishSceneSeason': {
      empty.parse(input)
      if (!prepared || typeof prepared !== 'object' || Array.isArray(prepared)) return invalid()
      return advanceSlice(requestSeasonEnd(game), guardSeasonSettlement(game, prepared).settlement)
    }
    case 'finishSceneSeasonLocally':
      empty.parse(input)
      return advanceSlice(game)
    case 'whisper': {
      if (!prepared) return invalid()
      return recordWhisper(
        game,
        inputSchema.parse(input).input,
        whisperCombinedText(whisperReplySchema.parse(prepared)),
      )
    }
    case 'greetWhisper': {
      if (!prepared) return invalid()
      return recordProactiveWhisper(
        game,
        checkedGreeting(game,input),
        whisperCombinedText(whisperReplySchema.parse(prepared)),
      )
    }
  }
}
