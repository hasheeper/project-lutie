import { liveStar } from './concept-graph.ts';
import type { EventCue, GameV3, Id, RunV3 } from './core-types.ts';
import { EVENT_CARDS, type EventCard } from './event-catalog.ts';
import { ROOMS, type RoomId } from './state.ts';

export type { EventCard } from './event-catalog.ts';
export { EVENT_CARDS } from './event-catalog.ts';

export const FIXED_EVENT_COOLDOWN = 1;
export const INCIDENT_COOLDOWN = 2;

const firstAirCards = {
  mist: 'fixed-mist-window-canvas',
  tide: 'fixed-tide-rogue-glow',
  still: 'fixed-still-water-heartbeat',
};
const cardsById = new Map<string, EventCard>(EVENT_CARDS.map((card) => [card.id, card]));

export function eventById(id: string | undefined): EventCard | undefined {
  return id ? cardsById.get(id) : undefined;
}

export function eventBoundItem(run: RunV3): RunV3['items'][number] | undefined {
  const card = eventById(run.turn?.eventId);
  if (!card?.requireItemTemplate) return undefined;
  const room = run.turn?.target;
  return run.items.find((item) => item.templateId === card.requireItemTemplate && item.room === room)
    ?? run.items.find((item) => item.templateId === card.requireItemTemplate);
}

export function recognizableSceneItem(run: RunV3, itemId: Id | undefined): RunV3['items'][number] | undefined {
  if (!itemId || run.cycle >= 7) return undefined;
  if (run.turn?.presentedItemId === itemId) return run.items.find((item) => item.id === itemId);
  if (run.turn?.rules !== 'narrative') return undefined;
  const card = eventById(run.turn.eventId);
  if (!card?.requireItemTemplate) return undefined;
  const item = run.items.find((entry) => entry.id === itemId);
  return item?.templateId === card.requireItemTemplate ? item : undefined;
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
  if (card.trigger === 'first_solo') return false;
  if (card.id === firstAirCards[run.air] && !run.airTransitions?.includes(run.air)) return false;
  if (card.kind === 'fixed' && profile.seenEventIds?.includes(card.id)) return false;
  if (card.kind === 'incident' && run.seenIncidentIds?.includes(card.id)) return false;
  if (run.cycle < card.cycleRange[0] || run.cycle > card.cycleRange[1]) return false;
  if (card.air?.length && !card.air.includes(run.air)) return false;
  if (card.requireStars?.length && !card.requireStars.every((id) => !!liveStar(run.web, id))) return false;
  if (card.requireItemTemplate) {
    if (run.recognitions?.some((entry) => entry.templateId === card.requireItemTemplate)) return false;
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
  const lastRoom = run.history.at(-1)?.room;
  const fresh = lastRoom ? open.filter((room) => room !== lastRoom) : open;
  const pool = fresh.length ? fresh : open;
  return pool[seed % pool.length];
}

function preferFreshCards(run: RunV3, cards: readonly EventCard[]): readonly EventCard[] {
  const lastRoom = run.history.at(-1)?.room;
  if (!lastRoom) return cards;
  const fresh = cards.filter((card) => card.rooms.some((room) => room !== lastRoom && reachableRoom(run, room)));
  return fresh.length ? fresh : cards;
}

export const RETURN_EVENT = 'fixed-first-solo-return';

export function eventPremise(run: RunV3) {
  const card = eventById(run.turn?.eventId);
  if (card?.trigger !== 'first_solo') return card?.writerContext;
  const sameDay = run.items.find(item => item.mode === 'solo')?.slice === run.slice;
  const time = sameDay ? '今天刚回来。' : '这次是听到脚步，想起上回等门的情形。';
  const greet = !sameDay || run.proactiveGreetSlots?.outing ? '' : '先让她轻声迎一下，松口气。';
  return time + greet + card.writerContext;
}

export function airCue(state: GameV3): EventCue | undefined {
  const card = eventById(firstAirCards[state.run.air]);
  if (!card || !matchesEventCard(state, card)) return;
  const room = pickCardRoom(state.run, card, state.run.slice);
  return room ? { eventId: card.id, room, kind: card.kind, teaser: card.teaser } : undefined;
}

export function rollSliceCue(state: GameV3): EventCue | undefined {
  const { run, profile } = state;
  if (run.phase !== 'brief' && run.phase !== 'choose') return undefined;
  if (run.firstSolo === 'pending') {
    const card = eventById(RETURN_EVENT)!;
    const room = run.items.find(item => item.mode === 'solo')?.room;
    return { eventId: card.id, room: room && reachableRoom(run, room) ? room : 'pool', kind: card.kind, teaser: card.teaser };
  }
  if (run.slice >= 42) return undefined;
  const lastFixed = run.lastEventSlice?.fixed;
  const lastIncident = run.lastEventSlice?.incident;
  const lastAny = Math.max(lastFixed ?? -99, lastIncident ?? -99);
  if (run.slice - lastAny <= 1) return undefined;

  const seed = seedHash(run.runIndex, run.slice, profile.seenEventIds?.length ?? 0, run.seenIncidentIds?.length ?? 0);
  const canFixed = lastFixed === undefined || run.slice - lastFixed > FIXED_EVENT_COOLDOWN;
  const canIncident = lastIncident === undefined || run.slice - lastIncident > INCIDENT_COOLDOWN;

  const fixedEligible = canFixed
    ? preferFreshCards(run, EVENT_CARDS.filter((card) => card.kind === 'fixed' && matchesEventCard(state, card)))
    : [];
  const incidentEligible = canIncident
    ? preferFreshCards(run, EVENT_CARDS.filter((card) => card.kind === 'incident' && matchesEventCard(state, card)))
    : [];

  // Keep fixed/incident events and free daily scenes near a 5:5 cadence:
  // every event is followed by at least one free slice (lastAny <= 1), and
  // fixed cards share the pool fairly (unrecognized item cards no longer starve the rest).
  let chosen: EventCard | undefined;
  if (fixedEligible.length && incidentEligible.length) {
    chosen = seed % 4 === 0
      ? incidentEligible[seed % incidentEligible.length]
      : fixedEligible[seed % fixedEligible.length];
  } else if (fixedEligible.length) {
    chosen = fixedEligible[seed % fixedEligible.length];
  } else if (incidentEligible.length) {
    chosen = incidentEligible[seed % incidentEligible.length];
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
  if (run.firstSolo === 'pending' && reachableRoom(run, room)) return RETURN_EVENT;
  const item = itemId ? run.items.find((entry) => entry.id === itemId) : undefined;
  const templateId = item?.templateId;
  const priority = eventById(run.activeEventCue?.eventId);
  if (priority?.id === firstAirCards[run.air] && run.activeEventCue?.room === room && matchesEventCard(state, priority, { room })) return priority.id;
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
  if (card.trigger === 'first_solo') {
    return { ...state, run: { ...run, firstSolo: 'completed', activeEventCue: undefined } };
  }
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
