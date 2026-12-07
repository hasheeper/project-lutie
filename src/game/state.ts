import { NODES, LINKS } from './catalog.ts';
import { decayWeb, type DecayEvent } from './decay.ts';
import type { Bridge, Effect, SliceContext, AuthoredScript as SliceScript } from './providers.ts';
import { applyWebEffect, chargeBuds, connectNodes, readyBud, shedAmbient, THEMES } from './web-engine.ts';

import {
  checkOuting,
  outingCost,
  instituteYear,
  catalystFor,
  itemSeed,
  DISTANT_WORD,
  DESTINATIONS,
} from './outings.ts';
import type { Destination, Outing, OutingMode } from './outings.ts';

export type AirMode = 'still' | 'mist' | 'tide';
export type RoomId = 'pool' | 'office' | 'support' | 'living' | 'dining';
export type ActionTarget = RoomId | 'outing';
export type TurnPhase = 'brief' | 'choose' | 'prelude' | 'theatre' | 'settle' | 'web_step' | 'summary';
export interface Vitals {
  hyd: number;
  hydCap: number;
  press: number;
  pressCap: number;
  basePress: number;
  zeroHydTriggered: boolean;
  overloadTriggered: boolean;
}
export interface SeasonBrief {
  id: string;
  title: string;
  summary: string;
  modifiers: { shoreHydMul?: number; pressDelta?: number; budChargeBonus?: number; poolRefillBonus?: number };
}
export interface WebLink {
  from: string;
  to: string;
  slice: number;
  bridgeZh?: string;
  bridgeEn?: string;
  broken?: boolean;
}
export interface AmbientSat {
  id: string;
  zh: string;
  en: string;
  hostId: string;
  bornSlice: number;
  lost?: boolean;
}
export interface SeedSat {
  id: string;
  targetKnowledgeId: string;
  hostId: string;
  zh: string;
  triggerItems?: string[];
  triggerRooms?: string[];
  promoted: boolean;
}
export interface StarBud {
  id: string;
  targetMindId: string;
  title: string;
  loopNodeIds: string[];
  charge: number;
  required: number;
  singularityEventId: string;
  hatched: boolean;
}
export interface WebState {
  lastDecay?: DecayEvent;
  litNodes: string[];
  extinguishedNodes: string[];
  extinguishedThisSlice: string[];
  pendingReveal: string[];
  links: WebLink[];
  ambientSats: AmbientSat[];
  seedSats: SeedSat[];
  starBuds: StarBud[];
  mindLimit: number;
}
export interface PlacedItem {
  templateId?: string;
  dest?: Destination;
  mode?: OutingMode;
  slice?: number;
  id: string;
  name: string;
  kind: 'touch' | 'light' | 'taste' | 'sound' | 'ether';
  room: RoomId;
  at: [number, number, number];
  tags: string[];
}
export interface Institute {
  reports: Record<3 | 5 | 7, 'hide' | 'report' | null>;
  supportLevel: number;
  scrutiny: number;
}
export interface SnapshotMemory {
  outing?: Outing;
  nodeId: string;
  slice: number;
  room: ActionTarget;
  quote: string;
}
export interface SliceLogEntry {
  outing?: Outing;
  itemId?: string;
  slice: number;
  room: ActionTarget;
  choice: string;
  quote: string;
  gained: string[];
  lost: string[];
  changes: string[];
}
export interface CurrentTurn {
  target: ActionTarget;
  outing?: Outing;
  itemId?: string;
  script: SliceScript | null;
  beat: number;
  choice: number | null;
  before: { hyd: number; press: number };
}
export interface RunState {
  caseRecalled: boolean;
  version: 2;
  slice: number;
  cycle: number;
  phase: TurnPhase;
  vitals: Vitals;
  air: AirMode;
  seasonBrief: SeasonBrief;
  inspiration: number;
  inspirationSpent: number;
  web: WebState;
  items: PlacedItem[];
  snapshots: SnapshotMemory[];
  institute: Institute;
  history: SliceLogEntry[];
  turn: CurrentTurn | null;
  peakNodes: number;
}
export const BRIEFS: SeasonBrief[] = [
  {
    id: 'warm-current',
    title: '暖流经过',
    summary: '南侧浅层水温回升，岸上耗水降低一成。',
    modifiers: { shoreHydMul: 0.9 },
  },
  {
    id: 'cold-front',
    title: '北岸寒潮',
    summary: '冷风越过通风塔，岸上耗水增加三成。',
    modifiers: { shoreHydMul: 1.3 },
  },
  {
    id: 'deep-pressure',
    title: '深水静压',
    summary: '深层水柱上移，本季压力增加 6。',
    modifiers: { pressDelta: 6 },
  },
  {
    id: 'ether-surge',
    title: '以太浪涌',
    summary: '潮头泛起银光，星蕾充能额外增加 1。',
    modifiers: { budChargeBonus: 1 },
  },
  {
    id: 'fog',
    title: '低空雾季',
    summary: '雾水贴上海岸，岸上耗水降低三成。',
    modifiers: { shoreHydMul: 0.7 },
  },
  {
    id: 'supply',
    title: '研究所补给日',
    summary: '新一批凝胶滤芯到港，本季压力降低 5。',
    modifiers: { pressDelta: -5 },
  },
  {
    id: 'rain',
    title: '观测井蓄雨',
    summary: '净水槽灌满，本季回池额外恢复 15 凝润。',
    modifiers: { poolRefillBonus: 15 },
  },
  {
    id: 'calm-sea',
    title: '无风海面',
    summary: '海面长时间平静，本季压力降低 8。',
    modifiers: { pressDelta: -8 },
  },
];
export const ROOMS: Record<
  RoomId,
  { need: number; hyd: number; press: number; shore: boolean; focus: string }
