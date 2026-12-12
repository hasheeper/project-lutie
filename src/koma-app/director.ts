import {
  z,
  type AgentExtension,
  type GameTool,
  type Json,
  type TaskEvent,
  type WriterCall,
} from '@koma/protocol'
import skill from './SKILL.md'
import {
  compileEventChronicle,
  compileRoomSceneContext,
  compileSeasonIncrement,
  compileStarDirectory,
  sceneSetting,
  compileWhisperContext,
  gmItemContext,
  writerText,
} from '../llm/context.ts'
import { runTool } from '../llm/gm-tools.ts'
import { guardSceneSettlement, guardSeasonSettlement } from '../llm/cognition-guard.ts'
import { scenePlace, sceneBeats, sceneSelection } from '../game/scenes-v3.ts'
import { requestsSceneClose, sceneChoiceIndices } from '../game/providers.ts'
import { sceneAction, closeSceneLabel, room, decision, invalid, pickSchema, inputSchema, type WorkState } from './game-actions.ts'
import { sceneRecap, sceneRecapProposal } from './inspector.ts'
import {
  decodeWhisper,
  parsePresentation,
  serializeHistoryTurn,
  writerAssembly,
  displayReading,
  type Mode,
} from './text-pipeline.ts'

import {loreRef, gmLoreCandidates} from '@koma/protocol'
const wire = (value: unknown): Json => JSON.parse(JSON.stringify(value))
const nonempty = z.string().trim().min(1)
const brief = z.strictObject({
  focus: nonempty,
  relatedStars: z.array(nonempty).min(1),
  direction: nonempty,
  tone: nonempty,
  gmSuggestClose: z.boolean().optional().describe('仅在本轮互动适合自然暂停时为 true。不指示 Writer 收尾。'),
})
const mode = z.enum(['opening', 'continue', 'close', 'whisper'])
const writerSchema = z.strictObject({ presetId: mode, mode, decision: mode,
  brief: z.union([brief, z.strictObject({gmSuggestClose:brief.shape.gmSuggestClose.unwrap()})]).nullable() })
const lookups = ['inspect_stars', 'trace_links', 'recall_snapshots']
const task = (goal: string, terminal: string) => ({
  lane: 'agent' as const,
  task: goal,
  tools: [...lookups, terminal],
  stopAfter: terminal,
  maxSteps: 4,
})
const fast = (mode: Mode) => ({
  lane: 'direct_writer' as const,
  writer: { presetId: mode, mode, decision: mode, brief: null },
})
function sceneTask(s:WorkState, goal:string) {
  const policy = task(goal,'run_writer')
  if (s.zone) policy.tools.push('add_zone_note','activate_lore_entry')
  return policy
}
function response({ game }: WorkState, event: TaskEvent) {
  const t = room(game, 'theatre')
  const options = t.script?.beats.at(-1)?.choices
  if (t.choice !== null || !options || t.beat !== t.script!.beats.length - 1) return invalid()
  const { pick } = pickSchema.parse(event.payload)
  if (typeof pick !== 'number') return pick.kind === 'close'
    ? { text:closeSceneLabel, mode:'close' as const }
    : { text:pick.text, mode:requestsSceneClose(pick.text) ? 'close' as const : 'continue' as const, freeText:true }
  const choice = options[pick]
  if (!choice) return invalid()
  // Old receipts may reference the former explicit exit at its saved index.
  if (choice.intent !== 'close' && !sceneChoiceIndices(options).includes(pick)) return invalid()
  return {
    text: choice.label,
    mode: choice.intent === 'close' ? ('close' as const) : ('continue' as const),
  }
}
function lookup(name: string, description: string, schema: z.ZodObject): GameTool<WorkState> {
  return {
    description,
    schema,
    execute: ({ game }, input) => ({ value: wire(runTool(game.run, name, input)) }),
  }
}
// Describe the proposed numbers to the director. The game guard resolves names and current eligibility.
const spectrum = z.object({ p: z.number(), k: z.number(), m: z.number() })
const concept = spectrum.extend({ name: nonempty })
const links = z
  .array(z.object({ from: nonempty, to: nonempty, bridgeZh: nonempty, points: spectrum.optional() }))
  .optional()
