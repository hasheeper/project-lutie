import { lockedImpression } from './nursery-memory.ts';
import { NODES } from './catalog.ts';
import { addSatellite, findConcept, validName, liveStar, narrativeLink, validRatio, nodeWord, promoteSatellite, reinforce, starMetrics } from './concept-graph.ts';
import { isFruitName } from './fruits.ts';
import type { Concept, GameV3, GrowthContext, GrowthProposal, Id, LinkProposal, Place, Satellite, SatelliteProposal,
  SceneSettlement, SeasonSettlement, WebV3 } from './core-types.ts';
import { clampPoints, dominantAxis, validPoints, ZERO } from './spectrum.ts';

const catalog = new Map<string, typeof NODES[number]>(NODES.map(entry => [entry.id, entry]));
export const placeOf = (target: string | undefined): Place =>
  target === 'bedroom' || target === 'dining' || target === 'living' || target === 'wetdeck' ? 'living' :
    target === 'office' || target === 'support' || target === 'outing' ? target : 'pool';
export const eventPoints = (web: WebV3, id: Id) => ({ ...ZERO, [dominantAxis(starMetrics(web, id).points)]: 12 });

// Concrete details from scripts.ts and studies.ts. A candidate only counts
// if it occurred on the performed branch, including the player's own choice.
const sceneDetails: Record<string, readonly string[]> = {
  water: ['掌间','桌腿','肩膀','歇着','玻璃水杯','凉意','水光','脚踝','石阶缝','白泡','海盐','涟漪'],
  light: ['床头灯','灯丝','枕边','彩带','纸页边缘','小亮点','细纸条'],
  touch: ['指尖','手背','食指','手腕','温凉的湿巾','发凉','气阀','手温'],
  name: ['小小的声音','应了一声','一个音'],
  glass: ['弧窗','并肩的影子','两只手','白雾','透亮','水汽','银面','空心铜管'],
  pulse: ['敲两下','轻颤','第三下','空拍','滴答','轻响'],
  glint: ['一缕水光','碎开'], float: ['托起','松手'], sway: ['来回摆动','第三道水纹'],
  cold: ['石阶缝','两股水'], foam: ['白泡','小白点'], salt: ['一小撮','化开'],
  waterPressure: ['第三层','更用力'], shell: ['凹面','涟漪','壳纹'],
  reflection: ['小影子','两张脸','浅台下','伸手'],
  window: ['水汽','擦亮'], shadow: ['第二圈伞缘','跟我走'], echo: ['空心铜管','回来得晚'],
  clock: ['滴答','下一拍'], years: ['同一天','温度记录'], door: ['轻响','关门'],
  mirror: ['银面','歪向左边'], wind: ['通风叶片','细纸条'],
  kin: ['培育柱','发蓝光','循环水','轮廓'], mimic: ['两张轮廓','自己的节奏'], breath: ['气阀','一开一合'],
  prism: ['七彩光带','屏住呼吸','两条彩带','彩虹'], book: ['跨页','浪花','纸页边缘','下一页'],
  lamp: ['灯钮','小亮点'], pudding: ['舌尖','化开','餐碟','晃了一下'],
  spoon: ['打滑','缩了缩肩膀','瓷碟','勺柄'], kettle: ['壶嘴','白汽'], sweet: ['糖水','甜甜的'],
  warmth: ['温热的小圆','手温'],
};

