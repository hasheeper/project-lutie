import { NODES, LINKS, RECIPES, THEMES } from './catalog.ts';
import { DESTINATIONS, OUTING_MODES, INSTITUTE_YEARS } from './outings.ts';
import { readProgress } from './progress.ts';
import { BODY_CUES, EXPRESSIONS } from './providers.ts';
import { AIR, ROOMS, basePressure, briefOf, capOf, cycleOf, startNewRun, withWeb } from './state.ts';
import type { RunState } from './state.ts';

type O = Record<string, unknown>;
function record(x: unknown): x is O {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}
const str = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const integer = (x: unknown, lo: number, hi: number): x is number =>
  finite(x) && Number.isInteger(x) && x >= lo && x <= hi;
const list = (x: unknown, accept: (v: unknown) => boolean): x is unknown[] =>
  Array.isArray(x) && x.every(accept);
const strings = (x: unknown): x is string[] => list(x, str);
const unique = (xs: unknown[]) => new Set(xs).size === xs.length;
const allIds = new Set<string>(NODES.map((n) => n.id));
const id = (x: unknown): x is string => str(x) && allIds.has(x);
const ids = (x: unknown): x is string[] => list(x, id) && unique(x);
const room = (x: unknown) => str(x) && Object.hasOwn(ROOMS, x);
const target = (x: unknown) => x === 'outing' || room(x);
const outing = (x: unknown) =>
  record(x) &&
  str(x.dest) &&
  Object.hasOwn(DESTINATIONS, x.dest) &&
  str(x.mode) &&
  Object.hasOwn(OUTING_MODES, x.mode);
function placedItem(i: unknown) {
  if (
    !record(i) ||
    !str(i.id) ||
    !str(i.name) ||
    !room(i.room) ||
    !strings(i.tags) ||
    !list(i.at, finite) ||
    i.at.length !== 3
  )
    return false;
  if (!['touch', 'light', 'taste', 'sound', 'ether'].includes(String(i.kind))) return false;
  if (i.templateId === undefined)
    return i.dest === undefined && i.mode === undefined && i.slice === undefined;
  return str(i.templateId) && outing(i) && season(i.slice);
}
const bool = (x: unknown): x is boolean => typeof x === 'boolean';
const tier = (value: unknown, t: string) => NODES.some((n) => n.id === value && n.tier === t);
const opt = (x: unknown, fn: (v: unknown) => boolean) => x === undefined || fn(x);
const season = (v: unknown) => integer(v, 1, 42);
const phases = ['brief', 'choose', 'prelude', 'theatre', 'settle', 'web_step', 'summary'];

