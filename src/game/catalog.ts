/* What the concept web holds, in the language it is reasoned in.

   English is the core: ids, tiers, names and notes are what a later model
   reads and writes, and what an emergence is decided on. Chinese (`zh`) is
   the shell printed on the pane.

   Three tiers:
     perception  pre-verbal, of the body: what reaches her before any word
     knowledge   what people have named and ruled: symbols and facility facts
     mind        what neither holds alone: it emerges where a perception and
                 a piece of knowledge are brought together

   An afternoon in her fourth year. The demo's ten concepts (water, pain,
   cold, pulse; glass, pudding, clock, eight years; boundary, finite) are
   here as the brief has them; seven more (light, touch; lamp, name, window;
   home) fill the web out round them, to see it at a fuller size. `at` is
   where a concept sits in the composition, 0‥1 across and down. The body's
   tier is a small constellation on the left round water, the human one on
   the right round glass, staggered rather than in columns, and they are not
   joined at the start: the middle is left open, with the mind slots in it.
   When pain and glass are brought together, boundary fills it, and the line
   through it is the spine of the web, from lower left to upper right.
   `lit` is how a concept starts; `by` says what lights a slot from the
   observation (hud.js, main.js); `sealed` is a slot this demo cannot reach.

   `traces` are the fragments a concept is made of, in her terms, each as
   [en, zh]: the small nodes clustered round it, printed small beside them,
   lit with it. `latent` are facets of it she has not met yet: they hang in
   its cluster as grey rings with no word, until a link wakes them.

   Linking two concepts has one of three outcomes:
     emergence    the pair is a recipe (RECIPES): a mind crystallises between
     association  the pair is in ASSOCIATIONS: some latent facets on either
                  side wake (`wake`, by English id), and words that belong to
                  neither alone grow on the link itself (`bridge`, [en, zh])
     unresolved   neither: the link is noted, faint, and nothing grows on it
   The table is written by hand for the demo. Later a model is asked the
   same question in English — these two concepts, what they hold, what is
   already lit — and answers in the same shape.                              */
export const TIERS = {
  perception: { en: 'PERCEPTION', zh: '感知' },
  knowledge: { en: 'KNOWLEDGE', zh: '知识' },
  mind: { en: 'MIND', zh: '心智' },
};

type Word = readonly [en: string, zh: string];

interface NodeDefinition {
  id: string;
  tier: keyof typeof TIERS;
  en: string;
  zh: string;
  at: readonly [number, number];
  lit?: boolean;
  sealed?: boolean;
  by?: 'water' | 'knock';
  traces: readonly Word[];
  latent?: readonly Word[];
  note: { en: string; zh: string };
}

