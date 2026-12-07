import { liveEdges, liveStar, liveStars, starMetrics } from './concept-graph.ts';
import type { EndingBeat, Frozen, GameV3, RunV3, SceneLocation, SceneTurn } from './core-types.ts';
import { activeCatalysts } from './growth.ts';
import { drawOutingItem, instituteYear } from './outings.ts';
import { instituteScene, itemScene, outingScene, reportEcho, withOutingFrame } from './outing-scenes.ts';
import type { Choice, OpeningChoice, SliceContext, AuthoredScript, SliceScript } from './providers.ts';
import { roomScript } from './scripts.ts';
import { ROOMS, type SeedSat } from './state.ts';
import { seasonalStudy } from './studies.ts';
import { latePresentation, waningScript } from './waning-scenes.ts';

export function sceneContext(run: RunV3): SliceContext {
  const turn = run.turn!;
  const target = turn.target === 'bud_insight' || turn.target === 'core_reunion' ? 'pool' : turn.target;
  const live = liveStars(run.web);
  const preferred = target === 'outing' ? turn.outing?.mode === 'solo' ? 'pulse' : 'water' : ROOMS[target].focus;
  const focus = liveStar(run.web, preferred)?.id ?? live[0]?.id ?? '';
  const edges = liveEdges(run.web);
  const nodes = [...new Set([focus, ...edges.filter(edge => edge.ends.includes(focus)).flatMap(edge => edge.ends)])].slice(0, 6);
  const seeds: SeedSat[] = activeCatalysts(run.web).flatMap(sat =>
    sat.attachment.kind === 'star' && sat.catalyst ? [{
      id: sat.id, hostId: sat.attachment.starId, targetKnowledgeId: sat.catalyst.targetId, zh: sat.name,
      triggerRooms: [...sat.catalyst.rooms], triggerItems: [...sat.catalyst.itemTags], promoted: false,
    }] : []);
  const items = run.items.map(item => ({ ...item, at: [...item.at] as [number, number, number], tags: [...item.tags] }));
  const selected = turn.itemId ? items.filter(item => item.id === turn.itemId) : items.filter(item => item.room === target);
  const [catalyst] = selected.flatMap(item => {
    const tags = [item.id, item.kind, ...item.tags];
    const seed = seeds.find(entry => entry.triggerItems?.some(tag => tags.includes(tag)));
    return seed ? [{ item, seed }] : [];
  });
  return {
    slice: run.slice, cycle: run.cycle, actionTarget: target, air: run.air, outing: turn.outing ?? null,
    instituteYear: instituteYear(run, turn.outing), catalyst: target === 'outing' ? null : catalyst ?? null,
    vitals: { ...run.vitals }, caseRecalled: run.caseRecalled,
    activeMinds: live.filter(node => starMetrics(run.web, node.id).isMind).map(node => node.id),
    knownWhitelist: live.map(node => node.id), activeSeeds: seeds.filter(seed => nodes.includes(seed.hostId)), ambientSats: [], singularity: null,
    focus1HopSubgraph: {
      focus, nodes, links: edges.filter(edge => edge.ends.every(id => nodes.includes(id))).map(edge => ({
        from: edge.ends[0], to: edge.ends[1], slice: 0, bridgeZh: edge.bridgeZh, bridgeEn: edge.bridgeEn,
      })),
    },
    extinguishedThisSlice: [...(run.lastDecay?.extinguishedNodeIds ?? [])],
    extinguishedNodes: Object.values(run.web.nodes).filter(node => !node.alive).map(node => node.id),
    heldItems: items, institute: { ...run.institute, reports: { ...run.institute.reports } },
  };
}

export function sceneLocation(turn: SceneTurn): SceneLocation {
  const { script, target, outing } = turn;
  // A report or waning script can take the stage in place of the selected action.
  if (script?.id.startsWith('institute-') || script?.id.startsWith('wane-')) return { kind: 'window' };
  if (target === 'outing') {
    return outing?.mode === 'carry' && script?.id === 'outing-' + outing.dest + '-carry'
      ? { kind: 'outing', dest: outing.dest } : { kind: 'window' };
  }
  if (target === 'pool' || target === 'bud_insight' || target === 'core_reunion') return { kind: 'window' };
  return { kind: 'room', room: target };
}

export function sceneBeats(script: Frozen<SliceScript>, choice?: Frozen<OpeningChoice>): EndingBeat[] {
  const beats = choice ? [...script.beats, ...(choice.then ?? []), ...(script.close ?? [])] : script.beats;
  return beats.map(({ choices: _choices, ...beat }) => beat);
}

function specialScene(state: GameV3): AuthoredScript | null {
  const { run, profile } = state;
  const special = run.turn?.special;
  if (!special) return null;
  const bud = special.kind === 'bud' ? run.web.buds.find(entry => entry.id === special.budId) : undefined;
  const core = special.kind === 'reunion' ? profile.cabinet.find(entry => entry.id === special.coreId) : undefined;
  const name = bud?.concept.name ?? core?.name;
  if (!name) return null;
  const related = bud?.parentIds.find(id => liveStar(run.web, id)) ??
    liveStars(run.web).find(node => core?.parentAnchors.includes(node.semanticKey))?.id ?? 'water';
  const opening = bud?.theme ?? '露缇在池底停住，辨认那一点久违的光。';
  const choices: Choice[] = ['顺着那一点光想下去', '把这个名字轻轻念一遍'].map((label, index) => {
    const quote = index === 0 ? '……' + name + '。原来在这里。' : '……' + name + '。我想记住。';
    return { label, nodeId: related, hint: '留住当下的领悟', snapshotQuote: quote, effects: [],
      then: [{ speaker: 'lutie', text: quote, expression: 'calm' }] };
  });
  return {
    id: bud?.eventId ?? 'reunion-' + core!.id, where: bud ? '顿悟' : '重逢',
    beats: [
      { speaker: 'inner', text: opening, expression: 'calm' },
      { speaker: 'lutie', text: '……我听见了。', expression: 'curious' },
      { speaker: 'inner', text: '我等她自己把那一点感觉辨认出来。', expression: 'calm', choices },
    ],
    close: [{ speaker: 'inner', text: '我用手指托住纸角，把这一刻记了下来。', expression: 'calm' }],
    journal: { entry: opening },
  };
}

export function prepareScene(state: GameV3): AuthoredScript | null {
  const ctx = sceneContext(state.run);
  if (state.run.turn?.special) return specialScene(state);
  const trip = ctx.outing;
  const item = trip ? drawOutingItem(trip.dest, trip.mode, ctx) : null;
  const firstVisit = ctx.actionTarget !== 'outing' && !state.run.history.some(entry => entry.room === ctx.actionTarget);
  let script = ctx.instituteYear ? instituteScene(ctx.instituteYear)
    : ctx.cycle >= 7 ? waningScript(ctx)
    : ctx.catalyst ? itemScene(ctx.catalyst.item, ctx.catalyst.seed)
    : trip && item ? outingScene(trip, item)
    : seasonalStudy(ctx, roomScript(ctx), firstVisit);
  if (trip && item) script = withOutingFrame(script, trip, item);
  script = reportEcho(script, ctx);
  return ctx.cycle >= 7 ? latePresentation(script, ctx) : script;
}
