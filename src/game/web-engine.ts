import { NODES, THEMES } from './catalog.ts';
import type { Bridge, Effect } from './providers.ts';
import type { PlacedItem, RoomId, StarBud, WebState } from './state.ts';

export { THEMES } from './catalog.ts';
export function shieldOf(web: WebState, id: string) {
  if (!web.litNodes.includes(id)) return 0;
  const base = NODES.find((n) => n.id === id)?.baseShield ?? 0;
  return base + web.ambientSats.filter((a) => a.hostId === id && !a.lost).length;
}
export function budsAt(web: WebState, id: string) {
  return web.starBuds.filter((b) => !b.hatched && b.loopNodeIds.includes(id));
}
function acquiredMinds(web: WebState) {
  return [...web.litNodes, ...web.extinguishedNodes].filter((id) =>
    NODES.some((n) => n.id === id && n.tier === 'mind'),
  ).length;
}
export function readyBud(web: WebState): StarBud | null {
  if (acquiredMinds(web) >= web.mindLimit) return null;
  return (
    web.starBuds.find(
      (b) => !b.hatched && b.charge >= b.required && b.loopNodeIds.every((id) => web.litNodes.includes(id)),
    ) ?? null
  );
}
/** A room can nurture a waiting seed. A selected item must match its own catalyst tags. */
export function matchingSeeds(web: WebState, scene: { room?: RoomId; item?: PlacedItem }) {
  const { room, item } = scene;
  if (item?.source === 'scene' || (room && item && room !== item.room)) return [];
  const tags = new Set(item ? [item.id, item.kind, ...item.tags] : []);
  return web.seedSats.filter((seed) => {
    if (
      seed.promoted ||
      !web.litNodes.includes(seed.hostId) ||
      web.extinguishedNodes.includes(seed.targetKnowledgeId)
    )
      return false;
    if (item) return seed.triggerItems?.some((tag) => tags.has(tag));
    return room && seed.triggerRooms?.includes(room);
  });
}
function illuminate(web: WebState, id: string, emergence = false): WebState {
  const node = NODES.find((n) => n.id === id);
  if (
    !node ||
    (node.tier === 'mind' && !emergence) ||
    web.litNodes.includes(id) ||
    web.extinguishedNodes.includes(id)
  )
    return web;
  return { ...web, litNodes: [...web.litNodes, id], pendingReveal: [...web.pendingReveal, id] };
}
export function hasLink(web: WebState, from: string, to: string) {
  return web.links.some(
    (e) => !e.broken && ((e.from === from && e.to === to) || (e.from === to && e.to === from)),
  );
}
/** For a three- or four-word theme, every participant must be on one simple cycle. */
export function hasThemeLoop(web: WebState, ids: readonly string[]) {
  if (
    ids.length < 3 ||
    ids.length > 4 ||
    new Set(ids).size !== ids.length ||
    !ids.every((id) => web.litNodes.includes(id))
  )
    return false;
  const [start, ...rest] = ids;
  function path(from: string, remaining: readonly string[]): boolean {
    if (!remaining.length) return hasLink(web, from, start);
    return remaining.some(
      (next) =>
        hasLink(web, from, next) &&
        path(
          next,
          remaining.filter((id) => id !== next),
        ),
    );
  }
  return path(start, rest);
}
export function chargeBuds(web: WebState, accepts: (b: StarBud) => boolean, amount: number): WebState {
  const eligible = (b: StarBud) =>
    !b.hatched &&
    b.charge < b.required &&
    b.loopNodeIds.every((id) => web.litNodes.includes(id)) &&
    accepts(b);
  if (amount <= 0 || !web.starBuds.some(eligible)) return web;
  return {
    ...web,
    starBuds: web.starBuds.map((b) =>
      eligible(b) ? { ...b, charge: Math.min(b.required, b.charge + amount) } : b,
    ),
  };
}
export function shedAmbient(web: WebState, hostId?: string, count = Infinity): WebState {
  let removed = 0;
  const ambientSats = web.ambientSats.map((a) => {
    if (!a.lost && (hostId === undefined || a.hostId === hostId) && removed < count) {
      removed++;
      return { ...a, lost: true };
    }
    return a;
  });
  return removed ? { ...web, ambientSats } : web;
}
function hatch(web: WebState, id: string, slice: number): WebState {
  const bud = readyBud(web);
  if (!bud || bud.id !== id) return web;
  const next = illuminate(web, bud.targetMindId, true);
  if (next === web) return web;
  return {
    ...next,
    starBuds: next.starBuds.map((b) => (b.id === id ? { ...b, hatched: true } : b)),
    links: [
      ...next.links,
      ...bud.loopNodeIds.map((from) => ({
        from,
        to: bud.targetMindId,
        slice,
        bridgeZh: '一同想起',
        bridgeEn: 'came together',
      })),
    ],
  };
}
export function applyWebEffect(web: WebState, e: Effect, slice: number): WebState {
  if (e.kind === 'report' || e.kind === 'lookback') return web;
  if (e.kind === 'light') {
    const seed = web.seedSats.find(
      (s) => !s.promoted && s.targetKnowledgeId === e.nodeId && web.litNodes.includes(s.hostId),
    );
    return seed
      ? applyWebEffect(web, { kind: 'promote', hostId: seed.hostId, nodeId: e.nodeId }, slice)
      : illuminate(web, e.nodeId);
  }
  if (e.kind === 'hatch') return hatch(web, e.budId, slice);
  if (!web.litNodes.includes(e.hostId)) return web;
  if (e.kind === 'ambient') {
    if (web.ambientSats.some((a) => !a.lost && a.hostId === e.hostId && a.zh === e.zh)) return web;
    const id = 'ambient-' + slice + '-' + web.ambientSats.length;
    return {
      ...web,
      ambientSats: [...web.ambientSats, { id, hostId: e.hostId, zh: e.zh, en: e.en, bornSlice: slice }],
    };
  }
  if (e.kind === 'charge') return chargeBuds(web, (b) => b.loopNodeIds.includes(e.hostId), 1);
  const target = NODES.find((n) => n.id === e.nodeId);
  if (
    !target ||
    target.tier !== 'knowledge' ||
    web.litNodes.includes(e.nodeId) ||
    web.extinguishedNodes.includes(e.nodeId)
  )
    return web;
  const seed = web.seedSats.find((s) => s.targetKnowledgeId === e.nodeId && !s.promoted);
  if (e.kind === 'seed') {
    if (seed) return web;
    const def = NODES.find((n) => n.id === e.hostId)?.seedDefs.find((d) => d.targetKnowledgeId === e.nodeId);
    return {
      ...web,
      seedSats: [
        ...web.seedSats,
        {
          id: 'seed-' + e.nodeId,
          hostId: e.hostId,
          targetKnowledgeId: e.nodeId,
          zh: target.zh,
          promoted: false,
          triggerItems: [...(def?.triggerItems ?? [])],
          triggerRooms: [...(def?.triggerRooms ?? [])],
        },
      ],
    };
  }
  if (!seed || !web.litNodes.includes(seed.hostId)) return web;
  const next = illuminate(web, target.id);
  return {
    ...next,
    seedSats: next.seedSats.map((s) => (s === seed ? { ...s, promoted: true } : s)),
    links: [
      ...next.links,
      { from: seed.hostId, to: target.id, slice, bridgeZh: '由感知而来', bridgeEn: 'first noticed here' },
    ],
  };
}
/** Commit one fresh player thread, then evaluate what that particular thread changed. */
export function connectNodes(
  web: WebState,
  from: string,
  to: string,
  slice: number,
  bridge: Partial<Bridge>,
  power: number,
): WebState {
  if (from === to || !web.litNodes.includes(from) || !web.litNodes.includes(to) || hasLink(web, from, to))
    return web;
  let next = chargeBuds(web, (b) => b.loopNodeIds.includes(from) || b.loopNodeIds.includes(to), power);
  const { bridgeZh, bridgeEn } = bridge;
  next = { ...next, links: [...next.links, { from, to, slice, bridgeZh, bridgeEn }] };
  if (bridge.wakeSeedId) {
    const host = [from, to].find((id) =>
      NODES.find((n) => n.id === id)?.seedDefs.some((d) => d.targetKnowledgeId === bridge.wakeSeedId),
    );
    if (host) next = applyWebEffect(next, { kind: 'seed', hostId: host, nodeId: bridge.wakeSeedId }, slice);
  }
  for (const theme of THEMES) {
    const members: readonly string[] = theme.loopNodeIds;
    if (
      !members.includes(from) ||
      !members.includes(to) ||
      hasThemeLoop(web, members) ||
      !hasThemeLoop(next, members)
    )
      continue;
    if (
      next.starBuds.some((b) => b.targetMindId === theme.targetMindId) ||
      [...next.litNodes, ...next.extinguishedNodes].includes(theme.targetMindId)
    )
      continue;
    const reserved = next.starBuds.filter(
      (b) => !b.hatched && b.loopNodeIds.every((id) => next.litNodes.includes(id)),
    ).length;
    if (acquiredMinds(next) + reserved >= next.mindLimit) {
      const links = next.links.map((l) =>
        l.from === from && l.to === to
          ? {
              ...l,
              bridgeZh: '共鸣 · ' + (bridgeZh ?? '同在'),
              bridgeEn: 'resonance · ' + (bridgeEn ?? 'together'),
            }
          : l,
      );
      next = applyWebEffect(
        { ...next, links },
        { kind: 'ambient', hostId: to, zh: '余韵', en: 'resonant' },
        slice,
      );
      continue;
    }
    const { targetMindId, title, singularityEventId, required } = theme;
    const bud: StarBud = {
      id: 'bud-' + targetMindId,
      targetMindId,
      title,
      loopNodeIds: [...members],
      singularityEventId,
      required,
      charge: 0,
      hatched: false,
    };
    next = { ...next, starBuds: [...next.starBuds, bud] };
  }
  return next;
}
