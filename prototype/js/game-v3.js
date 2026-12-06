import { DEMO_START_SLICE, diffAnimations, readGame, startNewRun } from './runtime/game/engine-v3.js';
import { parseGame } from './runtime/game/save-v3.js';

const SAVE_KEY = 'lutie.game.core.v3';
const AUTO_KEY = 'lutie.game.autoRecord';

export function createGame({ initial, storage } = {}) {
  function read(key) { try { return storage?.getItem(key); } catch { return null; } }
  let saved;
  try { saved = JSON.parse(read(SAVE_KEY) || 'null'); } catch { /* An invalid draft opens a fresh run. */ }
  const { folio, savedAt: stamp } = saved ?? {};
  const restored = saved && parseGame(JSON.stringify(saved));
  let current = initial ?? restored ?? startNewRun();
  let view = readGame(current);
  const album = restored ? folio : null;
  let auto = read(AUTO_KEY) !== 'off', savedAt = restored && Number.isFinite(stamp) ? stamp : null;
  const checkpoint = album?.opening?.runIndex === current.run.runIndex
    ? parseGame(JSON.stringify({ version:3, run:album.opening, profile:current.profile })) : null;
  let opening = checkpoint ?? ([1, DEMO_START_SLICE].includes(current.run.slice) && current.run.phase === 'brief' ? current : null);
  const listeners = new Set(), pending = [];
  let delivering = false, saveFailed = false;
  function persist(state=current, start=opening) {
    if (!storage) return true;
    const at = Date.now();
    try {
      storage.setItem(SAVE_KEY, JSON.stringify({ ...state, savedAt:at, folio:{ opening:start?.run ?? null } }));
      savedAt = at; saveFailed = false; return true;
    } catch { saveFailed = true; return false; }
  }
  const port = {
    get: () => view, select: read => read(current),
    get saveFailed() { return saveFailed; },
    get savedAt() { return savedAt; }, get autoRecord() { return auto; },
    setAutoRecord(on) {
      auto = on;
      try { storage?.setItem(AUTO_KEY, on ? 'on' : 'off'); } catch { /* optional storage */ }
      if (on) persist();
    },
    get demoStart() { return (opening?.run.slice ?? DEMO_START_SLICE) === DEMO_START_SLICE; },
    get canReset() { return !current.run.ending && (opening?.run.runIndex === current.run.runIndex || current.run.runIndex === 1); },
    reset() {
      if (!port.canReset) return;
      port.update(s => ({ ...s, run:(opening ?? startNewRun()).run }), true);
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    update(reduce, force = false) {
      const next = reduce(current);
      if (next === current) return view;
      const previous = view;
      const nextView = readGame(next);
      const events = diffAnimations(current, next);
      const ending = next.run.ending;
      const sealedNow = ending && !current.run.ending;
      const newRun = previous.runIndex !== nextView.runIndex;
      const start = newRun ? next : opening;
      // A sealed record and the next cradle must survive a reload before the folio turns.
      if (auto || force || sealedNow || newRun) {
        const written = persist(next,start);
        if (!written && (sealedNow || newRun)) return previous;
      }
      current = next; view = nextView; opening = start;
      pending.push([view, previous, events]);
      if (!delivering) {
        delivering = true;
        try {
          while (pending.length) {
            const change = pending.shift();
            for (const notify of listeners) notify(...change);
          }
        } finally { delivering = false; }
      }
      return view;
    },
  };
  return port;
}
