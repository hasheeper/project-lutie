/// <reference types="node" />
import {
  z,
  type AgentExtension,
  type GameTool,
  type Json,
  type LensEntry,
  type TaskEvent,
  type WriterCall,
} from '@koma/protocol'
import skill from './SKILL.md'
import {
  memoryUsage,
  compileDirectorContext,
  compileEndingContext,
  compileItemSensory,
  compileRoomSceneContext,
  sceneSetting,
  compileWhisperContext,
  writerText,
} from '../llm/context.ts'
import { lutieState } from '../llm/state-vfs.ts'
import { projectBooks } from './lorebooks.ts'
import { runTool } from '../llm/gm-tools.ts'
import { guardSeasonSettlement, reviewWord } from '../llm/cognition-guard.ts'
import { parseReviewWord } from '../llm/codec.ts'
import { canProactiveGreet, canRecallAtWindow, endingTurn, LOOKBACK_INTENT, type ProactiveGreetReason } from '../game/engine-v3.ts'
import { isRoom, ROOM_NAMES } from '../game/state.ts'
import { DESTINATIONS } from '../game/outings.ts'
import { endingSheet } from '../game/endings.ts'
import { archiveDirection, endingDirection, openingDirection } from '../llm/prompts.ts'
import { hasObservationGlass, sceneBeats, sceneSelection } from '../game/scenes-v3.ts'
import { requestsSceneClose, sceneChoiceIndices } from '../game/providers.ts'
import { sceneAction, closeSceneLabel, room, decision, endingNote, invalid, pickSchema, inputSchema, greetReasonSchema, reviewTarget, type WorkState } from './game-actions.ts'
import { spectrum, conceptName, bridgeWord, concept, growthFields, sceneProposal, guardSceneDelivery } from './scene-settlement.ts'
import {
  decodeWhisper,
  parsePresentation,
  serializeHistoryTurn,
  serializeWhisperHistory,
  writerAssembly,
  reviewAssembly,
  displayReading,
  type Mode,
} from './text-pipeline.ts'

