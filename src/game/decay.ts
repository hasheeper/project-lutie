import { NODES } from './catalog.ts';
import { shieldOf } from './web-engine.ts';
import type { WebState } from './state.ts';

export interface DecayEvent {
  slice: number;
  lostAmbientIds: string[];
  brokenLinks: { from: string; to: string }[];
  revealed: boolean;
}

/** The first cold quarter takes four words, the next three. Over ten quarters, a full web loses 35. */
export function decayWeb(web: WebState, slice: number): WebState {
  if (!Number.isInteger(slice) || slice < 33 || slice > 42 || web.lastDecay?.slice === slice) return web;
  const quota = slice % 2 === 1 ? 4 : 3;
  const neighbors = new Map(web.litNodes.map((id) => [id, 0]));
  for (const link of web.links) {
    if (link.broken) continue;
    neighbors.set(link.from, (neighbors.get(link.from) ?? 0) + 1);
    neighbors.set(link.to, (neighbors.get(link.to) ?? 0) + 1);
  }
  // Her most densely sheltered memories resist longer. At equal shelter, leaf words and recent discoveries go first.
  const exposure = web.litNodes
    .map((id, index) => ({
      id,
      index,
      shield: shieldOf(web, id),
      degree: neighbors.get(id) ?? 0,
      mind: Number(NODES.some((n) => n.id === id && n.tier === 'mind')),
    }))
    .sort((a, b) => a.mind - b.mind || a.shield - b.shield || a.degree - b.degree || b.index - a.index);
  const extinguishedThisSlice = exposure.slice(0, quota).map((n) => n.id);
  const lost = new Set(extinguishedThisSlice);
  // The outer layer of the next few living stars also loosens before the next season.
  const shedding = new Set(exposure.slice(quota, quota + quota).map((n) => n.id));
  const lastDecay: DecayEvent = { slice, lostAmbientIds: [], brokenLinks: [], revealed: false };
  const ambientSats = web.ambientSats.map((sat) => {
    if (sat.lost || (!lost.has(sat.hostId) && !shedding.delete(sat.hostId))) return sat;
    lastDecay.lostAmbientIds.push(sat.id);
    return { ...sat, lost: true };
  });
  const links = web.links.map((edge) => {
    if (edge.broken || (!lost.has(edge.from) && !lost.has(edge.to))) return edge;
    lastDecay.brokenLinks.push({ from: edge.from, to: edge.to });
    return { ...edge, broken: true };
  });
  return {
    ...web,
    ambientSats,
    links,
    extinguishedThisSlice,
    lastDecay,
    litNodes: web.litNodes.filter((id) => !lost.has(id)),
    extinguishedNodes: [...web.extinguishedNodes, ...extinguishedThisSlice],
    pendingReveal: web.pendingReveal.filter((id) => !lost.has(id)),
    seedSats: web.seedSats.filter(
      (s) => s.promoted || (!lost.has(s.hostId) && !lost.has(s.targetKnowledgeId)),
    ),
  };
}
