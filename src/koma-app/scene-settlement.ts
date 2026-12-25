import {partitionEpisodes} from '@koma/protocol/zone'
import { recap, recapEpisode, z } from '@koma/protocol'
import type { RunV3, SceneEpisode, SceneSettlement } from '../game/core-types.ts'
import { sceneBeats, sceneSelection } from '../game/scenes-v3.ts'
import { guardSceneSettlement, sceneGuardContext } from '../llm/cognition-guard.ts'

const nonempty = z.string().trim().min(1)
export const spectrum = z.object({ p: z.number(), k: z.number(), m: z.number() })
export const conceptName = nonempty.describe('2～5 字的露缇视角日常或感官短词，不含句末标点、科研术语、英文缩写或机构名')
export const mainStarName = nonempty.describe('1～2 字为主、最多 3 字的露缇视角凝练主星或星蕾词（如留念、记号、回响），勿用四字动宾短语或句子，不含句末标点、科研术语、英文缩写或机构名')
export const bridgeWord = nonempty.describe('2～5 字的露缇视角日常连接短语（最长 16 字，无长句标点、科研术语或缩写），概括两星在本场形成的联系')
export const concept = spectrum.extend({ name: conceptName })
export const mainStarConcept = spectrum.extend({ name: mainStarName })
const links = z
  .array(
    z.object({
      from: nonempty.describe('已点亮的起点活星 ID 或星名'),
      to: nonempty.describe('已点亮的终点活星 ID 或星名'),
      bridgeZh: bridgeWord,
      points: spectrum.optional().describe('可选三轴光谱权重（p 感官 / k 知识 / m 关系）'),
    }),
  )
  .optional()
  .describe('有实证先兑现玩家虚线。另选本场最重要的新关系；仅另一幕出现两端都不同的独立转折时可再选一条。旧关系用 touch 或巩固。')
export const growthFields = {
  reinforce: z.array(nonempty).optional().describe('本场被扎实巩固的已点亮活星 ID 或星名'),
  satellites: z.array(concept.extend({ host: nonempty.describe('已点亮的宿主活星 ID 或星名') })).optional()
    .describe('只收新的感官细节。全场至多两颗，超过六轮的长场至多三颗。分多幕时，六轮以内的各幕最多一颗。'),
  links,
  newLinks: links,
}

const episodeProposal = recapEpisode.extend({
  ...growthFields,
  id: z.string().refine(id=>!!id.trim()),
  title: nonempty,
  recognizedItemId: nonempty.optional(),
  startTurn: z.int(),
  endTurn: z.int(),
  summary: nonempty.describe('区分玩家亲自输入或选定的行动与演出中 Yuma 的言行，按本幕实证概括'),
  digest: nonempty.optional().describe('写给下一幕的衔接摘要，用 Yuma、露缇称呼角色，16～24 字内写完一句完整短话'),
  touch: z.array(nonempty).max(2).optional().describe('仅显式高光。已有 /graph/nodes/{活星ID}、/graph/edges/{实线ID}、/graph/satellites/{伴星ID} 或 /items/{在场物品ID}'),
}).strict()
export const sceneProposal = z.strictObject({
  title: nonempty,
  overview: nonempty.optional(),
  focusStar: nonempty.optional(),
  newItem: z.strictObject({
    name:nonempty, kind:z.enum(['touch','light','taste','sound','ether']), room:z.string().optional(),
    sensory:z.string().describe('15～30 字可直接感知的质地'), originLabel:z.string().describe('一句短来历'),
    linkedStar:nonempty.describe('本场实际触及的关联活星 ID 或名称'),
    iconHint:z.unknown().optional().describe('2～4 字的实物原型词，如海螺、纸船、玻璃瓶'),
    evidenceTurn:z.int(),
  }).optional().describe('仅收当面赠予、共同手作留念、特殊契机明确收藏，禁止收录房间原有器材或日常消耗品，不收录仅口头提起或当场婉拒归还的物件。标注对应实演轮次 evidenceTurn（从 1 起算，玩家决定计入下一轮）。'),
  insightCompanions: z.array(concept.extend({ evidenceTurn:z.int().positive() }).strict()).max(2).optional()
    .describe('仅星蕾顿悟或心智果实成熟场次，依据本场真实对白与触感，为新诞生的主星补挂 1～2 颗关联伴星。短词取自该轮原话或实选，玩家决定计入下一轮。'),
  pressureDelta: z.number().optional().describe('整场一次，常规陪伴 −4～−10，刺激 +4～+12；紧绷/过载入场且明显安抚缓和时可达 −12～−18 / −22'),
  hydDelta: z.number().optional().describe('仅限实际补水或失水，±10 以内'),
  knotDecision:z.strictObject({choice:z.enum(['keep','release']),turn:z.number().int().min(2),quote:z.string().min(1)})
    .optional().describe('直面心结时，仅按玩家明确自由输入原句佐证。挽留 keep，释怀 release，含糊时省略。'),
  resolveLoadIds: z.array(nonempty).optional().describe('只填本场确有安抚实证的未消化心事 ID'),
  flagAcuteLoad: z.strictObject({eventId:nonempty, evidenceTurn:z.int().positive(), unsettled:z.literal(true)})
    .optional().describe('仅限获准的突发惊吓仍未安抚，现有卡均未授权，省略'),
  gmNote: nonempty.optional(),
  promises:z.array(z.strictObject({
    id:nonempty.optional(),status:z.enum(['open','echoed','fulfilled','cancelled']),
    turn:z.int().positive(),speaker:z.enum(['player','lutie','yuma']),quote:nonempty.max(300),
    keywords:z.array(nonempty.min(2).max(16)).min(1).max(4),
  })).max(2).optional().describe('仅有后续的明确承诺或心愿。quote 必须完整抄录该轮玩家实选或实演一句，关键词取原句具体对象。玩家决定计入下一轮。更新填原 id，角色心愿获玩家明确承诺可再 open。Yuma 演出台词仅能回响。'),
  episodes: episodeProposal.array().min(1),
})