> = {
  pool: { need: 0, hyd: 100, press: -45, shore: false, focus: 'water' },
  office: { need: 55, hyd: -10, press: 8, shore: false, focus: 'glass' },
  support: { need: 70, hyd: -14, press: 22, shore: true, focus: 'kin' },
  living: { need: 85, hyd: -26, press: 10, shore: true, focus: 'light' },
  dining: { need: 85, hyd: -26, press: 10, shore: true, focus: 'pudding' },
};
export const AIR = {
  still: { shore: 1.5, press: -30, pool: 100 },
  mist: { shore: 0.5, press: 10, pool: 90 },
  tide: { shore: 1, press: 25, pool: 75 },
};
export const cycleOf = (n: number) => (n <= 32 ? Math.ceil((n * 6) / 32) : 7 + Math.floor((n - 33) / 5));
export const capOf = (n: number) => Math.max(25, 100 - Math.max(0, n - 32) * 15);
export const briefOf = (n: number) => BRIEFS[(n - 1) % BRIEFS.length];
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
export const basePressure = (nodes: string[], cap: number) => Math.min(cap, nodes.length);
export const nodeName = (id: string) => NODES.find((n) => n.id === id)?.zh ?? id;

export function startNewRun(): RunState {
  const litNodes = ['water', 'light', 'touch', 'pain', 'glass', 'name'];
  const basePress = basePressure(litNodes, 100);
  return {
    version: 2,
    caseRecalled: false,
    slice: 1,
    cycle: 1,
    phase: 'brief',
    air: 'still',
    seasonBrief: briefOf(1),
    inspiration: 2,
    inspirationSpent: 0,
    peakNodes: litNodes.length,
    vitals: {
      hyd: 100,
      hydCap: 100,
      press: basePress,
      pressCap: 100,
      basePress,
      zeroHydTriggered: false,
      overloadTriggered: false,
    },
    web: {
      litNodes,
      extinguishedNodes: [],
      extinguishedThisSlice: [],
      pendingReveal: [],
      links: LINKS.filter(([a, b]) => litNodes.includes(a) && litNodes.includes(b)).map(([from, to]) => ({
        from,
        to,
        slice: 0,
      })),
      ambientSats: [],
      seedSats: [],
      starBuds: [],
      mindLimit: 2,
    },
    items: [],
    snapshots: [],
    history: [],
    turn: null,
    institute: { reports: { 3: null, 5: null, 7: null }, supportLevel: 0, scrutiny: 0 },
  };
}
export function withWeb(s: RunState, web: WebState): RunState {
  if (web === s.web) return s;
  const basePress = basePressure(web.litNodes, s.vitals.pressCap);
  return {
    ...s,
    web,
    peakNodes: Math.max(s.peakNodes, web.litNodes.length),
    vitals: { ...s.vitals, basePress, press: Math.max(basePress, s.vitals.press) },
  };
}
export function lightNode(s: RunState, id: string): RunState {
  return withWeb(s, applyWebEffect(s.web, { kind: 'light', nodeId: id }, s.slice));
}
export function revealWeb(s: RunState): RunState {
  const event = s.web.lastDecay;
  if (!s.web.pendingReveal.length && (!event || event.revealed)) return s;
  return {
    ...s,
    web: { ...s.web, pendingReveal: [], ...(event ? { lastDecay: { ...event, revealed: true } } : {}) },
  };
}
export function recallCase(s: RunState): RunState {
  if (s.slice !== 42 || s.caseRecalled || (s.phase !== 'brief' && s.phase !== 'choose')) return s;
  return { ...s, caseRecalled: true };
}
function chargePower(s: RunState) {
  return (s.air === 'tide' ? 2 : 1) + (s.seasonBrief.modifiers.budChargeBonus ?? 0);
}
export function addLink(s: RunState, from: string, to: string, bridge: Partial<Bridge> = {}): RunState {
  if (s.inspiration <= 0 || s.phase === 'summary') return s;
  const web = connectNodes(s.web, from, to, s.slice, bridge, chargePower(s));
  if (web === s.web) return s;
  return { ...withWeb(s, web), inspiration: s.inspiration - 1, inspirationSpent: s.inspirationSpent + 1 };
}
export function changeVitals(s: RunState, delta: { hyd?: number; press?: number }): RunState {
  if (s.phase === 'summary') return s;
  const v = s.vitals;
  const hyd = clamp(v.hyd + (delta.hyd ?? 0), 0, v.hydCap);
  const press = clamp(v.press + (delta.press ?? 0), v.basePress, v.pressCap);
  if (v.hyd === hyd && v.press === press) return s;
  const dry = hyd === 0 && v.hyd > 0;
  const over = press === v.pressCap && !v.overloadTriggered;
  let next: RunState = {
    ...s,
    vitals: {
      ...v,
      hyd,
      press,
      zeroHydTriggered: v.zeroHydTriggered || dry,
      overloadTriggered: v.overloadTriggered || over,
    },
  };
  if (dry) {
    next = withWeb(next, shedAmbient(next.web));
    if (!v.zeroHydTriggered) next = lightNode(next, 'thirst');
  }
  if (over) next = lightNode(next, 'sting');
  return next;
}
export function selectAir(s: RunState, air: AirMode): RunState {
  if (!(air in AIR) || !['brief', 'choose'].includes(s.phase) || air === s.air) return s;
  const budget = inspirationBudget(air, s.institute);
  return { ...s, air, inspiration: Math.max(0, budget - s.inspirationSpent) };
}
export function chooseAction(s: RunState): RunState {
  return s.phase === 'brief' ? { ...s, phase: 'choose' } : s;
}
export function canVisit(s: RunState, target: RoomId): boolean {
  const room = ROOMS[target];
  return !!room && s.vitals.hydCap >= room.need && (!room.shore || s.vitals.hyd > 20);
}
function roomDelta(s: RunState, target: RoomId) {
  const room = ROOMS[target],
    air = AIR[s.air],
    m = s.seasonBrief.modifiers;
  const hyd =
    target === 'pool'
      ? air.pool + (m.poolRefillBonus ?? 0)
      : Math.round(room.hyd * air.shore * (m.shoreHydMul ?? 1));
  return { hyd, press: room.press };
}
export function inspirationBudget(air: AirMode, institute: Institute) {
  return 2 + Number(air === 'tide') + Math.min(2, institute.supportLevel);
}
export function climatePressure(s: RunState) {
  return AIR[s.air].press + (s.seasonBrief.modifiers.pressDelta ?? 0) + 2 * s.institute.scrutiny;
}
export function forecast(s: RunState, target: RoomId) {
  const entered = changeVitals(s, roomDelta(s, target));
  const { hyd: hydAt, press: pressAt } = changeVitals(entered, { press: climatePressure(s) }).vitals;
  return { hydAt, pressAt, hyd: hydAt - s.vitals.hyd, press: pressAt - s.vitals.press };
}
export function commitAction(s: RunState, target: RoomId, itemId?: string): RunState {
  if (!['brief', 'choose'].includes(s.phase) || !canVisit(s, target)) return s;
  if (itemId && !s.items.some((i) => i.id === itemId && i.room === target)) return s;
  const { hyd, press } = s.vitals;
  return {
    ...changeVitals(s, roomDelta(s, target)),
    phase: 'prelude',
    turn: {
      target,
      ...(itemId ? { itemId } : {}),
      script: null,
      beat: 0,
      choice: null,
      before: { hyd, press },
    },
  };
}
export function commitOuting(s: RunState, dest: Destination, mode: OutingMode): RunState {
  if (!Object.hasOwn(DESTINATIONS, dest) || !checkOuting(s, mode).allowed) return s;
  const { hyd, press } = s.vitals;
  return {
    ...changeVitals(s, outingCost(s, dest, mode)),
    phase: 'prelude',
    turn: {
      target: 'outing',
      outing: { dest, mode },
      script: null,
      beat: 0,
      choice: null,
      before: { hyd, press },
    },
  };
}
export function cacheScript(s: RunState, script: SliceScript): RunState {
  if (s.phase !== 'prelude' || !s.turn || s.turn.script) return s;
  const trip = s.turn.outing,
    item = script.outingItem;
  if (
    trip &&
    (!item ||
      s.items.some((i) => i.id === item.id) ||
      item.slice !== s.slice ||
      item.dest !== trip.dest ||
      item.mode !== trip.mode)
  )
    return s;
  if (!trip && item) return s;
  return { ...s, turn: { ...s.turn, script } };
}
export function attachScript(s: RunState, script: SliceScript): RunState {
  if (s.phase !== 'prelude') return s;
  const prepared = cacheScript(s, script);
  return prepared.turn?.script ? { ...prepared, phase: 'theatre' } : s;
}
export function setBeat(s: RunState, beat: number): RunState {
  const t = s.turn;
  if (s.phase !== 'theatre' || !t?.script || !Number.isInteger(beat) || beat < 0 || beat === t.beat) return s;
  const choice = t.choice === null ? undefined : t.script.beats[2].choices?.[t.choice];
  const count = t.script.beats.length + (choice?.then.length ?? 0) + t.script.close.length;
  if (beat >= count || (!choice && beat > 2)) return s;
  return { ...s, turn: { ...t, beat } };
}
export function applyChoice(s: RunState, index: number): RunState {
  const t = s.turn,
    c = t?.script?.beats[2].choices?.[index];
  if (s.phase !== 'theatre' || !t || !c || t.choice !== null || !Number.isInteger(index)) return s;
  return { ...changeVitals(s, { hyd: c.hyd, press: c.press }), turn: { ...t, choice: index, beat: 3 } };
}
export function settleSlice(s: RunState): RunState {
  const t = s.turn;
  if (s.phase !== 'theatre' || !t?.script || t.choice === null) return s;
  const c = t.script.beats[2].choices?.[t.choice];
  if (!c) return s;
  let next = changeVitals(s, { press: climatePressure(s) });
  const changes: string[] = [];
  const chargeHosts = new Set<string>();
  for (const effect of c.effects) {
    if (effect.kind === 'lookback') {
      if (s.slice === 42 && !next.caseRecalled) {
        next = { ...next, caseRecalled: true };
        changes.push('最后一次提箱 · 轻如一捧水');
      }
      continue;
    }
    if (effect.kind === 'report') {
      const year = instituteYear(next, t.outing);
      const eventId = readyBud(s.web)?.singularityEventId;
      if (year !== effect.year || (t.script.id !== 'institute-' + year && t.script.id !== eventId)) continue;
      const report = effect.decision === 'report';
      next = changeVitals(
        {
          ...next,
          institute: {
            reports: { ...next.institute.reports, [year]: effect.decision },
            scrutiny: next.institute.scrutiny + Number(report),
            supportLevel: next.institute.supportLevel + Number(report),
          },
        },
        { press: report ? 12 : -8 },
      );
      if (!report)
        next = withWeb(
          next,
          applyWebEffect(
            next.web,
            { kind: 'ambient', hostId: 'name', zh: '只告诉你的', en: 'kept between us' },
            s.slice,
          ),
        );
      changes.push(report ? '如实上报 · 研究所支持 +1、关注 +1' : '隐瞒智慧 · 压力减轻');
      continue;
    }
    if (effect.kind === 'charge') {
      chargeHosts.add(effect.hostId);
      continue;
    }
    if (effect.kind === 'hatch') {
      const bud = readyBud(next.web);
      if (!bud || bud.id !== effect.budId || t.script.id !== bud.singularityEventId) continue;
    }
    const previous = next.web;
    next = withWeb(next, applyWebEffect(previous, effect, s.slice));
    if (previous !== next.web) changes.push(effectDescription(effect));
  }
  const charged = chargeBuds(
    next.web,
    (b) => {
      const theme = THEMES.find((th) => th.targetMindId === b.targetMindId);
      const rooms: readonly string[] = theme?.rooms ?? [];
      return s.air === 'tide' || rooms.includes(t.target) || b.loopNodeIds.some((id) => chargeHosts.has(id));
    },
    chargePower(s),
  );
  if (charged !== next.web) {
    for (const b of charged.starBuds) {
      const previous = next.web.starBuds.find((old) => old.id === b.id);
      if (previous && b.charge !== previous.charge)
        changes.push(b.title + '　' + previous.charge + ' → ' + b.charge + ' / ' + b.required);
    }
    next = withWeb(next, charged);
  }
  if (t.outing && t.script.outingItem) {
    const item = t.script.outingItem;
    next = { ...next, items: [...next.items, item] };
    if (t.outing.mode === 'solo') {
      next = lightNode(next, 'pulse');
      next = withWeb(
        next,
        applyWebEffect(
          next.web,
          { kind: 'ambient', hostId: 'pulse', zh: '等门外的脚步', en: 'waiting for footsteps' },
          s.slice,
        ),
      );
      next = withWeb(
        next,
        applyWebEffect(next.web, { kind: 'seed', hostId: 'pulse', nodeId: 'door' }, s.slice),
      );
    } else {
      next = lightNode(next, DISTANT_WORD[t.outing.dest]);
    }
    const seed = itemSeed(item);
    if (seed) {
      const alternate = NODES.find(
        (n) =>
          next.web.litNodes.includes(n.id) && n.seedDefs.some((d) => d.targetKnowledgeId === seed.nodeId),
      );
      const hostId = next.web.litNodes.includes(seed.hostId) ? seed.hostId : alternate?.id;
      if (hostId)
        next = withWeb(
          next,
          applyWebEffect(next.web, { kind: 'seed', hostId, nodeId: seed.nodeId }, s.slice),
        );
    }
    changes.push('带回 · ' + item.name);
  }
  const beforeDecay = next.web;
  const faded = decayWeb(beforeDecay, s.slice);
  const lost = faded !== beforeDecay ? faded.extinguishedThisSlice : [];
  if (faded !== beforeDecay) {
    next = withWeb(next, faded);
    if (faded.lastDecay?.lostAmbientIds.length)
      changes.push('伴星飞散 · ' + faded.lastDecay.lostAmbientIds.length + ' 颗');
    if (lost.length) changes.push('本季熄灭 · ' + lost.map(nodeName).join('、'));
  }
  const gained = next.web.litNodes.filter((id) => !s.web.litNodes.includes(id));
  const snapshot = {
    slice: s.slice,
    room: t.target,
    ...(t.outing ? { outing: t.outing } : {}),
    nodeId: c.nodeId,
    quote: c.snapshotQuote,
  };
  const log = {
    slice: s.slice,
    room: t.target,
    choice: c.label,
    ...(t.outing ? { outing: t.outing, itemId: t.script.outingItem?.id } : {}),
    quote: c.snapshotQuote,
    gained,
    lost,
    changes,
  };
  return { ...next, phase: 'settle', snapshots: [...s.snapshots, snapshot], history: [...s.history, log] };
}
function effectDescription(e: Effect) {
  switch (e.kind) {
    case 'lookback':
      return '最后一次提箱';
    case 'report':
      return '研究所报告';
    case 'hatch':
      return '星蕾破茧 · ' + nodeName(e.budId.replace(/^bud-/, ''));
    case 'light':
      return '点亮 · ' + nodeName(e.nodeId);
    case 'seed':
      return '种子萌芽 · ' + nodeName(e.nodeId);
    case 'promote':
      return '种子升职 · ' + nodeName(e.nodeId);
    case 'ambient':
      return '伴星萌发 · ' + e.zh;
    case 'charge':
      return '星蕾充能 · ' + nodeName(e.hostId);
  }
}
export function enterWebStep(s: RunState): RunState {
  return s.phase === 'settle' ? { ...s, phase: 'web_step' } : s;
}
export function advanceSlice(s: RunState): RunState {
  if (s.phase !== 'web_step') return s;
  if (s.slice === 42) return { ...s, turn: null, phase: 'summary' };
  const next = previewSlice(s, s.slice + 1);
  if (
    !next.vitals.overloadTriggered &&
    next.vitals.pressCap < s.vitals.pressCap &&
    next.vitals.press === next.vitals.pressCap
  ) {
    return lightNode({ ...next, vitals: { ...next.vitals, overloadTriggered: true } }, 'sting');
  }
  return next;
}
export const finishWebStep = advanceSlice;
export function previewSlice(
  s: RunState,
  n: number,
  values: { hyd?: number; press?: number; air?: AirMode } = {},
): RunState {
  if (!Number.isFinite(n)) return s;
  const slice = clamp(n, 1, 42),
    cap = capOf(slice),
    air = values.air && values.air in AIR ? values.air : s.air;
  const basePress = basePressure(s.web.litNodes, cap);
  return {
    ...s,
    slice,
    cycle: cycleOf(slice),
    turn: null,
    phase: 'brief',
    air,
    seasonBrief: briefOf(slice),
    inspiration: inspirationBudget(air, s.institute),
    inspirationSpent: 0,
    vitals: {
      ...s.vitals,
      hyd: clamp(values.hyd ?? s.vitals.hyd, 0, cap),
      press: clamp(values.press ?? s.vitals.press, basePress, cap),
      hydCap: cap,
      pressCap: cap,
      basePress,
    },
  };
}
export function contextFor(s: RunState, focusId?: string): SliceContext {
  const actionTarget = s.turn?.target ?? 'office';
  const knownWhitelist = [...s.web.litNodes];
  const candidate =
    focusId ??
    (actionTarget === 'outing'
      ? s.turn?.outing?.mode === 'solo'
        ? 'pulse'
        : 'water'
      : ROOMS[actionTarget].focus);
  const focus = knownWhitelist.includes(candidate) ? candidate : (knownWhitelist[0] ?? '');
  const near = s.web.links.filter((e) => !e.broken && (e.from === focus || e.to === focus));
  const nodes = [...new Set([focus, ...near.map((e) => (e.from === focus ? e.to : e.from))])]
    .filter(Boolean)
    .slice(0, 6);
  const links = s.web.links.filter((e) => !e.broken && nodes.includes(e.from) && nodes.includes(e.to));
  return {
    actionTarget,
    caseRecalled: s.caseRecalled,
    outing: s.turn?.outing ?? null,
    instituteYear: instituteYear(s, s.turn?.outing),
    catalyst: actionTarget === 'outing' ? null : catalystFor(s, actionTarget, s.turn?.itemId),
    slice: s.slice,
    cycle: s.cycle,
    air: s.air,
    vitals: { ...s.vitals },
    activeMinds: knownWhitelist
      .filter((id) => NODES.some((n) => n.id === id && n.tier === 'mind'))
      .slice(0, 2),
    knownWhitelist,
    activeSeeds: s.web.seedSats.filter((a) => !a.promoted && nodes.includes(a.hostId)),
    ambientSats: s.web.ambientSats.filter((a) => !a.lost && nodes.includes(a.hostId)),
    singularity: readyBud(s.web),
    focus1HopSubgraph: { focus, nodes, links },
    extinguishedThisSlice: [...s.web.extinguishedThisSlice],
    extinguishedNodes: [...s.web.extinguishedNodes],
    heldItems: [...s.items],
    institute: s.institute,
  };
}

/** Read the complete observation log, including minds whose light has since gone out. */
export function observationSummary(s: RunState) {
  const minds = [...new Set([...s.web.litNodes, ...s.web.extinguishedNodes])].filter((id) =>
    NODES.some((n) => n.id === id && n.tier === 'mind'),
  );
  const chosen = new Map<string, SnapshotMemory>();
  const last = s.snapshots.at(-1),
    mind = s.snapshots.find((m) => minds.includes(m.nodeId));
  for (const memory of [s.snapshots[0], mind, last, ...s.snapshots]) {
    if (memory && !chosen.has(memory.quote)) chosen.set(memory.quote, memory);
    if (chosen.size === 3) break;
  }
  return {
    slices: s.history.length,
    peakNodes: s.peakNodes,
    minds,
    snapshots: [...chosen.values()].sort((a, b) => a.slice - b.slice),
    survivors: [...s.web.litNodes],
  };
}
