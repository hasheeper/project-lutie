import { DEMO_START_SLICE, diffAnimations, playScene, readGame, restartObservation, startNewRun } from "../game/engine-v3.js";
import { sceneBeats, sceneLocation, scenePlace, sceneSelection } from "../game/scenes-v3.js";
import { ROOM_NAMES } from "../game/state.js";
import { DESTINATIONS } from "../game/outings.js";
import { endingLocation, endingSheet } from "../game/endings.js";
import { starMetrics } from "../game/concept-graph.js";
import { hydBand } from "../game/readings.js";
import { parseGame } from "../game/save-v3.js";
import { defaults, emptyConfig, normalizeConfig, validConfig } from "./preferences.js";
export const keys = { core: 'lutie.game.core.v3', slots: 'lutie.game.slots.v3', settings: 'lutie.settings.v1', config: 'lutie.llm.config.v1' };
export const slotIds = Array.from({ length: 6 }, (_, i) => 'slot-' + (i + 1));
export const slotNoteLimit = 28;
function cleanNote(value) {
    return typeof value === 'string' ? Array.from(value.replace(/[\s\u0000-\u001f\u007f]+/gu, ' ').trim()).slice(0, slotNoteLimit).join('') : '';
}
function savePhase(run) {
    if (run.ending)
        return '已归档';
    if (run.pendingEnding)
        return '尾声已预约';
    if (run.turn?.finale)
        return '尾声进行中';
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
export function metadata(state, mode) {
    const { run } = state;
    const turn = run.phase === 'prelude' && mode === 'offline' ? playScene(state).run.turn : run.turn;
    const stage = run.ending?.stage ?? endingSheet(state);
    const shot = turn ? sceneLocation(turn, run.cycle) : stage && endingLocation(stage);
    const locationKey = shot?.kind === 'room' ? shot.room : shot?.kind === 'outing' ? shot.dest : 'pool';
    const placeLabel = shot?.kind === 'room' ? ROOM_NAMES[shot.room] : shot?.kind === 'outing' ? DESTINATIONS[shot.dest]
        : scenePlace({ ...run, turn }) === 'pool' ? ROOM_NAMES.pool : '观察窗';
    const script = turn?.script;
    const choice = sceneSelection(script, turn?.choice);
    const line = run.phase === 'theatre' && script && turn ? sceneBeats(script, choice)[turn.beat]?.text.trim() : '';
    const quote = line || run.ending?.snapshotQuote || run.ending?.beats.at(-1)?.text || stage?.title ||
        run.snapshots.at(-1)?.quote?.trim() || run.seasonBrief.summary.split(/[，。]/u, 1)[0] + '。';
    const excerpt = Array.from(quote.replaceAll('{cycle}', String(run.cycle).padStart(2, '0'))
        .replaceAll('{room}', script?.where.replace(/^\d+\s*/u, '') ?? '观察窗').replaceAll('{cap}', '已收窄')).slice(0, 34).join('');
    return { runIndex: run.runIndex, cycle: run.cycle, slice: run.slice, seasonTitle: run.seasonBrief.title,
        locationKey, placeLabel, phaseLabel: savePhase(run), ...(stage && { endingTitle: stage.title }),
        snapshotCount: run.snapshots.length, mode, excerpt, phase: run.phase, hydKind: hydBand(run.vitals),
        hasMind: Object.values(run.web.nodes).some(node => node.alive && starMetrics(run.web, node.id).isMind) };
}
function decodeAuto(value) {
    const state = parseGame(JSON.stringify(value));
    if (!state)
        throw Error('观测状态未通过 V3 校验');
    const opening = value.folio?.opening;
    const checkpoint = opening ? parseGame(JSON.stringify({ ...state, run: opening })) : null;
    if (opening && (!checkpoint || checkpoint.run.runIndex !== state.run.runIndex))
        throw Error('本轮起点记录损坏');
    if (value.savedAt != null && !Number.isFinite(value.savedAt))
        throw Error('保存时间无效');
    return { ...state, savedAt: value.savedAt ?? null, folio: { opening: checkpoint?.run ?? null } };
}
function decodeSlots(input) {
    if (!Array.isArray(input) || input.length > 6 || new Set(input.map(s => s.id)).size !== input.length)
        throw Error('槽位列表无效或重复');
    return input.map(slot => {
        if (!slotIds.includes(slot.id) || !Number.isFinite(slot.savedAt) || !['online', 'offline'].includes(slot.meta?.mode))
            throw Error('槽位标识、模式或时间无效');
        const state = decodeAuto(slot.state);
        const note = cleanNote(slot.note);
        return { id: slot.id, savedAt: slot.savedAt, state, meta: metadata(state, slot.meta.mode), ...(note ? { note } : {}) };
    });
}
export function parseBackup(text) {
    const data = JSON.parse(text);
    if (data?.schemaVersion !== 1 || !Number.isFinite(data.exportedAt))
        throw Error('备份版本或导出时间无效');
    const slots = decodeSlots(data.slots);
    const core = data.core === null ? null : decodeAuto(data.core);
    return { core, slots };
}
export function backupName(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return 'lutie-save-' + date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate()) + '-' +
        pad(date.getHours()) + pad(date.getMinutes()) + '.json';
}
function union(current, saved, id) {
    const values = new Map(saved.map(v => [id(v), v]));
    for (const v of current)
        values.set(id(v), v);
    return [...values.values()];
}
function mergeProfile(current, saved) {
    const canonArchive = { ...current.canonArchive };
    for (const stage of Object.keys(canonArchive)) {
        canonArchive[stage] = union(current.canonArchive[stage], saved.canonArchive[stage], v => v.runIndex + '/' + v.completedAt);
    }
    const seenEventIds = union(current.seenEventIds ?? [], saved.seenEventIds ?? [], v => v);
    return { canonArchive, ...(seenEventIds.length && { seenEventIds }), wildArchive: union(current.wildArchive, saved.wildArchive, v => v.runIndex + '/' + v.completedAt),
        cabinet: union(current.cabinet, saved.cabinet, v => v.id), researchFacts: union(current.researchFacts, saved.researchFacts, v => v) };
}
export function createGame({ initial, storage, onError = () => { } } = {}) {
    const memory = new Map();
    const db = storage ?? { getItem: k => memory.get(k) ?? null, setItem: (k, v) => { memory.set(k, v); }, removeItem: k => { memory.delete(k); } };
    const read = (k) => db.getItem(k);
    let saveFailed = false;
    function failure(e) {
        saveFailed = true;
        onError(e instanceof Error && e.name === 'QuotaExceededError' ? '本机存储空间不足，写入失败。请导出备份。' :
            '记录操作失败 · ' + (e instanceof Error ? e.message : String(e)));
        return false;
    }
    // Capture old values before a multi-key operation. A failed second write restores the first.
    function write(entries) {
        const undo = [];
        const put = (k, v) => v === null ? db.removeItem(k) : db.setItem(k, v);
        try {
            for (const [k, v] of entries) {
                const old = read(k);
                if (old === v)
                    continue;
                put(k, v);
                undo.push([k, old]);
            }
            saveFailed = false;
            return true;
        }
        catch (e) {
            try {
                for (const [k, v] of undo.reverse())
                    put(k, v);
            }
            catch (rollbackError) {
                failure(rollbackError);
            }
            return failure(e);
        }
    }
    function readJSON(k) {
        try {
            return JSON.parse(read(k) ?? 'null');
        }
        catch {
            return null;
        }
    }
    const settings = { ...defaults, autoRecord: read('lutie.game.autoRecord') !== 'off' };
    const prefs = readJSON(keys.settings);
    function validSetting(k, value) {
        return Object.hasOwn(defaults, k) && typeof value === typeof defaults[k] &&
            (typeof value !== 'number' || (Number.isFinite(value) && value >= 0 && value <= 1));
    }
    for (const k of Object.keys(defaults)) {
        if (prefs && validSetting(k, prefs[k]))
            Object.assign(settings, { [k]: prefs[k] });
    }
    const storedConfig = readJSON(keys.config);
    let config = validConfig(storedConfig) ? normalizeConfig(storedConfig) : emptyConfig();
    let corrupt = null, auto = null;
    const raw = read(keys.core);
    if (raw !== null) {
        try {
            auto = decodeAuto(JSON.parse(raw));
        }
        catch {
            corrupt = raw;
        }
    }
    let slots = [], badSlots = false;
    try {
        slots = decodeSlots(JSON.parse(read(keys.slots) ?? '[]'));
    }
    catch {
        badSlots = true;
        onError('手动槽位数据损坏，已保留原始记录。');
    }
    let current = initial ?? (auto ? { version: 3, run: auto.run, profile: auto.profile } : startNewRun());
    let view = readGame(current);
    const starting = (s) => [1, DEMO_START_SLICE].includes(s.run.slice) && s.run.phase === 'brief' ? s.run : null;
    let opening = auto?.folio.opening ?? starting(current);
    const listeners = new Set(), pending = [];
    const recordListeners = new Set();
    const recordsChanged = () => { for (const notify of recordListeners)
        notify(); };
    let delivering = false;
    let sessionEpoch = 0;
    const resetListeners = new Set();
    function invalidateSession() {
        sessionEpoch++;
        for (const notify of resetListeners)
            notify();
    }
    function publish(next, restored = false) {
        if (restored || current.run.runIndex !== next.run.runIndex)
            invalidateSession();
        const old = view;
        const events = restored ? [] : diffAnimations(current, next);
        view = readGame(next);
        current = next;
        pending.push([view, old, events]);
        if (!delivering) {
            delivering = true;
            try {
                while (pending.length) {
                    const change = pending.shift();
                    for (const notify of listeners)
                        notify(...change);
                }
            }
            finally {
                delivering = false;
            }
        }
        recordsChanged();
        return view;
    }
    const pack = (s = current, start = opening) => ({ version: 3, run: s.run, profile: s.profile, savedAt: Date.now(), folio: { opening: start } });
    function persist(s = current, start = opening) {
        if (corrupt !== null)
            return failure(Error('请先处理损坏的自动记录'));
        const saved = pack(s, start);
        if (!write([[keys.core, JSON.stringify(saved)]]))
            return false;
        auto = saved;
        return true;
    }
    function writeSlots(next) {
        if (badSlots)
            return failure(Error('手动槽位数据损坏'));
        if (!write([[keys.slots, JSON.stringify(next)]]))
            return false;
        slots = next;
        recordsChanged();
        return true;
    }
    function restore(saved) {
        const next = { version: 3, run: structuredClone(saved.run), profile: mergeProfile(current.profile, saved.profile) };
        const start = saved.folio.opening ?? starting(next);
        if (!persist(next, start))
            return false;
        opening = start;
        publish(next, true);
        return true;
    }
    const port = {
        get sessionEpoch() { return sessionEpoch; }, invalidateSession,
        onSessionReset(fn) { resetListeners.add(fn); return () => resetListeners.delete(fn); },
        get: () => view, select: (fn) => fn(current),
        get settings() { return { ...settings }; }, get config() { return structuredClone(config); },
        setSetting(k, v) {
            if (!validSetting(k, v))
                return false;
            if (settings[k] === v)
                return true;
            if (!write([[keys.settings, JSON.stringify({ ...settings, [k]: v })]]))
                return false;
            settings[k] = v;
            recordsChanged();
            return true;
        },
        setConfig(value) {
            if (!validConfig(value))
                return false;
            const serialized = JSON.stringify(normalizeConfig(value));
            if (!write([[keys.config, serialized]]))
                return false;
            config = JSON.parse(serialized);
            recordsChanged();
            return true;
        },
        get saveFailed() { return saveFailed; }, get savedAt() { return auto?.savedAt ?? null; },
        get hasAuto() { return auto !== null; }, get autoRecord() { return settings.autoRecord; },
        setAutoRecord(on) { return port.setSetting('autoRecord', on) && (!on || port.saveNow()); },
        get corrupt() { return corrupt; },
        ignoreCorrupt() {
            if (corrupt === null || !write([[keys.core + '.corrupt', corrupt], [keys.core, null]]))
                return false;
            corrupt = null;
            recordsChanged();
            return true;
        },
        get demoStart() { return (opening?.slice ?? DEMO_START_SLICE) === DEMO_START_SLICE; },
        get canReset() { return !current.run.ending && (!!opening || current.run.runIndex === 1); },
        reset() {
            if (!port.canReset)
                return false;
            return restore(pack({ ...current, run: opening ?? startNewRun().run }));
        },
        newObservation() {
            if (port.canReset)
                return port.reset();
            const next = restartObservation(current);
            return restore(pack(next, next.run));
        },
        get currentMeta() { return metadata(current, config.mode); },
        get autoMeta() { return auto && metadata(auto, config.mode); },
        saveNow() { if (!persist())
            return false; recordsChanged(); return true; },
        get slots() { return slots; },
        saveSlot(id) {
            if (!slotIds.includes(id))
                return false;
            const state = pack();
            return writeSlots([...slots.filter(s => s.id !== id), { id, savedAt: state.savedAt, meta: metadata(state, config.mode), state }]);
        },
        deleteSlot: (id) => slots.some(s => s.id === id) && writeSlots(slots.filter(s => s.id !== id)),
        setSlotNote(id, value) {
            const slot = slots.find(s => s.id === id);
            if (!slot || typeof value !== 'string')
                return false;
            const note = cleanNote(value);
            return note === (slot.note ?? '') || writeSlots(slots.map(s => s === slot ? { ...s, note: note || undefined } : s));
        },
        load(id) {
            const saved = id === 'auto' ? auto : slots.find(s => s.id === id)?.state;
            return !!saved && restore(saved);
        },
        exportBackup() {
            if (badSlots || corrupt !== null)
                throw Error('备份前请先处理损坏记录');
            return JSON.stringify({ schemaVersion: 1, exportedAt: Date.now(), core: auto ?? pack(), slots });
        },
        importBackup(text) {
            const data = parseBackup(text);
            const saved = data.core ?? [...data.slots].sort((a, b) => b.savedAt - a.savedAt)[0]?.state;
            if (!saved)
                throw Error('备份中没有观测记录');
            const next = { ...saved, profile: mergeProfile(current.profile, saved.profile) };
            const entries = [[keys.slots, JSON.stringify(data.slots)], [keys.core, JSON.stringify(next)]];
            if (corrupt !== null)
                entries.unshift([keys.core + '.corrupt', corrupt]);
            if (!write(entries))
                return false;
            auto = next;
            slots = data.slots;
            corrupt = null;
            badSlots = false;
            opening = next.folio.opening ?? starting(next);
            publish(next, true);
            return true;
        },
        clearAll() {
            if (!write([[keys.core, null], [keys.slots, null], [keys.core + '.corrupt', null]]))
                return false;
            const fresh = startNewRun();
            auto = null;
            slots = [];
            corrupt = null;
            badSlots = false;
            opening = fresh.run;
            publish(fresh, true);
            return true;
        },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        onRecordsChanged(listener) { recordListeners.add(listener); return () => recordListeners.delete(listener); },
        update(reduce, force = false) {
            const next = reduce(current);
            if (next === current)
                return view;
            const newRun = current.run.runIndex !== next.run.runIndex;
            const start = newRun ? next.run : opening;
            const critical = newRun || (!!next.run.ending && !current.run.ending);
            if ((settings.autoRecord || force || critical) && !persist(next, start) && (critical || force))
                return view;
            opening = start;
            return publish(next);
        },
    };
    return port;
}
