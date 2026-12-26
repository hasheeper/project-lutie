import { sampleReserve } from './nursery-memory.ts';
import { lightSeed, liveEdges, liveStars, starMetrics } from './concept-graph.ts';
import type { Attachment, Id, LoadPlan, RunV3, SceneSettlement, SceneTarget, Star, UnresolvedLoad, WebV3 } from './core-types.ts';
import { placeOf } from './growth.ts';
import { readyLoop, scanLoops } from './loops.ts';
import { constitutionFactors, tuningAt, tuningDelta } from './nursery.ts';
import type { Outing } from './outings.ts';
import { pressBand, readStability, readTexture } from './readings.ts';
import { clamp, type RoomId, type Vitals } from './state.ts';

const baseFactor = [0, 1.15, 1.15, 1.05, 1, 1, 1, .45, .28];
const surgeFactor = [0, 1.35, 1.35, 1.1, 1, 1, 1, 1.15, 1];

function weight(star: Star, metrics: ReturnType<typeof starMetrics>) {
  if (star.isInstinctBase) return .5;
  if (metrics.isMind || star.role === 'fruit') return 2.8;
  const texture = readTexture(metrics.spectrum).kind;
  if (texture === 'triple') return 2;
  return texture === 'knowledge' || texture === 'blended' ? 1.5 : 1;
}

function hostWeight(web: WebV3, host: Attachment, weights: Map<Id, number>) {
  if (host.kind === 'star') return weights.get(host.starId) ?? 0;
  const edge = web.edges[host.edgeId];
  if (edge?.status !== 'live' || !edge.ends.every(id=>weights.has(id))) return 0;
  const [a, b] = edge.ends;
  return ((weights.get(a) ?? 0) + (weights.get(b) ?? 0)) / 2;
}

type Structure = Pick<RunV3, 'web' | 'cycle' | 'unresolvedLoads' | 'vitals'> & Partial<Pick<RunV3, 'turn' | 'waningReliefStacks'>>;

const knotRatio = .83;
const reliefRatio = .82;
export const reliefFactor = (run: Structure) => reliefRatio ** (run.waningReliefStacks ?? 0);
const hasKnot = (run: Structure) => run.unresolvedLoads.some(load=>load.source==='waning_knot');

export function basePressure(run: Structure) {
  const { web, cycle, unresolvedLoads, vitals, turn } = run;
  const stable = new Set(scanLoops(web).filter(loop => readyLoop(loop, false)).flatMap(loop => loop.nodeIds));
  const weights = new Map<Id, number>();
  let total = unresolvedLoads.reduce((sum, load) => sum + load.weight, 0);
  for (const star of liveStars(web)) {
    const metrics = starMetrics(web, star.id);
    const compressed = stable.has(star.id) || readStability(metrics.reinforcement).kind === 'rooted';
    const value = weight(star, metrics) * (compressed ? .75 : 1);
    weights.set(star.id, value);
    total += value;
  }
  // A satellite on a line appears in both endpoint metrics, but has exactly one ID.
  for (const sat of Object.values(web.satellites)) {
    if (sat.status === 'attached') total += .25 * hostWeight(web, sat.attachment, weights);
  }
  if (cycle >= 7 && turn?.loadPlan && turn.loadPlan.capacityScale === undefined) {
    return Math.min(Math.round(.72 * vitals.pressCap), Math.round(total * (cycle === 7 ? .75 : .55)));
  }
  const limit = cycle >= 7 ? Math.floor(vitals.pressCap * (cycle === 7 ? .48 : .36)) : Math.round(.72 * vitals.pressCap);
  const ordinary = Math.round(Math.min(limit, Math.round(total * baseFactor[cycle])) * reliefFactor(run));
  return hasKnot(run) ? Math.max(ordinary, Math.ceil(vitals.pressCap*knotRatio)) : ordinary;
}

export const floating = (v: Readonly<Vitals>) => v.knotFloat ?? Math.max(0, v.press - v.basePress);

export function rebase(run: Structure, amount = floating(run.vitals)): Vitals {
  const basePress = basePressure(run);
  const {knotFloat, ...vitals} = run.vitals;
  return { ...vitals, ...(hasKnot(run) && {knotFloat:amount}), basePress, press: clamp(basePress + amount, basePress, run.vitals.pressCap) };
}

