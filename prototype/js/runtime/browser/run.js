import { StaticContentProvider } from "../game/providers.js";
import { startNewRun } from "../game/state.js";
import { loadRun, readAutoRecord, saveRun, writeAutoRecord } from "./save.js";
const loaded = loadRun();
let current = loaded.state;
let savedAt = loaded.savedAt;
let auto = readAutoRecord();
const params = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
let preview = !!params && (params.has('preview') || params.has('slice') || params.has('air'));
const observers = new Set();
const notifications = [];
let dispatching = false;
export const provider = new StaticContentProvider();
function persist() {
    const stamp = saveRun(current);
    if (stamp !== null)
        savedAt = stamp;
}
if (loaded.needsMigration && auto && !preview)
    persist();
function update(reducer, forceSave = false) {
    const previous = current, next = reducer(previous);
    if (next === previous)
        return current;
    current = next;
    if (!preview && (auto || forceSave))
        persist();
    notifications.push([next, previous]);
    if (!dispatching) {
        dispatching = true;
        try {
            while (notifications.length) {
                const [n, p] = notifications.shift();
                for (const fn of observers)
                    fn(n, p);
            }
        }
        finally {
            dispatching = false;
        }
    }
    return current;
}
export const game = {
    get: () => current,
    update,
    subscribe(fn) {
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
    setAutoRecord(on) {
        auto = on;
        if (!preview) {
            writeAutoRecord(on);
            if (on)
                persist();
        }
        for (const fn of observers)
            fn(current, current);
    },
};