const satellite = z.union([nonempty, z.object({ name: nonempty, host: nonempty })])
const growthFields = {
  reinforce: z.array(nonempty).optional(),
  satellites: z.array(concept.extend({ host: nonempty })).optional(),
  links,
  newLinks: links,
  inspirationDelta: z.int().nonnegative().optional(),
}
const proposalFields = {
  scene: z.strictObject({
    ...growthFields,
    focusStar: nonempty.optional(),
    pressureDelta: z.number().optional(),
    recognizedItemId: nonempty.optional(),
    gmNote: nonempty.optional(),
    ...sceneRecapProposal.shape,
  }),
  season: z.strictObject({
    ...growthFields,
    promote: z
      .array(
        spectrum.extend({
          satellite,
          name: nonempty.optional(),
          companions: z.array(concept).optional(),
          bridgeZh: nonempty.optional(),
        }),
      )
      .optional(),
    rename: z.array(z.object({ satellite, name: nonempty })).optional(),
    notes: z.array(z.object({ star: nonempty, text: nonempty })).optional(),
    brewingPool: z
      .array(z.object({ id: nonempty, nodeIds: z.array(nonempty), note: nonempty }))
      .optional(),
    bud: concept
      .extend({ parents: z.array(nonempty), theme: nonempty })
      .nullable()
      .optional(),
    reunion: z.object({ core: nonempty, ready: z.boolean() }).nullable().optional(),
    nextSeasonMemo: nonempty.optional(),
  }),
}
function settlement(kind: 'scene' | 'season'): GameTool<WorkState> {
  return {
    description:
      kind === 'scene' ? '提交本场总标题、分幕复盘和整场状态提议。每幕用独立 ID、起止轮次、摘要、可选留影和推演键值。' : '提交季末裁定，含酝酿、星蕾与备忘',
    schema: proposalFields[kind],
    execute: ({ game }, input, event) => {
      const action = kind === 'scene' ? 'commit_scene_settlement' : 'finishSceneSeason'
      if (event.action !== action) return invalid()
      const checked = kind === 'scene' ? guardSceneSettlement(game.run, input) : guardSeasonSettlement(game, input)
      const recap = kind === 'scene' ? sceneRecap(input, (game.run.turn?.decisions?.length ?? 0) + 1) : undefined
      return {
        value: wire(recap ? {...checked, episodes:recap.episodes.map(({id,startTurn,endTurn})=>({id,startTurn,endTurn}))} : checked),
        mutation: { action, payload: event.payload, prepared: wire(input) },
      }
    },
  }
}

