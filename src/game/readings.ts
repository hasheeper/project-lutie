import type { Fullness, Loop, Membrane, Reading, Spectrum, Stability, Texture } from './core-types.ts';
import { dimensionCount, dominantAxis, effectiveMask, EPS, isMind } from './spectrum.ts';
import type { Vitals } from './state.ts';

type HydReading = Readonly<Pick<Vitals, 'hyd' | 'hydCap'>>;
type PressReading = Readonly<Pick<Vitals, 'press' | 'pressCap'>>;
export type HydBand = 'critical' | 'parched' | 'steady' | 'brim';
export type PressBand = 'calm' | 'lively' | 'strained' | 'overload';
type Level = 0 | 1 | 2 | 3;

/** Perceived fullness uses the available vessel. Shore access has its own game rule. */
export function hydBand({ hyd, hydCap }: HydReading): HydBand {
  if (hyd <= Math.min(20, hydCap * 0.25)) return 'critical';
  const fill = hyd / hydCap;
  if (fill < 0.4) return 'parched';
  if (fill < 0.7) return 'steady';
  return 'brim';
}

export function pressBand({ press, pressCap }: PressReading): PressBand {
  if (press >= pressCap) return 'overload';
  if (press >= Math.min(pressCap - 10, pressCap * 0.75)) return 'strained';
  if (press < pressCap * 0.4) return 'calm';
  return 'lively';
}

/** A gain and a loss of the same size move the same number of beads. */
export function magnitude(delta: number, cap: number): Level {
  const share = Math.abs(delta) / cap;
  if (share < 0.03) return 0;
  if (share < 0.12) return 1;
  if (share < 0.28) return 2;
  return 3;
}

export function fragility(cap: number): Level {
  if (cap >= 100) return 0;
  if (cap >= 70) return 1;
  if (cap >= 40) return 2;
  return 3;
}

// Each row reads from left to right: falling, unchanged, rising.
const hydWords = {
  critical: ['近乎干涸', '近乎干涸', '近乎干涸'],
  parched: ['皮肤发紧', '体表微干', '体表微干'],
  steady: ['体表微干', '水分如常', '体表微润'],
  brim: ['通体润泽', '通体润泽', '通体润泽'],
} as const;
const pressWords = {
  calm: ['心绪安宁', '心绪安宁', '心绪安宁'],
  lively: ['心绪渐稳', '一如往常', '略显躁动'],
  strained: ['心绪紧绷', '心绪紧绷', '濒临过载'],
  overload: ['意识过载', '意识过载', '意识过载'],
} as const;

export const phrase = {
  hyd(before: Pick<HydReading, 'hyd'>, after: HydReading) {
    return hydWords[hydBand(after)][1 + Math.sign(after.hyd - before.hyd)];
  },
  press(before: Pick<PressReading, 'press'>, after: PressReading) {
    return pressWords[pressBand(after)][1 + Math.sign(after.press - before.press)];
  },
};

export const hydLabels = { brim: '充盈', steady: '适中', parched: '偏干', critical: '将竭' } as const;
export const pressLabels = { calm: '安宁', lively: '活跃', strained: '紧绷', overload: '过载' } as const;

export function changeReading(kind: 'hyd' | 'press', delta: number, cap: number) {
  const level = magnitude(delta, cap);
  const gain = kind === 'hyd' ? delta > 0 : delta < 0;
  const words = kind === 'hyd'
    ? (gain ? ['略有回复', '有所回复', '大量回复'] : ['略有消耗', '明显消耗', '大量消耗'])
    : (gain ? ['稍有平复', '渐趋平静', '大幅平复'] : ['略有起伏', '明显起伏', '剧烈起伏']);
  const tone = level === 0 ? 'still' : gain ? 'gain' : 'cost';
  return { level, tone, label: level ? words[level - 1] : '持平' } as const;
}

export function chargeReading(charge: number, required: number) {
  if (charge >= required) return '已就绪';
  if (charge <= 0) return '待充能';
  return charge / required >= 0.7 ? '将满' : '充能中';
}

export function readFullness(spectrum: Spectrum): Reading<Fullness> {
  const fill = 1 - spectrum.empty;
  if (fill + EPS >= 1) return { kind: 'full', label: '圆满饱和' };
  if (fill + EPS >= .4) return { kind: 'filling', label: '渐趋丰盈' };
  return { kind: 'hollow', label: '初生空廓' };
}

export function readTexture(spectrum: Spectrum): Reading<Texture> {
  if (isMind(spectrum)) return { kind: 'mind', label: '心智觉醒' };
  const axes = dimensionCount(effectiveMask(spectrum));
  if (axes === 3) return { kind: 'triple', label: '三界贯通' };
  if (axes === 2) return { kind: 'blended', label: '二元交融' };
  if (spectrum.empty >= 1 - EPS) return { kind: 'unformed', label: '质地未定' };
  const axis = dominantAxis(spectrum);
  if (axis === 'm') return { kind: 'latent_mind', label: '心智未凝' };
  return axis === 'p' ? { kind: 'perception', label: '纯粹感官' } : { kind: 'knowledge', label: '纯粹知识' };
}

export function readStability(reinforcement: number): Reading<Stability> {
  if (reinforcement + EPS >= 7) return { kind: 'rooted', label: '深植于心' };
  if (reinforcement + EPS >= 3) return { kind: 'steady', label: '清晰稳固' };
  return { kind: 'flickering', label: '微弱摇曳' };
}

export function readMembrane(loop: Loop, catalyzed = false): Membrane {
  const meanBar = catalyzed ? 3.4 : 4;
  const minBar = catalyzed ? 1.8 : 2;
  if (loop.mean + EPS >= meanBar && loop.minimum + EPS >= minBar) return 'ready';
  return Math.min(loop.mean / meanBar, loop.minimum / minBar) + EPS >= .7 ? 'brewing' : 'none';
}

const seasonalNotes: Readonly<Record<string, string>> = {
  'warm-current': '南侧浅层回暖，在岸上时水分流失减缓。',
  'cold-front': '冷风越过通风塔，在岸上时更容易失水。',
  'deep-pressure': '水柱上移，意识压力随水势升高。',
  'ether-surge': '银光随潮头经过，以太流更活跃。',
  fog: '雾水贴近海岸，在岸上也能多留一会儿。',
  supply: '新滤芯到港，舱内压力有所缓和。',
  rain: '观测井蓄满了雨，回池时凝润恢复更快。',
  'calm-sea': '海面长时间平静，舱内压力也逐渐放缓。',
};

export const readSeasonNote = (id: string, fallback: string) => seasonalNotes[id] ?? fallback;