function fitDigest(text: string, max = 25) {
  const clean = text.replace(/\s+/g, ' ').trim()
  const chars = [...clean]
  if (chars.length <= max) return clean
  for (let i = max - 1; i >= 8; i--) {
    const ch = chars[i]
    if ('。！？!?'.includes(ch)) return chars.slice(0, i + 1).join('')
    if ('，,、；;：:'.includes(ch)) return chars.slice(0, i).join('')
  }
  return chars.slice(0, max - 1).join('').trimEnd() + '…'
}

export function guardSceneDelivery(run: RunV3, raw: unknown) {
  const proposal = sceneProposal.parse(raw)
  const turn = run.turn
  if (!turn?.script || turn.finale) throw Error('缺少本场演出')
  const beats = sceneBeats(turn.script,sceneSelection(turn.script,turn.choice))
  const decisions = turn.decisions ?? []
  const turns = decisions.length+1
  proposal.episodes = partitionEpisodes(proposal.episodes,turns)
  const auditLog: string[] = []
  const context = sceneGuardContext(run,proposal.episodes.length)
  const episodes: SceneEpisode[] = []
  for (const part of proposal.episodes) {
    const {startTurn,endTurn} = part
    const start = startTurn===1 ? 0 : decisions[startTurn-2].afterBeat+1
    const end = endTurn===turns ? beats.length : decisions[endTurn-1].afterBeat+1
    const lines = beats.slice(start,end)
    const original = lines.find(line=>line.text===part.highlight)
    const quote = (original ?? lines.slice().reverse().find(line=>line.speaker==='lutie') ?? lines.at(-1))?.text
    if (!quote) throw Error('分幕缺少对应的对白原句')
    if (part.highlight && !original) auditLog.push(part.id+' · 留影与本幕原句不符，已取本幕原句')
    const {reinforce,satellites,links,newLinks,recognizedItemId} = part
    context.episodeTurns = endTurn - startTurn + 1
    const checked = guardSceneSettlement(run,{reinforce,satellites,links,newLinks,recognizedItemId},context)
    auditLog.push(...checked.auditLog.map(line=>part.id+' · '+line))
    const touch = [...new Set(part.touch)].filter(path=>{
      const {web} = context
      const id = path.split('/').at(-1)!
      if (path==='/graph/nodes/'+id && web.nodes[id]?.alive) return true
      if (path==='/graph/edges/'+id && web.edges[id]?.status==='live') return true
      if (path==='/graph/satellites/'+id && web.satellites[id]?.status==='attached') return true
      if (run.items.some(item=>path==='/items/'+encodeURIComponent(item.id) &&
          (item.id===turn.presentedItemId || item.room===turn.target))) return true
      auditLog.push(part.id+' · 未采纳无效高光路径 '+path)
      return false
    })
    const digest = fitDigest(part.digest ?? part.summary)
    episodes.push({
      ...checked.settlement, sourceEpisodeId:part.id, title:part.title, startTurn, endTurn,
      summary:part.summary, digest, quote, touch,
    })
    if (part.highlight) part.highlight = quote
  }
  // The last receipt shares the scene-wide quota with all accepted episodes.
  const checked = guardSceneSettlement(run,proposal,{...context, episode:false, multiPart:false})
  auditLog.push(...checked.auditLog)
  const accepted: SceneSettlement = {...checked.settlement,episodes}
  return {settlement:accepted,auditLog,recap:recap.parse(proposal)}
}