// Only pass mutations made by the interaction. Periodic growth and automatic
// rewards run outside this interval. A birth's generated companions are free.
export function interactionSurge(before: WebV3, after: WebV3) {
  if (before === after) return 0;
  const weights = new Map<Id, number>();
  let total = 0;
  for (const star of liveStars(after)) {
    const value = weight(star, starMetrics(after, star.id));
    weights.set(star.id, value);
    if (!before.nodes[star.id]?.alive) total += 3 * value;
  }
  for (const sat of Object.values(after.satellites)) {
    if (sat.status !== 'attached' || before.satellites[sat.id] || sat.source !== 'event') continue;
    total += 1.5 * hostWeight(after, sat.attachment, weights);
  }
  for (const edge of liveEdges(after)) {
    if (before.edges[edge.id]?.status !== 'live') total += 2 * hostWeight(after, {kind:'edge', edgeId:edge.id}, weights);
  }
  return total;
}

export const roomLoad = {
  pool:    { hyd: 100, stimulus: 0, digestion: 1 },
  wetdeck: { hyd:  24, stimulus: 2, digestion: .9 },
  bedroom: { hyd: -16, stimulus: 0, digestion: 1 },
  living:  { hyd: -22, stimulus: 4, digestion: .6 },
  dining:  { hyd: -22, stimulus: 4, digestion: .6 },
  office:  { hyd: -12, stimulus: 6, digestion: .2 },
  support: { hyd: -14, stimulus: 10, digestion: 0 },
} satisfies Record<RoomId, object>;
const climate = {
  still: { multiplier: .6, digestion: .55 },
  mist: { multiplier: 1, digestion: .25 },
  tide: { multiplier: 1.5, digestion: 0 },
};
const keepsakes = new Set(['caramel-cup','lamp-prism','shell-chime','picture-leaf','ocean-shell',
  'music-box','moisture-blanket','sound-box']);
const distance = { street: 24, shoal: 28, institute: 26 };

export function recognizedNowForLoad(before: RunV3, after: RunV3) {
  return after.recognitions?.slice(before.recognitions?.length ?? 0).some(item => keepsakes.has(item.templateId));
}

export function gmReliefLimit(vitals: Readonly<Pick<Vitals, 'press' | 'pressCap'>>): number {
  const band = pressBand(vitals);
  if (band === 'overload') return Math.max(10, Math.round(vitals.pressCap * .22));
  if (band === 'strained') return Math.max(10, Math.round(vitals.pressCap * .18));
  return 10;
}

export function loadPlan(run: RunV3, target: SceneTarget, outing?: Outing): LoadPlan {
  const available = sampleReserve(run);
  const sampleId = run.nurseryTank?.sampleId;
  let sample: LoadPlan['sample'];
  if (available && sampleId === 'bay' && (target === 'pool' || target === 'wetdeck')) {
    sample = { source: 'bay', available };
  }
  if (available && sampleId === 'tide' && (target === 'office' || target === 'support' || outing?.mode === 'solo')) {
    sample = { source: 'tide', available };
  }
  if (target === 'bud_insight' || target === 'core_reunion') target = 'pool';
  const air = climate[run.air];
  const fork = run.air === 'tide' && run.research.claimed.includes('ether_tuning_fork');
  const multiplier = (fork ? 1.2 : air.multiplier) * surgeFactor[run.cycle];
  const recognized = (run.recognitions ?? []).filter(item => keepsakes.has(item.templateId));
  let stimulus = 0;
  let digestion = 0;
  if (outing?.mode === 'solo') {
    const pudding = recognized.some(item => item.templateId === 'caramel-cup');
    stimulus = Math.max(0, (pudding ? 6 : 18) - (new Set(recognized.map(r=>r.templateId)).size - Number(pudding)));
  } else if (outing) {
    stimulus = distance[outing.dest] * (run.research.claimed.includes('soundproof_carrier') ? .72 : 1);
  } else if (target !== 'outing') {
    const room = roomLoad[target];
    const familiar = recognized.some(entry => run.items.some(item => item.id === entry.itemId && item.room === target));
    stimulus = room.stimulus;
    digestion = Math.min(.8, air.digestion * room.digestion + (familiar ? .15 : 0));
    if (run.cycle >= 7 && (target === 'pool' || target === 'wetdeck')) digestion = Math.max(.15, digestion);
  }
  // Scale only the initial stimulus, before choices and interaction costs join it.
  const tuning = run.nurseryTank?.version === 2
    ? { flow: run.nurseryTank.flow, remainder: run.tuningRemainders!.stimulus }
    : undefined;
  if (!tuning) stimulus *= constitutionFactors[run.constitution ?? 'balanced'].stimulus;
  const seasonal = outing?.mode === 'solo' ? 0 : run.seasonBrief.modifiers.pressDelta ?? 0;
  const reliefCap = gmReliefLimit(run.vitals);
  return { floating: floating(run.vitals), digestion, stimulus, multiplier, seasonal,
    ...(tuning && { tuning }), ...(sample && { sample }),
    ...(run.waningReliefStacks && {reliefFactor:reliefFactor(run)}),
    ...(run.cycle >= 7 && { capacityScale: run.vitals.pressCap / 100 }), ...(reliefCap > 10 && { reliefCap }) };
}

