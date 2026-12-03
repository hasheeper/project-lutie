import { restoreRun } from "../game/restore.js";
import { startNewRun } from "../game/state.js";
const SAVE_KEY = 'lutie.game.progress';
const AUTO_KEY = 'lutie.game.autoRecord';
function read(key) {
    try {
        return localStorage.getItem(key);
    }
    catch {
        return null;
    }
}
function write(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    }
    catch {
        return false;
    }
}
export const readAutoRecord = () => read(AUTO_KEY) !== 'off';
export const writeAutoRecord = (on) => write(AUTO_KEY, on ? 'on' : 'off');
export function loadRun() {
    let raw = null;
    try {
        raw = JSON.parse(read(SAVE_KEY) ?? 'null');
    }
    catch {
        /* Start fresh for broken JSON. */
    }
    const fresh = startNewRun();
    const state = restoreRun(raw, fresh);
    const savedAt = raw?.version === 2 && state !== fresh && Number.isFinite(raw.savedAt)
        ? Number(raw.savedAt)
        : null;
    return { state, savedAt, needsMigration: raw?.version === 1 };
}
export function saveRun(run) {
    const savedAt = Date.now();
    return write(SAVE_KEY, JSON.stringify({ ...run, savedAt })) ? savedAt : null;
}
