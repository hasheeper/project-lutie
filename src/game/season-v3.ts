import type { RunV3 } from './core-types.ts';

const yearStarts = [1, 5, 10, 15, 21, 27, 33, 38];
export const DEMO_START_SLICE = yearStarts[1];

export function cycleOfV3(slice: number): number {
  return yearStarts.reduce((year, start, i) => slice >= start ? i + 1 : year, 1);
}

// About five slices make a year. Writers read spans, not calendar numbers, so
// months of unrecorded daily life stay between two remembered scenes.
export function elapsedLabel(now: number, then: number): string {
  const gap = now - then;
  return gap <= 0 ? '这一季' : gap <= 2 ? '前阵子' : gap <= 5 ? '大半年前' : gap <= 10 ? '一两年前' : '好几年前';
}
// Verbatim lines stay in the default view only while they are recent.
export const isRecentSlice = (now: number, then: number) => now - then <= 2;

type Supply = Pick<RunV3, 'cycle' | 'air' | 'inspirationCarried' | 'inspirationBonus'>;

export function inspirationSupply(run: Supply): number {
  if (run.cycle >= 7) return run.inspirationBonus;
  return run.inspirationCarried + Number(run.cycle >= 4) + run.inspirationBonus + Number(run.air === 'tide');
}

export const validInspirationDelta = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function carryLimit(run: Pick<RunV3, 'research'>): number {
  return run.research.claimed.includes('ether_tuning_fork') ? 2 : 1;
}

export function carryForward(run: RunV3): number {
  return cycleOfV3(run.slice + 1) >= 7 ? 0 : Math.min(carryLimit(run), run.inspiration);
}