import {loreRef, gmLoreCandidates, type LoreCatalog} from '@koma/protocol'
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
const lookups = ['inspect_stars', 'trace_links', 'recall_snapshots', 'read_record']
const task = (goal: string, terminal: string) => ({
  lane: 'agent' as const,
  task: goal,
  tools: [...lookups, terminal],
  stopAfter: terminal,
  maxSteps: 4,
})
const fast = (mode: Mode | 'review') => ({
  lane: 'direct_writer' as const,
  writer: { presetId: mode, mode, decision: mode, brief: null },
})
function sceneTask(s:WorkState, goal:string) {
  const policy = task(s.game.run.turn?.finale ? endingDirection+'\n'+goal : goal,'run_writer')
  if (s.zone) policy.tools.push('add_zone_note','activate_lore_entry','inspect_state','read_episode','curate_scene_context')
  return policy
}
function response({ game }: WorkState, event: TaskEvent): {
  text: string; mode: 'continue' | 'close'; freeText?: boolean; lookback?: boolean; fullSerial?: boolean
} {
  const t = room(game, 'theatre')
  const options = t.script?.beats.at(-1)?.choices
  if (t.choice !== null || !options || t.beat !== t.script!.beats.length - 1) return invalid()
  const { pick, fullSerial } = pickSchema.parse(event.payload)
  const serial = fullSerial === true
  if (typeof pick !== 'number' && pick.kind === 'lookback') {
    if (!canRecallAtWindow(game.run)) return invalid()
    return { text:LOOKBACK_INTENT, mode:'continue' as const, lookback:true, ...(serial && { fullSerial:true }) }
  }
  if (typeof pick !== 'number') return pick.kind === 'close'
    ? { text:closeSceneLabel, mode:'close' as const, ...(serial && { fullSerial:true }) }
    : { text:pick.text, mode:requestsSceneClose(pick.text) ? 'close' as const : 'continue' as const, freeText:true, ...(serial && { fullSerial:true }) }
  const choice = options[pick]
  if (!choice) return invalid()
  // Old receipts may reference the former explicit exit at its saved index.
  if (choice.intent !== 'close' && !sceneChoiceIndices(options).includes(pick)) return invalid()
  return {
    text: choice.label,
    mode: choice.intent === 'close' ? ('close' as const) : ('continue' as const),
    ...(serial && { fullSerial:true }),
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
const satellite = z.union([nonempty, z.object({ name: nonempty, host: nonempty })])
const proposalFields = {
  scene: sceneProposal,
  season: z.strictObject({
    ...growthFields,
    inspirationDelta: z.int().nonnegative().optional().describe('可选季末灵感增量：平时可省略（升职与以太潮汐由引擎自动结算），仅在整季出现显著阶段性转折时克制补 1'),
    promote: z
      .array(
        spectrum.extend({
          satellite,
          name: conceptName.optional().describe('可选：将带场景味的伴星名提炼为凝练的独立主星名（2～5 字）'),
          companions: z.array(concept).optional().describe('可选：随新主星伴生的 1～2 颗短词伴星'),
          bridgeZh: bridgeWord.optional(),
        }),
      )
      .optional()
      .describe('可选：从「本季.增量.可升职候选」中择优将至多 1 颗沉淀充分的伴星无损升职为独立主星；无合适候选或刚升过主星时可省略'),
    rename: z.array(z.object({ satellite, name: conceptName })).optional(),
    notes: z.array(z.object({ star: nonempty, text: nonempty })).optional(),
    brewingPool: z
      .array(z.object({ id: nonempty, nodeIds: z.array(nonempty), note: nonempty }))
      .optional(),
    bud: concept
      .extend({ parents: z.array(nonempty), theme: nonempty })
      .nullable()
      .optional()
      .describe('可选：当 2～3 颗活星经多场互动形成鲜明共鸣主题且未超过星蕾上限时，凝出 1 颗待顿悟星蕾；平时可为 null'),
    reunion: z.object({ core: nonempty, ready: z.boolean() }).nullable().optional(),
    nextSeasonMemo: nonempty.optional(),
  }),
}
function settlement(kind: 'scene' | 'season'): GameTool<WorkState> {
  return {
    description:
      kind === 'scene' ? '按轮次提交 episodes。巩固、伴星、连线、信物认识及高光路径在对应幕提交，deltas 仅作展示。焦点、压力和灵感在整场提交一次。' : '提交季末裁定，含酝酿、星蕾与备忘',
    schema: proposalFields[kind],
    execute: ({ game }, input, event) => {
      const action = kind === 'scene' ? 'commit_scene_settlement' : 'finishSceneSeason'
      if (event.action !== action || game.run.turn?.finale) return invalid()
      const checked = kind === 'scene' ? guardSceneDelivery(game.run,input) : guardSeasonSettlement(game,input)
      return {
        value: wire({settlement:checked.settlement,auditLog:checked.auditLog}),
        mutation: { action, payload: event.payload, prepared: wire(input) },
      }
    },
  }
}

const ordinarySettlement = settlement('scene')
const archive: GameTool<WorkState> = {
  description:ordinarySettlement.description + ' 尾声仅提交 gmNote。',
  schema:sceneProposal.partial({title:true,episodes:true}),
  taskSchema:({game})=>game.run.turn?.finale ? endingNote : sceneProposal,
  execute(state, input, event) {
    if (!state.game.run.turn?.finale) return ordinarySettlement.execute(state,input,event)
    if (event.action !== 'commit_scene_settlement') return invalid()
    const note = endingNote.parse(input)
    return {value:note, mutation:{action:event.action,payload:event.payload,prepared:note}}
  },
}
const canWhisperPhase = (run: WorkState['game']['run']) =>
  ['brief', 'choose', 'web_step'].includes(run.phase) && !run.turn?.seasonEndRequested
function proactivePrompt(run: WorkState['game']['run'], reason: ProactiveGreetReason) {
  if (reason === 'hover_glass') {
    return '[现场情境] 此刻在观察窗前。Yuma 把手静静停在玻璃外侧一阵没有移开，你轻轻游近，把掌心隔着玻璃贴了上去。掌心还贴在玻璃上，主动轻声对 Yuma 说一句自然的话；若适合轻停半拍再补一句极短尾音或追问，可最多写两个 <lutie>…</lutie>（不要旁白、不替 Yuma 说话；<cue> 保留 glass="true"）。'
  }
  if (reason === 'outing_return') {
    let soloItem: WorkState['game']['run']['items'][number] | undefined
    for (let i = run.items.length - 1; i >= 0; i--) {
      if (run.items[i].mode === 'solo' && run.items[i].slice === run.slice) {
        soloItem = run.items[i]
        break
      }
    }
    const sensory = soloItem ? writerText(run, compileItemSensory(soloItem, run)) : '一件带着外界气息的新东西'
    const where = soloItem && isRoom(soloItem.room) ? ROOM_NAMES[soloItem.room] : '隔壁房间'
    return `[现场情境] Yuma 刚才独自出了趟门，顺路带回了一样新东西放在${where}，现在刚走回观察窗前。你刚才隔着水隐约听见门响、瞥见或闻到一点外界气息（关于这样东西你目前只觉察到：${sensory}；绝不要凭空猜出还没人教过你的正式名称）。你主动游近窗边轻声迎上来，对 Yuma 说一句自然的话；若有好奇也可轻停半拍再补一句极短追问（用 1 个或最多 2 个 <lutie>…</lutie> 包裹，不要旁白、不替 Yuma 说话；可附 <cue .../>）。`
  }
  if (reason === 'after_scene') {
    let lastEntry: WorkState['game']['run']['history'][number] | undefined
    for (let i = run.history.length - 1; i >= 0; i--) {
      if (run.history[i].slice === run.slice) {
        lastEntry = run.history[i]
        break
      }
    }
    let lastSnap: WorkState['game']['run']['snapshots'][number] | undefined
    for (let i = run.snapshots.length - 1; i >= 0; i--) {
      if (run.snapshots[i].slice === run.slice) {
        lastSnap = run.snapshots[i]
        break
      }
    }
    const lastWhere = lastEntry?.outing
      ? DESTINATIONS[lastEntry.outing.dest]
      : lastEntry && isRoom(lastEntry.room)
        ? ROOM_NAMES[lastEntry.room]
        : '刚才待过的地方'
    const lastQuote = lastSnap?.quote ? writerText(run, lastSnap.quote) : ''
    return `[现场情境] 你们这一季刚结束在${lastWhere}的相处${lastQuote ? `（留下的印象：「${lastQuote}」）` : ''}，现在回到观察窗前静了下来。水里的余韵还没完全散去，你主动朝窗外的 Yuma 轻声补一句自然的话；若还有未说完的小念头，可轻停半拍再补一句极短尾音（用 1 个或最多 2 个 <lutie>…</lutie> 包裹，不要旁白、不替 Yuma 说话；可附 <cue .../>）。`
  }
  const brief = writerText(run, [run.seasonBrief.title, run.seasonBrief.summary].filter(Boolean).join(' · '))
  return `[现场情境] 新的观测切面刚落定（${brief}）。Yuma 刚走回观察窗前看着水里的你。你主动朝窗边轻轻打个招呼，说一句应景的自然短话；需要轻呼吸停顿再补一句时最多用两个 <lutie>…</lutie>（不要旁白、不替 Yuma 说话；可附 <cue .../>）。`
}
function sceneLens(state:WorkState, event:TaskEvent): readonly LensEntry[] | undefined {
  if (state.zone && ['openScene','openEnding','respondScene'].includes(sceneAction(event.action))) {
    return state.zone.lens ?? []
  }
}
function projection(state: WorkState, event: TaskEvent) {
  const {game} = state
  const stage = endingSheet(game) ?? undefined
  const pending = game.run.pendingEnding
  const run = pending && stage
    ? {...game.run,turn:endingTurn(game.run,stage,pending.choice,pending.createdAt)}
    : game.run
  const action = sceneAction(event.action)
  const input = action === 'respondScene' ? response(state,event).text
    : action === 'whisper' ? inputSchema.parse(event.payload).input
    : action === 'greetWhisper' ? proactivePrompt(run, greetReasonSchema.parse(event.payload).reason) : ''
  const scope = {
    profile:game.profile, input, stage, season:action === 'finishSceneSeason',
    settlement:action === 'commit_scene_settlement',
    ...((action === 'whisper' || action === 'greetWhisper') && {whisper:'pool' as const}),
    ...(action === 'lingerReview' && {review:[reviewTarget(game,event.payload).node.id]}),
  }
  return {run,scope}
}

function habitat(run: WorkState['game']['run'], catalog: LoreCatalog, whisper=false) {
  return projectBooks(catalog.filter(book=>book.scope === 'primary'),run,{},whisper)
    .flatMap(book=>book.entries.flatMap(entry=>entry.active && entry.content ? [entry.content] : []))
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
        if (!s.zone || !['openScene','openEnding','respondScene'].includes(sceneAction(event.action)) ||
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
        if (!s.zone || !['openScene','openEnding','respondScene'].includes(sceneAction(event.action))) return invalid()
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
    commit_scene_settlement:archive,
    advance_season: settlement('season'),
  },
  dispatch(s, event) {
    switch (sceneAction(event.action)) {
      case 'lingerReview':
        return reviewTarget(s.game,event.payload).kind === 'grow_shield' ? fast('review') : {lane:'reducer'}
      case 'openEnding':
        z.strictObject({}).parse(event.payload)
        if (!s.game.run.pendingEnding || !endingSheet(s.game)) return invalid()
        return sceneTask(s,endingDirection+'\n'+openingDirection+'\nrun_writer({presetId:"opening", mode:"opening", decision:"opening", brief:{focus,relatedStars,direction,tone}})')
      case 'openScene':
        z.strictObject({}).parse(event.payload)
        room(s.game, 'prelude')
        return sceneTask(s,'玩家带露缇进入'+sceneSetting(s.game.run).地点+'。结合场地日常物件、工况、在场信物或待印证连线，给出一个平实具体的开场简报并调用 run_writer。')
      case 'respondScene': {
        const { mode, freeText, fullSerial } = response(s, event)
        if (!freeText && !fullSerial) return fast(mode)
        if (mode === 'close') return {
          ...task('玩家已明确要求结束本场，直接调用 run_writer({presetId: "close", mode: "close", decision: "close", brief: null}) 交付温和收束。','run_writer'),
          tools: ['run_writer'],
        }
        const lead = freeText ? '玩家提交了自由回应。' : '当前处于全量串行调度，玩家选定了一项回应。'
        return sceneTask(s, lead + '判断本场当前节奏，按需使用 add_zone_note 或 activate_lore_entry，随后调用 run_writer（presetId、mode、decision 均为 continue）；仅当话题自然落定时附 gmSuggestClose: true。')
      }
      case 'whisper':
        inputSchema.parse(event.payload)
        if (!canWhisperPhase(s.game.run)) return invalid()
        return fast('whisper')
      case 'greetWhisper': {
        const { reason } = greetReasonSchema.parse(event.payload)
        if (!canProactiveGreet(s.game.run, reason)) return invalid()
        return fast('whisper')
      }
      case 'commit_scene_settlement': {
        const turn = room(s.game, 'theatre')
        if (
          decision.parse(event.payload).decisionId !== turn.closingDecisionId ||
          turn.settlement !== null
        )
          return invalid()
        if (turn.finale) return task(endingDirection+'\n'+archiveDirection+'\ncommit_scene_settlement({gmNote})', 'commit_scene_settlement')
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
  sceneLens,
  stateVfs(state,event,call) {
    if (!event) return lutieState(state.game.run,{profile:state.game.profile})
    const {run,scope} = projection(state,event)
    const plan = call && brief.safeParse(call.brief)
    const projected = plan?.success && run.turn ? {...run,turn:{...run.turn,sceneBrief:plan.data}} : run
    return lutieState(projected,{...scope, lens:call && sceneLens(state,event)})
  },
  projectPerformance(value) {
    const reply = value as {beats?: {speaker:string; name?:string; text:string}[]; text?:string; followUp?:string}
    if (reply?.beats) return reply.beats.map(({speaker,name,text})=>({speaker,...(name && {name}),text}))
    return reply?.text ? (reply.followUp ? `${reply.text}\n${reply.followUp}` : reply.text) : value
  },
  projectAnchor({game,zone},catalog) {
    const {年,切面,活星,已有星线,待印证,本季,场景} = compileDirectorContext(game)
    return wire({年,切面,活星,已有星线,待印证,本季,世界书:habitat(game.run,catalog),
      场景:{身体:场景.身体,工况:场景.工况,风物:场景.风物,已经想不起的词:场景.已经想不起的词,
        已认识的信物:场景.已认识的信物}, 现场:zone ?? undefined})
  },
  projectContext(state, event, catalog = [], recent = [], coveredScenePaths, incremental = false) {
    const {run,scope} = projection(state,event)
    const turn = run.turn
    const chosen = sceneSelection(turn?.script, turn?.choice)
    const decisions = turn?.decisions ?? []
    const context = compileDirectorContext({...state.game,run},{...scope,recent,coveredScenePaths})
    const books = habitat(run,catalog,!!scope.whisper)
    // The host streams accepted performances and whispers from their source floors.
    if (incremental) {
      const {这一季说过的话, ...scene} = context.场景
      const season = context.本季
      return wire({...context, 场景:scene, 世界书:books,
        本季:season.增量 ? {...season,增量:{...season.增量,低语:undefined}} : season,
        本场:turn?.script && {总轮数:decisions.length+1, 手记:turn.script.journal},
      })
    }
    const beats = turn?.script ? sceneBeats(turn.script, chosen) : []
    return wire({
      ...context,
      世界书:books,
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
    })
  },
  projectWriter(s, event, request: WriterCall,catalog=[],recent=[],coveredScenePaths) {
    const mutation = (prepared: Json) => ({ action: event.action, payload: event.payload, prepared })
    if (event.action === 'lingerReview') {
      const {node, kind} = reviewTarget(s.game,event.payload)
      if (kind !== 'grow_shield' || request.mode !== 'review') return invalid()
      return {
        ...reviewAssembly(s.game.run,node.id),
        demoRaw: '',
        decode(raw) {
          let label: string | undefined
          try { label = reviewWord(s.game.run, parseReviewWord(raw)) }
          catch (error) { if (!(error instanceof SyntaxError)) throw error }
          return {value:label ?? null, mutation:mutation(label ?? null)}
        },
      }
    }
    const call = writerSchema.parse(request),
      { mode, brief: plan } = call,
      run = s.game.run
    const { gmSuggestClose, ...direction } = plan ?? {}
    const sceneBrief = 'focus' in direction ? direction : undefined
    if (call.presetId !== mode || call.decision !== mode) return invalid('Writer 的预设、演出模式和导演决定必须一致')
    if (event.action === 'whisper' && mode === 'whisper') {
      const { input } = inputSchema.parse(event.payload)
      const context = { ...compileWhisperContext(run, 'pool', input, recent, coveredScenePaths), 这一季说过的话: [] }
      return {
        memoryUsage:context[memoryUsage],
        publication: {scope:'scene', format:'json'},
        demoRaw:
          '<lutie>我听到了。窗上的水纹还在动。</lutie><cue>{"expr":"curious","glow":"steady"}</cue>',
        ...writerAssembly(mode, run, context, serializeWhisperHistory(run), input, undefined, catalog),

        decode(raw) {
          const value = wire(decodeWhisper(raw))
          return { value, mutation: mutation(value) }
        },
      }
    }
    if (event.action === 'greetWhisper' && mode === 'whisper') {
      const { reason } = greetReasonSchema.parse(event.payload)
      if (!canProactiveGreet(run, reason)) return invalid()
      const input = proactivePrompt(run, reason)
      const context = { ...compileWhisperContext(run, 'pool', input, recent, coveredScenePaths), 这一季说过的话: [] }
      const demoRaw = reason === 'hover_glass'
        ? '<lutie>……温温的。你的手，一直在外面。</lutie><cue>{"expr":"happy","body":"open","glow":"pulse","water":"ripple","glass":"true"}</cue>'
        : reason === 'outing_return'
          ? '<lutie>刚才门响了一下，你带了什么回来吗？</lutie><lutie>水面上好像飘过来一点不一样的味道。</lutie><cue>{"expr":"curious","body":"peek","glow":"pulse","water":"ripple","glass":"false"}</cue>'
          : reason === 'after_scene'
            ? '<lutie>刚才那会儿，水里的光一直跟着在晃。</lutie><cue>{"expr":"calm","body":"sway","glow":"steady","water":"warm","glass":"false"}</cue>'
            : '<lutie>Yuma，水里今天很安静，你来了。</lutie><cue>{"expr":"happy","body":"peek","glow":"steady","water":"ripple","glass":"false"}</cue>'
      return {
        memoryUsage:context[memoryUsage],
        publication: { scope: 'scene', format: 'json' },
        demoRaw,
        ...writerAssembly(mode, run, context, serializeWhisperHistory(run), input, undefined, catalog),

        decode(raw) {
          const value = wire(decodeWhisper(raw))
          return { value, mutation: mutation(value) }
        },
      }
    }
    let text: string
    let lookback = false
    let viaGM = mode === 'opening'
    const stage = endingSheet(s.game)
    const pending = run.pendingEnding
    if (event.action === 'openEnding' && mode === 'opening' && pending && stage && sceneBrief) {
      text = writerText(run,stage.title)
    } else if (event.action === 'openScene' && mode === 'opening' && sceneBrief) {
      room(s.game, 'prelude')
      text = '在'+sceneSetting(run).地点+'开始这次相处。'
    } else if (sceneAction(event.action) === 'respondScene' && (mode === 'continue' || mode === 'close')) {
      const choice = response(s, event)
      if (choice.mode !== mode) return invalid(choice.mode === 'close'
        ? '玩家已要求收束，导演需要委派 close 落幕'
        : '玩家仍在互动，导演只能委派 continue 并给出休止建议')
      text = choice.freeText ? choice.text : writerText(run,choice.text)
      lookback = choice.lookback === true
      viaGM = choice.freeText === true || choice.fullSerial === true
    } else return invalid()
    const turn = pending && stage ? endingTurn(run,stage,pending.choice,pending.createdAt) : run.turn
    const projected = lookback ? {...run,caseRecalled:true} : sceneBrief && turn ? { ...run, turn: { ...turn, sceneBrief } } : run
    const lens = sceneLens(s,event)
    const context = stage ? compileEndingContext({...s.game,run:projected},stage,text,recent,lens,coveredScenePaths)
      : compileRoomSceneContext(projected,text,recent,lens,coveredScenePaths)
    return {
      memoryUsage:context[memoryUsage],
      publication: {scope:'scene', format:'json'},
      ...writerAssembly(
        mode,
        projected,
        context,
        serializeHistoryTurn(run),
        text, s.zone, catalog,
      ),

      decode(raw) {
        const reply = parsePresentation(raw, mode, hasObservationGlass(projected))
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
