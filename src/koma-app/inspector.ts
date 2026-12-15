import { type PlayerMessage, type TaskEvent } from '@koma/protocol'
import { closeSceneLabel, entrySchema, greetReasonSchema, sceneAction, pickSchema, inputSchema, specialTitles, type WorkState } from './game-actions.ts'
import { LOOKBACK_INTENT, type ProactiveGreetReason } from '../game/engine-v3.ts'
import type { RunV3 } from '../game/core-types.ts'

import { ROOM_NAMES } from '../game/state.ts'

const roomChannel = { id: 'scene', label: '房间对话' }
export function describePlayer({game}: WorkState, {action, payload}: TaskEvent): PlayerMessage | undefined {
  action = sceneAction(action)
  if (action === 'respondScene' || action==='respondSceneLocally') {
    const parsed = pickSchema.safeParse(payload)
    if (!parsed.success) return
    const pick = parsed.data.pick
    if (typeof pick !== 'number' && pick.kind === 'lookback') return {text:LOOKBACK_INTENT,playerOrigin:{method:'action'}}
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
  if (action === 'greetWhisper') {
    const parsed = greetReasonSchema.safeParse(payload)
    if (parsed.success) {
      const labels: Record<ProactiveGreetReason, string> = {
        season: '新季来到观察窗前',
        hover_glass: '隔窗静候对望',
        outing_return: '独行归来，回到观察窗前',
        after_scene: '场后余韵，回到观察窗前',
      }
      return {
        text: labels[parsed.data.reason],
        playerOrigin: { method: 'action', channel: { id: 'whisper', label: '观察窗低语' } },
      }
    }
  }
  if (action === 'reserveEnding') {
    const sealed = payload && typeof payload === 'object' && !Array.isArray(payload) && Array.isArray(payload.nodeIds) && payload.nodeIds.length
    return {text:sealed ? '封存晶核' : '空封此轮',playerOrigin:{method:'action'}}
  }
  if (action === 'enterScene') {
    const parsed = entrySchema.safeParse(payload)
    if (!parsed.success) return
    if (!('room' in parsed.data)) return {text:'前往'+('budId' in parsed.data ? specialTitles.bud : specialTitles.reunion), playerOrigin:{method:'action'}}
    const { room, itemId } = parsed.data
    const item = game.run.items.find(i => i.id === itemId)
    return {text: '前往' + ROOM_NAMES[room] + (item ? ' · 携带' + item.name : ''), playerOrigin: {method:'action'}}
  }
  if (action==='finishSceneSeason') return {text:'完成本季观测',playerOrigin:{method:'action'}}
}
export const inspector = {
  title: '光与水的孩子',
  stream: {
    actions:['reserveEnding','openEnding','enterScene','openScene','respondScene','respondSceneLocally','whisper','greetWhisper','completeOuting','commit_scene_settlement','finishSceneNotesLocally','finishSceneSeason','finishSceneSeasonLocally',
      'enterDining','openDining','respondDining','respondDiningLocally','finishDiningNotesLocally','finishDiningSeason','finishDiningSeasonLocally'],
    settlement:{submit:'commit_scene_settlement', confirm:'completeScene', localSubmit:'finishSceneNotesLocally', legacyQuotePrefix:'留影 · '},
    recapRulesFile:'presentation/scene-recap.json',
  },
  speakers: { inner: '旁白', lutie: '露缇', yuma: 'Yuma', npc: '来客' },
  tools: {
    activate_lore_entry:'点亮世界书词条',
    add_zone_note: '追加本场场记',
    inspect_state: '查阅状态与变更',
    read_episode: '回看分幕',
    read_record: '核对交接原文',
    curate_scene_context: '调整本场记忆',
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
    reserveEnding: { label:'凝晶', featured:true },
    openEnding: { label:'尾声开场' },
    openScene: { label: '进入场景', featured: true, entryAction: 'enterScene' },
    respondScene: { label: '场内回应', reroll:true },
    respondSceneLocally: { label:'本地收尾' },
    completeOuting: { label:'外出归来', summary:true },
    whisper: { label: '观察窗低语', reroll:true },
    greetWhisper: { label: '露缇主动轻语' },
    commit_scene_settlement: { label: '场后复盘', summary: true, recapTool:'commit_scene_settlement' },
    finishSceneSeason: { label: '季末总结', featured: true, summary: true, recapTool:'advance_season' },
    finishSceneSeasonLocally: { label:'季末总结',featured:true,summary:true },
  },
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
