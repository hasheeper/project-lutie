import { initialProgress, readProgress } from "../game/progress.js";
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
    }
    catch { /* The session can continue in memory. */ }
}
export let autoRecord = read(AUTO_KEY) !== 'off';
export function loadProgress(concepts) {
    try {
        return readProgress(JSON.parse(read(SAVE_KEY) ?? 'null'), concepts);
    }
    catch {
        return initialProgress();
    }
}
export function saveProgress(progress) {
    if (autoRecord)
        write(SAVE_KEY, JSON.stringify(progress));
}
export function setAutoRecord(enabled, progress) {
    autoRecord = enabled;
    write(AUTO_KEY, enabled ? 'on' : 'off');
    if (enabled)
        saveProgress(progress);
}