export const NODES = [
  /* Perception */
  {
    id: 'water', tier: 'perception', en: 'Water', zh: '水', at: [0.21, 0.42], lit: true,
    traces: [['flow', '流动'], ['bubble', '气泡'], ['surface', '水面'], ['warm', '温'], ['drink', '喝'], ['float', '漂']],
    latent: [['ripple', '涟漪'], ['deep', '深处']],
    note: { en: 'The first thing she knew. It holds her up.', zh: '她最早认得的东西。托着她。' },
  },
  {
    id: 'pain', tier: 'perception', en: 'Pain', zh: '痛', at: [0.34, 0.66], lit: true,
    traces: [['sting', '刺'], ['bump', '撞'], ['edge', '边缘'], ['ache', '酸'], ['stop', '停住']],
    latent: [['sharp', '尖锐'], ['afraid', '害怕']],
    note: { en: 'Something stopped her, and it stayed.', zh: '有什么挡住了她，留下了感觉。' },
  },
  {
    id: 'light', tier: 'perception', en: 'Light', zh: '光', at: [0.31, 0.17], lit: true,
    traces: [['glow', '微光'], ['shimmer', '闪烁'], ['ray', '光束'], ['warmth', '暖'], ['shadow', '影子']],
    latent: [['flicker', '明灭'], ['reflection', '反光']],
    note: { en: 'What she reads the room by.', zh: '她用来读懂房间的东西。' },
  },
  {
    id: 'touch', tier: 'perception', en: 'Touch', zh: '触碰', at: [0.17, 0.79], lit: true,
    traces: [['palm', '掌心'], ['press', '按'], ['smooth', '滑'], ['contact', '贴着']],
    latent: [['hold', '握住'], ['warmth', '温度']],
    note: { en: 'Something meets her skin and does not leave.', zh: '有东西贴上来，没有走开。' },
  },
  {
    id: 'cold', tier: 'perception', en: 'Cold', zh: '冰凉', at: [0.08, 0.27], by: 'water',
    traces: [['chill', '凉意'], ['current', '水流'], ['shiver', '颤'], ['numb', '麻']],
    note: { en: 'Water moving faster than she does.', zh: '比她流得更快的水。' },
  },
  {
    id: 'pulse', tier: 'perception', en: 'Pulse', zh: '鼓点', at: [0.06, 0.6], by: 'knock',
    traces: [['beat', '拍'], ['knock', '敲'], ['rhythm', '节奏'], ['near', '靠近']],
    note: { en: 'A beat through the glass. Someone is there.', zh: '隔着玻璃传来的节拍。有人在。' },
  },

  /* Knowledge */
  {
    id: 'glass', tier: 'knowledge', en: 'Glass', zh: '玻璃', at: [0.67, 0.31], lit: true,
    traces: [['clear', '透明'], ['hard', '坚硬'], ['reflection', '倒影'], ['tap', '叩'], ['fog', '雾气']],
    latent: [['chill', '冰面'], ['face', '脸']],
    note: { en: 'Clear, hard, and between us.', zh: '透明，坚硬，在我们之间。' },
  },
  {
    id: 'pudding', tier: 'knowledge', en: 'Pudding', zh: '布丁', at: [0.8, 0.6], lit: true,
    traces: [['sweet', '甜'], ['soft', '软'], ['wobble', '晃动'], ['spoon', '勺子'], ['gift', '递来'], ['yellow', '黄色']],
    latent: [['jelly', '果冻'], ['spoonful', '一口']],
    note: { en: 'Soft food passed in from my side.', zh: '从我这边递进去的软东西。' },
  },
  {
    id: 'lamp', tier: 'knowledge', en: 'Lamp', zh: '灯', at: [0.83, 0.15], lit: true,
    traces: [['switch', '开关'], ['bulb', '灯泡'], ['night', '夜'], ['hum', '嗡鸣']],
    latent: [['warm light', '暖光'], ['dark', '熄灭']],
    note: { en: 'Light that people turn on and off.', zh: '人可以打开、关上的光。' },
  },
  {
    id: 'name', tier: 'knowledge', en: 'Name', zh: '名字', at: [0.67, 0.8], lit: true,
    traces: [['Lutie', '露缇'], ['Yuma', 'Yuma'], ['call', '呼唤'], ['letters', '字']],
    latent: [['answer', '回应'], ['mine', '我的']],
    note: { en: 'A sound that means her.', zh: '一个指的是她的声音。' },
  },
  {
    id: 'clock', tier: 'knowledge', en: 'Clock', zh: '时钟', at: [0.95, 0.4],
    traces: [['tick', '滴答'], ['hour', '小时'], ['dawn', '清晨'], ['repeat', '重复']],
    note: { en: 'The lamps keep their own hours.', zh: '灯有自己的作息。' },
  },
  {
    id: 'years', tier: 'knowledge', en: '8 Years', zh: '八年', at: [0.92, 0.82],
    traces: [['count', '计数'], ['season', '季节'], ['cycle', '轮回'], ['end', '终点']],
    note: { en: 'How long one turn of her lasts.', zh: '她一轮生命的长度。' },
  },
  {
    id: 'window', tier: 'knowledge', en: 'Window', zh: '窗', at: [0.62, 0.08],
    traces: [['frame', '窗框'], ['view', '景'], ['latch', '窗扣']],
    note: { en: 'Glass that people look out of.', zh: '人从里面往外看的玻璃。' },
  },

  /* Mind */
  {
    id: 'boundary', tier: 'mind', en: 'Boundary', zh: '边界', at: [0.5, 0.48],
    traces: [['inside', '里面'], ['outside', '外面'], ['self', '自己'], ['membrane', '膜']],
    note: {
      en: 'Pain stops at the glass. For the first time she tells "me" from "outside".',
      zh: '痛停在玻璃这一边',
    },
  },
  {
    id: 'finite', tier: 'mind', en: 'Finite', zh: '有限', at: [0.42, 0.12], sealed: true,
    traces: [['last', '最后'], ['fade', '消褪'], ['remain', '留下']],
    note: { en: 'Every beat is one of a number.', zh: '每一下鼓点，都在一个数字里。' },
  },
  {
    id: 'home', tier: 'mind', en: 'Home', zh: '归属', at: [0.44, 0.84], sealed: true,
    traces: [['return', '回来'], ['stay', '停留'], ['together', '一起']],
    note: { en: 'Where the warm hand is.', zh: '温暖的手所在的地方。' },
  },
] as const satisfies readonly NodeDefinition[];

