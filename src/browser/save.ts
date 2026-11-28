import { initialProgress, readProgress, type Concept, type Progress } from '../game/progress.ts';

const SAVE_KEY = 'lutie.game.progress';
const AUTO_KEY = 'lutie.game.autoRecord';

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* The session can continue in memory. */ }
}

export let autoRecord = read(AUTO_KEY) !== 'off';

export function loadProgress(concepts: readonly Concept[]): Progress {
  try {
    return readProgress(JSON.parse(read(SAVE_KEY) ?? 'null'), concepts);
  } catch {
    return initialProgress();
  }
}

export function saveProgress(progress: Progress) {
  if (autoRecord) write(SAVE_KEY, JSON.stringify(progress));
}

export function setAutoRecord(enabled: boolean, progress: Progress) {
  autoRecord = enabled;
  write(AUTO_KEY, enabled ? 'on' : 'off');
  if (enabled) saveProgress(progress);
}
