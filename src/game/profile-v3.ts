import { NODES } from './catalog.ts';
import { birthStar, compareId, findConcept, liveEdges, liveStar, reinforce, semanticKey, starMetrics } from './concept-graph.ts';
import type { Core, CradleSlot, Frozen, GameV3, Id, InstrumentId, Place, Profile, ResearchFact, RunV3, WebV3 } from './core-types.ts';
import { instituteYear } from './outings.ts';
import type { OpeningChoice } from './providers.ts';

export const instrumentNames: Record<InstrumentId, string> = {
  soundproof_carrier: '隔音手提罐',
  local_mist_seat: '局部微雾座',
  ether_tuning_fork: '以太稳频音叉',
};

const instrumentsByFact: Record<ResearchFact, InstrumentId> = {
  dried_out: 'local_mist_seat',
  outing_strain: 'soundproof_carrier',
  cycle_7_decay: 'ether_tuning_fork',
};

export const newProfile = (): Profile => ({
  cabinet: [], researchFacts: [], wildArchive: [],
  canonArchive: { STILL_WATER: [], LETTING_GO: [], PRIVATE_GARDEN: [], NORLENS: [], FOG_SEA: [], REVERSAL: [] },
});

export function researchFor(profile: Profile): RunV3['research'] {
  return { eligible: profile.researchFacts.map(fact => instrumentsByFact[fact]), claimed: [] };
}

export function recordResearch(state: GameV3, fact: ResearchFact): GameV3 {
  if (state.profile.researchFacts.includes(fact)) return state;
  return { ...state, profile: { ...state.profile, researchFacts: [...state.profile.researchFacts, fact] } };
}

export function canClaimInstrument(run: RunV3, id: InstrumentId) {
  return (run.phase === 'brief' || run.phase === 'choose') && run.research.eligible.includes(id) &&
    !run.research.claimed.includes(id) &&
    (instituteYear(run) !== null || [3, 5, 7].some(year => year === run.cycle &&
      run.institute.reports[year as 3 | 5 | 7] !== null));
}

export function claimInstrument(state: GameV3, id: InstrumentId): GameV3 {
  const { run } = state;
  if (!canClaimInstrument(run, id)) return state;
  return { ...state, run: { ...run, research: { ...run.research, claimed: [...run.research.claimed, id] } } };
}

const entryFor = (id: Id) => NODES.find(entry => entry.id === id);

export function branchAnchors(run: RunV3, choice: Frozen<OpeningChoice>): ReadonlyMap<string, Id> {
  const ids = [choice.nodeId];
  for (const effect of choice.effects ?? []) {
    if ('hostId' in effect) ids.push(effect.hostId);
    if ('nodeId' in effect) ids.push(effect.nodeId);
  }
  const anchors = new Map<string, Id>();
  for (const id of ids) {
    const node = liveStar(run.web, id);
    const entry = entryFor(id);
    if (node || entry) anchors.set(node?.semanticKey ?? semanticKey(entry!.zh), id);
  }
  return anchors;
}

function findAnchors(run: RunV3, nodeId: Id): string[] {
  const node = run.web.nodes[nodeId];
  const related = liveEdges(run.web).filter(edge => edge.ends.includes(nodeId)).flatMap(edge => edge.ends);
  const keys = new Set<string>();
  for (const id of [...node.parentIds, ...related.sort(compareId)]) {
    const key = run.web.nodes[id]?.semanticKey;
    if (key && key !== node.semanticKey) keys.add(key);
  }
  for (const memory of run.snapshots) {
    if (memory.nodeId !== nodeId) continue;
    for (const key of memory.anchorKeys) if (key !== node.semanticKey) keys.add(key);
  }
  return [...keys].slice(0, 3);
}

