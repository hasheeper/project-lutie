import {suggestClose as maySuggestClose} from '@koma/protocol/zone'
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
  sceneRecap,
  sceneSetting,
  compileWhisperContext,
  sceneDialogueText,
  writerText,
} from '../llm/context.ts'
import { lutieState } from '../llm/state-vfs.ts'
import { projectBooks } from './lorebooks.ts'
import { runTool } from '../llm/gm-tools.ts'
import { personaSignals, sceneVoice } from '../game/cognitive-tier.ts'
import { sceneStageGuidance } from '../llm/preset.ts'
import { personaSignalGuide } from '../llm/gm-formats.ts'
import { guardSeasonSettlement, reviewWord } from '../llm/cognition-guard.ts'
import { parseReviewWord } from '../llm/codec.ts'
import { canProactiveGreet, canRecallAtWindow, endingTurn, LOOKBACK_INTENT, type ProactiveGreetReason } from '../game/engine-v3.ts'
import { isRoom, ROOM_NAMES } from '../game/state.ts'
import { DESTINATIONS } from '../game/outings.ts'
import { endingSheet } from '../game/endings.ts'
import { archiveDirection, endingDirection, openingDirection } from '../llm/prompts.ts'
import { hasObservationGlass } from '../game/scenes-v3.ts'
import { sceneChoiceIndices } from '../game/providers.ts'
import { sceneAction, closeSceneLabel, room, decision, endingNote, invalid, pickSchema, inputSchema, greetReasonSchema, reviewTarget, type WorkState } from './game-actions.ts'
import { spectrum, conceptName, bridgeWord, concept, growthFields, sceneProposal, guardSceneDelivery } from './scene-settlement.ts'
import {
  decodeWhisper,
  repairSource,
  parsePresentation,
  serializeHistoryTurn,
  serializeWhisperHistory,
  writerAssembly,
  reviewAssembly,
  displayReading,
  type Mode,
} from './text-pipeline.ts'