function effect(v: unknown): boolean {
  if (!record(v)) return false;
  switch (v.kind) {
    case 'lookback':
      return true;
    case 'report':
      return (
        INSTITUTE_YEARS.some((year) => v.year === year) && (v.decision === 'hide' || v.decision === 'report')
      );
    case 'hatch':
      return THEMES.some((t) => v.budId === 'bud-' + t.targetMindId);
    case 'light':
      return id(v.nodeId);
    case 'ambient':
      return id(v.hostId) && str(v.zh) && str(v.en);
    case 'seed':
    case 'promote':
      return id(v.hostId) && tier(v.nodeId, 'knowledge');
    case 'charge':
      return id(v.hostId);
    default:
      return false;
  }
}
function line(v: unknown): v is O {
  if (!record(v) || !str(v.text) || !v.text.trim() || !['inner', 'yuma', 'lutie'].includes(String(v.speaker))) return false;
  if (!opt(v.expression, (e) => EXPRESSIONS.some((x) => x === e)) || !opt(v.body, (b) => BODY_CUES.some((x) => x === b)))
    return false;
  const glass = v.glassTouch;
  return (
    opt(v.glow, str) &&
    opt(v.pulse, bool) &&
    (glass === undefined || bool(glass) || (record(glass) && bool(glass.active) && opt(glass.press, finite)))
  );
}
function choice(v: unknown): boolean {
  if (!record(v) || !str(v.label) || typeof v.hint !== 'string' || !id(v.nodeId) || !str(v.snapshotQuote))
    return false;
  if (
    !Array.isArray(v.then) ||
    !v.then.every((b) => line(b) && b.choices === undefined) ||
    !v.then.some((b) => b.text === v.snapshotQuote)
  )
    return false;
  return list(v.effects, effect) && opt(v.hyd, finite) && opt(v.press, finite);
}
export function validScript(v: unknown): boolean {
  if (!record(v) || !str(v.id) || !str(v.where) || !Array.isArray(v.beats) || !v.beats.length)
    return false;
  if (!v.beats.every(line) || v.beats.slice(0, -1).some(b => b.choices !== undefined))
    return false;
  const choices = v.beats.at(-1)?.choices;
  if (!Array.isArray(choices) || !choices.length || !choices.every(choice))
    return false;
  if (!Array.isArray(v.close) || !v.close.every((b) => line(b) && b.choices === undefined)) return false;
  return (
    opt(v.outingItem, placedItem) && record(v.journal) && (str(v.journal.entry) || strings(v.journal.entry))
  );
}
function validWeb(v: unknown): v is RunState['web'] {
  if (
    !record(v) ||
    !ids(v.litNodes) ||
    !ids(v.extinguishedNodes) ||
    !ids(v.pendingReveal) ||
    !ids(v.extinguishedThisSlice)
  )
    return false;
  const live = new Set(v.litNodes),
    dead = new Set(v.extinguishedNodes);
  if (
    v.extinguishedNodes.some((n) => live.has(n)) ||
    v.pendingReveal.some((n) => !live.has(n)) ||
    v.extinguishedThisSlice.some((n) => !dead.has(n))
  )
    return false;
  const knownHost = (n: unknown) => id(n) && (live.has(n) || dead.has(n));
  if (!integer(v.mindLimit, 1, 2) || [...live, ...dead].filter((n) => tier(n, 'mind')).length > v.mindLimit)
    return false;
  if (
    !list(
      v.links,
      (e) =>
        record(e) &&
        e.from !== e.to &&
        knownHost(e.from) &&
        knownHost(e.to) &&
        integer(e.slice, 0, 42) &&
        (e.broken === true || (live.has(e.from as string) && live.has(e.to as string))) &&
        opt(e.broken, bool) &&
        opt(e.bridgeZh, str) &&
        opt(e.bridgeEn, str),
    )
  )
    return false;
  if (
    !list(
      v.ambientSats,
      (a) =>
        record(a) &&
        str(a.id) &&
        knownHost(a.hostId) &&
        str(a.zh) &&
        str(a.en) &&
        season(a.bornSlice) &&
        opt(a.lost, bool),
    )
  )
    return false;
  if (
    !list(
      v.seedSats,
      (a) =>
        record(a) &&
        str(a.id) &&
        knownHost(a.hostId) &&
        tier(a.targetKnowledgeId, 'knowledge') &&
        str(a.zh) &&
        bool(a.promoted) &&
        opt(a.triggerRooms, strings) &&
        opt(a.triggerItems, strings),
    )
  )
    return false;
  if (
    !list(
      v.starBuds,
      (b) =>
        record(b) &&
        str(b.id) &&
        tier(b.targetMindId, 'mind') &&
        str(b.title) &&
        ids(b.loopNodeIds) &&
        str(b.singularityEventId) &&
        bool(b.hatched) &&
        integer(b.required, 1, 1000) &&
        integer(b.charge, 0, b.required),
    )
  )
    return false;
  const web = v as unknown as RunState['web'];
  if (v.lastDecay !== undefined) {
    const ev = v.lastDecay;
    if (
      !record(ev) ||
      !integer(ev.slice, 33, 42) ||
      !bool(ev.revealed) ||
      !strings(ev.lostAmbientIds) ||
      !unique(ev.lostAmbientIds) ||
      !ev.lostAmbientIds.every((id) => web.ambientSats.some((a) => a.id === id && a.lost)) ||
      !list(
        ev.brokenLinks,
        (l) => record(l) && web.links.some((edge) => edge.broken && edge.from === l.from && edge.to === l.to),
      )
    )
      return false;
  }
  if (
    !unique(web.ambientSats.map((a) => a.id)) ||
    !unique(web.seedSats.map((a) => a.id)) ||
    !unique(web.starBuds.map((b) => b.targetMindId))
  )
    return false;
  return web.starBuds.every((b) => {
    const theme = THEMES.find((t) => t.targetMindId === b.targetMindId);
    return (
      !!theme &&
      b.id === 'bud-' + theme.targetMindId &&
      b.singularityEventId === theme.singularityEventId &&
      b.loopNodeIds.length === theme.loopNodeIds.length &&
      b.loopNodeIds.every((id) => theme.loopNodeIds.includes(id)) &&
      (!b.hatched || knownHost(b.targetMindId))
    );
  });
}
function validTurn(t: unknown, phase: unknown): boolean {
  if (['brief', 'choose', 'summary'].includes(String(phase))) return t === null;
  if (
    !record(t) ||
    !target(t.target) ||
    (t.target === 'outing' ? !outing(t.outing) : t.outing !== undefined) ||
    !opt(t.itemId, str) ||
    !record(t.before) ||
    !integer(t.before.hyd, 0, 100) ||
    !integer(t.before.press, 0, 100)
  )
    return false;
  if (phase === 'prelude' && t.script === null) return t.beat === 0 && t.choice === null;
  if (!validScript(t.script)) return false;
  const script = t.script as unknown as NonNullable<NonNullable<RunState['turn']>['script']>;
  if (
    t.target === 'outing' &&
    (!script.outingItem ||
      !record(t.outing) ||
      t.outing.dest !== script.outingItem.dest ||
      t.outing.mode !== script.outingItem.mode)
  )
    return false;
  if (t.target !== 'outing' && script.outingItem) return false;
  if (phase === 'prelude') return t.beat === 0 && t.choice === null;
  const opts = script.beats.at(-1)!.choices!;
  if (t.choice === null) return phase === 'theatre' && integer(t.beat, 0, script.beats.length - 1);
  return (
    integer(t.choice, 0, opts.length - 1) &&
    integer(t.beat, 0, script.beats.length - 1 + opts[t.choice].then.length + script.close.length)
  );
}
function institute(v: unknown) {
  if (!record(v) || !record(v.reports) || !integer(v.scrutiny, 0, 100) || !integer(v.supportLevel, 0, 100))
    return false;
  const r = v.reports;
  return ['3', '5', '7'].every((k) => r[k] === null || r[k] === 'hide' || r[k] === 'report');
}
function validRun(r: O): boolean {
  if (
    !season(r.slice) ||
    r.cycle !== cycleOf(r.slice) ||
    !str(r.phase) ||
    !phases.includes(r.phase) ||
    !validTurn(r.turn, r.phase)
  )
    return false;
  if (
    !str(r.air) ||
    !Object.hasOwn(AIR, r.air) ||
    !record(r.seasonBrief) ||
    r.seasonBrief.id !== briefOf(r.slice).id
  )
    return false;
  if (
    !opt(r.caseRecalled, bool) ||
    !validWeb(r.web) ||
    !integer(r.inspiration, 0, 100) ||
    !opt(r.inspirationSpent, (n) => integer(n, 0, 100)) ||
    !integer(r.peakNodes, r.web.litNodes.length, allIds.size)
  )
    return false;
  const v = r.vitals,
    cap = capOf(r.slice);
  if (
    !record(v) ||
    v.hydCap !== cap ||
    v.pressCap !== cap ||
    v.basePress !== basePressure(r.web.litNodes, cap) ||
    !integer(v.hyd, 0, cap) ||
    !integer(v.press, v.basePress as number, cap) ||
    !bool(v.zeroHydTriggered) ||
    !bool(v.overloadTriggered)
  )
    return false;
  if (
    !list(
      r.snapshots,
      (m) =>
        record(m) &&
        id(m.nodeId) &&
        season(m.slice) &&
        target(m.room) &&
        (m.room !== 'outing' || outing(m.outing)) &&
        str(m.quote),
    )
  )
    return false;
  if (
    !list(
      r.history,
      (h) =>
        record(h) &&
        season(h.slice) &&
        target(h.room) &&
        (h.room !== 'outing' || outing(h.outing)) &&
        str(h.choice) &&
        str(h.quote) &&
        ids(h.gained) &&
        ids(h.lost) &&
        strings(h.changes),
    )
  )
    return false;
  if (!list(r.items, placedItem)) return false;
  const items = r.items as RunState['items'];
  if (!unique(items.map((i) => i.id))) return false;
  const turn = r.turn as RunState['turn'];
  if (turn?.itemId && !items.some((i) => i.id === turn.itemId && i.room === turn.target)) return false;
  if (turn?.script?.outingItem) {
    const item = turn.script.outingItem;
    if (item.slice !== r.slice) return false;
    const shouldBePlaced = r.phase === 'settle' || r.phase === 'web_step';
    if (items.some((i) => i.id === item.id) !== shouldBePlaced) return false;
  }
  return institute(r.institute);
}
/** Load a coherent v2 run, or migrate the old observation-room web into a first-season run. */
export function restoreRun(data: unknown, initial = startNewRun()): RunState {
  if (!record(data)) return initial;
  if (data.version === 2) {
    if (!validRun(data)) return initial;
    const { savedAt: _stamp, ...run } = data;
    const turn = run.turn as RunState['turn'];
    if (turn?.script && (run.phase === 'prelude' || run.phase === 'theatre') &&
        turn.script.beats.at(-1)?.choices?.some(c => c.effects.some(e => e.kind === 'report'))) {
      run.phase = 'prelude';
      run.turn = { ...turn, script: null, beat: 0, choice: null };
    }
    const inspirationSpent =
      run.inspirationSpent ?? Math.max(0, 2 + Number(run.air === 'tide') - Number(run.inspiration));
    return {
      ...run,
      institute: initial.institute,
      caseRecalled: run.caseRecalled ?? false,
      inspirationSpent,
      seasonBrief: briefOf(run.slice as number),
    } as unknown as RunState;
  }
  if (data.version !== 1) return initial;
  const p = readProgress(data, NODES);
  if (!p.discoveries.length && !p.connections.length) return initial;
  const litNodes = [
    ...new Set([...NODES.filter((n) => 'lit' in n && n.lit).map((n) => n.id), ...p.discoveries]),
  ];
  const pairs = [...LINKS, ...p.connections];
  for (const r of RECIPES)
    if (p.emergences.includes(r.to)) {
      pairs.push([r.from[0], r.to], [r.from[1], r.to]);
    }
  const seen = new Set<string>();
  const links = pairs
    .filter(([a, b]) => {
      const key = [a, b].sort().join('/');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(([from, to]) => ({ from, to, slice: 0 }));
  return withWeb(initial, { ...initial.web, litNodes, links, pendingReveal: [...p.pending] });
}