export function buildCore(run: RunV3, nodeId: Id, createdAt: number): Core | null {
  const node = liveStar(run.web, nodeId);
  if (!node || node.isInstinctBase) return null;
  const [a, b, c] = findAnchors(run, nodeId);
  if (!a || !b) return null;
  const { isMind, spectrum } = starMetrics(run.web, nodeId);
  const memory = run.snapshots.slice().reverse().find(entry => entry.nodeId === nodeId);
  return {
    id: 'core-' + run.runIndex + '-' + nodeId, runIndex: run.runIndex, name: node.name,
    spectrum, isWild: isMind && node.role === 'dynamic', isMind, soilGene: { ...node.soilGene },
    parentAnchors: c ? [a, b, c] : [a, b],
    snapshot: memory ? { quote: memory.quote, memoryId: memory.id, ...(memory.location && { location: memory.location }) }
      : { quote: entryFor(nodeId)?.note.zh ?? '她在芒光将熄前，轻轻说了「' + node.name + '」。' },
    createdAt,
  };
}

export function prepareResonance(state: GameV3, choice: Frozen<OpeningChoice>) {
  const { run, profile } = state;
  if (run.cycle >= 7 || run.turn?.special) return undefined;
  const anchors = branchAnchors(run, choice);
  for (const slot of run.cradle) {
    if (slot.status === 'awakened') continue;
    const core = profile.cabinet.find(entry => entry.id === slot.coreId);
    const anchor = core?.parentAnchors.find(key => anchors.has(key) && !slot.usedAnchors.includes(key) &&
      liveStar(run.web, anchors.get(key)!));
    if (core && anchor) return { coreId: core.id, anchor, nodeId: anchors.get(anchor)! };
  }
}

function awakenCore(run: RunV3, web: WebV3, core: Core, place: Place): { web: WebV3; nodeId: Id } | null {
  const previous = findConcept(web, core.name);
  if (previous) return previous.alive ? { web: reinforce(web, previous.id), nodeId: previous.id } : null;
  const parents = Object.values(web.nodes).filter(node => node.alive && core.parentAnchors.includes(node.semanticKey)).map(node => node.id);
  const knowledge = parents.filter(id => {
    const { points } = starMetrics(web, id);
    return points.k > points.p;
  }).length;
  const points = core.isMind ? { p: 2, k: 6, m: 30 }
    : knowledge * 2 >= parents.length ? { p: 8, k: 25, m: 0 } : { p: 27, k: 6, m: 0 };
  const next = birthStar(web, { name: core.name, points }, place, parents, run.slice, run.runIndex, { soilGene: core.soilGene });
  const node = findConcept(next, core.name);
  return node ? { web: next, nodeId: node.id } : null;
}

export function settleCradle(state: GameV3, initial: WebV3, choice: Frozen<OpeningChoice>, place: Place) {
  const { run, profile } = state;
  let web = initial;
  if (run.cycle >= 7 || !run.cradle.length) return { web, cradle: run.cradle };
  const anchors = branchAnchors(run, choice);
  const special = run.turn?.special;
  const cradle = run.cradle.map((slot): CradleSlot => {
    if (slot.status === 'awakened') return slot;
    const core = profile.cabinet.find(entry => entry.id === slot.coreId);
    if (!core) return slot;
    const resonance = run.turn?.resonance;
    const contacted = resonance?.coreId === core.id ? { ...slot, usedAnchors: [...slot.usedAnchors, resonance.anchor] } : slot;
    const reunion = special?.kind === 'reunion' && special.coreId === core.id && slot.status === 'ready_to_awaken';
    if (reunion || (!special && !core.isMind && run.cycle >= 2 && core.parentAnchors.some(key => anchors.has(key)))) {
      const awakened = awakenCore(run, web, core, place);
      if (awakened) {
        web = awakened.web;
        return { ...contacted, status: 'awakened', awakenedNodeId: awakened.nodeId };
      }
    }
    if (!special && core.isMind && run.cycle >= 4 && core.parentAnchors.some(key => anchors.has(key))) {
      return { ...contacted, status: 'ready_to_awaken' };
    }
    return contacted;
  });
  return { web, cradle };
}