export const director: AgentExtension<WorkState> = {
  skill,
  writerSchema,
  displayReading,
  tools: {
    activate_lore_entry: {
      description:'当场景触及任务中 loreCandidates 标明的时机时，按书目与词条 ID 点亮一条世界设定，供本场 Writer 使用。',
      schema:loreRef.strict(),
      execute(s,input,event,catalog=[]) {
        const ref=loreRef.parse(input)
        if (!s.zone || !['openScene','respondScene'].includes(sceneAction(event.action)) ||
            !gmLoreCandidates(catalog).some(item=>item.bookId===ref.bookId && item.entryId===ref.entryId)) return invalid()
        const existing=s.zone.activeLore?.find(item=>item.bookId===ref.bookId && item.entryId===ref.entryId)
        if(existing) return {value:{...existing}}
        return {value:{...ref,turn:s.zone.zoneTurn+1},mutation:{action:'activateLoreEntry',payload:null,prepared:ref}}
      },
    },
    add_zone_note: {
      description:'按需为本场后续演出追加一条演员可感知的场记。不改变物品认识或游戏数值。',
      schema:z.strictObject({text:nonempty}),
      execute(s,input,event) {
        if (!s.zone || !['openScene','respondScene'].includes(sceneAction(event.action))) return invalid()
        const text = writerText(s.game.run, nonempty.parse(input.text))
        return {value:{turn:s.zone.zoneTurn+1,text},mutation:{action:'appendZoneNote',payload:null,prepared:text}}
      },
    },
    inspect_stars: lookup(
      'inspect_stars',
      '查阅指定活星与伴星',
      z.object({ names: z.array(z.string()) }),
    ),
    trace_links: lookup(
      'trace_links',
      '沿生效的星线查阅关联',
      z.object({ names: z.array(z.string()), depth: z.int().nonnegative() }),
    ),
    recall_snapshots: lookup('recall_snapshots', '查阅本分支共同留影', z.object({ query: z.string() })),
    commit_scene_settlement: settlement('scene'),
    advance_season: settlement('season'),
  },
  dispatch(s, event) {
    switch (sceneAction(event.action)) {
      case 'openScene':
        z.strictObject({}).parse(event.payload)
        room(s.game, 'prelude')
        return sceneTask(s,'玩家带露缇进入'+sceneSetting(s.game.run).地点+'。结合场地日常物件、工况、在场信物或待印证连线，给出一个平实具体的开场简报并调用 run_writer。')
      case 'respondScene': {
        const { mode, freeText } = response(s, event)
        if (!freeText) return fast(mode)
        if (mode === 'close') return {
          ...task('玩家已明确要求结束本场，直接调用 run_writer({presetId: "close", mode: "close", decision: "close", brief: null}) 交付温和收束。','run_writer'),
          tools: ['run_writer'],
        }
        return sceneTask(s,'玩家提交了自由回应。判断本场当前节奏，按需使用 add_zone_note 或 activate_lore_entry，随后调用 run_writer（presetId、mode、decision 均为 continue）；仅当话题自然落定时附 gmSuggestClose: true。')
      }
      case 'whisper':
        inputSchema.parse(event.payload)
        if (!['brief', 'choose'].includes(s.game.run.phase)) return invalid()
        return fast('whisper')
      case 'commit_scene_settlement': {
        const turn = room(s.game, 'theatre')
        if (
          decision.parse(event.payload).decisionId !== turn.closingDecisionId ||
          turn.settlement !== null
        )
          return invalid()
        return task('依照这次已经演过的对话提交场结算。', 'commit_scene_settlement')
      }
      case 'finishSceneSeason':
        z.strictObject({}).parse(event.payload)
        if (s.game.run.phase !== 'web_step') return invalid()
        return task('查阅本季增量，提交下一季的成长与备忘。', 'advance_season')
      default:
        return { lane: 'reducer' }
    }
  },
  projectContext({ game }, event) {
    const { run } = game,
      turn = run.turn
    const chosen = sceneSelection(turn?.script, turn?.choice)
    const decisions = turn?.decisions ?? []
    const beats = turn?.script ? sceneBeats(turn.script, chosen) : []
    return wire({
      活星: compileStarDirectory(run),
      信物: gmItemContext(run),
      经历: compileEventChronicle(run, [], 'gm'),
      待印证: Object.values(run.web.edges)
        .filter((e) => e.status === 'pending')
        .map((e) => ({ 星: e.ends.map((id) => run.web.nodes[id].name), 切面: e.createdSlice })),
      本场: turn?.script && {
        轮次: Array.from({length:decisions.length+1}, (_, index) => ({
          轮: index+1,
          玩家: decisions[index-1]?.label,
          对白: beats.slice(index ? decisions[index-1].afterBeat+1 : 0,
            decisions[index] ? decisions[index].afterBeat+1 : undefined),
        })),
        留影: chosen?.snapshotQuote,
        手记: turn.script.journal,
      },
      场景: compileRoomSceneContext(run),
      近期焦点: run.snapshots.slice(-3).map((s) => s.nodeId),
      本季:
        event.action === 'finishSceneSeason'
          ? {
              增量: compileSeasonIncrement(run),
              酝酿池: run.brewingPool,
              星蕾: run.web.buds,
              备忘: run.nextSeasonMemo,
            }
          : undefined,
    })
  },
  projectWriter(s, event, request: WriterCall,catalog=[]) {
    const call = writerSchema.parse(request),
      { mode, brief: plan } = call,
      run = s.game.run
    const { gmSuggestClose, ...direction } = plan ?? {}
    const sceneBrief = 'focus' in direction ? direction : undefined
    if (call.presetId !== mode || call.decision !== mode) return invalid('Writer 的预设、演出模式和导演决定必须一致')
    const mutation = (prepared: Json) => ({ action: event.action, payload: event.payload, prepared })
    if (event.action === 'whisper' && mode === 'whisper') {
      const { input } = inputSchema.parse(event.payload)
      return {
        publication: {scope:'scene', format:'json'},
        demoRaw:
          '<lutie>我听到了。窗上的水纹还在动。</lutie><cue>{"expr":"curious","glow":"steady"}</cue>',
        ...writerAssembly(mode, run, compileWhisperContext(run, 'pool', input), [], input, undefined, catalog),

        decode(raw) {
          const value = wire(decodeWhisper(raw))
          return { value, mutation: mutation(value) }
        },
      }
    }
    let text: string
    let viaGM = mode === 'opening'
    if (event.action === 'openScene' && mode === 'opening' && sceneBrief) {
      room(s.game, 'prelude')
      text = '在'+sceneSetting(run).地点+'开始这次相处。'
    } else if (sceneAction(event.action) === 'respondScene' && (mode === 'continue' || mode === 'close')) {
      const choice = response(s, event)
      if (choice.mode !== mode) return invalid(choice.mode === 'close'
        ? '玩家已要求收束，导演需要委派 close 落幕'
        : '玩家仍在互动，导演只能委派 continue 并给出休止建议')
      text = choice.text
      viaGM = choice.freeText === true
    } else return invalid()
    const projected = sceneBrief ? { ...run, turn: { ...run.turn!, sceneBrief } } : run
    return {
      publication: {scope:'scene', format:'json'},
      ...writerAssembly(
        mode,
        projected,
        compileRoomSceneContext(projected),
        serializeHistoryTurn(run),
        text, s.zone, catalog,
      ),

      decode(raw) {
        const reply = parsePresentation(raw, mode, scenePlace(run) === 'window')
        const suggestClose = reply.kind === 'continue' && reply.suggestClose === true && (!viaGM || gmSuggestClose === true)
        const data =
          mode === 'opening'
            ? { brief: sceneBrief, beats: reply.beats, suggestClose }
            : { ...reply, suggestClose, afterBeat: run.turn!.script!.beats.length - 1 }
        return { value: wire(reply), mutation: mutation(wire(data)) }
      },
    }
  },
  joinedActions: ['completeScene', 'commit_scene_settlement'],
  decision: ({ game }) => game.run.turn?.closingDecisionId,
  pending: ({ game }) => {
    const t = game.run.turn
    return game.run.phase === 'theatre' && t?.closingDecisionId && !t.closingDecisionId.startsWith('local/') && t.settlement === null
      ? { action: 'commit_scene_settlement', decisionId: t.closingDecisionId }
      : undefined
  },
}
