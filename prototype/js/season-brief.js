import { briefOf, cycleOf } from './runtime/game/state.js';

export const pad = n => String(n).padStart(2, '0');

const stages = ['幼体期', '拟态期', '觉知期', '觉知期', '觉知期', '觉知期', '消退期', '归寂期'];
export const stageOf = cycle => stages[cycle - 1];
let yearOf = cycleOf;
export function setSeasonCalendar(calendar) { yearOf = calendar; }
export const yearStamp = slice => 'CYCLE ' + pad(yearOf(slice));
export const seasonStamp = slice => yearStamp(slice) + ' · ' + briefOf(slice).title;

export function briefReading(brief) {
  const m = brief.modifiers;
  if (m.shoreHydMul != null) return { icon: 'still', label: m.shoreHydMul > 1 ? '岸上耗水加剧' : '岸上耗水放缓' };
  if (m.budChargeBonus != null) return { icon: 'tide', label: '星蕾更易充能' };
  if (m.poolRefillBonus != null) return { icon: 'drop', label: '回池更易恢复' };
  return { icon: 'pressure', label: m.pressDelta > 0 ? '心绪易起伏' : m.pressDelta < 0 ? '心绪易平复' : '心绪平稳' };
}

export function briefAtmosphere(brief) {
  return brief.summary.split('，', 1)[0].replace(/。?$/, '。');
}

export const AIRS = [
  { key: 'still', name: '静水恒温', note: '池中润养 · 心绪放松', strength: [3, 1, 1] },
  { key: 'mist', name: '漫雾同居', note: '岸上保湿 · 心绪微扰', strength: [2, 2, 1] },
  { key: 'tide', name: '以太潮汐', note: '灵感充沛 · 心绪激荡', strength: [1, 3, 3] },
];