export function localGrowth(context: GrowthContext): readonly GrowthProposal[] {
  const choice = context.script.beats.at(-1)?.choices?.[context.branch];
  if (!choice) return [];
  const proposals: GrowthProposal[] = [];
  const focus = context.focus.find(node => node.id === choice.nodeId) ?? context.focus[0];
  if (!focus) return [];
  // Authored seed, light, and catalyst effects are applied separately.
  const authored = choice.effects?.some(effect => effect.kind === 'light' || effect.kind === 'seed' || effect.kind === 'promote');
  if (!authored) {
    proposals.push({ kind: 'reinforce', nodeId: focus.id });
    if (context.cycle >= 2 && context.slice % 3 === 0) {
      const candidates = context.satellites.filter(sat => focus.satelliteIds.includes(sat.id) && !sat.catalyst);
      const preferred = context.slice % 2 ? 'edge' : 'star';
      const sat = candidates.find(entry => entry.attachment.kind === preferred) ?? candidates[0];
      if (sat) proposals.push({ kind: 'promote', satelliteId: sat.id,
        concept: { name: sat.name, points: clampPoints(sat.contribution, 30, 30) } });
    }
  }
  const catalogWords = catalog.get(focus.id)?.ambientPool.map(word => word.zh) ?? [];
  const performed = [...context.script.beats, ...(choice.then ?? []), ...(context.script.close ?? [])]
    .map(beat => beat.text).concat(choice.label);
  const candidates = [...sceneDetails[focus.id] ?? [], ...catalogWords];
  const words = candidates.filter(word => performed.some(line => line.includes(word)));
  const used = new Set(context.satellites.filter(sat => sat.attachment.kind === 'star' && sat.attachment.starId === focus.id)
    .map(sat => sat.name));
  const axis = dominantAxis(focus.spectrum);
  for (const name of words.filter(name => !used.has(name)).slice(0, 2)) {
    proposals.push({ kind: 'add_satellite', nodeId: focus.id, concept: { name, points: { ...ZERO, [axis]: 12 } } });
  }
  return proposals;
}

export function seedCompanion(web: WebV3, hostId: Id, targetId: Id, originSlice?: number): WebV3 {
  const target = catalog.get(targetId);
  const parent = catalog.get(hostId);
  if (!target || !liveStar(web, hostId) || Object.hasOwn(web.nodes, targetId)) return web;
  const definition = parent?.seedDefs.find(seed => seed.targetKnowledgeId === targetId);
  return addSatellite(web, hostId, { name: target.zh, originSlice, points: { p: 0, k: 12, m: 0 } }, 'event', {
    targetId,
    rooms: (definition?.triggerRooms ?? []) as readonly import('./state.ts').RoomId[],
    itemTags: definition?.triggerItems ?? [],
  });
}

export function resolveLive(web: WebV3, value: Id | undefined) {
  if (!validName(value)) return undefined;
  const id = value.trim().replace(/^[（(]|[）)]$/gu,'').trim();
  const node = liveStar(web,id) ?? findConcept(web,id);
  return node?.alive && !node.frozenSlice ? node.id : undefined;
}

export function validSatelliteProposal(value: unknown): value is SatelliteProposal {
  if (!value || typeof value !== 'object' || !('nodeId' in value) || !('concept' in value)) return false;
  const { nodeId, concept } = value as SatelliteProposal;
  return validName(nodeId) && validName(concept?.name) && validPoints(concept.points);
}

export function validLinkProposal(value: unknown): value is LinkProposal {
  if (!value || typeof value !== 'object') return false;
  const { from, to, bridgeZh } = value as LinkProposal;
  return validName(from) && validName(to) && validName(bridgeZh) && ((value as LinkProposal).points === undefined || validRatio((value as LinkProposal).points));
}

export function auditSettlement(field: string, reason: string) {
  console.warn('Lutie settlement', { field, reason });
}

export function settlementGrowth(settlement: SceneSettlement | SeasonSettlement): GrowthProposal[] {
  const { reinforce, satellites, links } = settlement;
  return [
    ...(Array.isArray(reinforce) ? reinforce.map(nodeId => ({ kind: 'reinforce' as const, nodeId })) : []),
    ...(Array.isArray(satellites) ? satellites.map(sat => ({ ...sat, kind: 'add_satellite' as const })) : []),
    ...('satellite' in settlement && settlement.satellite ? [{ ...settlement.satellite, kind: 'add_satellite' as const }] : []),
    ...('growth' in settlement && Array.isArray(settlement.growth) ? settlement.growth : []),
    ...(Array.isArray(links) ? links.map(link => ({ ...link, kind: 'add_link' as const })) : []),
  ];
}