export function remainingFloating(plan: LoadPlan, choicePressure = 0, adjustment = 0, interaction = 0) {
  return floatingCost(plan, choicePressure, adjustment, interaction).amount;
}

export function floatingCost(plan: LoadPlan, choicePressure = 0, adjustment = 0, interaction = 0, capacity = Infinity): { amount: number; remainder?: number; used?: number } {
  const maxRelief = plan.reliefCap ?? 10;
  const gm = clamp(adjustment, -maxRelief, 12);
  const old = plan.floating * (1 - plan.digestion);
  // Restored turns without capacityScale keep their original, unscaled entry contract.
  const c = plan.capacityScale ?? 1;
  const cognition = plan.capacityScale === undefined ? interaction : interaction * .30;
  const surge = (plan.stimulus + choicePressure + cognition + Math.max(0, gm)) * plan.multiplier * c;
  const relief = Math.min(0, gm) * Math.max(.4, c);
  const factor = plan.reliefFactor ?? 1;
  const scaled = (value:number) => value > 0 ? value * factor : value;
  const base = Math.round(old + scaled(surge) + scaled(plan.seasonal * c) + relief);
  const raw = scaled(plan.stimulus * plan.multiplier * c);
  const change = plan.tuning && plan.stimulus
    ? tuningDelta(raw, tuningAt(plan.tuning.flow).stimulus, plan.tuning.remainder) : undefined;
  const correction = change?.whole ?? 0;
  const amount = Math.max(0, base + correction);
  const result = { amount, ...(change && { remainder: change.remainder }) };
  if (!plan.sample) return result;
  const source = plan.sample.source === 'bay' ? old : raw + correction;
  const reduction = Math.min(plan.sample.available, Math.max(0, Math.round(source)), amount);
  const reduced = amount - reduction;
  // Above the pressure cap a partially hidden reduction only spends the visible difference.
  const used = Math.min(capacity, amount) - Math.min(capacity, reduced);
  return { ...result, amount: reduced, used };
}

const concerns = {
  first_solo: ['门外的空荡', 'pulse', 16, '说说离开时去了哪里，陪她认一认归来的脚步。'],
  thirst: ['干涸余悸', 'thirst', 10, '陪她回水里，确认湿润的感觉回来了。'],
  overload: ['刺痛余悸', 'sting', 10, '把光和声音放轻，陪她慢慢缓下来。'],
  life_shock: ['说到一半的词', undefined, 8, '停下来等一等，告诉她想不起也可以。'],
} as const;

export function concern(source: keyof typeof concerns, createdSlice: number): UnresolvedLoad {
  const [label, anchorNodeId, weight, reliefHint] = concerns[source];
  return { id: source, source, label, anchorNodeId, weight, reliefHint, createdSlice };
}

// The existing outage and pipe cards both describe benign events. Only a
// reviewed physical shock may supply the label and anchor of a lasting concern.
const reviewedShocks = new Map<Id, Pick<UnresolvedLoad, 'label' | 'anchorNodeId' | 'reliefHint'>>();

export function incidentLoad(run: RunV3, flag: SceneSettlement['flagAcuteLoad']): UnresolvedLoad | undefined {
  if (!flag || flag.eventId !== run.turn?.eventId || flag.unsettled !== true ||
      !Number.isInteger(flag.evidenceTurn) || flag.evidenceTurn < 1 ||
      flag.evidenceTurn > (run.turn?.decisions?.length ?? 0) + 1 ||
      run.unresolvedLoads.some(load => load.source === 'incident')) return;
  const shock = reviewedShocks.get(flag.eventId);
  if (shock) return { ...shock, id: 'incident', source: 'incident', createdSlice: run.slice, weight: 8 };
}

export function afterDepletion(run: RunV3, target: SceneTarget | undefined) {
  const next = run.vitals.zeroHydTriggered ? run : addConcern(run, concern('thirst', run.slice));
  if (run.cycle >= 7) return next;
  const satellites = Object.fromEntries(Object.values(run.web.satellites).map(sat => [sat.id,
    sat.status === 'attached' && sat.attachment.kind === 'star' ? { ...sat, status: 'lost' as const, shield: 0 } : sat]));
  return { ...next, web: lightSeed({ ...run.web, satellites }, 'thirst', run.slice, placeOf(target)) };
}

export function addConcern(run: RunV3, load: UnresolvedLoad): RunV3 {
  if (run.unresolvedLoads.some(entry => entry.id === load.id)) return run;
  return { ...run, unresolvedLoads: [...run.unresolvedLoads, load] };
}
