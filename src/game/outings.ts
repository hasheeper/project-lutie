import { pressBand } from './readings.ts';
import { cycleOfV3, seasonRoll } from './season-v3.ts';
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
  else if (current && mode === 'carry') reason = '当前仅支持独行采买';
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
const legacyStock: Record<Destination, Record<OutingMode, Token[]>> = {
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
type Keepsake = Token & { note: string; lutieSense: string; aliases: string[] };
function keepsake(templateId: string, name: string, kind: Token['kind'], room: RoomId,
    hostId: string, target: string, aliases: string[], note: string, lutieSense: string): Keepsake {
  return { ...stock(templateId, name, kind, room, hostId, target), aliases, note, lutieSense };
}

// Fixed catalogue and both voices from the approved content inventory §1.6.
export const soloStock: Record<Destination, Keepsake[]> = {
  street: [
    keepsake('caramel-cup', '法叶街的焦糖布丁', 'taste', 'dining', 'water', 'pudding', ['焦糖布丁'],
      '牛皮纸袋里揣回来的小瓷杯，还留着一点炉温。还没碰上去，琥珀色的面就先晃起来了。',
      '未入口就浮着暖香，融进去时，胸口的蓝绿微光会跟着泛开一小团琥珀晕。'),
    keepsake('silver-spoon', '亮面长柄银茶勺', 'touch', 'dining', 'touch', 'spoon', ['银勺', '小勺', '银茶勺', '长柄银茶勺'],
      '擦得发亮的长柄银茶勺，刚碰上去冰凉凉的。凑近勺窝一瞧，映出的脸会整个倒过来。',
      '刚碰着冰凉，捂一会儿就沾暖；勺窝里藏着一个倒过来的发光小影子。'),
    keepsake('lamp-prism', '橱窗的切面小棱镜', 'light', 'living', 'light', 'prism', ['切面小棱镜', '小棱镜', '七色小棱镜', '棱镜'],
      '不过拇指大小的透明切面玻璃，平日看着毫不起眼。迎着窗光轻轻一转，墙角就会游出彩虹来。',
      '静着几乎看不见；一转起来，墙上便游出一团团带着冷暖的小光晕。'),
    keepsake('picture-leaf', '街边画家的折页绘本', 'touch', 'living', 'name', 'book', ['折页绘本', '绘本'],
      '巴掌大的水彩折页本，边角有点被海风吹翘了。一页页拉展开，全是没亲眼见过的大雪与远方。',
      '指尖贴上去微涩吸水，一页页展开，尽是大片没见过的白与蓝。'),
    keepsake('music-box', '木壳发条八音盒', 'sound', 'office', 'pulse', 'clock', ['发条八音盒', '八音盒'],
      '旧货摊里淘来的巴掌大木壳八音盒，上紧发条能转半分钟，尾音总拖得慢悠悠的。',
      '贴在桌沿时，一阵细细酥酥的震动顺着指尖钻进来，一拍接一拍，最后慢慢停住。'),
    keepsake('moisture-blanket', '细织保水小薄毯', 'touch', 'bedroom', 'touch', 'warmth', ['保水小薄毯', '小薄毯', '薄毯'],
      '街角布铺挑回来的细密小薄毯，摸着凉滑柔软，沾点水气也不会沉甸甸地往下坠。',
      '贴在膜面上居然不吸水，裹严实了，床边的干空气就钻不进来了。'),
  ],
  shoal: [
    keepsake('ocean-shell', '留着潮声的深湾螺', 'sound', 'pool', 'water', 'shell', ['深湾螺', '海螺'],
      '退潮时在礁石缝里捡到的旋纹海螺。把开口贴近耳边，好像真把一小截远海留在了里面。',
      '贴近伞缘时，壳里传来很远很慢的低沉震动，像收不回去的潮拍。'),
    keepsake('ether-sand', '封着海水的潮光星砂瓶', 'ether', 'support', 'water', 'salt', ['星砂瓶', '潮光星砂瓶'],
      '软木塞小玻璃瓶里封着一小汪外海海水和细碎星砂，轻轻一摇，冷青微光便慢悠悠飘散开。',
      '一靠近，体内的光就忍不住跟着明灭；沾一滴瓶里的水，沉甸甸带着熟人似的远海气。'),
    keepsake('glass-float', '套着旧麻绳的玻璃浮球', 'touch', 'pool', 'water', 'float', ['玻璃浮球', '浮球'],
      '礁石边捡到的淡绿玻璃浮球，外面还套着一圈被海盐泡发白的旧麻绳，摇起来里头空荡荡的。',
      '按进水底一松手，它就急匆匆顶回水面晃个不停，像团怎么也不肯沉下去的透明泡泡。'),
    keepsake('drift-bottle', '封着蜡塞的雾海漂流瓶', 'touch', 'office', 'light', 'sea', ['雾海漂流瓶', '漂流瓶'],
      '搁在湿沙上的厚底漂流瓶，木塞还封着半截暗红旧蜡，隔着发雾的瓶壁能看见一小卷晕开墨痕的纸。',
      '瓶身被海浪磨得毛茸茸的，抱在怀里凉沉沉，像替谁攥着没说完的远方话。'),
    keepsake('nacre-shell', '泛着冷光的天然母贝壳', 'light', 'wetdeck', 'glass', 'mirror', ['母贝壳', '天然母贝壳'],
      '礁石缝里撬出来的厚实母贝壳，外皮灰扑扑不起眼，翻过来内壁却流着一层青蓝冷光。',
      '壳里泛着的光色竟跟自己的发梢很像；盛一汪清水进去，便能映出晃晃悠悠的影子。'),
  ],
  institute: [
    keepsake('field-scope', '前辈退役的单筒望远镜', 'light', 'living', 'light', 'sky', ['单筒望远镜', '望远镜'],
      '研究所屋顶退下来的旧黄铜单筒望远镜，镜筒磨得发亮，抽开时带着轻微的阻尼声。',
      '凑近镜口那一刻，雾海远处一直糊成光斑的灯火，忽然长出了清晰的边。'),
    keepsake('storm-glass', '会随晴雨落雪的气象风暴瓶', 'ether', 'office', 'water', 'wind', ['气象风暴瓶', '风暴瓶'],
      '前辈桌角转赠的水滴形厚玻璃风暴瓶，嵌在旧黄铜底座上。密封瓶内盛着随冷暖析出结晶的樟脑溶液，天暖澄澈如水，降温或遇凉便会凝出蕨叶与雪羽般的白霜缓缓飘落。',
      '圆润冰凉的厚玻璃里浮着细碎白羽，靠着暖灯那侧会悄悄化进水里，贴上自己微凉的指尖反而又凝出一小簇细雪。'),
    keepsake('sound-box', '采集海岸声响的便携旧录声匣', 'sound', 'office', 'pulse', 'echo', ['旧录声匣', '录声匣'],
      '前辈跑海岸采声时退下来的袖珍黄铜录声匣，拨开铜扣，里头还留着一段低沉的远海雾笛。',
      '把掌心贴在微震的木壳上，那些早已散进海风里的低响，居然还安安静静留在盒子里。'),
    keepsake('thermo-card', '随体温变色的以太热敏卡', 'touch', 'support', 'kin', 'mimic', ['以太热敏卡', '热敏卡'],
      '研究所测温用的旧热敏显色卡，平日漆黑一片，温热手掌贴上去就会晕开一团流转的蓝金光印。',
      'Yuma 一按就亮成一片，可自己凉凉的掌心贴上去，只肯慢吞吞浮出一圈极淡的青边。'),
    keepsake('herbarium-press', '压着山花与海藻的旧标本夹', 'touch', 'living', 'name', 'years', ['标本夹', '旧标本夹'],
      '用麻绳系着的旧腊纸标本夹，翻开来，几枚多年前的山花与细海藻依然平平整整留着淡色。',
      '干透的叶脉脆得像一碰就会碎，却安安静静留住了离开水之前当年的样子。'),
    keepsake('magnifying-glass', '黄铜圆柄放大镜', 'light', 'office', 'light', 'glint', ['圆柄放大镜', '放大镜'],
      '旧木抽屉里翻出来的黄铜柄放大镜，镜片厚实澄亮，凑近纸页，细小的笔触与纹理便一下铺展开。',
      '平时糊成细线的小字忽然清清楚楚浮了出来；对着灯一晃，桌面还会聚出一颗滚烫似的小亮斑。'),
    keepsake('waterproof-marker', '水下耐水记号笔', 'touch', 'office', 'glass', 'mark', ['耐水记号笔', '水写记号笔', '水下记号笔', '耐水画笔', '记号笔'],
      '海洋生物研究用的水下耐水记号笔，笔身缠着防滑胶圈。隔着水直接写在露缇那侧的池壁玻璃或潮湿卡纸上也不会化开，想换画时拿湿布用力擦就能清干净。',
      '笔尖贴上水下玻璃或湿纸面居然不会被水冲散，滑过的地方会留下一道清楚的细线，隔着玻璃也能直接画给 Yuma 看。'),
  ],
};
const templates = new Map(Object.values(soloStock).flat().map(t => [t.templateId, t]));
const retired = new Map(Object.values(legacyStock).flatMap(modes => [...modes.solo,...modes.carry]).map(t => [t.templateId,t]));
type ItemRef = Pick<PlacedItem, 'templateId' | 'templateVersion'>;

// Same IDs on the original sand sample and field lens refer to different stars.
export function itemTemplate(ref?: string | ItemRef) {
  const id = typeof ref === 'string' ? ref : ref?.templateId;
  if (!id) return;
  const current = templates.get(id);
  const old = retired.get(id);
  if (current && (typeof ref === 'string' || ref?.templateVersion === 2 || !old || current.target === old.target)) {
    return {...current, sensory:current.lutieSense};
  }
  if (old) return {...old, note:'', lutieSense:sensory[id], sensory:sensory[id], aliases:itemAliases[id] ?? []};
}

export function itemTarget(item: Pick<PlacedItem, 'templateId' | 'templateVersion' | 'linkedNodeId'>) {
  return itemTemplate(item)?.target ?? item.linkedNodeId;
}

const extraDestinations: Partial<Record<RoomId, readonly string[]>> = {
  wetdeck: ['shell-chime', 'ocean-shell', 'tide-mirror', 'glass-float', 'ether-sand', 'sound-box', 'waterproof-marker'],
  pool: ['ether-sand', 'sound-box', 'waterproof-marker'],
  bedroom: ['lamp-prism', 'picture-leaf', 'field-scope', 'herbarium-press'],
  living: ['drift-bottle', 'storm-glass', 'magnifying-glass', 'waterproof-marker'],
  dining: ['waterproof-marker'],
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
  return (mode === 'solo' ? soloStock[dest] : legacyStock[dest][mode]).some((entry) => !held.has(entry.templateId));
}
const destinationSeed: Record<Destination, number> = { street: 1, shoal: 2, institute: 3 };

export function drawOutingItem(
  dest: Destination,
  mode: OutingMode,
  ctx: { slice: number; runIndex?: number; heldItems: readonly Pick<PlacedItem, 'templateId' | 'room'>[] },
): PlacedItem {
  const pool = mode === 'solo' ? soloStock[dest] : legacyStock[dest][mode];
  const counts = pool.map(entry => ctx.heldItems.filter(item => item.templateId === entry.templateId).length);
  const minimum = Math.min(...counts);
  const candidates = pool.filter((_, index) => counts[index] === minimum);
  const runIndex = ctx.runIndex ?? 1;
  const firstStreet = mode === 'solo' && runIndex === 1 && dest === 'street' && counts.every(count => count === 0);
  const pudding = firstStreet ? candidates.find(entry => entry.templateId === 'caramel-cup') : undefined;
  const roll = seasonRoll(runIndex, ctx.slice, destinationSeed[dest], ctx.heldItems.length);
  const template = pudding ?? candidates[mode === 'carry' ? 0 : roll % candidates.length];
  const { templateId, name, kind, room, tags } = template;
  const id = dest + '-' + mode + '-' + ctx.slice + '-' + (ctx.heldItems.length + 1);
  return {
    id,
    ...(mode === 'solo' && {source:'outing', templateVersion:2}),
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
  const template = itemTemplate(item);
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
