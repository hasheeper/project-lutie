import type {
  FirstImpression, NurseryEvidence, NurseryMemory, NurseryOrigin, NurserySelection, NurseryTemperature, NurseryTrace, RunV3,
} from './core-types.ts';
import { placement, soloStock } from './outings.ts';
import type { PlacedItem } from './state.ts';

export function objectSensation(decorId: string) {
  return sensations[decorId][2];
}

export const durableItems = Object.values(soloStock).flat().filter(item => item.templateId !== 'caramel-cup');

export function inheritedItem(id: string): PlacedItem | undefined {
  const item = durableItems.find(entry => entry.templateId === id);
  if (!item) return;
  const { templateId, name, kind, room, tags } = item;
  return {
    id: 'nursery-keepsake', source: 'nursery', templateId, templateVersion: 2,
    name, kind, room, tags: [...tags], slice: 5, at: placement(room, 0), originLabel: '缸边的旧物',
  };
}

// Only sensory phrases cross the initialization boundary. An answer can select
// amongst observations but cannot supply new facts, item names or game effects.
const sensations: Record<string, [string, string, string]> = {
  pebble: ['滑溜溜', '圆滑', '圆圆的边，碰上去滑开了。'],
  shard: ['碎亮', '一闪闪', '亮光碎成几小片，挪到另一边。'],
  ring: ['低颤', '嗡嗡', '一圈很低的颤动，贴着水传来。'],
  'silver-spoon': ['凉滑', '慢慢暖', '滑滑的，先凉，贴久了一点点暖起来。'],
  'lamp-prism': ['彩晕', '游光', '转一下，几团不同颜色的亮斑跟着游动。'],
  'picture-leaf': ['微涩', '沙沙', '一层接一层，蹭过去有一点涩。'],
  'music-box': ['越来越慢', '渐慢的颤', '细颤一拍一拍，越来越慢，最后停住。'],
  'moisture-blanket': ['软软贴住', '挂水', '软软的一层贴过来，水没有离开。'],
  'ocean-shell': ['远远的响', '低回', '里面有很低、很远的潮声。'],
  'ether-sand': ['闪闪沉落', '细光', '细亮点一起沉下去，里面也跟着亮。'],
  'glass-float': ['往上顶', '弹回来', '往下压，松手便顶了回来。'],
  'drift-bottle': ['毛茸茸', '凉沉沉', '凉沉沉的，边缘磨得毛茸茸。'],
  'nacre-shell': ['流光', '冷亮', '弯弯的亮面里有一层会流动的颜色。'],
  'field-scope': ['清亮', '亮边', '远处的光点忽然有了清楚的边。'],
  'storm-glass': ['细雪', '凉白', '冷凉的一侧结出一点羽毛似的白。'],
  'sound-box': ['长长的响', '低鸣', '低低的响动贴过来，拖了很长一段。'],
  'thermo-card': ['微温', '温温变色', '贴住的地方微微变了颜色。'],
  'herbarium-press': ['薄脆', '干干的', '很薄很干，一碰便发出细响。'],
  'magnifying-glass': ['聚亮', '一点热', '光聚成一点，小小的，却有一点热。'],
  'waterproof-marker': ['细细一道', '滑过', '尖尖的地方滑过去，留下水冲不散的一道。'],
};

const sandFacts: Record<string, string> = {
  white: '底下软软地拢住了。', basalt: '碰到硬面，扁了一下又弹回。', ether: '里面暗了，下面的细光还亮了一会儿。',
};
const waterFacts: Record<string, string> = {
  bay: '绕回来的水贴成一圈，颤动慢慢平了。', shoal: '一层暖光贴在近侧，沿着膜铺开。',
  well: '外面散尽了，里面隔了一拍又亮起来。', tide: '第二股水到了，收住伞，跟上了。',
};
const gestureFacts: Record<string, string> = {
  palm: '一片掌影停住，伞贴了过去。', knock: '响了两下，转过去，吐出两颗小泡。',
  lamp: '暖光挪了过来，停在亮边。', watch: '外面安静了，自己先靠过去。',
};

export const nurseryDirection = '只依本次列出的感官事实。选一个短词 word、一到两条实际证据的键 evidence、其中一条作为今后再遇到的 trigger。不要解释来历或补写故事。';
export const emptyTrace: NurseryTrace = { touched: false, absorbed: false, answered: false };

// Seconds after the bell is free to swim and after it reaches the stimulus.
export const rhythms = {
  19: { name: '微凉', wait: .90, linger: .80, sensation: '先缩一下，隔一会儿才又探出来。' },
  20: { name: '恒温', wait: .35, linger: 1.20, sensation: '那边刚一动，就跟过去了。' },
  21: { name: '微暖', wait: .60, linger: 1.80, sensation: '贴住了，好一会儿才慢慢松开。' },
} as const satisfies Record<NurseryTemperature, { name: string; wait: number; linger: number; sensation: string }>;

export function validTrace(draft: NurserySelection, trace: NurseryTrace) {
  if (!trace || ![trace.touched, trace.absorbed, trace.answered].every(value => typeof value === 'boolean')) return false;
  if (Object.hasOwn(trace, 'lightReturn') && (trace.lightReturn !== true || draft.lumen > .72)) return false;
  if (Object.hasOwn(trace, 'followed') && (trace.followed !== true || draft.firstGesture !== 'palm' || !trace.answered)) return false;
  return Object.keys(trace).length === 3 + Number(!!trace.lightReturn) + Number(!!trace.followed);
}

