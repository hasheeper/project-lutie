import { StaticContentProvider, type ContentProvider } from '../game/providers.ts';
import { startNewRun, type RunState } from '../game/state.ts';
import { loadRun, readAutoRecord, saveRun, writeAutoRecord } from './save.ts';

const loaded = loadRun();
let current = loaded.state;
let savedAt = loaded.savedAt;
let auto = readAutoRecord();
const params = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
let preview = !!params && (params.has('preview') || params.has('slice') || params.has('air'));
const observers = new Set<(next: RunState, previous: RunState) => void>();
const notifications: [RunState, RunState][] = [];
let dispatching = false;
export const provider: ContentProvider = new StaticContentProvider();
function persist() {
  const stamp = saveRun(current);
  if (stamp !== null) savedAt = stamp;
}
if (loaded.needsMigration && auto && !preview) persist();
function update(reducer: (state: RunState) => RunState, forceSave = false): RunState {
  const previous = current,
    next = reducer(previous);
  if (next === previous) return current;
  current = next;
  if (!preview && (auto || forceSave)) persist();
  notifications.push([next, previous]);
  if (!dispatching) {
    dispatching = true;
    try {
      while (notifications.length) {
        const [n, p] = notifications.shift()!;
        for (const fn of observers) fn(n, p);
      }
    } finally {
      dispatching = false;
    }
  }
  return current;
}
export const game = {
  get: () => current,
  update,
  subscribe(fn: (s: RunState, previous: RunState) => void) {
    observers.add(fn);
    return () => observers.delete(fn);
  },
  get savedAt() {
    return savedAt;
  },
  get autoRecord() {
    return auto;
  },
  get isPreview() {
    return preview;
  },
  preview() {
    preview = true;
  },
  reset() {
    return update(startNewRun, true);
  },
  setAutoRecord(on: boolean) {
    auto = on;
    if (!preview) {
      writeAutoRecord(on);
      if (on) persist();
    }
    for (const fn of observers) fn(current, current);
  },
};
