import { AIR, changeVitals, climatePressure, cycleOf } from './state.ts';
import { cycleOfV3 } from './season-v3.ts';
import type { PlacedItem, RoomId, RunState } from './state.ts';
import { matchingSeeds } from './web-engine.ts';

export const DESTINATIONS = { street: '法叶街生活区', shoal: '西北迷雾浅滩', institute: '生物研究所本部' };
export const OUTING_MODES = { solo: '独行采买', carry: '提箱同行' };
export type Destination = keyof typeof DESTINATIONS;
export type OutingMode = keyof typeof OUTING_MODES;
export type Outing = { dest: Destination; mode: OutingMode };
export type InstituteYear = 3 | 5 | 7;
export const INSTITUTE_YEARS: readonly InstituteYear[] = [3, 5, 7];
export const SENSE_GLYPHS = { touch: '◆', light: '○', taste: '△', sound: '≈', ether: '✦' };
export const CARRY_MIN = 60;
export const DISTANT_WORD: Record<Destination, string> = { street: 'crowd', shoal: 'sea', institute: 'sky' };

export function checkOuting(s: Readonly<Pick<RunState, 'phase' | 'vitals' | 'cycle'>> & { history: readonly Pick<RunState['history'][number], 'outing' | 'slice'>[] }, mode: OutingMode) {
  const yearOf = 'runIndex' in s ? cycleOfV3 : cycleOf;
  let reason = '';
  if (!Object.hasOwn(OUTING_MODES, mode)) reason = '未知外出模式';
  else if (s.phase !== 'brief' && s.phase !== 'choose') reason = '本季行动已选';
  else if (s.vitals.hydCap < 100) reason = '体力上限收缩，舱门已封';
  else if (mode === 'carry' && s.vitals.hyd < CARRY_MIN) reason = '凝润不足，需先回池补水';
  else if (
    mode === 'carry' &&
    s.history.some((h) => h.outing?.mode === 'carry' && yearOf(h.slice) === s.cycle)
  )
    reason = '本年已提箱远足';
  return { allowed: !reason, reason };
}
const DISTANCE: Record<Destination, { hyd: number; press: number }> = {
  street: { hyd: 41, press: 38 },
  shoal: { hyd: 48, press: 42 },
  institute: { hyd: 44, press: 40 },
};
export function outingCost(s: Readonly<Pick<RunState, 'air' | 'seasonBrief'>>, dest: Destination, mode: OutingMode) {
  if (mode === 'solo') return { hyd: 0, press: 3 };
  const trip = DISTANCE[dest];
  // The portable case retains most of its moisture. Air and seasonal weather still affect the journey.
  const airLoss = 0.8 + AIR[s.air].shore * 0.2;
  return {
    hyd: -Math.round(trip.hyd * airLoss * (s.seasonBrief.modifiers.shoreHydMul ?? 1)),
    press: trip.press,
  };
}
export function outingForecast(s: RunState, dest: Destination, mode: OutingMode) {
  const entered = changeVitals(s, outingCost(s, dest, mode));
  const { hyd: hydAt, press: pressAt } = changeVitals(entered, { press: climatePressure(s) }).vitals;
  return { hyd: hydAt - s.vitals.hyd, press: pressAt - s.vitals.press, hydAt, pressAt };
}
export function instituteYear(s: Readonly<Pick<RunState, 'cycle' | 'slice' | 'institute'>> & { history: readonly Pick<RunState['history'][number], 'slice'>[] }, outing?: Outing | null): InstituteYear | null {
  const yearOf = 'runIndex' in s ? cycleOfV3 : cycleOf;
  const current = INSTITUTE_YEARS.find((y) => y === s.cycle);
  if (
    current &&
    s.institute.reports[current] === null &&
    (outing?.dest === 'institute' || current === 7 || yearOf(s.slice + 1) > current)
  )
    return current;
  // A visitor displaced by another event stays available on subsequent turns.
  return (
    INSTITUTE_YEARS.find(
      (y) =>
        y < s.cycle &&
        s.institute.reports[y] === null &&
        s.history.some((h) => yearOf(h.slice) === y && yearOf(h.slice + 1) > y),
    ) ?? null
  );
}
type Token = {
  templateId: string;
  name: string;
  kind: PlacedItem['kind'];
  room: RoomId;
  tags: string[];
  hostId: string;
  target: string;
};
const stock = (
  templateId: string,
  name: string,
  kind: PlacedItem['kind'],
  room: RoomId,
  hostId: string,
  target: string,
  ...tags: string[]
): Token => ({ templateId, name, kind, room, hostId, target, tags: [target, ...tags] });
const STOCK: Record<Destination, Record<OutingMode, Token[]>> = {
  street: {
    solo: [
      stock('caramel-cup', '法叶街的焦糖布丁', 'taste', 'dining', 'water', 'pudding'),
      stock('silver-spoon', '甜食铺的小银勺', 'touch', 'dining', 'touch', 'spoon'),
      stock('lamp-prism', '橱窗的七色小棱镜', 'light', 'living', 'light', 'prism'),
    ],
    carry: [
      stock('picture-leaf', '街边画家的折页绘本', 'touch', 'living', 'name', 'book'),
      stock('market-bell', '午市的铜铃', 'sound', 'office', 'pulse', 'clock'),
    ],
  },
  shoal: {
    solo: [
      stock('sand-glass', '海浪磨平的碎玻璃', 'touch', 'office', 'glass', 'window', 'glass'),
      stock('shell-chime', '浅滩的贝壳风铃', 'sound', 'pool', 'water', 'shell'),
      stock('tide-mirror', '退潮后留下的水镜', 'light', 'office', 'glass', 'mirror'),
    ],
    carry: [
      stock('ether-sand', '外海带回的以太砂', 'ether', 'support', 'water', 'kin', 'sample'),
      stock('ocean-shell', '留着潮声的深湾螺', 'sound', 'pool', 'water', 'shell'),
    ],
  },
  institute: {
    solo: [
      stock('mimic-sample', '研究所的拟态样片', 'ether', 'support', 'kin', 'mimic', 'sample'),
      stock('clock-key', '值班钟的黄铜钥匙', 'sound', 'office', 'pulse', 'door', 'key'),
      stock('sample-slide', '带刻度的样本玻片', 'light', 'office', 'glass', 'mirror'),
    ],
    carry: [
      stock('twin-sample', '观察井的双生样本', 'ether', 'support', 'water', 'kin', 'sample'),
      stock('field-scope', '屋顶的观天镜片', 'light', 'living', 'light', 'prism'),
    ],
  },
};
const TABLES: Record<RoomId, [number, number, number][]> = {
  pool: [
    [-2.4, 0.9, 0.3],
    [-3.8, 0.9, 0.15],
    [-5.1, 0.9, 0.05],
  ],
  office: [
    [1.3, 0.85, -0.5],
    [0.25, 0.85, -1.2],
    [1.6, 0.85, -2.5],
  ],
  support: [
    [4.8, 0.9, -2.7],
    [3.3, 0.9, -2.6],
    [5.25, 0.9, -1.1],
  ],
  living: [
    [3.4, 0.85, 2.7],
    [2.15, 0.85, 2.2],
    [4.8, 0.85, 2.7],
  ],
  dining: [
    [-3.6, 0.85, 1.9],
    [-2.3, 0.85, 2.35],
    [-4.9, 0.85, 2.25],
  ],
};
function placement(room: RoomId, index: number): [number, number, number] {
  const tables = TABLES[room],
    [x, y, z] = tables[index % tables.length];
  const slot = Math.floor(index / tables.length);
  // The same desk fills outwards from its first anchor before taking a new row.
  return [x + [0, 0.36, -0.36][slot % 3], y, z + Math.floor(slot / 3) * 0.27];
}
export function drawOutingItem(
  dest: Destination,
  mode: OutingMode,
  ctx: { slice: number; heldItems: readonly Pick<PlacedItem, 'templateId' | 'room'>[] },
): PlacedItem {
  const pool = STOCK[dest][mode];
  const count = (key: string) => ctx.heldItems.filter((i) => i.templateId === key).length;
  const template = pool.reduce((a, b) => (count(a.templateId) <= count(b.templateId) ? a : b));
  const { templateId, name, kind, room, tags } = template;
  const id = dest + '-' + mode + '-' + ctx.slice + '-' + (ctx.heldItems.length + 1);
  return {
    id,
    templateId,
    name,
    kind,
    room,
    tags: [...tags],
    dest,
    mode,
    slice: ctx.slice,
    at: placement(room, ctx.heldItems.filter((i) => i.room === room).length),
  };
}
export function itemSeed(item: PlacedItem) {
  const template =
    item.dest && item.mode && STOCK[item.dest][item.mode].find((t) => t.templateId === item.templateId);
  return template ? { hostId: template.hostId, nodeId: template.target } : null;
}
export function catalystFor(s: RunState, room: RoomId, id?: string) {
  const candidates = s.items.filter((i) => i.room === room && (!id || i.id === id));
  for (const item of candidates) {
    const seed = matchingSeeds(s.web, { room, item })[0];
    if (seed) return { item, seed };
  }
  return null;
}
