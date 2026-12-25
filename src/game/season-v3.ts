import type { RunV3 } from './core-types.ts';

const yearStarts = [1, 5, 10, 15, 21, 27, 33, 38];
export const DEMO_START_SLICE = yearStarts[1];
export const TOTAL_SLICES = 42;
export const WANING_START_SLICE = yearStarts[6];
export const TOTAL_TIDES = TOTAL_SLICES - WANING_START_SLICE + 1;

// Replaying a branch must give the same cue and the same purchase as its preview.
export function seasonRoll(runIndex: number, slice: number, a: number, b: number): number {
  let h = ((runIndex * 73856093) ^ (slice * 19349663) ^ (a * 83492791) ^ (b * 2654435761)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function cycleOfV3(slice: number): number {
  return yearStarts.reduce((year, start, i) => slice >= start ? i + 1 : year, 1);
}

export function cycleEndSlice(cycle: number): number {
  return cycle < yearStarts.length ? yearStarts[cycle] - 1 : TOTAL_SLICES;
}

export type TimelineTransition = 'none' | 'next_year' | 'enter_waning' | 'enter_final_year' | 'enter_finale';

export interface SliceTimeline {
  cycle: number;
  slice: number;
  totalSlices: number;
  yearSlice: number;
  yearLength: number;
  remainingInYear: number;
  remainingInRun: number;
  tideIndex: number | null;
  totalTides: number;
  nextCycle: number | null;
  transition: TimelineTransition;
  progressLabel: string;
  stageLabel: string;
  nextTransition: string | null;
}

export function sliceTimeline(rawSlice: number): SliceTimeline {
  const slice = Math.max(1, Math.min(TOTAL_SLICES, Math.trunc(rawSlice) || 1));
  const cycle = cycleOfV3(slice);
  const start = yearStarts[cycle - 1];
  const end = cycle < yearStarts.length ? yearStarts[cycle] - 1 : TOTAL_SLICES;
  const yearLength = end - start + 1;
  const yearSlice = slice - start + 1;
  const remainingInYear = end - slice;
  const remainingInRun = TOTAL_SLICES - slice;
  const tideIndex = slice >= WANING_START_SLICE ? slice - WANING_START_SLICE + 1 : null;
  const nextCycle = slice < TOTAL_SLICES ? cycleOfV3(slice + 1) : null;
  const transition: TimelineTransition =
    slice === TOTAL_SLICES ? 'enter_finale'
    : nextCycle !== null && nextCycle !== cycle
      ? (nextCycle === 7 ? 'enter_waning' : nextCycle === 8 ? 'enter_final_year' : 'next_year')
      : 'none';
  const progressLabel = `第 ${cycle} 年 · 本年第 ${yearSlice}/${yearLength} 季（全剧 ${slice}/${TOTAL_SLICES}）`;
  const stageLabel =
    transition === 'enter_finale' ? `退潮终章 · 全剧最后一季（第 ${tideIndex}/${TOTAL_TIDES} 潮）`
    : transition === 'enter_waning' ? '盛放期尾声 · 成长期最后一季'
    : transition === 'enter_final_year' ? `退潮初起 · 第 ${tideIndex}/${TOTAL_TIDES} 潮（第 7 年最后一季）`
    : cycle === 8 ? `终年退潮（第 ${tideIndex}/${TOTAL_TIDES} 潮，全剧余 ${remainingInRun} 季）`
    : cycle === 7 ? `退潮初起（第 ${tideIndex}/${TOTAL_TIDES} 潮）`
    : cycle === 6 ? '成长盛放期（成长期最后一年，下一年将入退潮）'
    : cycle >= 4 ? (remainingInYear === 0 ? `成长盛放期 · 第 ${cycle} 年末` : '成长盛放期')
    : cycle === 3 ? (remainingInYear === 0 ? '成长初期 · 第 3 年末' : '成长初期')
    : remainingInYear === 0 ? `初入观察舱 · 第 ${cycle} 年末` : '初入观察舱';
  const nextTransition =
    transition === 'enter_finale'
      ? '本季是全剧最后一个切面（不存在切面 43），季末落盘后直接进入凝晶终局。'
    : transition === 'enter_waning'
      ? '下一季（切面 33）将跨入第 7 年退潮期：十潮开启、水分与压力上限缩至 85 且底压重算、不再升职主星、灵感不结转。'
    : transition === 'enter_final_year'
      ? '下一季（切面 38）将跨入第 8 年终年（全剧仅余最后 5 季 / 第 6～10 潮），凝胶稀释与失词将进一步加深。'
    : transition === 'next_year' && nextCycle !== null
      ? `下一季（切面 ${slice + 1}）将跨入第 ${nextCycle} 年。`
    : null;
  return {
    cycle, slice, totalSlices: TOTAL_SLICES, yearSlice, yearLength, remainingInYear, remainingInRun,
    tideIndex, totalTides: TOTAL_TIDES, nextCycle, transition, progressLabel, stageLabel, nextTransition,
  };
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

// Both versions of the 0.5 save reader check the gross supply against the ledger.
// On alternate growth seasons, debit the base point once at opening. Restored
// seasons keep their recorded balance, including across air changes.
export function openingInspirationDebit(slice: number) {
  const cycle = cycleOfV3(slice);
  return Number(cycle >= 4 && cycle < 7 && slice % 2 === 0);
}

export const validInspirationDelta = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function carryLimit(run: Pick<RunV3, 'research'>): number {
  return run.research.claimed.includes('ether_tuning_fork') ? 2 : 1;
}

export function carryForward(run: RunV3): number {
  return cycleOfV3(run.slice + 1) >= 7 ? 0 : Math.min(carryLimit(run), run.inspiration);
}