export type ConceptId = typeof NODES[number]['id'];
export type Pair = readonly [ConceptId, ConceptId];

export interface Association {
  pair: Pair;
  wake?: readonly string[];
  bridge: readonly Word[];
}

// Threads already in her notes at the start of the afternoon.
// Two small trees, one each side, and nothing yet across the middle: the gap a mind will fill.
export const LINKS: readonly Pair[] = [
  ['water', 'light'],
  ['water', 'pain'],
  ['pain', 'touch'],
  ['glass', 'lamp'],
  ['glass', 'pudding'],
  ['pudding', 'name'],
];

// A perception and a piece of knowledge that, brought together, give rise to a mind.
export const RECIPES: readonly { from: Pair; to: ConceptId }[] = [
  { from: ['pain', 'glass'], to: 'boundary' },
  { from: ['pulse', 'years'], to: 'finite' },
  { from: ['touch', 'name'], to: 'home' },
];

// What two concepts call up in each other, when they are not a recipe. A lit pair missing here
// (light and name, pudding and lamp; cold or pulse with anything) is left unresolved.
export const ASSOCIATIONS: readonly Association[] = [
  { pair: ['water', 'pain'], wake: ['deep'], bridge: [['pressure', '水压']] },
  { pair: ['water', 'light'], wake: ['ripple', 'reflection'], bridge: [['glint', '波光']] },
  { pair: ['water', 'touch'], wake: ['warmth'], bridge: [['stroke', '抚过']] },
  { pair: ['water', 'glass'], wake: ['chill'], bridge: [['droplet', '水珠']] },
  { pair: ['water', 'pudding'], wake: ['jelly'], bridge: [['melt', '化开']] },
  { pair: ['water', 'lamp'], wake: ['warm light'], bridge: [['caustic', '水纹光']] },
  { pair: ['water', 'name'], wake: ['answer'], bridge: [['muffled', '闷闷的声音']] },
  { pair: ['pain', 'light'], wake: ['flicker', 'sharp'], bridge: [['glare', '刺眼']] },
  { pair: ['pain', 'touch'], wake: ['sharp'], bridge: [['sore', '按疼']] },
  { pair: ['pain', 'pudding'], wake: ['spoonful'], bridge: [['comfort', '安慰']] },
  { pair: ['pain', 'lamp'], wake: ['dark'], bridge: [['too bright', '太亮']] },
  { pair: ['pain', 'name'], wake: ['afraid'], bridge: [['worry', '担心']] },
  { pair: ['light', 'lamp'], wake: ['warm light'], bridge: [['lit', '亮起']] },
  { pair: ['light', 'glass'], wake: ['reflection'], bridge: [['gleam', '闪光']] },
  { pair: ['light', 'touch'], wake: ['warmth'], bridge: [['sunlit', '被照着']] },
  { pair: ['light', 'pudding'], bridge: [['amber', '琥珀色']] },
  { pair: ['touch', 'glass'], wake: ['face'], bridge: [['palm print', '掌印']] },
  { pair: ['touch', 'pudding'], wake: ['jelly'], bridge: [['feed', '喂']] },
  { pair: ['touch', 'name'], wake: ['hold', 'answer'], bridge: [['that hand', '那只手']] },
  { pair: ['touch', 'lamp'], bridge: [['warm', '温热']] },
  { pair: ['glass', 'pudding'], bridge: [['behind glass', '隔着玻璃']] },
  { pair: ['glass', 'lamp'], wake: ['chill'], bridge: [['pane light', '窗影']] },
  { pair: ['glass', 'name'], wake: ['face'], bridge: [['other side', '那一边']] },
  { pair: ['pudding', 'name'], wake: ['mine'], bridge: [['treat', '奖励']] },
  { pair: ['lamp', 'name'], wake: ['answer'], bridge: [['goodnight', '晚安']] },
];
