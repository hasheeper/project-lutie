import { recapEpisode, z, type PlayerMessage, type Recap, type TaskEvent } from '@koma/protocol'
import { closeSceneLabel, entrySchema, sceneAction, pickSchema, inputSchema, type WorkState } from './game-actions.ts'
import type { RunV3 } from '../game/core-types.ts'

import { ROOM_NAMES } from '../game/state.ts'

const roomChannel = { id: 'scene', label: '房间对话' }
export function describePlayer({game}: WorkState, {action, payload}: TaskEvent): PlayerMessage | undefined {
  action = sceneAction(action)
  if (action === 'respondScene' || action==='respondSceneLocally') {
    const parsed = pickSchema.safeParse(payload)
    if (!parsed.success) return
    const pick = parsed.data.pick
    if (typeof pick !== 'number') return pick.kind === 'close'
      ? {text:closeSceneLabel,playerOrigin:{method:'action'}}
      : {text:pick.text,playerOrigin:{method:'free_text',channel:roomChannel}}
    const choice = game.run.turn?.script?.beats.at(-1)?.choices?.[pick]
    if (choice) return {text: choice.label, playerOrigin: {method: 'option', channel: roomChannel}}
  }
  if (action === 'whisper') {
    const parsed = inputSchema.safeParse(payload)
    if (parsed.success) return {text: parsed.data.input, playerOrigin: {method: 'free_text', channel: {id:'whisper', label:'观察窗低语'}}}
  }
  if (action === 'enterScene') {
    const parsed = entrySchema.safeParse(payload)
    if (!parsed.success) return
    const { room, itemId } = parsed.data
    const item = game.run.items.find(i => i.id === itemId)
    return {text: '前往' + ROOM_NAMES[room] + (item ? ' · 携带' + item.name : ''), playerOrigin: {method:'action'}}
  }
  if (action==='finishSceneSeason') return {text:'完成本季观测',playerOrigin:{method:'action'}}
}
export const inspector = {
  title: '光与水的孩子',
  stream: {
    actions:['enterScene','openScene','respondScene','respondSceneLocally','whisper','commit_scene_settlement','finishSceneNotesLocally','finishSceneSeason','finishSceneSeasonLocally',
      'enterDining','openDining','respondDining','respondDiningLocally','finishDiningNotesLocally','finishDiningSeason','finishDiningSeasonLocally'],
    settlement:{submit:'commit_scene_settlement', confirm:'completeScene', localSubmit:'finishSceneNotesLocally', legacyQuotePrefix:'留影 · '},
    recapRulesFile:'presentation/scene-recap.json',
  },
  speakers: { inner: '旁白', lutie: '露缇', yuma: 'Yuma' },
  tools: {
    activate_lore_entry:'点亮世界书词条',
    add_zone_note: '追加本场场记',
    inspect_stars: '查阅星图',
    trace_links: '追溯星线',
    recall_snapshots: '翻阅留影',
    run_writer: '委派演出',
    commit_scene_settlement: '核对本场结算',
    advance_season: '核对季度演化',
    commit_season_evolution: '核对季度演化',
  },
  presets: {
    opening:{label:'场景开场',uiDensity:'stage'}, continue:{label:'场景续演',uiDensity:'stage'},
    close:{label:'场景收尾',uiDensity:'stage'}, whisper:{label:'观察窗低语',uiDensity:'compact'},
  },
  actions: {
    enterDining: { label:'前往餐厨', featured:true },
    openDining: { label:'前往餐厨', featured:true, entryAction:'enterDining' },
    respondDining: { label:'场内回应', reroll:true },
    enterScene: { label: '进入场景', featured: true },
    openScene: { label: '进入场景', featured: true, entryAction: 'enterScene' },
    respondScene: { label: '场内回应', reroll:true },
    respondSceneLocally: { label:'本地收尾' },
    whisper: { label: '观察窗低语', reroll:true },
    commit_scene_settlement: { label: '场后复盘', summary: true, recapTool:'commit_scene_settlement' },
    finishSceneSeason: { label: '季末总结', featured: true, summary: true, recapTool:'advance_season' },
    finishSceneSeasonLocally: { label:'季末总结',featured:true,summary:true },
  },
}
const nonempty = z.string().trim().min(1)
export const sceneRecapProposal = z.object({
  title: nonempty,
  overview: nonempty.optional(),
  episodes: recapEpisode.extend({startTurn:z.int(),endTurn:z.int(),summary:nonempty}).strict().array().min(1),
})

// Only the anchors are repaired. Each episode keeps its own narrative and proposed changes.
export function sceneRecap(prepared:unknown, turns:number): Recap | undefined {
  const parsed = sceneRecapProposal.safeParse(prepared)
  if (!parsed.success) return
  const {episodes, ...heading} = parsed.data
  const ordered = [...episodes].sort((a,b)=>a.startTurn-b.startTurn || a.endTurn-b.endTurn).slice(0,turns)
  let start=1
  return {...heading, episodes:ordered.map((episode,i)=>{
    const end=i===ordered.length-1 ? turns : Math.max(start,Math.min(turns-(ordered.length-i-1),episode.endTurn))
    const range = {...episode, startTurn:start, endTurn:end}
    start=end+1
    return range
  })}
}
export function settlementDeltas(before: RunV3, after: RunV3) {
  const lines: {label:string; value:string}[] = []
  for (const edge of Object.values(after.web.edges)) {
    if (edge.status === 'live' && before.web.edges[edge.id]?.status !== 'live') {
      const ends = edge.ends.map((id) => after.web.nodes[id]?.name ?? id)
      lines.push({label:'点亮星线',value:[ends.join(' — '), edge.bridgeZh].filter(Boolean).join(' · ')})
    }
  }
  for (const sat of Object.values(after.web.satellites))
    if (sat.status==='attached' && !before.web.satellites[sat.id]) lines.push({label:'伴星',value:sat.name})
  for (const r of after.recognitions ?? [])
    if (!before.recognitions?.some((old) => old.templateId === r.templateId))
      lines.push({label:'认识信物',value:after.items.find((i) => i.id === r.itemId)?.name ?? r.templateId})
  for (const star of Object.values(after.web.nodes))
    if (star.alive && !before.web.nodes[star.id]?.alive) lines.push({label:'新星',value:star.name})
  return lines
}
