export type Quadrant = 'water' | 'boundary' | 'human' | 'world';

export const QUADRANTS: Record<Quadrant, string> = {
  water: '水域本能',
  boundary: '边界与自我',
  human: '人间烟火',
  world: '外界与时间',
};

export const THEMES = [
  {
    targetMindId: 'boundary',
    title: '隔开我们的……？',
    loopNodeIds: ['water', 'pain', 'glass'],
    singularityEventId: 'singularity-boundary',
    quadrant: 'water',
    rooms: ['office', 'pool'],
    required: 4,
  },
  {
    targetMindId: 'home',
    title: '想把谁留在灯下……？',
    loopNodeIds: ['touch', 'name', 'pudding'],
    singularityEventId: 'singularity-home',
    quadrant: 'human',
    rooms: ['living', 'dining'],
    required: 4,
  },
  {
    targetMindId: 'identity',
    title: '和我一样的，是我吗……？',
    loopNodeIds: ['reflection', 'kin', 'mimic'],
    singularityEventId: 'singularity-identity',
    quadrant: 'boundary',
    rooms: ['support', 'office'],
    required: 4,
  },
  {
    targetMindId: 'freedom',
    title: '窗子以外还有……？',
    loopNodeIds: ['light', 'book', 'window'],
    singularityEventId: 'singularity-freedom',
    quadrant: 'world',
    rooms: ['living', 'office'],
    required: 4,
  },
];

export const CHART_SPAN = { w: 1700, h: 780 } as const;
export const CONSTELLATIONS: Record<Quadrant, string[]> = {
  water: ['water', 'pain', 'glass', 'boundary', 'cold', 'waterPressure', 'float', 'sway', 'foam', 'salt', 'thirst', 'shell'],
  boundary: ['reflection', 'kin', 'mimic', 'identity', 'sting', 'shadow', 'mirror', 'breath', 'glint', 'echo'],
  human: ['name', 'touch', 'pudding', 'home', 'lamp', 'sweet', 'spoon', 'prism', 'warmth', 'kettle', 'mark'],
  world: ['light', 'book', 'window', 'freedom', 'pulse', 'wind', 'door', 'clock', 'years', 'sea', 'sky', 'crowd', 'finite'],
};

export const COMMON_WORDS = [
  'water',
  'light',
  'touch',
  'pain',
  'glass',
  'name',
  'cold',
  'pulse',
  'float',
  'sway',
  'waterPressure',
  'warmth',
  'glint',
  'sweet',
  'lamp',
  'window',
  'reflection',
  'pudding',
];

export interface SeedDef {
  targetKnowledgeId: string;
  triggerItems: string[];
  triggerRooms: string[];
}
const seed = (targetKnowledgeId: string, triggerRooms: string[], triggerItems: string[]): SeedDef => ({
  targetKnowledgeId,
  triggerRooms,
  triggerItems,
});
export const SEEDS: Record<string, SeedDef[]> = {
  light: [
    seed('prism', ['living'], ['light', 'prism']),
    seed('lamp', ['living'], ['lamp']),
    seed('book', ['living'], ['book']),
  ],
  water: [
    seed('reflection', ['pool'], ['mirror']),
    seed('shell', ['pool'], ['sound', 'shell']),
    seed('pudding', ['dining'], ['taste', 'pudding']),
    seed('kin', ['support'], ['ether']),
    seed('spoon', ['dining'], ['touch', 'spoon']),
    seed('kettle', ['dining'], ['kettle']),
  ],
  touch: [
    seed('spoon', ['dining'], ['touch', 'spoon']),
    seed('glass', ['office'], ['glass']),
    seed('mimic', ['support'], ['sample']),
  ],
  glass: [
    seed('reflection', ['pool'], ['light', 'mirror']),
    seed('mirror', ['office'], ['mirror']),
    seed('window', ['office'], ['glass']),
    seed('clock', ['office'], ['sound', 'clock']),
    seed('door', ['office'], ['key']),
    seed('years', ['office'], ['clock']),
  ],
  pudding: [seed('spoon', ['dining'], ['touch', 'spoon']), seed('kettle', ['dining'], ['kettle'])],
  pulse: [seed('clock', ['office'], ['sound', 'clock']), seed('door', ['office'], ['key'])],
  warmth: [seed('kettle', ['dining'], ['kettle'])],
  name: [seed('book', ['living'], ['book'])],
  kin: [seed('mimic', ['support'], ['ether', 'sample'])],
  clock: [seed('years', ['office'], ['clock'])],
};

// Non-copied questions in Yuma's field notebook, written for the individual card.
export const HINTS: Record<string, string> = {
  water: '把脚停在浅台，看她是否还会把你脚边的一圈水纹当作身体的一部分。',
  light: '把光斑投到窗外，再翻到绘本中画着窗的那一页。她追的是哪一个亮点？',
  pain: '她的手在碰到硬面的一刻停下。试着把这次感觉连到玻璃和托住她的水。',
  touch: '同一只手递来软食，又替她擦水；她能把掌心、呼唤自己的声音和甜味连起来吗？',
  cold: '先换一股冷水，再让她碰冷玻璃。留意她会不会把两种凉意混在一起。',
  pulse: '在观察窗上留出一个空拍，等她把缺的那一下补上。',
  glass: '它可以让光通过，却挡住了她的手。把痛、水、玻璃绕成一圈再来观察。',
  pudding: '勺子离开瓷碟后，甜味还留在口中。试着回想是谁递给她的。',
  lamp: '她朝落地灯伸手时挡住光源，看看她会不会改去寻找开关。',
  name: '叫她一次，等她回头，再把这声呼唤连向触碰和递来的布丁。',
  clock: '不看指针，先听一会儿。她能等到下一下相同的节拍吗？',
  years: '把两张相隔一年的观测纸并排放好，找出当时被当作同一天的光。',
  window: '把窗沿露出的一小块天光与绘本里的远处相连，再让她看看灯外的地方。',
  thirst: '把她抱回浅水里，观察伞缘最先在哪一处恢复。干裂的触感会留下多久？',
  sting: '熄掉一盏灯，再停止敲窗。留意哪一种安静让她重新张开伞缘。',
  prism: '缓缓旋转棱镜，直到同一条彩带两次落在她手心。',
  reflection: '水里的脸会跟着她转头，样本缸里的同类却不会。它们跟拟态有什么不同？',
  book: '她先沿着海岸线摸过纸边，又望向窗外。将这一页连向光和窗。',
  spoon: '交换两把形状不同的小勺，观察她还会不会做出同一个递送动作。',
  kin: '让她在培育井看一会儿，再照照自己的倒影。那一群和她相似的个体会学她吗？',
  mimic: '请她摆出和样本同样的轮廓，再换成她自己的动作。把模仿和倒影放在一起看。',
  boundary: '把手留在玻璃的另一面，听她怎样说出“这边”和“那边”。',
  home: '这次先别叫她。看看她愿不愿意自己循着熟悉的灯和甜味回来。',
  finite: '在记录上留一格空白，等下一季来时再与她翻看。',
};