import {openingQuery, recallFor, searchHistory} from '../llm/recall.ts'
import {loreRef, gmLoreCandidates, type LoreCatalog} from '@koma/protocol'
const wire = (value: unknown): Json => JSON.parse(JSON.stringify(value))
const nonempty = z.string().trim().min(1)
const brief = z.strictObject({
  focus: nonempty.describe('此刻正在发生的具体生活小事或现场把手（1 句直白事实）'),
  relatedStars: z.array(nonempty).min(1).describe('与本场直接相关的 1～3 颗活星名'),
  direction: nonempty.describe('2～3 句客观现场事实（约百字内）：只写两人站位、眼下符合直观物理的小状况与露缇起手状态；不编排后续动作脚本，不下写作指令'),
  tone: nonempty.describe('用一两个直白短词标出此刻气氛（如轻快、清爽、微凉、专注、犯困、较真），随场景自然变化'),
  gmSuggestClose: z.boolean().optional().describe('仅在本轮互动已抵达自然的停顿点、适合向玩家亮起收束提示时为 true'),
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
    : { text:pick.text, mode:'continue' as const, freeText:true, ...(serial && { fullSerial:true }) }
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
    inspirationDelta: z.int().nonnegative().optional().describe('可选；仅当整季出现显著阶段性转折时给 1，平时省略'),
    promote: z
      .array(
        spectrum.extend({
          satellite,
          name: conceptName.optional().describe('可选；提炼后的 2～5 字独立主星名'),
          companions: z.array(concept).optional().describe('可选；随新主星伴生的 1～2 颗短词伴星'),
          bridgeZh: bridgeWord.optional(),
        }),
      )
      .optional()
      .describe('可选；从「可升职候选」择优升职至多 1 颗沉淀伴星，无合适候选时省略'),
    rename: z.array(z.object({ satellite, name: conceptName })).optional(),
    notes: z.array(z.object({ star: nonempty, text: nonempty })).optional(),
    brewingPool: z
      .array(z.object({ id: nonempty, nodeIds: z.array(nonempty), note: nonempty }))
      .optional(),
    bud: concept
      .extend({ parents: z.array(nonempty), theme: nonempty })
      .nullable()
      .optional()
      .describe('可选；仅当跨越不同场次与经历的 2～3 颗活星碰撞出新层次念头且冷却已过时凝出 1 颗，theme 只写一句共鸣方向留待日后借新契机浮现，平时留 null'),
    reunion: z.object({ core: nonempty, ready: z.boolean() }).nullable().optional(),
    personaSignal: z.enum(personaSignals).optional().describe(personaSignalGuide),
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
    return '[现场情境] 观察窗前，Yuma 把手静静停在了玻璃外侧。随此刻状态与心情简短搭一小句即可（<lutie_cue> 保留 glass="true"）。'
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
    return `[现场情境] Yuma 独自出门带回了新东西放在${where}，刚走回观察窗前。露缇只察觉到一点外界气息（关于这样东西，露缇目前只觉察到：${sensory}；露缇不能凭空猜出还没人教过她的正式名称）。朝窗边随口简短搭一小句即可（未贴掌时 glass="false"）。`
  }
  if (reason === 'after_scene') {
    let lastEntry: WorkState['game']['run']['history'][number] | undefined
    for (let i = run.history.length - 1; i >= 0; i--) {
      if (run.history[i].slice === run.slice) {
        lastEntry = run.history[i]
        break
      }
    }
    const lastWhere = lastEntry?.outing
      ? DESTINATIONS[lastEntry.outing.dest]
      : lastEntry && isRoom(lastEntry.room)
        ? ROOM_NAMES[lastEntry.room]
        : '刚才待过的地方'
    const quote = lastEntry?.quote ? `，刚才留下的话是「${writerText(run, lastEntry.quote)}」` : ''
    return `[现场情境] 刚结束在${lastWhere}的相处回到水里${quote}。顺着刚才那件具体的事，朝窗外随口补一小句短话即可（未贴掌时 glass="false"）。`
  }
  const seasonTitle = writerText(run, run.seasonBrief.title)
  return `[现场情境] 到了「${seasonTitle}」，Yuma 刚走到观察窗前。顺着此刻水里的感觉或这点季节变化，简短搭一小句即可（未贴掌时 glass="false"）。`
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
      description:'按需点亮任务 loreCandidates 中的一条世界书设定，整场对 Writer 生效。',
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
      description:'向本场注入一条此刻现场新发生的可感知事实（如环境微动静、物件细节、访客办完事准备告辞）；只写客观事实，不写导演指令，不直接改数值。',
      schema:z.strictObject({text:nonempty}),
      execute(s,input,event) {
        if (!s.zone || !['openScene','openEnding','respondScene'].includes(sceneAction(event.action))) return invalid()
        const text = sceneDialogueText(s.game.run, nonempty.parse(input.text))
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
      case 'openScene': {
        z.strictObject({}).parse(event.payload)
        room(s.game, 'prelude')
        const voice = s.game.run.turn?.voice ?? sceneVoice(s.game.run)
        const stageCue = sceneStageGuidance({ tier: voice.tier, cycle: s.game.run.cycle, waning: voice.waning })
        return sceneTask(s,'玩家选定本场互动，Yuma 和露缇此刻在'+sceneSetting(s.game.run).地点+'。'+stageCue+'。先核对本场事件、在场或递出信物与可点亮的世界书词条，按需调用工具；构思符合直观物理常识的具体生活把手，平衡水凝体的异质生命感与日常萌感，简报只写精炼直白的现场事实与起手状况，再调用 run_writer。')
      }
      case 'respondScene': {
        const { mode, freeText, fullSerial } = response(s, event)
        if (!freeText && !fullSerial) return fast(mode)
        if (mode === 'close') return {
          ...task('玩家已明确要求结束本场，直接调用 run_writer({presetId: "close", mode: "close", decision: "close", brief: null}) 交付自然收束。','run_writer'),
          sampleId: 'closeScene',
          tools: ['run_writer'],
        }
        const lead = freeText ? '玩家亲自输入了本轮回应。结合语境辨别告别、否定和转述，若玩家想离场，只用 gmSuggestClose 建议合书，由玩家确认。' : '当前处于全量串行调度，玩家选定了本轮行动。'
        return sceneTask(s, lead + '先审视本场已演出的对白：流动顺畅时传 brief: null 直接交演；若发现话题打转、需补开世界书、信物命名悬而未决或访客该自然退场，先用对应工具介入，再调用 run_writer（presetId、mode、decision 均为 continue）；抵达自然落点时附 gmSuggestClose: true。')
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
        return task('分清玩家输入或选定的行动与演出中 Yuma 的言行，核对本场真实对白、递出信物与星图变化，按实证分幕提交 commit_scene_settlement。', 'commit_scene_settlement')
      }
      case 'finishSceneSeason':
        z.strictObject({}).parse(event.payload)
        if (s.game.run.phase !== 'web_step') return invalid()
        return task(s.game.run.cycle >= 7
          ? '查阅潮后留存与刚失去的词，按实提交巩固、连线与备忘。退潮期间伴星不升职。'
          : '查阅本季增量，提交下一季的成长与备忘。', 'advance_season')
      default:
        return { lane: 'reducer' }
    }
  },
  sceneLens,
  prepareLens:lens=>({action:'curateSceneContext',payload:null,prepared:wire(lens)}),
  stateVfs(state,event,call) {
    if (!event) return lutieState(state.game.run,{profile:state.game.profile})
    const {run,scope} = projection(state,event)
    const plan = call?.mode==='opening' ? brief.safeParse(call.brief) : undefined
    const projected = plan?.success && run.turn ? {...run,turn:{...run.turn,sceneBrief:plan.data}} : run
    return lutieState(projected,{...scope, input:call && !scope.whisper ? '' : scope.input, lens:call && sceneLens(state,event)})
  },
  searchMemory(state,event,archive,catalog,question) {
    const action=sceneAction(event.action)
    if (!['openScene','openEnding','respondScene','whisper'].includes(action)) return []
    const {run,scope}=projection(state,event)
    const input=scope.input || openingQuery(run)
    const lens=sceneLens(state,event)
    if (!question) {
      if (action!=='respondScene') return recallFor(run,input,action==='whisper' ? 'free' : 'opening',archive,lens,catalog)
      const {mode,freeText,lookback}=response(state,event)
      return mode==='close' ? [] : recallFor(run,input,freeText || lookback ? 'free' : 'choice',archive,lens,catalog)
    }
    const topic=action==='whisper' ? run.whispersThisSlice?.at(-1)?.reply : run.turn?.script?.beats.at(-1)?.text
    return searchHistory(run,[question,input,topic].filter(Boolean).join('\n'),archive,lens,catalog,true)
  },
  projectReceipt(name,value) {
    if ((name==='advance_season' || name==='commit_scene_settlement') && value && typeof value==='object' &&
        !Array.isArray(value) && Array.isArray(value.auditLog)) {
      return {已受理:true,守门记录:value.auditLog}
    }
    return value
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
    const context = compileDirectorContext({...state.game,run},{...scope,recent,coveredScenePaths})
    const books = habitat(run,catalog,!!scope.whisper)
    // The host streams accepted performances and whispers from their source floors.
    if (incremental) {
      const {这一季说过的话, ...scene} = context.场景
      const season = context.本季
      return wire({...context, 场景:scene, 世界书:books,
        本季:season.增量 ? {...season,增量:{...season.增量,低语:undefined}} : season,
        本场:turn?.script && {总轮数:(turn.decisions?.length ?? 0)+1, 手记:turn.script.journal},
      })
    }
    return wire({...context, 世界书:books, 本场:sceneRecap(turn)})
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
        askGM:'direct',
        repairSource:raw=>repairSource(raw,mode),
        demoRaw:
          '<lutie>我听到了。窗上的水纹还在动。</lutie><lutie_cue>{"expr":"curious","glow":"steady"}</lutie_cue>',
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
        ? '<lutie>……温温的。你的手，一直在外面。</lutie><lutie_cue>{"expr":"happy","body":"open","glow":"pulse","water":"ripple","glass":"true"}</lutie_cue>'
        : reason === 'outing_return'
          ? '<lutie>刚才门响了一下，你带了什么回来吗？</lutie><lutie>水面上好像飘过来一点不一样的味道。</lutie><lutie_cue>{"expr":"curious","body":"peek","glow":"pulse","water":"ripple","glass":"false"}</lutie_cue>'
          : reason === 'after_scene'
            ? '<lutie>刚才那会儿，水里的光一直跟着在晃。</lutie><lutie_cue>{"expr":"calm","body":"sway","glow":"steady","water":"warm","glass":"false"}</lutie_cue>'
            : '<lutie>Yuma，水里今天很安静，你来了。</lutie><lutie_cue>{"expr":"happy","body":"peek","glow":"steady","water":"ripple","glass":"false"}</lutie_cue>'
      return {
        memoryUsage:context[memoryUsage],
        publication: { scope: 'scene', format: 'json' },
        repairSource:raw=>repairSource(raw,mode),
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
    const lane = director.dispatch(s,event).lane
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
      text = choice.freeText ? choice.text : sceneDialogueText(run,choice.text)
      lookback = choice.lookback === true
    } else return invalid()
    const turn = pending && stage ? endingTurn(run,stage,pending.choice,pending.createdAt) : run.turn
    const projected = lookback ? {...run,caseRecalled:true} : mode==='opening' && sceneBrief && turn ? { ...run, turn: { ...turn, sceneBrief } } : run
    const lens = sceneLens(s,event)
    const context = stage ? compileEndingContext({...s.game,run:projected},stage,'',recent,lens,coveredScenePaths)
      : compileRoomSceneContext(projected,'',recent,lens,coveredScenePaths)
    return {
      memoryUsage:context[memoryUsage],
      publication: {scope:'scene', format:'json'},
      askGM:'planning',
      repairSource:raw=>repairSource(raw,mode),
      ...writerAssembly(
        mode,
        projected,
        context,
        serializeHistoryTurn(run),
        text, s.zone, catalog, mode==='opening' ? undefined : sceneBrief,
      ),

      decode(raw) {
        const reply = parsePresentation(raw, mode, hasObservationGlass(projected))
        const suggestClose = reply.kind === 'continue' && maySuggestClose(lane,reply.suggestClose,gmSuggestClose)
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