export function sensoryPrompt(draft: NurserySelection, trace: NurseryTrace) {
  const [primary, alternate, object] = sensations[draft.decorId];
  const rhythm = draft.temperature ? rhythms[draft.temperature].sensation : '';
  const response = trace.followed ? '掌影慢慢挪开，她也贴着游了一小段。'
    : trace.answered ? '外面也接了一下，她再朝那边转身。' : '';
  const facts = {
    object,
    ...(trace.touched && { sand: sandFacts[draft.substrate] }),
    ...(trace.absorbed && { water: waterFacts[draft.sampleId] }),
    ...(trace.lightReturn && { light: '刺眼的亮边退开了，又从暗处探出头来。' }),
    gesture: gestureFacts[draft.firstGesture] + rhythm + response,
  };
  return { words: [primary, alternate], facts };
}

export function chooseImpression(prompt: ReturnType<typeof sensoryPrompt>, proposal?: unknown): FirstImpression {
  const { word, evidence, trigger } = (proposal ?? {}) as Partial<FirstImpression>;
  if (proposal && typeof proposal === 'object' && Object.keys(proposal).length === 3 &&
      word && prompt.words.includes(word) && trigger && Array.isArray(evidence) &&
      evidence.length >= 1 && evidence.length <= 2 && new Set(evidence).size === evidence.length &&
      evidence.includes(trigger) && evidence.every(key => typeof key === 'string' && Object.hasOwn(prompt.facts, key))) {
    return { word, evidence: [...evidence], trigger };
  }
  const other: NurseryEvidence = prompt.facts.water ? 'water' : prompt.facts.sand ? 'sand' : 'gesture';
  return { word: prompt.words[0], evidence: ['object', other], trigger: 'object' };
}

export function freshMemory(origin: NurseryOrigin, satelliteId: string, sampleId: string): NurseryMemory {
  return { ...origin, satelliteId, reserve: sampleId === 'shoal' ? 6 : 4 };
}

export function sampleReserve(run: RunV3) {
  return run.slice >= 5 && run.slice <= 14 ? run.nurseryMemory?.reserve ?? 0 : 0;
}

export function lockedImpression(run: RunV3, satelliteId: string) {
  const memory = run.nurseryMemory;
  return memory?.satelliteId === satelliteId && (!memory.confirmedAt || run.slice <= memory.confirmedAt);
}

export function familiarSense(run: RunV3, focusItem?: string) {
  const memory = run.nurseryMemory;
  const tank = run.nurseryTank;
  if (!memory || !tank || tank.skipped || run.cycle >= 7) return;
  if (focusItem) {
    if (run.items.some(item => item.id === focusItem && item.source === 'nursery') &&
        !run.recognitions?.some(r => r.itemId === focusItem)) return objectSensation(tank.decorId);
    return;
  }
  if (memory.confirmedAt || run.web.satellites[memory.satelliteId]?.status !== 'attached') return;
  if (run.turn?.eventId === FIRST_MEETING) return sensoryPrompt(tank, memory.trace).facts[memory.impression.trigger];
}

export const FIRST_MEETING = 'fixed-hand-without-dial';

export function validNurseryMemory(run: RunV3) {
  const memory = run.nurseryMemory;
  const tank = run.nurseryTank;
  const inherited = run.items.filter(item => item.source === 'nursery');
  if (memory === undefined) return inherited.length === 0;
  if (!memory || run.runIndex < 2 || tank?.version !== 2 || !Object.hasOwn(sensations, tank.decorId)) return false;
  const { trace, impression, confirmedAt, echo, satelliteId, reserve } = memory;
  if (!validTrace(tank, trace) ||
      !impression || Object.keys(impression).length !== 3 || !Array.isArray(impression.evidence) || !Number.isInteger(reserve) || reserve < 0 ||
      reserve > (tank.sampleId === 'shoal' ? 6 : 4) || (echo !== undefined && echo !== 'player' && echo !== 'lutie')) return false;
  const choice = chooseImpression(sensoryPrompt(tank, trace), impression);
  if (choice.word !== impression.word || choice.trigger !== impression.trigger ||
      JSON.stringify(choice.evidence) !== JSON.stringify(impression.evidence)) return false;
  const sat = run.web.satellites[satelliteId];
  if (!sat || sat.source !== 'event' || (sat.status === 'promoted' && !confirmedAt) ||
      sat.name !== choice.word || sat.contribution.p !== 10 || sat.contribution.k || sat.contribution.m) return false;
  if (confirmedAt !== undefined && (!Number.isInteger(confirmedAt) || confirmedAt > run.slice ||
      !run.history.some(row => row.slice === confirmedAt && (row.eventId === FIRST_MEETING ||
        run.recognitions?.some(r => r.itemId === inherited[0]?.id && r.memoryId === row.id))))) return false;
  const expected = inheritedItem(tank.decorId);
  if (!expected) return inherited.length === 0;
  const [item] = inherited;
  return inherited.length === 1 && item.id === expected.id && item.room === expected.room && item.name === expected.name &&
    item.kind === expected.kind && item.slice === 5 && item.templateId === tank.decorId && item.templateVersion === 2 &&
    item.mode === undefined && item.dest === undefined && item.originLabel === expected.originLabel &&
    JSON.stringify(item.at) === JSON.stringify(expected.at) && JSON.stringify(item.tags) === JSON.stringify(expected.tags);
}
