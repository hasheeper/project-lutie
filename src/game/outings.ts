import { pressBand } from './readings.ts';
import { cycleOfV3 } from './season-v3.ts';
import { AIR, changeVitals, climatePressure, cycleOf } from './state.ts';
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
export const SOLO_PER_YEAR = 2;
export const DISTANT_WORD: Record<Destination, string> = { street: 'crowd', shoal: 'sea', institute: 'sky' };

export function carrierUnlocked(state: {
  cycle: number;
  firstSolo?: string;
  recognitions?: readonly { itemId: string }[];
  items?: readonly { id?: string; mode?: OutingMode }[];
}) {
  return state.cycle >= 3 && state.cycle < 7 && state.firstSolo === 'completed' &&
    !!state.recognitions?.some(entry => state.items?.some(item => item.mode && item.id === entry.itemId));
}

export function checkOuting(
  s: Readonly<Pick<RunState, 'phase' | 'vitals' | 'cycle'>> & {
    slice?: number;
    firstSolo?: string;
    recognitions?: readonly { itemId: string }[];
    history: readonly Pick<RunState['history'][number], 'outing' | 'slice'>[];
    items?: readonly (Pick<PlacedItem, 'mode' | 'slice'> & { id?: string })[];
  },
  mode: OutingMode,
) {
  const current = 'runIndex' in s;
  const yearOf = current ? cycleOfV3 : cycleOf;
  let reason = '';
  if (!Object.hasOwn(OUTING_MODES, mode)) reason = '未知外出模式';
  else if (s.phase !== 'brief' && s.phase !== 'choose') reason = '本季行动已选';
  else if (!current && s.vitals.hydCap < 100) reason = '体力上限收缩，舱门已封';
  else if (current && mode === 'carry' && s.cycle >= 7) reason = '退潮期只宜独行采买';
  else if (current && mode === 'carry' && !carrierUnlocked(s)) {
    reason = '便携黄铜水箱需进入第 3 年、完成初次独行重逢并在房内认出一件外带信物';
  }
  else if (mode === 'solo') {
    const band = pressBand(s.vitals);
    const soloSlices = new Set<number>();
    for (const h of s.history) if (h.outing?.mode === 'solo') soloSlices.add(h.slice);
    for (const item of s.items ?? []) if (item.mode === 'solo' && item.slice != null) soloSlices.add(item.slice);
    if (band === 'strained' || band === 'overload') reason = '她眼下心绪太紧，暂不宜独自出门';
    else if (s.slice != null && soloSlices.has(s.slice)) reason = '本季已独自外出采买';
    else if ([...soloSlices].filter((slice) => yearOf(slice) === s.cycle).length >= SOLO_PER_YEAR)
      reason = '本年独行采买已满两次';
  } else if (!current && mode === 'carry' && s.vitals.hyd < CARRY_MIN) reason = '凝润不足，需先回池补水';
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
  if (mode === 'solo') return { hyd: 0, press: 8 };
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
  const settled = mode === 'solo' ? entered : changeVitals(entered, { press: climatePressure(s) });
  const { hyd: hydAt, press: pressAt } = settled.vitals;
  return { hyd: hydAt - s.vitals.hyd, press: pressAt - s.vitals.press, hydAt, pressAt };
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
      stock('lamp-prism', '橱窗的切面小棱镜', 'light', 'living', 'light', 'prism'),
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
const sensory: Record<string, string> = {
  'caramel-cup':'浅杯里琥珀色的一层，轻碰就晃，有微甜的焦香',
  'silver-spoon':'细柄末端凹下去，凉凉的表面盛着一小片光',
  'lamp-prism':'透明硬片转动时，墙角泛出游走的冷暖彩晕',
  'picture-leaf':'薄片一层叠一层，展开时露出一块块颜色',
  'market-bell':'垂着的小金属壳一动便发出清脆的短音',
  'sand-glass':'半透明的淡色碎片，边缘摸起来很圆滑',
  'shell-chime':'一串浅色薄片轻碰，声音细细地散开',
  'tide-mirror':'浅浅的亮面随视线一晃，映出反向的影子',
  'ether-sand':'松散微粒间有点点冷光，靠近时明暗交替',
  'ocean-shell':'弯曲的硬壳有一个开口，凑近能听见很远的低响',
  'mimic-sample':'薄膜的轮廓随周围的颜色轻轻变化',
  'clock-key':'金黄色的小件边缘有齿，转动时轻响一声',
  'sample-slide':'窄而透明的片上，细线一格一格排列',
  'twin-sample':'两团微亮的东西隔着薄壁相互闪动',
  'field-scope':'圆片边缘冰凉，透过去看，远处的亮点大了些',
};
const itemAliases: Record<string, string[]> = {
  'caramel-cup':['焦糖布丁'], 'silver-spoon':['银勺','小勺'], 'lamp-prism':['切面小棱镜','小棱镜','七色小棱镜'],
  'picture-leaf':['折页绘本'], 'market-bell':['铜铃'], 'sand-glass':['碎玻璃'], 'shell-chime':['贝壳风铃'],
  'tide-mirror':['水镜'], 'ether-sand':['以太砂'], 'ocean-shell':['深湾螺'], 'mimic-sample':['拟态样片'],
  'clock-key':['黄铜钥匙'], 'sample-slide':['样本玻片'], 'twin-sample':['双生样本'], 'field-scope':['观天镜片'],
};
const templates = new Map(Object.values(STOCK).flatMap(modes => [...modes.solo,...modes.carry]).map(t => [t.templateId,t]));
export function itemTemplate(id?: string) {
  const template = id && templates.get(id);
  return template ? {...template, sensory:sensory[template.templateId], aliases:itemAliases[template.templateId] ?? []} : undefined;
}
const extraDestinations: Partial<Record<RoomId, readonly string[]>> = {
  wetdeck: ['shell-chime', 'ocean-shell', 'tide-mirror'],
  bedroom: ['lamp-prism', 'picture-leaf', 'field-scope'],
};

export function canCarryItem(item: { room?: unknown; templateId?: unknown } | undefined, room: unknown) {
  if (!item || typeof room !== 'string') return false;
  if (item.room === room) return true;
  return typeof item.templateId === 'string' && Object.hasOwn(extraDestinations, room)
    && extraDestinations[room as RoomId]!.includes(item.templateId);
}

const TABLES: Record<RoomId, [number, number, number][]> = {
  wetdeck: [[-2.30, 0.73, 0.175]],
  bedroom: [[5.82, 0.60, 2.66]],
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
export function placement(room: RoomId, index: number): [number, number, number] {
  const tables = TABLES[room],
    [x, y, z] = tables[index % tables.length];
  const slot = Math.floor(index / tables.length);
  // The same desk fills outwards from its first anchor before taking a new row.
  return [x + [0, 0.36, -0.36][slot % 3], y, z + Math.floor(slot / 3) * 0.27];
}
export function hasUncollectedOutingItem(
  dest: Destination,
  mode: OutingMode,
  heldItems: readonly Pick<PlacedItem, 'templateId'>[],
): boolean {
  const held = new Set(heldItems.map((item) => item.templateId));
  return STOCK[dest][mode].some((entry) => !held.has(entry.templateId));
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
  const candidates = s.items.filter((i) => id ? i.id === id && canCarryItem(i, room) : i.room === room);
  for (const item of candidates) {
    const seed = matchingSeeds(s.web, { room, item })[0];
    if (seed) return { item, seed };
  }
  return null;
}
