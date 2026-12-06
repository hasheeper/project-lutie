import { NODES, type TIERS } from './catalog.ts';
import { INSTITUTE_YEARS, type InstituteYear } from './outings.ts';
import { canVisit, ROOMS, type AirMode, type PlacedItem, type RoomId, type RunState } from './state.ts';

export type FeedbackEvent =
  | { type: 'vitals'; hyd: number; press: number }
  | { type: 'capShrink'; hyd: [number, number]; press: [number, number] }
  | { type: 'sliceAdvanced' | 'cycleAdvanced' | 'inspiration'; from: number; to: number }
  | { type: 'briefChanged'; id: string }
  | { type: 'air'; from: AirMode; to: AirMode }
  | { type: 'danger'; kind: 'dry' | 'overload' }
  | { type: 'roomLocked' | 'roomOpened'; room: RoomId }
  | { type: 'nodeLit'; id: string; tier: keyof typeof TIERS }
  | { type: 'nodeLost' | 'seed' | 'promote' | 'hatch'; id: string }
  | { type: 'ambient' | 'ambientLost'; ids: string[] }
  | { type: 'budCharge'; id: string; from: number; to: number; required: number }
  | { type: 'item'; id: string; kind: PlacedItem['kind'] }
  | { type: 'link'; from: string; to: string }
  | { type: 'institute'; year: InstituteYear; decision: 'hide' | 'report' };

const tiers = new Map(NODES.map(n => [n.id, n.tier]));
const rooms = Object.keys(ROOMS) as RoomId[];
const edgeKey = (a: string, b: string) => [a, b].sort().join('/');

/** Compare committed snapshots. Loading, restarting and jumping to a preview do not advance a season. */
export function diffRun(prev: RunState, next: RunState): FeedbackEvent[] {
  if (prev === next || next.slice < prev.slice || next.history.length < prev.history.length) return [];
  if (next.slice === prev.slice && next.phase === 'brief' && prev.phase !== 'brief') return [];
  const events: FeedbackEvent[] = [];
  if (prev.slice !== next.slice) {
    if (prev.phase !== 'web_step' || next.phase !== 'brief' || next.slice !== prev.slice + 1) return [];
    events.push({ type: 'sliceAdvanced', from: prev.slice, to: next.slice });
    if (next.cycle !== prev.cycle) events.push({ type: 'cycleAdvanced', from: prev.cycle, to: next.cycle });
    if (next.seasonBrief.id !== prev.seasonBrief.id) events.push({ type: 'briefChanged', id: next.seasonBrief.id });
  }

  const a = prev.vitals, b = next.vitals;
  if (a !== b) {
    if (a.hyd !== b.hyd || a.press !== b.press) events.push({ type: 'vitals', hyd: b.hyd - a.hyd, press: b.press - a.press });
    if (b.hydCap < a.hydCap || b.pressCap < a.pressCap) {
      events.push({ type: 'capShrink', hyd: [a.hydCap, b.hydCap], press: [a.pressCap, b.pressCap] });
    }
    if (a.hyd > 0 && b.hyd === 0) events.push({ type: 'danger', kind: 'dry' });
    if (b.press >= b.pressCap && a.press < a.pressCap) events.push({ type: 'danger', kind: 'overload' });
    for (const room of rooms) {
      const open = canVisit(next, room);
      if (open !== canVisit(prev, room)) events.push({ type: open ? 'roomOpened' : 'roomLocked', room });
    }
  }
  if (prev.air !== next.air) events.push({ type: 'air', from: prev.air, to: next.air });
  if (prev.inspiration !== next.inspiration) events.push({ type: 'inspiration', from: prev.inspiration, to: next.inspiration });
  if (prev.items !== next.items) {
    const known = new Set(prev.items.map(i => i.id));
    for (const item of next.items) if (!known.has(item.id)) events.push({ type: 'item', id: item.id, kind: item.kind });
  }
  if (prev.institute !== next.institute) {
    for (const year of INSTITUTE_YEARS) {
      const decision = next.institute.reports[year];
      if (decision && decision !== prev.institute.reports[year]) events.push({ type: 'institute', year, decision });
    }
  }

  const before = prev.web, after = next.web;
  if (before === after) return events;
  for (const id of after.litNodes) {
    const tier = tiers.get(id);
    if (tier && !before.litNodes.includes(id)) events.push({ type: 'nodeLit', id, tier });
  }
  for (const id of after.extinguishedNodes) {
    if (!before.extinguishedNodes.includes(id)) events.push({ type: 'nodeLost', id });
  }
  const oldSats = new Map(before.ambientSats.map(s => [s.id, s]));
  const born = after.ambientSats.filter(s => !s.lost && !oldSats.has(s.id)).map(s => s.id);
  const lost = after.ambientSats.filter(s => s.lost && !oldSats.get(s.id)?.lost).map(s => s.id);
  if (born.length) events.push({ type: 'ambient', ids: born });
  if (lost.length) events.push({ type: 'ambientLost', ids: lost });

  const seeds = new Map(before.seedSats.map(s => [s.id, s]));
  for (const seed of after.seedSats) {
    const old = seeds.get(seed.id);
    if (!old) events.push({ type: 'seed', id: seed.id });
    if (seed.promoted && !old?.promoted) events.push({ type: 'promote', id: seed.targetKnowledgeId });
  }
  const buds = new Map(before.starBuds.map(s => [s.id, s]));
  for (const bud of after.starBuds) {
    const old = buds.get(bud.id);
    const from = old?.charge ?? 0;
    if (bud.charge !== from) events.push({ type: 'budCharge', id: bud.id, from, to: bud.charge, required: bud.required });
    if (bud.hatched && !old?.hatched) events.push({ type: 'hatch', id: bud.targetMindId });
  }
  const links = new Set(before.links.map(l => edgeKey(l.from, l.to)));
  for (const l of after.links) {
    if (!l.broken && !links.has(edgeKey(l.from, l.to))) events.push({ type: 'link', from: l.from, to: l.to });
  }
  return events;
}
