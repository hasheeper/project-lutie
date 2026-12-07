import { NODES } from './catalog.ts';
import { addSatellite, findConcept, validName, liveStar, promoteSatellite, reinforce, starMetrics } from './concept-graph.ts';
import type { Concept, GameV3, GrowthContext, GrowthProposal, Id, Place, Satellite, WebV3 } from './core-types.ts';
import { clampPoints, dominantAxis, ZERO } from './spectrum.ts';

const catalog = new Map<string, typeof NODES[number]>(NODES.map(entry => [entry.id, entry]));
export const placeOf = (target: string | undefined): Place =>
  target === 'dining' || target === 'living' ? 'living' :
    target === 'office' || target === 'support' || target === 'outing' ? target : 'pool';
export const eventPoints = (web: WebV3, id: Id) => ({ ...ZERO, [dominantAxis(starMetrics(web, id).points)]: 12 });

export function localGrowth(context: GrowthContext): readonly GrowthProposal[] {
  const choice = context.script.beats[2]?.choices?.[context.branch];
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
  const words = [...catalogWords, focus.name + '的回声', focus.name + '的影子', focus.name + '的轮廓'];
  const used = new Set(context.satellites.filter(sat => sat.attachment.kind === 'star' && sat.attachment.starId === focus.id)
    .map(sat => sat.name));
  const axis = dominantAxis(focus.spectrum);
  for (const name of words.filter(name => !used.has(name)).slice(0, 2)) {
    proposals.push({ kind: 'add_satellite', nodeId: focus.id, concept: { name, points: { ...ZERO, [axis]: 12 } } });
  }
  return proposals;
}

export function seedCompanion(web: WebV3, hostId: Id, targetId: Id): WebV3 {
  const target = catalog.get(targetId);
  const parent = catalog.get(hostId);
  if (!target || !liveStar(web, hostId) || Object.hasOwn(web.nodes, targetId)) return web;
  const definition = parent?.seedDefs.find(seed => seed.targetKnowledgeId === targetId);
  return addSatellite(web, hostId, { name: target.zh, points: { p: 0, k: 12, m: 0 } }, 'event', {
    targetId,
    rooms: (definition?.triggerRooms ?? []) as readonly import('./state.ts').RoomId[],
    itemTags: definition?.triggerItems ?? [],
  });
}

export function resolveLive(web: WebV3, value: Id) {
  if (!validName(value)) return undefined;
  const id = value.trim().replace(/^[（(]|[）)]$/gu,'').trim();
  const node = liveStar(web,id) ?? findConcept(web,id);
  return node?.alive ? node.id : undefined;
}

export function applyGrowth(state: GameV3, web: WebV3, place: Place, proposals: readonly GrowthProposal[],
  quota: { added: number; promoted: boolean }): WebV3 {
  for (const proposal of proposals) {
    if (!proposal || typeof proposal !== 'object') continue;
    let next = web;
    const nodeId = 'nodeId' in proposal ? resolveLive(web,proposal.nodeId) : undefined;
    if (state.run.cycle >= 7) {
      if (quota.added < 2 && proposal.kind === 'add_satellite' && proposal.concept && nodeId &&
          state.run.review?.nodeId === nodeId) {
        next = addSatellite(web,nodeId,proposal.concept,'review');
        if (next !== web) quota.added++;
      }
    } else if (proposal.kind === 'reinforce' && nodeId) {
      next = reinforce(web, nodeId);
    } else if (proposal.kind === 'add_satellite' && nodeId && quota.added < 2 && proposal.concept) {
      next = addSatellite(web, nodeId, proposal.concept, 'event');
      if (next !== web) quota.added++;
    } else if (proposal.kind === 'promote' && !quota.promoted && proposal.concept) {
      next = promoteSatellite(web, proposal.satelliteId, proposal.concept, place, state.run.slice, state.run.runIndex, undefined,
        proposal.bridgeZh, Array.isArray(proposal.companions) ? proposal.companions : undefined);
      if (next !== web) quota.promoted = true;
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
