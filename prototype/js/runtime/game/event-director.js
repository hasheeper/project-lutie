import { FIRST_MEETING } from "./nursery-memory.js";
import { meetingCue, meetingPremise } from "./nursery-encounter.js";
import { liveStar } from "./concept-graph.js";
import { EVENT_CARDS } from "./event-catalog.js";
import { canCarryItem } from "./outings.js";
import { cycleEndSlice, cycleOfV3, seasonRoll } from "./season-v3.js";
import { ROOMS } from "./state.js";
export { EVENT_CARDS } from "./event-catalog.js";
export const FIXED_EVENT_COOLDOWN = 1;
export const INCIDENT_COOLDOWN = 2;
// The two late table scenes share one draw and one use per run. Only the performed ID is saved.
const shoreCard = 'fixed-shore-too-far';
const creaseCard = 'fixed-paper-crease';
const fixedSlot = (id) => id === creaseCard ? shoreCard : id;
const firstAirCards = {
    mist: 'fixed-mist-window-canvas',
    tide: 'fixed-tide-rogue-glow',
    still: 'fixed-still-water-heartbeat',
};
const cardsById = new Map(EVENT_CARDS.map((card) => [card.id, card]));
export function eventById(id) {
    return id ? cardsById.get(id) : undefined;
}
export function eventBoundItem(run) {
    const card = eventById(run.turn?.eventId);
    if (!card?.requireItemTemplate || !card.rooms.some(room => room === run.turn?.target))
        return;
    return boundInstance(run, card.requireItemTemplate, run.turn.target, run.slice);
}
function boundInstance(run, template, room, slice) {
    const eligible = run.items.filter(item => item.templateId === template && item.slice != null &&
        item.slice <= slice && canCarryItem(item, room));
    return eligible.find(item => item.room === room) ?? eligible[0];
}
export function recognizableSceneItem(run, itemId) {
    if (!itemId || run.cycle >= 7)
        return;
    const item = run.items.find(entry => entry.id === itemId);
    if (!item?.templateId || (item.slice !== undefined && item.slice > run.slice))
        return;
    if (run.turn?.presentedItemId === itemId)
        return item;
    if (run.turn?.rules === 'narrative' && eventBoundItem(run)?.id === itemId)
        return item;
}
const originalItemCards = new Set(['fixed-faye-street-amber', 'fixed-prism-light-play', 'fixed-painter-picture-leaf']);
export const originalCard = (template) => EVENT_CARDS.find(c => originalItemCards.has(c.id) && c.requireItemTemplate === template);
// Evaluate the evidence at the recorded slice. Current cooldowns and room access may have changed.
export function recognitionEvidence({ run, profile }, r) {
    const item = run.items.find(i => i.id === r.itemId);
    const memory = run.snapshots.find(m => m.id === r.memoryId);
    if (!item || item.templateId !== r.templateId || !memory || memory.slice > run.slice ||
        (item.slice !== undefined && item.slice > memory.slice))
        return false;
    const row = run.history.find(h => h.slice === memory.slice && h.room === memory.room);
    if (!row || (row.id !== undefined && row.id !== memory.id) || !canCarryItem(item, row.room))
        return false;
    if (row.presentedItemId === item.id)
        return r.eventId === undefined;
    if (!memory.replay || cycleOfV3(row.slice) >= 7 ||
        boundInstance(run, r.templateId, row.room, row.slice)?.id !== item.id)
        return false;
    if (row.eventId !== undefined || row.focusedItemId !== undefined || r.eventId !== undefined) {
        const card = eventById(row.eventId);
        return !!card && r.eventId === card.id && row.focusedItemId === item.id &&
            card.requireItemTemplate === r.templateId && card.rooms.some(room => room === row.room);
    }
    // Original saves kept the consumed card and the most recent fixed slice, but no instance link.
    const card = originalCard(r.templateId);
    if (!card || !profile.seenEventIds?.includes(card.id) || !card.rooms.some(room => room === row.room))
        return false;
    if (run.turn && run.slice === row.slice && run.turn.eventId !== card.id)
        return false;
    return run.lastEventSlice?.fixed === row.slice || memory.replay.sceneId === card.id;
}
function reachableRoom(run, room) {
    const def = ROOMS[room];
    return !!def && run.vitals.hydCap >= def.need && (!def.shore || run.vitals.hyd > 20);
}
export function matchesEventCard(state, card, options) {
    const { run, profile } = state;
    if (card.trigger === 'first_solo')
        return false;
    if (card.minRunIndex !== undefined && run.runIndex < card.minRunIndex)
        return false;
    if (card.id === firstAirCards[run.air] && !run.airTransitions?.includes(run.air))
        return false;
    if (card.kind === 'fixed') {
        if (card.scope === 'run') {
            const slot = fixedSlot(card.id);
            const matchesSlot = (id) => fixedSlot(id) === slot;
            if (run.seenRunEventIds?.some(matchesSlot))
                return false;
            if (run.history.some(row => fixedSlot(row.eventId) === slot))
                return false;
            // Legacy pre-Batch-6 saves recorded formerly profile-scoped cards only in profile.seenEventIds.
            if (profile.seenEventIds?.some(matchesSlot))
                return false;
        }
        else if (profile.seenEventIds?.includes(card.id)) {
            return false;
        }
    }
    if (card.kind === 'incident' && run.seenIncidentIds?.includes(card.id))
        return false;
    if (run.cycle < card.cycleRange[0] || run.cycle > card.cycleRange[1])
        return false;
    if (card.sliceRange && (run.slice < card.sliceRange[0] || run.slice > card.sliceRange[1]))
        return false;
    if (card.air?.length && !card.air.includes(run.air))
        return false;
    if (card.requireStars?.length && !card.requireStars.every((id) => !!liveStar(run.web, id)))
        return false;
    if (card.requireItemTemplate) {
        if (run.recognitions?.some((entry) => entry.templateId === card.requireItemTemplate))
            return false;
        if (options?.itemTemplateId !== undefined) {
            if (options.itemTemplateId !== card.requireItemTemplate)
                return false;
        }
        else if (!run.items.some((item) => item.templateId === card.requireItemTemplate)) {
            return false;
        }
    }
    if (options?.room)
        return card.rooms.includes(options.room) && reachableRoom(run, options.room);
    return card.rooms.some((room) => reachableRoom(run, room));
}
function pickCardRoom(run, card, seed) {
    const open = card.rooms.filter((room) => reachableRoom(run, room));
    if (!open.length)
        return undefined;
    if (card.requireItemTemplate) {
        const held = run.items.find((item) => item.templateId === card.requireItemTemplate && open.includes(item.room));
        if (held)
            return held.room;
    }
    const lastRoom = run.history.at(-1)?.room;
    const fresh = lastRoom ? open.filter((room) => room !== lastRoom) : open;
    const pool = fresh.length ? fresh : open;
    return pool[seed % pool.length];
}
function preferFreshCards(run, cards) {
    const lastRoom = run.history.at(-1)?.room;
    if (!lastRoom)
        return cards;
    const fresh = cards.filter((card) => card.rooms.some((room) => room !== lastRoom && reachableRoom(run, room)));
    return fresh.length ? fresh : cards;
}
export const RETURN_EVENT = 'fixed-first-solo-return';
export function eventPremise(run) {
    const card = eventById(run.turn?.eventId);
    if (card?.id === FIRST_MEETING && run.nurseryMemory)
        return meetingPremise(run);
    if (card?.trigger !== 'first_solo')
        return card?.writerContext;
    const sameDay = run.items.find(item => item.mode === 'solo')?.slice === run.slice;
    const time = sameDay ? '今天刚回来。' : '这次是听到脚步，想起上回等门的情形。';
    const greet = !sameDay || run.proactiveGreetSlots?.outing ? '' : '先让她轻声迎一下，松口气。';
    return time + greet + card.writerContext;
}
export function airCue(state) {
    const card = eventById(firstAirCards[state.run.air]);
    if (!card || !matchesEventCard(state, card))
        return;
    const room = pickCardRoom(state.run, card, state.run.slice);
    return room ? { eventId: card.id, room, kind: card.kind, teaser: card.teaser } : undefined;
}
function pickLateFixedCard(run, cards, seed) {
    const minNeed = (card) => Math.min(...card.rooms.map((r) => ROOMS[r].need));
    const ranked = [...cards].sort((a, b) => {
        const sliceWindow = Number(Boolean(b.sliceRange)) - Number(Boolean(a.sliceRange));
        if (sliceWindow !== 0)
            return sliceWindow;
        const roomLock = minNeed(b) - minNeed(a);
        if (roomLock !== 0)
            return roomLock;
        const cycleEnd = a.cycleRange[1] - b.cycleRange[1];
        if (cycleEnd !== 0)
            return cycleEnd;
        return a.id.localeCompare(b.id);
    });
    const top = ranked[0];
    const tied = ranked.filter((card) => Boolean(card.sliceRange) === Boolean(top.sliceRange) &&
        minNeed(card) === minNeed(top) &&
        card.cycleRange[1] === top.cycleRange[1]);
    return tied[seed % tied.length];
}
// First-run S5 opening cards: set inside the main pool right after the prologue
// window knock so the first scene immediately establishes Lutie's habitat and biology.
const EARLY_OPENING_IDS = [
    'fixed-hidden-pool-nook',
    'fixed-clear-nutrient-pour',
    'fixed-half-silhouette-in-light',
];
function cardEndSlice(card) {
    return card.sliceRange?.[1] ?? cycleEndSlice(card.cycleRange[1]);
}
function isReincarnationCard(card) {
    return (card.minRunIndex ?? 1) >= 2;
}
// Early-tier fixed cards (C2–C3/C4) focus on first-year habitat acclimation and
// species contrast, separate from broader general daily cards (C2–C5/C6, C3–C6).
function isEarlyFixedCard(card) {
    return !isReincarnationCard(card) && !card.requireItemTemplate && !card.air?.length &&
        card.cycleRange[0] === 2 && card.cycleRange[1] <= 4;
}
function pickEarlyOpeningCard(cards) {
    for (const id of EARLY_OPENING_IDS) {
        const match = cards.find((card) => card.id === id);
        if (match)
            return match;
    }
    return undefined;
}
function pickGrowthFixedCard(run, cards, seed) {
    const ordered = [...cards].sort((a, b) => a.id.localeCompare(b.id));
    const weights = ordered.map((card) => {
        if (isReincarnationCard(card))
            return cardEndSlice(card) - run.slice <= 3 ? 25 : 15;
        if (isEarlyFixedCard(card)) {
            if (cardEndSlice(card) - run.slice <= 3)
                return 22;
            return run.cycle <= 3 ? 18 : 12;
        }
        return 10;
    });
    const total = weights.reduce((sum, w) => sum + w, 0);
    let cursor = seed % total;
    for (let i = 0; i < ordered.length; i++) {
        if (cursor < weights[i])
            return ordered[i];
        cursor -= weights[i];
    }
    return ordered[ordered.length - 1];
}
export function rollSliceCue(state) {
    const { run, profile } = state;
    if (run.phase !== 'brief' && run.phase !== 'choose')
        return undefined;
    if (run.firstSolo === 'pending') {
        const card = eventById(RETURN_EVENT);
        const room = run.items.find(item => item.mode === 'solo')?.room;
        return { eventId: card.id, room: room && reachableRoom(run, room) ? room : 'pool', kind: card.kind, teaser: card.teaser };
    }
    if (run.slice >= 42)
        return undefined;
    const lastFixed = run.lastEventSlice?.fixed;
    const lastIncident = run.lastEventSlice?.incident;
    const lastAny = Math.max(lastFixed ?? -99, lastIncident ?? -99);
    if (run.slice - lastAny <= 1)
        return undefined;
    const seed = seasonRoll(run.runIndex, run.slice, profile.seenEventIds?.length ?? 0, run.seenIncidentIds?.length ?? 0);
    const canFixed = lastFixed === undefined || run.slice - lastFixed > FIXED_EVENT_COOLDOWN;
    const canIncident = lastIncident === undefined || run.slice - lastIncident > INCIDENT_COOLDOWN;
    const rawFixed = canFixed
        ? EVENT_CARDS.filter((card) => card.kind === 'fixed' && card.id !== creaseCard && matchesEventCard(state, card))
        : [];
    if (run.slice === 5 && run.nurseryMemory && rawFixed.some(card => card.id === FIRST_MEETING))
        return meetingCue(run);
    const fixedEligible = preferFreshCards(run, rawFixed);
    const incidentEligible = canIncident
        ? preferFreshCards(run, EVENT_CARDS.filter((card) => card.kind === 'incident' && matchesEventCard(state, card)))
        : [];
    // Urgency protection before room anti-repeat: if a Run-2+ reincarnation card is on
    // its final ordinary event slot (with 1-slice gap, slice >= endSlice - 1), prioritize it.
    const urgentReincarnation = run.cycle < 7
        ? rawFixed
            .filter((card) => isReincarnationCard(card) && cardEndSlice(card) - run.slice <= 1)
            .sort((a, b) => cardEndSlice(a) - cardEndSlice(b) || a.id.localeCompare(b.id))
        : [];
    // Keep fixed/incident events and free daily scenes near a 5:5 cadence:
    // every event is followed by at least one free slice (lastAny <= 1), and
    // fixed cards share the pool fairly (unrecognized item cards no longer starve the rest).
    let chosen;
    if (run.runIndex === 1 && run.slice === 5) {
        chosen = pickEarlyOpeningCard(rawFixed);
    }
    if (!chosen && urgentReincarnation.length) {
        chosen = urgentReincarnation[0];
    }
    else if (!chosen && fixedEligible.length && incidentEligible.length) {
        chosen = seed % 4 === 0
            ? incidentEligible[seed % incidentEligible.length]
            : run.cycle >= 7
                ? pickLateFixedCard(run, fixedEligible, seed)
                : pickGrowthFixedCard(run, fixedEligible, seed);
    }
    else if (!chosen && fixedEligible.length) {
        chosen = run.cycle >= 7
            ? pickLateFixedCard(run, fixedEligible, seed)
            : pickGrowthFixedCard(run, fixedEligible, seed);
    }
    else if (!chosen && incidentEligible.length) {
        chosen = incidentEligible[seed % incidentEligible.length];
    }
    if (!chosen)
        return undefined;
    if (chosen.id === FIRST_MEETING && run.nurseryMemory)
        return meetingCue(run);
    const room = pickCardRoom(run, chosen, seed >>> 4);
    if (!room)
        return;
    // Choose the variant after room selection so the other late cards keep their windows.
    if (chosen.id === shoreCard && room === 'wetdeck' && (seed >>> 8 & 1)) {
        const crease = eventById(creaseCard);
        if (crease && matchesEventCard(state, crease, { room }))
            chosen = crease;
    }
    return { eventId: chosen.id, room, kind: chosen.kind, teaser: chosen.teaser };
}
export function itemEventCue(state, templateId, room) {
    if (!templateId)
        return undefined;
    const card = EVENT_CARDS.find((entry) => entry.kind === 'fixed' && entry.requireItemTemplate === templateId && matchesEventCard(state, entry, { room, itemTemplateId: templateId }));
    return card ? { eventId: card.id, room, kind: card.kind, teaser: card.teaser } : undefined;
}
export function resolveRoomEvent(state, room, itemId) {
    const { run } = state;
    if (run.firstSolo === 'pending' && reachableRoom(run, room))
        return RETURN_EVENT;
    const item = itemId ? run.items.find((entry) => entry.id === itemId) : undefined;
    const templateId = item?.templateId;
    const priority = eventById(run.activeEventCue?.eventId);
    if (priority?.id === firstAirCards[run.air] && run.activeEventCue?.room === room && matchesEventCard(state, priority, { room }))
        return priority.id;
    if (templateId) {
        const itemCard = EVENT_CARDS.find((card) => card.kind === 'fixed' && card.requireItemTemplate === templateId && matchesEventCard(state, card, { room, itemTemplateId: templateId }));
        if (itemCard)
            return itemCard.id;
        // Unrecognized carried items take full stage focus; unrelated cues yield.
        const recognized = run.recognitions?.some((entry) => entry.templateId === templateId);
        if (!recognized)
            return undefined;
    }
    const cue = run.activeEventCue;
    if (!cue || cue.room !== room)
        return undefined;
    const card = eventById(cue.eventId);
    return card && matchesEventCard(state, card, { room }) ? card.id : undefined;
}
export function recordConsumedEvent(state, eventId) {
    const card = eventById(eventId);
    if (!card)
        return state;
    const { run, profile } = state;
    if (card.trigger === 'first_solo') {
        return { ...state, run: { ...run, firstSolo: 'completed', activeEventCue: undefined } };
    }
    const lastEventSlice = { ...run.lastEventSlice, [card.kind]: run.slice };
    if (card.kind === 'fixed') {
        if (card.scope === 'run') {
            const seenRunEventIds = run.seenRunEventIds?.includes(card.id)
                ? run.seenRunEventIds
                : [...(run.seenRunEventIds ?? []), card.id];
            return {
                ...state,
                run: { ...run, seenRunEventIds, lastEventSlice, activeEventCue: undefined },
            };
        }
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
