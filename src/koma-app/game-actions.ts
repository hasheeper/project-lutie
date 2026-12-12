import { z, type Json, type ZoneState } from '@koma/protocol'
import {
  applyChoice,
  closeSceneWithResponse,
  commitAction,
  playScene,
  setBeat,
  settleSlice,
  supplySceneSettlement,
  enterWebStep,
  requestSeasonEnd,
  advanceSlice,
  recordWhisper,
  type GameV3,
} from '../game/engine-v3.ts'
import type { SceneBrief, SceneResponse } from '../game/core-types.ts'
import { isRoom } from '../game/state.ts'
import { sceneSetting } from '../llm/context.ts'
import { requestsSceneClose, type SliceScript } from '../game/providers.ts'
import { defaultSceneClosing, sceneBeats, sceneSelection } from '../game/scenes-v3.ts'
import { guardSceneSettlement, guardSeasonSettlement } from '../llm/cognition-guard.ts'

export type WorkState = { game: GameV3; prologueSeen: boolean; zone?: ZoneState | null }
export const invalid = (message = '当前场景状态无法执行这一步'): never => {
  throw new z.ZodError([{code:'custom',path:[],message}])
}
export const pickSchema = z.strictObject({
  pick: z.union([
    z.int().nonnegative(),
    z.strictObject({ kind: z.literal('custom'), text: z.string().refine((s) => !!s.trim()) }),
    z.strictObject({ kind: z.literal('close') }),
  ]),
})
export const closeSceneLabel = '合上手记'
const empty = z.strictObject({})
export const decision = z.strictObject({ decisionId: z.string().min(1) })
export const inputSchema = z.strictObject({ input: z.string().refine((x) => !!x.trim()) })
export const entrySchema = z.strictObject({room: z.custom<import('../game/state.ts').RoomId>(isRoom), itemId: z.string().min(1).optional()})
// A replay of an already published dining response still carries the original action.
export const sceneAction = (action: string) => action === 'respondDining' ? 'respondScene' : action
export function room(game: GameV3, phase: string) {
  const turn = game.run.turn
  if (game.run.phase !== phase || !turn || !isRoom(turn.target) || turn.finale || turn.rules !== 'narrative')
    return invalid()
  return turn
}
export function materialize(
  game: GameV3,
  action: string,
  input: Json,
  prepared: Json | undefined,
  id: string | undefined,
  floor?: string,
) {
  const { run } = game
  switch (action) {
    case 'enterScene': {
      const { room, itemId } = entrySchema.parse(input)
      return commitAction(game, { kind: 'room', room, itemId }, 'narrative')
    }
    case 'openScene': {
      const turn = room(game, 'prelude')
      if (!prepared) return invalid()
      const { brief, beats, suggestClose } = prepared as unknown as {
        brief: SceneBrief; beats: SliceScript['beats']; suggestClose?: boolean
      }
      const opened = playScene(game, { id: turn.target + '-' + run.slice, where: sceneSetting(run).地点, beats, suggestClose }, brief)
      if (opened === game) return invalid()
      return setBeat(opened, beats.length - 1)
    }
    case 'respondSceneLocally':
    case 'respondScene': {
      const { pick } = pickSchema.parse(input)
      const local=action==='respondSceneLocally'
      const turn=local ? room(game,'theatre') : undefined
      const manualClose = typeof pick !== 'number' && pick.kind === 'close'
      const typedClose = typeof pick !== 'number' && pick.kind === 'custom' && requestsSceneClose(pick.text)
      const oldClose = typeof pick === 'number' && run.turn?.script?.beats.at(-1)?.choices?.[pick]?.intent === 'close'
      if (turn && !manualClose && !typedClose && !oldClose) return invalid()
      const reply:SceneResponse = turn
        ? {...structuredClone(defaultSceneClosing),afterBeat:turn.beat,settlement:null}
        : prepared as unknown as SceneResponse
      if (!reply || !id) return invalid()
      const next = typeof pick !== 'number' && (pick.kind === 'close' || typedClose)
        ? reply.kind === 'close' ? closeSceneWithResponse(game,pick.kind === 'custom' ? pick.text : closeSceneLabel,reply) : invalid()
        : applyChoice(game,pick,reply)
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
      const t = room(game, 'theatre'),
        { decisionId } = decision.parse(input)
      if (!t.closingDecisionId || t.closingDecisionId !== decisionId || (action === 'commit_scene_settlement' && !floor)) return invalid()
      if (action === 'completeScene') return settleSlice(game, undefined, floor)
      if (action === 'finishSceneNotesLocally') {
        if (!floor || t.settlement!==null || (!t.journalRequested && !decisionId.startsWith('local/'))) return invalid()
        const confirmed=t.journalRequested ? game : settleSlice(game,undefined,floor)
        return supplySceneSettlement(confirmed,decisionId,{},floor)
      }
      if (!prepared || typeof prepared !== 'object' || Array.isArray(prepared)) return invalid()
      return supplySceneSettlement(
        game,
        decisionId,
        guardSceneSettlement(run, prepared).settlement,
        floor,
      )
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
        z.object({ text: z.string() }).parse(prepared).text,
      )
    }
  }
}
