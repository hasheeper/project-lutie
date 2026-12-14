import { liveStar } from './concept-graph.ts';
import type { EventCue, GameV3, Id, RunV3 } from './core-types.ts';
import { EVENT_CARDS, type EventCard } from './event-catalog.ts';
import { ROOMS, type RoomId } from './state.ts';

export type { EventCard } from './event-catalog.ts';
export { EVENT_CARDS } from './event-catalog.ts';

export const FIXED_EVENT_COOLDOWN = 2;
export const INCIDENT_COOLDOWN = 3;

const cardsById = new Map<string, EventCard>(EVENT_CARDS.map((card) => [card.id, card]));

export function eventById(id: string | undefined): EventCard | undefined {
  return id ? cardsById.get(id) : undefined;
}

function reachableRoom(run: RunV3, room: RoomId): boolean {
  const def = ROOMS[room];
  return !!def && run.vitals.hydCap >= def.need && (!def.shore || run.vitals.hyd > 20);
}

function seedHash(a: number, b: number, c: number, d: number): number {
  let h = ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791) ^ (d * 2654435761)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function matchesEventCard(
  state: GameV3,
  card: EventCard,
  options?: { room?: RoomId; itemTemplateId?: string },
): boolean {
  const { run, profile } = state;
  if (card.kind === 'fixed' && profile.seenEventIds?.includes(card.id)) return false;
  if (card.kind === 'incident' && run.seenIncidentIds?.includes(card.id)) return false;
  if (run.cycle < card.cycleRange[0] || run.cycle > card.cycleRange[1]) return false;
  if (card.air?.length && !card.air.includes(run.air)) return false;
  if (card.requireStars?.length && !card.requireStars.every((id) => !!liveStar(run.web, id))) return false;
  if (card.requireItemTemplate) {
    if (options?.itemTemplateId !== undefined) {
      if (options.itemTemplateId !== card.requireItemTemplate) return false;
    } else if (!run.items.some((item) => item.templateId === card.requireItemTemplate)) {
      return false;
    }
  }
  if (options?.room) return card.rooms.includes(options.room) && reachableRoom(run, options.room);
  return card.rooms.some((room) => reachableRoom(run, room));
}

function pickCardRoom(run: RunV3, card: EventCard, seed: number): RoomId | undefined {
  const open = card.rooms.filter((room) => reachableRoom(run, room));
  if (!open.length) return undefined;
  if (card.requireItemTemplate) {
    const held = run.items.find((item) => item.templateId === card.requireItemTemplate && open.includes(item.room));
    if (held) return held.room;
  }
  return open[seed % open.length];
}

export function rollSliceCue(state: GameV3): EventCue | undefined {
  const { run, profile } = state;
  if ((run.phase !== 'brief' && run.phase !== 'choose') || run.slice >= 42) return undefined;
  const lastFixed = run.lastEventSlice?.fixed;
  const lastIncident = run.lastEventSlice?.incident;
  const lastAny = Math.max(lastFixed ?? -99, lastIncident ?? -99);
  if (run.slice - lastAny <= 1) return undefined;

  const seed = seedHash(run.runIndex, run.slice, profile.seenEventIds?.length ?? 0, run.seenIncidentIds?.length ?? 0);
  const canFixed = lastFixed === undefined || run.slice - lastFixed > FIXED_EVENT_COOLDOWN;
  const canIncident = lastIncident === undefined || run.slice - lastIncident > INCIDENT_COOLDOWN;

  const fixedEligible = canFixed
    ? EVENT_CARDS.filter((card) => card.kind === 'fixed' && matchesEventCard(state, card))
    : [];
  const itemFixed = fixedEligible.filter((card) => !!card.requireItemTemplate);

  let chosen: EventCard | undefined;
  if (itemFixed.length) {
    chosen = itemFixed[seed % itemFixed.length];
  } else if (fixedEligible.length) {
    chosen = fixedEligible[seed % fixedEligible.length];
  } else if (canIncident) {
    const incidents = EVENT_CARDS.filter((card) => card.kind === 'incident' && matchesEventCard(state, card));
    if (incidents.length) chosen = incidents[seed % incidents.length];
  }
  if (!chosen) return undefined;
  const room = pickCardRoom(run, chosen, seed >>> 4);
  return room ? { eventId: chosen.id, room, kind: chosen.kind, teaser: chosen.teaser } : undefined;
}

export function itemEventCue(state: GameV3, templateId: string | undefined, room: RoomId): EventCue | undefined {
  if (!templateId) return undefined;
  const card = EVENT_CARDS.find(
    (entry) => entry.kind === 'fixed' && entry.requireItemTemplate === templateId && matchesEventCard(state, entry, { room, itemTemplateId: templateId }),
  );
  return card ? { eventId: card.id, room, kind: card.kind, teaser: card.teaser } : undefined;
}

export function resolveRoomEvent(state: GameV3, room: RoomId, itemId?: Id): Id | undefined {
  const { run } = state;
  const item = itemId ? run.items.find((entry) => entry.id === itemId) : undefined;
  const templateId = item?.templateId;
  if (templateId) {
    const itemCard = EVENT_CARDS.find(
      (card) => card.kind === 'fixed' && card.requireItemTemplate === templateId && matchesEventCard(state, card, { room, itemTemplateId: templateId }),
    );
    if (itemCard) return itemCard.id;
    // Unrecognized carried items take full stage focus; unrelated cues yield.
    const recognized = run.recognitions?.some((entry) => entry.templateId === templateId);
    if (!recognized) return undefined;
  }
  const cue = run.activeEventCue;
  if (!cue || cue.room !== room) return undefined;
  const card = eventById(cue.eventId);
  return card && matchesEventCard(state, card, { room }) ? card.id : undefined;
}

export function recordConsumedEvent(state: GameV3, eventId: Id | undefined): GameV3 {
  const card = eventById(eventId);
  if (!card) return state;
  const { run, profile } = state;
  const lastEventSlice = { ...run.lastEventSlice, [card.kind]: run.slice };
  if (card.kind === 'fixed') {
    const seenEventIds = profile.seenEventIds?.includes(card.id)
      ? profile.seenEventIds
      : [...(profile.seenEventIds ?? []), card.id];
    return {
      ...state,
      profile: { ...profile, seenEventIds },
      run: { ...run, lastEventSlice, activeEventCue: undefined },
    };
  }
  const seenIncidentIds = run.seenIncidentIds?.includes(card.id)
    ? run.seenIncidentIds
    : [...(run.seenIncidentIds ?? []), card.id];
  return {
    ...state,
    run: { ...run, seenIncidentIds, lastEventSlice, activeEventCue: undefined },
  };
}
