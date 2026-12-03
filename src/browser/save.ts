import { restoreRun } from '../game/restore.ts';
import { startNewRun, type RunState } from '../game/state.ts';

const SAVE_KEY = 'lutie.game.progress';
const AUTO_KEY = 'lutie.game.autoRecord';
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
export const readAutoRecord = () => read(AUTO_KEY) !== 'off';
export const writeAutoRecord = (on: boolean) => write(AUTO_KEY, on ? 'on' : 'off');
export function loadRun() {
  let raw = null;
  try {
    raw = JSON.parse(read(SAVE_KEY) ?? 'null');
  } catch {
    /* Start fresh for broken JSON. */
  }
  const fresh = startNewRun();
  const state = restoreRun(raw, fresh);
  const savedAt =
    raw?.version === 2 && state !== fresh && Number.isFinite(raw.savedAt)
      ? Number(raw.savedAt)
      : null;
  return { state, savedAt, needsMigration: raw?.version === 1 };
}
export function saveRun(run: RunState): number | null {
  const savedAt = Date.now();
  return write(SAVE_KEY, JSON.stringify({ ...run, savedAt })) ? savedAt : null;
}
