import { DEMO_START_SLICE, diffAnimations, playScene, readGame, restartObservation, startNewRun } from '../game/engine-v3.ts';
import { sceneBeats, sceneLocation, scenePlace, sceneSelection } from '../game/scenes-v3.ts';
import { ROOM_NAMES } from '../game/state.ts';
import { DESTINATIONS } from '../game/outings.ts';
import { endingLocation, endingSheet } from '../game/endings.ts';
import { starMetrics } from '../game/concept-graph.ts';
import { hydBand } from '../game/readings.ts';
import type { AnimationEvent, CanonStage, GameV3, Profile, RunV3, RunView } from '../game/core-types.ts';
import { parseGame } from '../game/save-v3.ts';
import { defaults, emptyConfig, normalizeConfig, validConfig, type Config, type Settings } from './preferences.ts';

export const keys = { core: 'lutie.game.core.v3', slots: 'lutie.game.slots.v3', settings: 'lutie.settings.v1', config: 'lutie.llm.config.v1' };
export const slotIds = Array.from({ length: 6 }, (_, i) => 'slot-' + (i + 1));
export const slotNoteLimit = 28;
type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Auto = GameV3 & { savedAt: number | null; folio: { opening: RunV3 | null } };
export type Slot = { id: string; savedAt: number; state: Auto; meta: ReturnType<typeof metadata>; note?: string };
type Listener = (view: RunView, previous: RunView, events: readonly AnimationEvent[]) => void;
function cleanNote(value: unknown): string {
  return typeof value === 'string' ? Array.from(value.replace(/[\s\u0000-\u001f\u007f]+/gu,' ').trim()).slice(0,slotNoteLimit).join('') : '';
}
function savePhase(run: RunV3) {
  if (run.ending) return '已归档';
  if (run.pendingEnding) return '尾声已预约';
  if (run.turn?.finale) return '尾声进行中';
  switch (run.phase) {
    case 'summary': return '待凝晶';
    case 'prelude': return '入场中';
    case 'theatre': return run.turn?.journalRequested ? '等待结算' : '演出中';
    case 'settle': return '场后复盘';
    case 'web_step': return '星图';
    default: return run.slice === DEMO_START_SLICE && !run.research.claimed.length && !run.whispersThisSlice?.length
      ? '观测起点' : '本季待行动';
  }
}
export function metadata(state: GameV3, mode: Config['mode']) {
  const { run } = state;
  const turn = run.phase === 'prelude' && mode === 'offline' ? playScene(state).run.turn : run.turn;
  const stage = run.ending?.stage ?? endingSheet(state);
  const shot = turn ? sceneLocation(turn, run.cycle) : stage && endingLocation(stage);
  const locationKey = shot?.kind === 'room' ? shot.room : shot?.kind === 'outing' ? shot.dest : 'pool';
  const placeLabel = shot?.kind === 'room' ? ROOM_NAMES[shot.room] : shot?.kind === 'outing' ? DESTINATIONS[shot.dest]
    : scenePlace({ ...run, turn }) === 'pool' ? ROOM_NAMES.pool : '观察窗';
  const script = turn?.script;
  const choice = sceneSelection(script, turn?.choice);
  const line = run.phase === 'theatre' && script && turn ? sceneBeats(script,choice)[turn.beat]?.text.trim() : '';
  const quote = line || run.ending?.snapshotQuote || run.ending?.beats.at(-1)?.text || stage?.title ||
    run.snapshots.at(-1)?.quote?.trim() || run.seasonBrief.summary.split(/[，。]/u,1)[0] + '。';
  const excerpt = Array.from(quote.replaceAll('{cycle}',String(run.cycle).padStart(2,'0'))
    .replaceAll('{room}',script?.where.replace(/^\d+\s*/u,'') ?? '观察窗').replaceAll('{cap}','已收窄')).slice(0,34).join('');
  return { runIndex: run.runIndex, cycle: run.cycle, slice: run.slice, seasonTitle: run.seasonBrief.title,
    locationKey, placeLabel, phaseLabel:savePhase(run), ...(stage && {endingTitle:stage.title}),
    snapshotCount: run.snapshots.length, mode, excerpt, phase: run.phase, hydKind: hydBand(run.vitals),
    hasMind: Object.values(run.web.nodes).some(node => node.alive && starMetrics(run.web,node.id).isMind) };
}
function decodeAuto(value: Auto): Auto {
  const state = parseGame(JSON.stringify(value));
  if (!state) throw Error('观测状态未通过 V3 校验');
  const opening = value.folio?.opening;
  const checkpoint = opening ? parseGame(JSON.stringify({ ...state,run:opening })) : null;
  if (opening && (!checkpoint || checkpoint.run.runIndex !== state.run.runIndex)) throw Error('本轮起点记录损坏');
  if (value.savedAt != null && !Number.isFinite(value.savedAt)) throw Error('保存时间无效');
  return { ...state, savedAt: value.savedAt ?? null, folio: { opening: checkpoint?.run ?? null } };
}
function decodeSlots(input: Slot[]): Slot[] {
  if (!Array.isArray(input) || input.length > 6 || new Set(input.map(s => s.id)).size !== input.length)
    throw Error('槽位列表无效或重复');
  return input.map(slot => {
    if (!slotIds.includes(slot.id) || !Number.isFinite(slot.savedAt) || !['online','offline'].includes(slot.meta?.mode))
      throw Error('槽位标识、模式或时间无效');
    const state = decodeAuto(slot.state);
    const note = cleanNote(slot.note);
    return { id: slot.id, savedAt: slot.savedAt, state, meta: metadata(state, slot.meta.mode), ...(note ? {note} : {}) };
  });
}
export function parseBackup(text: string) {
  const data = JSON.parse(text);
  if (data?.schemaVersion !== 1 || !Number.isFinite(data.exportedAt)) throw Error('备份版本或导出时间无效');
  const slots = decodeSlots(data.slots);
  const core = data.core === null ? null : decodeAuto(data.core);
  return { core, slots };
}
export function backupName(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return 'lutie-save-' + date.getFullYear() + pad(date.getMonth()+1) + pad(date.getDate()) + '-' +
    pad(date.getHours()) + pad(date.getMinutes()) + '.json';
}
function union<T>(current: readonly T[], saved: readonly T[], id: (v: T) => unknown) {
  const values = new Map(saved.map(v => [id(v), v]));
  for (const v of current) values.set(id(v), v);
  return [...values.values()];
}
function mergeProfile(current: Profile, saved: Profile): Profile {
  const canonArchive = { ...current.canonArchive };
  for (const stage of Object.keys(canonArchive) as CanonStage[]) {
    canonArchive[stage] = union(current.canonArchive[stage], saved.canonArchive[stage], v => v.runIndex + '/' + v.completedAt);
  }
  const seenEventIds = union(current.seenEventIds ?? [], saved.seenEventIds ?? [], v => v);
  return { canonArchive, ...(seenEventIds.length && { seenEventIds }), wildArchive: union(current.wildArchive, saved.wildArchive, v => v.runIndex + '/' + v.completedAt),
    cabinet: union(current.cabinet, saved.cabinet, v => v.id), researchFacts: union(current.researchFacts, saved.researchFacts, v => v) };
}
export function createGame({ initial, storage, onError = () => {} }: {
  initial?: GameV3; storage?: StoragePort; onError?: (message: string) => void;
} = {}) {
  const memory = new Map<string,string>();
  const db: StoragePort = storage ?? { getItem: k => memory.get(k) ?? null, setItem: (k,v) => { memory.set(k,v); }, removeItem: k => { memory.delete(k); } };
  const read = (k: string) => db.getItem(k);
  let saveFailed = false;
  function failure(e: unknown) {
    saveFailed = true;
    onError(e instanceof Error && e.name === 'QuotaExceededError' ? '本机存储空间不足，写入失败。请导出备份。' :
      '记录操作失败 · ' + (e instanceof Error ? e.message : String(e)));
    return false;
  }
  // Capture old values before a multi-key operation. A failed second write restores the first.
  function write(entries: [string, string | null][]) {
    const undo: [string,string | null][] = [];
    const put = (k: string, v: string | null) => v === null ? db.removeItem(k) : db.setItem(k,v);
    try {
      for (const [k,v] of entries) {
        const old = read(k);
        if (old === v) continue;
        put(k,v); undo.push([k,old]);
      }
      saveFailed = false; return true;
    } catch (e) {
      try { for (const [k,v] of undo.reverse()) put(k,v); } catch (rollbackError) { failure(rollbackError); }
      return failure(e);
    }
  }
  function readJSON(k: string) {
    try { return JSON.parse(read(k) ?? 'null'); } catch { return null; }
  }
  const settings = { ...defaults, autoRecord: read('lutie.game.autoRecord') !== 'off' };
  const prefs = readJSON(keys.settings);
  function validSetting<K extends keyof Settings>(k: K, value: Settings[K]) {
    return Object.hasOwn(defaults,k) && typeof value === typeof defaults[k] &&
      (typeof value !== 'number' || (Number.isFinite(value) && value >= 0 && value <= 1));
  }
  for (const k of Object.keys(defaults) as (keyof Settings)[]) {
    if (prefs && validSetting(k,prefs[k])) Object.assign(settings, { [k]: prefs[k] });
  }
  const storedConfig = readJSON(keys.config);
  let config: Config = validConfig(storedConfig) ? normalizeConfig(storedConfig) : emptyConfig();
  let corrupt: string | null = null, auto: Auto | null = null;
  const raw = read(keys.core);
  if (raw !== null) {
    try { auto = decodeAuto(JSON.parse(raw)); } catch { corrupt = raw; }
  }
  let slots: Slot[] = [], badSlots = false;
  try { slots = decodeSlots(JSON.parse(read(keys.slots) ?? '[]')); }
  catch { badSlots = true; onError('手动槽位数据损坏，已保留原始记录。'); }
  let current: GameV3 = initial ?? (auto ? {version:3,run:auto.run,profile:auto.profile} : startNewRun());
  let view = readGame(current);
  const starting = (s: GameV3) => [1, DEMO_START_SLICE].includes(s.run.slice) && s.run.phase === 'brief' ? s.run : null;
  let opening = auto?.folio.opening ?? starting(current);
  const listeners = new Set<Listener>(), pending: Parameters<Listener>[] = [];
  const recordListeners = new Set<() => void>();
  const recordsChanged = () => { for (const notify of recordListeners) notify(); };
  let delivering = false;
  let sessionEpoch = 0;
  const resetListeners = new Set<() => void>();
  function invalidateSession() {
    sessionEpoch++;
    for (const notify of resetListeners) notify();
  }
  function publish(next: GameV3, restored = false) {
    if (restored || current.run.runIndex !== next.run.runIndex) invalidateSession();
    const old = view;
    const events = restored ? [] : diffAnimations(current,next);
    view = readGame(next); current = next; pending.push([view,old,events]);
    if (!delivering) {
      delivering = true;
      try {
        while (pending.length) {
          const change = pending.shift()!;
          for (const notify of listeners) notify(...change);
        }
      } finally { delivering = false; }
    }
    recordsChanged();
    return view;
  }
  const pack = (s = current, start = opening): Auto => ({ version:3, run:s.run, profile:s.profile, savedAt:Date.now(), folio:{ opening:start } });
  function persist(s = current, start = opening) {
    if (corrupt !== null) return failure(Error('请先处理损坏的自动记录'));
    const saved = pack(s,start);
    if (!write([[keys.core,JSON.stringify(saved)]])) return false;
    auto = saved; return true;
  }
  function writeSlots(next: Slot[]) {
    if (badSlots) return failure(Error('手动槽位数据损坏'));
    if (!write([[keys.slots,JSON.stringify(next)]])) return false;
    slots = next; recordsChanged(); return true;
  }
  function restore(saved: Auto) {
    const next = { version:3 as const, run:structuredClone(saved.run), profile:mergeProfile(current.profile,saved.profile) };
    const start = saved.folio.opening ?? starting(next);
    if (!persist(next,start)) return false;
    opening = start; publish(next,true); return true;
  }
  const port = {
    get sessionEpoch() { return sessionEpoch; }, invalidateSession,
    onSessionReset(fn: () => void) { resetListeners.add(fn); return () => resetListeners.delete(fn); },
    get: () => view, select: <T>(fn: (s: GameV3) => T) => fn(current),
    get settings(): Readonly<Settings> { return {...settings}; }, get config() { return structuredClone(config); },
    setSetting<K extends keyof Settings>(k: K,v: Settings[K]) {
      if (!validSetting(k,v)) return false;
      if (settings[k] === v) return true;
      if (!write([[keys.settings,JSON.stringify({...settings,[k]:v})]])) return false;
      settings[k] = v; recordsChanged(); return true;
    },
    setConfig(value: Config) {
      if (!validConfig(value)) return false;
      const serialized = JSON.stringify(normalizeConfig(value));
      if (!write([[keys.config,serialized]])) return false;
      config = JSON.parse(serialized); recordsChanged(); return true;
    },
    get saveFailed() { return saveFailed; }, get savedAt() { return auto?.savedAt ?? null; },
    get hasAuto() { return auto !== null; }, get autoRecord() { return settings.autoRecord; },
    setAutoRecord(on: boolean) { return port.setSetting('autoRecord',on) && (!on || port.saveNow()); },
    get corrupt() { return corrupt; },
    ignoreCorrupt() {
      if (corrupt === null || !write([[keys.core+'.corrupt',corrupt],[keys.core,null]])) return false;
      corrupt = null; recordsChanged(); return true;
    },
    get demoStart() { return (opening?.slice ?? DEMO_START_SLICE) === DEMO_START_SLICE; },
    get canReset() { return !current.run.ending && (!!opening || current.run.runIndex === 1); },
    reset() {
      if (!port.canReset) return false;
      return restore(pack({...current,run: opening ?? startNewRun().run}));
    },
    newObservation() {
      if (port.canReset) return port.reset();
      const next = restartObservation(current);
      return restore(pack(next,next.run));
    },
    get currentMeta() { return metadata(current,config.mode); },
    get autoMeta() { return auto && metadata(auto,config.mode); },
    saveNow() { if (!persist()) return false; recordsChanged(); return true; },
    get slots(): readonly Slot[] { return slots; },
    saveSlot(id: string) {
      if (!slotIds.includes(id)) return false;
      const state = pack();
      return writeSlots([...slots.filter(s => s.id !== id), {id, savedAt:state.savedAt!, meta:metadata(state,config.mode), state}]);
    },
    deleteSlot: (id: string) => slots.some(s => s.id === id) && writeSlots(slots.filter(s => s.id !== id)),
    setSlotNote(id: string, value: string) {
      const slot = slots.find(s => s.id === id);
      if (!slot || typeof value !== 'string') return false;
      const note = cleanNote(value);
      return note === (slot.note ?? '') || writeSlots(slots.map(s => s === slot ? {...s, note:note || undefined} : s));
    },
    load(id: string) {
      const saved = id === 'auto' ? auto : slots.find(s => s.id === id)?.state;
      return !!saved && restore(saved);
    },
    exportBackup() {
      if (badSlots || corrupt !== null) throw Error('备份前请先处理损坏记录');
      return JSON.stringify({schemaVersion:1, exportedAt:Date.now(), core:auto ?? pack(), slots});
    },
    importBackup(text: string) {
      const data = parseBackup(text);
      const saved = data.core ?? [...data.slots].sort((a,b) => b.savedAt-a.savedAt)[0]?.state;
      if (!saved) throw Error('备份中没有观测记录');
      const next = {...saved,profile:mergeProfile(current.profile,saved.profile)};
      const entries: [string,string | null][] = [[keys.slots,JSON.stringify(data.slots)], [keys.core,JSON.stringify(next)]];
      if (corrupt !== null) entries.unshift([keys.core+'.corrupt',corrupt]);
      if (!write(entries)) return false;
      auto = next; slots = data.slots; corrupt = null; badSlots = false;
      opening = next.folio.opening ?? starting(next); publish(next,true); return true;
    },
    clearAll() {
      if (!write([[keys.core,null],[keys.slots,null],[keys.core+'.corrupt',null]])) return false;
      const fresh = startNewRun();
      auto = null; slots = []; corrupt = null; badSlots = false; opening = fresh.run; publish(fresh,true); return true;
    },
    subscribe(listener: Listener) { listeners.add(listener); return () => listeners.delete(listener); },
    onRecordsChanged(listener: () => void) { recordListeners.add(listener); return () => recordListeners.delete(listener); },
    update(reduce: (s: GameV3) => GameV3, force = false) {
      const next = reduce(current);
      if (next === current) return view;
      const newRun = current.run.runIndex !== next.run.runIndex;
      const start = newRun ? next.run : opening;
      const critical = newRun || (!!next.run.ending && !current.run.ending);
      if ((settings.autoRecord || force || critical) && !persist(next,start) && (critical || force)) return view;
      opening = start; return publish(next);
    },
  };
  return port;
}
export type GameStore = ReturnType<typeof createGame>;
