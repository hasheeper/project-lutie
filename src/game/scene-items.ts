import type { RunV3, SceneItem, SceneReplay, WebV3 } from './core-types.ts';
import type { PlacedItem } from './state.ts';
import { isRoom } from './state.ts';
import { itemTemplate, placement, SENSE_GLYPHS } from './outings.ts';
import { currentName, liveStars, semanticKey } from './concept-graph.ts';
import { DEMO_START_SLICE, WANING_START_SLICE } from './season-v3.ts';

const limit = 6;
const interval = 3;
type Performance = Pick<SceneReplay,'beats'|'decisions'>;

export function sceneItemBudget(run: Pick<RunV3,'items'|'slice'|'cycle'>) {
  const kept = run.items.filter(item => item.source === 'scene');
  const next = Math.max(DEMO_START_SLICE, ...kept.map(item => (item.slice ?? 0) + interval));
  const remaining = Math.max(0, limit - kept.length);
  return {
    剩余名额: remaining,
    冷却剩余切面: Math.max(0, next - run.slice),
    可留念: remaining > 0 && run.cycle < 7 && run.slice >= next && run.slice < WANING_START_SLICE,
  };
}

const short = (s: unknown, min: number, max: number): s is string =>
  typeof s === 'string' && !/[<>\r\n]/u.test(s) && [...s.trim()].length >= min && [...s].length <= max;

export function validItemProposal(value: unknown): value is SceneItem {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as SceneItem;
  return short(v.name,2,32) && !!semanticKey(v.name) && typeof v.kind === 'string' && Object.hasOwn(SENSE_GLYPHS,v.kind) &&
    (v.room === undefined || isRoom(v.room)) && short(v.sensory,15,30) && short(v.originLabel,2,22) &&
    short(v.linkedStar,1,128) && Number.isSafeInteger(v.evidenceTurn) && v.evidenceTurn > 0;
}

const disposable = /(?:茶杯|毛巾|温度计|铅笔|观察本|营养冻|滴管|培养柱|培育柱|过滤器|水泵|纸巾|药剂|试剂|注射器|工作台|水杯|烧杯|热茶|茶水|饼干|糖果|面包|布丁|便当|饮料)$/u;

// Return the performed text of the cited 1-based turn (a player's choice starts the following turn).
function turnContent(scene: Performance, turnNumber: number): string | undefined {
  const picks = scene.decisions ?? [];
  if (!Number.isSafeInteger(turnNumber) || turnNumber < 1 || turnNumber > picks.length + 1) return;
  const pick = picks[turnNumber - 2];
  const start = pick ? pick.afterBeat + 1 : 0;
  const end = picks[turnNumber - 1] ? picks[turnNumber - 1].afterBeat + 1 : scene.beats.length;
  const lines = scene.beats.slice(start, end).map(b => b.text).filter(Boolean);
  if (!lines.length) return;
  if (pick?.label) lines.unshift(pick.label);
  return lines.join('\n');
}

function existing(run: RunV3, name: string) {
  const key = semanticKey(name);
  // Strip references to the held object, preserving qualifiers that identify a different one.
  const shortName = key.replace(/^(?:[这那][只枚个把颗件本条块瓶]?|刚?带回来的|原来的|已有的|小)+/u, '');
  return run.items.some(item => {
    if (typeof item.name === 'string' && semanticKey(item.name) === key) return true;
    const template = itemTemplate(item);
    return template && [template.name, ...template.aliases].some(alias => {
      const term = semanticKey(alias);
      return term === key || term === shortName;
    });
  });
}

export function assessSceneItem(run: RunV3, web: WebV3, scene: Performance, value: unknown,
    focus?: string): SceneItem | string {
  const turn = run.turn;
  if (!turn?.script || turn.finale || turn.special || turn.outing || turn.choice === null || !isRoom(turn.target))
    return '仅普通房间场后可留念';
  if (!sceneItemBudget(run).可留念) return '已过成长期、名额用尽或距上件不足三个切面';
  if (!validItemProposal(value)) return '请核对物名、感官、摆放地点、来历与轮次';
  if (existing(run,value.name)) return '已持有同名信物或同一件固定信物';
  const nameKey = semanticKey(value.name);
  const hintKey = typeof value.iconHint === 'string' ? semanticKey(value.iconHint) : '';
  if (disposable.test(nameKey) || (hintKey && disposable.test(hintKey)))
    return '常规器材或日常消耗品不收录为纪念信物';
  const turnText = turnContent(scene, value.evidenceTurn);
  if (!turnText) return '所引轮次超出本场实演范围';
  const ref = value.linkedStar.trim();
  const key = currentName(semanticKey(ref));
  const matches = liveStars(web).filter(node => node.id === ref || currentName(node.semanticKey) === key);
  if (matches.length !== 1) return '关联星未点亮或不唯一';
  const [star] = matches;
  const prior = run.web.nodes[star.id];
  const touched = star.id === focus || !prior?.alive || star.repeatCount > prior.repeatCount || turnText.includes(star.name) ||
    Object.values(web.edges).some(e=>e.status==='live' && e.ends.includes(star.id) && run.web.edges[e.id]?.status!=='live') ||
    Object.values(web.satellites).some(s=>!run.web.satellites[s.id] && s.attachment.kind==='star' && s.attachment.starId===star.id);
  if (!touched) return '关联星未在本场触及';
  const {name,kind,room,sensory,originLabel,iconHint,evidenceTurn} = value;
  return {name:name.trim(),kind,room:room ?? turn.target,sensory:sensory.trim(),originLabel:originLabel.trim(),
    linkedStar:star.id,evidenceTurn,...(short(iconHint,2,4) && /^[\p{Script=Han}]+$/u.test(iconHint) && {iconHint})};
}

export function placeSceneItem(run:RunV3, proposal:SceneItem, memoryId:string): PlacedItem {
  const {linkedStar:linkedNodeId,room='living',...details} = proposal;
  return {...details, id:'scene-'+run.runIndex+'-'+run.slice, source:'scene', memoryId, linkedNodeId,
    slice:run.slice, room, tags:[], at:placement(room,run.items.filter(i=>i.room===room).length)};
}

export function validSceneItems(run:RunV3) {
  const kept=run.items.filter(i=>i.source==='scene');
  if (kept.length>limit) return false;
  let previous = DEMO_START_SLICE - interval;
  for (const item of kept) {
    const {slice,linkedNodeId,memoryId} = item;
    if (slice===undefined || !Number.isInteger(slice) || slice<previous+interval || slice>=WANING_START_SLICE ||
        slice>run.slice || !linkedNodeId || !Object.hasOwn(run.web.nodes,linkedNodeId) ||
        item.id!=='scene-'+run.runIndex+'-'+slice || item.dest || item.templateId || item.mode || item.tags.length) return false;
    const memory = run.snapshots.find(m=>m.id===memoryId && m.slice===slice);
    const proposal = {...item, linkedStar:linkedNodeId};
    if (!memory?.replay || !isRoom(memory.room) || !isRoom(item.room) || memory.outing ||
        !run.history.some(h=>h.id===memoryId && h.room===memory.room && h.slice===slice) ||
        !validItemProposal(proposal) || !turnContent(memory.replay, proposal.evidenceTurn)) return false;
    previous=slice;
  }
  return true;
}