export function applyGrowth(state: Pick<GameV3, 'run'>, web: WebV3, place: Place, proposals: readonly GrowthProposal[],
  quota: { added: number; promoted: boolean }, source: 'local' | 'external' = 'external', audit = auditSettlement): WebV3 {
  for (const proposal of proposals) {
    if (!proposal || typeof proposal !== 'object') {
      if (source === 'external') audit('growth', 'invalid proposal');
      continue;
    }
    let next = web;
    const nodeId = 'nodeId' in proposal ? resolveLive(web, proposal.nodeId) : undefined;
    if (proposal.kind === 'reinforce' && nodeId) {
      next = reinforce(web, nodeId);
    } else if (proposal.kind === 'add_satellite' && nodeId && validSatelliteProposal(proposal)) {
      const label = source === 'external' ? nodeWord(proposal.concept.name) : proposal.concept.name;
      if (!label) { audit('add_satellite','invalid name'); continue; }
      const existing = findConcept(web, label);
      if (source === 'external' && existing?.alive) {
        next = reinforce(web, existing.id);
      } else if (source === 'external' || quota.added < 2) {
        next = addSatellite(web, nodeId, {...proposal.concept,name:label,originSlice:state.run.slice}, 'event');
        if (next !== web) quota.added++;
      }
    } else if (proposal.kind === 'add_link' && validLinkProposal(proposal)) {
      const from = resolveLive(web, proposal.from), to = resolveLive(web, proposal.to);
      if (from && to) {
        next = narrativeLink(web, from, to, proposal.bridgeZh, state.run.slice, proposal.points);
      }
    } else if (proposal.kind === 'promote' && !quota.promoted && proposal.concept) {
      if (state.run.cycle >= 7) {
        audit('promote', 'promotion is closed during waning');
        continue;
      }
      if (lockedImpression(state.run, proposal.satelliteId)) {
        audit('promote', 'satellite not eligible for promotion');
        continue;
      }
      const name = source === 'external' ? nodeWord(proposal.concept.name) : proposal.concept.name;
      if (!name || (isFruitName(name) && !findConcept(web, name))) { audit('promote','invalid or reserved name'); continue; }
      const companions = Array.isArray(proposal.companions) ? proposal.companions.flatMap(child => {
        const label = source === 'external' ? nodeWord(child?.name) : child?.name;
        return label ? [{...child,name:label}] : [];
      }) : undefined;
      next = promoteSatellite(web,proposal.satelliteId,{...proposal.concept,name},place,state.run.slice,state.run.runIndex,
        undefined,source === 'external' ? nodeWord(proposal.bridgeZh) : proposal.bridgeZh,companions);
      if (next.satellites[proposal.satelliteId]?.status === 'promoted' && web.satellites[proposal.satelliteId]?.status === 'attached') quota.promoted = true;
    }
    if (next === web && source === 'external') {
      audit(proposal.kind, proposal.kind === 'promote' && quota.promoted ? 'season promotion already used' : 'invalid target or proposal');
    }
    web = next;
  }
  return web;
}

export function promoteCatalyst(state: GameV3, web: WebV3, targetId: Id, hostId: Id, place: Place): WebV3 {
  const satellite = Object.values(web.satellites).find(sat =>
    sat.status === 'attached' && sat.catalyst?.targetId === targetId && sat.attachment.kind === 'star' &&
      sat.attachment.starId === hostId);
  if (!satellite) return web;
  const concept: Concept = { name: satellite.name, points: targetId === 'pudding' ? { p: 10, k: 20, m: 0 } : { p: 0, k: 30, m: 0 } };
  return promoteSatellite(web, satellite.id, concept, place, state.run.slice, state.run.runIndex, targetId);
}

export const activeCatalysts = (web: WebV3): Satellite[] => Object.values(web.satellites).filter(sat =>
  sat.status === 'attached' && !!sat.catalyst?.targetId && sat.attachment.kind === 'star' && !!liveStar(web, sat.attachment.starId)
);
