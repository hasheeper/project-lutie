import { addSatellite, lightSeed } from './concept-graph.ts';
import { addConcern, basePressure, concern } from './cognitive-load.ts';
import type { RunV3 } from './core-types.ts';
import { eventPoints, seedCompanion } from './growth.ts';
import { DESTINATIONS, DISTANT_WORD, drawOutingItem, itemSeed, type Outing } from './outings.ts';
import type { PlacedItem } from './state.ts';

// The map and the actual return use the same guaranteed changes. None of
// these automatic unlocks belongs to the room's interaction surge.
export function outingArrival(run: RunV3, trip: Outing, item: PlacedItem, narrative: boolean): RunV3 {
  const { dest, mode } = trip;
  let next = run;
  let web = run.web;
  if (mode === 'solo') {
    if (run.firstSolo === 'unseen') {
      next = addConcern({ ...run, firstSolo: 'pending' }, concern('first_solo', run.slice));
    }
    if (run.cycle < 7) {
      const lit = lightSeed(web, 'pulse', run.slice, 'pool');
      if (lit !== web) web = addSatellite(lit, 'pulse', { name: '等门外的脚步', points: eventPoints(lit, 'pulse') }, 'event');
    }
  } else {
    const anchorNodeId = DISTANT_WORD[dest];
    web = lightSeed(web, anchorNodeId, run.slice, 'outing');
    if (!run.history.some(entry => entry.outing?.mode === 'carry' && entry.outing.dest === dest)) {
      next = addConcern(run, {
        id: 'first_carry-' + dest, source: 'first_carry', anchorNodeId, createdSlice: run.slice, weight: 10,
        label: DESTINATIONS[dest] + '的余响', reliefHint: '回到熟悉的房间，陪她分辨沿途的声响和光。',
      });
    }
  }
  const catalyst = !narrative && run.cycle < 7 && itemSeed(item);
  if (catalyst) web = seedCompanion(web, catalyst.hostId, catalyst.nodeId, run.slice);
  return { ...next, web, items: [...run.items, item] };
}

export function outingBase(run: RunV3, trip: Outing, narrative: boolean) {
  const item = drawOutingItem(trip.dest, trip.mode, { runIndex: run.runIndex, slice: run.slice, heldItems: run.items });
  return basePressure(outingArrival(run, trip, item, narrative));
}
