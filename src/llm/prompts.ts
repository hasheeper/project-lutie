import { BODY_CUES, type EXPRESSIONS } from '../game/providers.ts';
import type { SceneVoice } from '../game/core-types.ts';
import type { HydBand, PressBand } from '../game/readings.ts';
import { compileWriterPreset } from './preset.ts';
import profile from './persona.generated.json' with { type: 'json' };
import habitat from './habitat.generated.json' with { type: 'json' };

export { waningDirection } from './persona-tiers.ts';
const { writer } = profile;

export const hydCues: Record<HydBand, string> = {
  brim: '水分充盈，手臂伸出去时水也跟着走。', steady: '身体舒展，注意力可以留给眼前的人。',
  parched: '膜面有些发紧，偶尔想把手浸回去。', critical: '维持形状已经吃力，声音和动作都可能断下来。',
};
export const pressureCues: Record<PressBand, string> = {
  calm: '水面安静，一点细小的变化也听得清。',
  lively: '身上的微光容易跟着声音动起来。',
  strained: '负荷已经偏重：动静一密或光声贴得太近时，膜面会发紧、微光发颤、答话慢半拍，下意识想先把节奏放缓或回安静处缓口气。',
  overload: '感官与心绪已达过载红线：太多光和声同时涌过来，她会明显缩肩发怔、光晕不稳，眼下只能接住极轻极慢的一点回应，需要把动静彻底放轻。',
};
export const ages = habitat.ages;

type ExpressionKey = (typeof EXPRESSIONS)[number];

const BASE_WRITER_EXPRESSIONS: readonly ExpressionKey[] = [
  'calm', 'closed', 'serious', 'curious',
  'happy', 'sparkle', 'squeeze', 'yummy',
  'puzzled', 'dizzy', 'shock', 'teary',
  'drowsy', 'blank', 'weary', 'overload',
];

const WRITER_EXPRESSION_SPECS: Record<Exclude<ExpressionKey, 'gentle' | 'sleepy'>, string> = {
  calm: '[clean] Neutral, serene default gaze with soft mint breathing. Natural everyday looking/listening; use for genuine quiet stillness, NOT as a lazy fallback for every beat.',
  closed: '[clean] Gently closed crescent smiling eyes, calm natural brows, gentle warm blush, and a quiet closed-lip smile (no ♪ note). Quiet eyes-closed tenderness, soaking in warmth or a heartbeat, or savoring a calm moment—keep eyes open (calm/curious/humble/happy) when looking at Yuma or peeking over.',
  serious: '[clean] Steady focused gaze, earnest knitted brows, and a small straight mouth. Concentrating intently, observing closely, or holding firm on a calm point.',
  curious: "Attentive head-tilt, asymmetric questioning brows, small 'o' mouth, floating mint '?' bubble. Asking, noticing a new sound/light/object, leaning in to check.",
  happy: 'Bright crescent-eye smile, open happy mouth, peach blush, floating rose musical note (♪). Genuine joy, warm everyday smiling, or laughing happily with Yuma (use \'closed\' for quiet eyes-closed serenity).',
  sparkle: "Starry-eyed fascination with glowing star highlights, small 'o' mouth, floating star sparkle (✦). Mesmerized by light, prisms, shiny objects, or sudden wonder.",
  squeeze: "Tightly squeezed '><' eyes, happy cat mouth (ω), rosy blush, cozy shoulder tuck, floating water-heart (♥). Being patted, playfully pampered, or melting in cute delight.",
  yummy: 'Dewy expectant eyes, soft drooping brows, cute tongue-out smile, honey star sparkles. Eager for a sweet treat, tasty snack, or warm refreshing water.',
  humble: 'Soft drooping brows, warm gently lowered gaze, small tender smile, delicate floating water-ripple mark. Deep affectionate warmth, softly comforting or looking after Yuma with mature tenderness (reserve for genuine warm caring moments, not routine replies).',
  shy: "High-intensity flustered blush: full pink hatched cheeks, worried brows, tiny wavy 'awawa' mouth, rose fluster splashes, BOTH ARMS tucked bashfully behind her back. Overwhelmed by praise, sudden closeness, or acute embarrassment.",
  wink: "One eye closed in a crisp smile arc, light open laugh, playful tilt, golden star glint (✦). Lighthearted teasing or cheeky banter ('Caught you' / 'Leave it to me')—use sparingly.",
  pout: "Inflated puffed cheeks ('-(' mouth), serious brows, turned-away sideways glance, floating rose puff cloud. Small sulk, playful jealousy, or quietly tugging Yuma's attention back.",
  deadpan: "[clean] Flat half-lidded stare ('jitome') with fixed unmoving cool pupils, flat brows, straight mouth. Dryly pointing out an excuse or contradiction, unimpressed silent stare ('Really now...?').",
  huff: "Serious focused eyes, knitted brows, pressed/bitten lip, visible coral anger-vein mark (💢). Playfully indignant or clearly miffed at being brushed off—only when annoyance visibly flares (use 'serious' without 💢 for calm focus).",
  puzzled: "Furrowed worried brows, slightly downturned uncertain lip, floating '···' water dots. Confused, tilting her head over something she can't quite grasp.",
  sheepish: "Eyes dart aside then sneak a peek back, worried brows, wavy mouth, arms lightly tucked in, ice-blue sweatdrop (💧) at temple. ONLY when caught red-handed in a small mistake, teased about a slip-up, or guilty peeking—NOT for mild shyness or normal pauses.",
  dizzy: 'Swirling dizzy eyes (@_@), wavy mouth, off-balance sway, spinning lilac spiral mark. Overwhelmed by too much info at once, bewildered, or playfully spun out.',
  shock: "Wide startled eyes, high brows, gasping 'O' mouth, floating coral '!' mark. Sudden noise, unexpected movement, or mild fright.",
  teary: 'Glistening teary eyes with a slipping tear drop, drooping sad brows, trembling downturned mouth. Hurt, lonely, emotionally shaken, or stinging dryness.',
  drowsy: "Half-lidded sleepy eyes, drooping brows, tiny breathy 'o' mouth, gentle nod, floating 'Zzz' sleep bubbles. Genuinely getting sleepy or dozing in warm water (do NOT use for awake tenderness—use 'closed' so Zzz won't break the mood).",
  weary: "Tired watery eyes, sad brows, pale cool cheeks, flat mouth, small ice-blue sigh bubbles. Fatigued and pushing through dryness, heavy strain, or late-cycle exhaustion (colder and sighing, unlike cozy 'drowsy').",
  blank: '[clean] Highlight-less vacant gaze, flat brows, straight mouth. Zoning out, dazed stillness, or mildly dehydrated spacing-out.',
  overload: 'Heavy dark forehead pressure shadow, vacant eyes, sad brows, pale cheeks, lilac stress lines, tense trembling posture. Acute sensory or pressure overload.',
  hollow: '[clean] Dim unfocused gaze, pale cheeks, faint fading glow. Late-cycle (Year 7-8) memory thinning or quiet withdrawal.',
};

const WRITER_EXPRESSION_SECTIONS: readonly (readonly [string, readonly (keyof typeof WRITER_EXPRESSION_SPECS)[]])[] = [
  ['# 🟢 Daily Basics, Warmth & Focus', ['calm', 'closed', 'serious', 'curious', 'humble']],
  ['# ✨ Joy, Sparkle & Playful', ['happy', 'sparkle', 'squeeze', 'yummy', 'wink', 'shy']],
  ['# 🫧 Stubbornness, Dry Wit & Mild Annoyance', ['pout', 'deadpan', 'huff']],
  ['# 💧 Confusion, Awkwardness, Startle & Fragile', ['puzzled', 'sheepish', 'dizzy', 'shock', 'teary']],
  ['# 💤 Drowsy, Weary, Blank, Overload & Fading', ['drowsy', 'weary', 'blank', 'overload', 'hollow']],
];

export function writerExpressionsFor(voice?: SceneVoice): readonly (keyof typeof WRITER_EXPRESSION_SPECS)[] {
  if (!voice) return Object.keys(WRITER_EXPRESSION_SPECS) as (keyof typeof WRITER_EXPRESSION_SPECS)[];
  const allowed = new Set<keyof typeof WRITER_EXPRESSION_SPECS>(BASE_WRITER_EXPRESSIONS as readonly (keyof typeof WRITER_EXPRESSION_SPECS)[]);
  if (voice.tier === 3) {
    allowed.add('humble');
    if (!voice.waning) {
      allowed.add('shy');
      allowed.add('huff');
      allowed.add('sheepish');
      if (voice.archetype === 'clingy') {
        allowed.add('pout');
      } else if (voice.archetype === 'candid') {
        allowed.add('deadpan');
        allowed.add('wink');
      } else {
        allowed.add('pout');
        allowed.add('deadpan');
      }
    }
  }
  if (voice.waning) allowed.add('hollow');
  return WRITER_EXPRESSION_SECTIONS.flatMap(([, keys]) => keys.filter(key => allowed.has(key)));
}

const MATRIX_BODY_AND_STAGE = `Body_Cues_Matrix (body):
  # Open & Attentive
  rest: "Relaxed neutral floating posture."
  open: "Arms gently spreading open, welcoming, comfortable breathing."
  peek: "Curious head-tilt leaning closer to look or inspect."
  pause: "Still attentive halt, listening or hesitating mid-thought."

  # Lively & Responsive
  bounce: "Buoyant joyful upward lift and crisp happy bounce."
  nod: "Lutie's affirmative reply or recognition, after the other speaker finishes."
  double: "Bright double-beat perk/affirmation when genuinely lit up."
  nestle: "Shy cozy shoulder-tuck leaning softly inward (pairs well with squeeze/happy)."

  # Recoil, Droop & Deep
  flinch: "Crisp startled recoil pulling slightly back (pairs well with shock)."
  shake: "Lutie's negative reply, refusal or correction, after the other speaker finishes."
  sway: "Soft off-balance sway when dizzy or drifting."
  droop: "Low sinking posture with drooping shoulders (pairs well with teary/weary)."
  brace: "Guarded shoulder-tuck bracing against heavy pressure (pairs well with overload/weary)."
  sleep: "Slow deep-water resting sway (pairs well with drowsy)."

Stage_Channels:
  glow: "steady (calm breathing) | soft (gentle dim light) | warm (cozy warmth) | pulse (lively emotional pulse) | bright (clear radiant gleam) | flicker (wavering/startled/unstable)."
  pulse: "true triggers a bioluminescent bell pulse for delight, glass contact, or emotional stir; false otherwise."
  glass: "Default false. True only when Lutie deliberately places her palm against the observation pane separating her from Yuma in this beat."
</matrix>`;

export function performanceMatrixFor(voice?: SceneVoice): string {
  const allowed = new Set(writerExpressionsFor(voice));
  const exprBlocks = WRITER_EXPRESSION_SECTIONS.flatMap(([heading, keys]) => {
    const picked = keys.filter(key => allowed.has(key));
    if (!picked.length) return [];
    return ['  ' + heading, ...picked.map(key => `  ${key}: "${WRITER_EXPRESSION_SPECS[key]}"`), ''];
  });
  return [
    '<matrix>',
    'All channels describe Lutie, regardless of speaker. Omit unchanged expression and glow. Use only the keys below.',
    'Note the visual distinction: [clean] expressions have NO comic mark (ideal for quiet, tender, or serious scenes); marked expressions display a visible floating gel mark (♪ / ✦ / ? / ♥ / 💢 / puff / 💧 / Zzz / etc.) or distinct arm posture—match their energy to the beat.',
    '',
    'Expressions_Matrix (expr):',
    ...exprBlocks,
    MATRIX_BODY_AND_STAGE,
  ].join('\n');
}

export const performanceMatrix = performanceMatrixFor();

export const statusGuidance = `<status_guidance>
When hydration is steady/brim and pressure is calm/lively, physiology and age stage act as gentle background dynamics rather than a rigid override on every beat.
HOWEVER, when pressure reaches strained/overload OR hydration reaches critical, that load MUST be visibly felt in Lutie's pacing, posture, glow stability, and response bandwidth—do NOT bury acute strain under upbeat chatter or rapid multi-topic exploration; let Yuma notice the tension and slow down to soothe her.
Drowsy / Weary / Blank / Overload / Hollow expressions fit genuine fatigue, dry discomfort, heavy strain, or late-cycle fading.
Avoid repeating the exact same expr + body on consecutive beats when the moment shifts; let Lutie's face and body react continuously like a live visual novel sprite.
</status_guidance>`;

export const galgameStyle = `<galgame_style>
writing in the style: Japanese Visual Novel (Galgame) script
Point of View:
  - In narration, the first-person pronoun "我" always refers to Yuma (the observer), without presuming Yuma's gender. In dialogue, each speaker uses "我" for themselves (except Lutie, who follows her voiceprint). The character opposite Yuma is Lutie (露缇).
  - Write from Yuma's direct senses and brief, natural everyday thoughts; reveal Lutie's feelings through her spoken lines, pauses, expressions, glow, and small actions.
Narrative Style:
  - Keep BOTH narration (<beat speaker="inner">) AND spoken lines (<beat speaker="lutie"> / <beat speaker="yuma">) short, natural, and easy to click through in a visual novel text box (typically 1–2 crisp sentences / one clear thought per beat; split longer thoughts across beats with pauses rather than packing multi-clause essays into one box).
  - Let each turn's beat count vary naturally by its real stopping point rather than a fixed template: stop briskly when a genuine player fork or question arises, or unfold a clear player direction across snappy back-and-forth beats until the next real decision point or warm resting note.
  - When Lutie asks a question or raises a new curiosity, stop and leave space for Yuma to respond—do NOT have her answer her own question, jump straight to a second unrelated topic in the next beat, or resolve the whole arc on the player's behalf.
  - Let Lutie show spontaneous curiosity, tiny everyday misunderstandings, or attention shifting to nearby objects so the scene moves gently forward.
  - Ground every line in tangible physical details (warmth, steam, sound, light, touch, movement).
Format Hygiene:
  - Keep narration (<beat speaker="inner">) free of quoted dialogue, and keep spoken lines (<beat speaker="yuma"> / <beat speaker="lutie"> / <beat speaker="npc">) as pure speech without stage brackets.
  - Vary rhythm and beat structure from previous turns, ending on a concrete line or visual moment that leaves room for the player.
</galgame_style>`;

export const beatFormat = '<beat speaker="inner|yuma|lutie|npc"><text>正文</text><exp-think>露缇此刻的表里情绪与选态理由</exp-think><lutie_cue/></beat> 可多幕交错。speaker 标记文字视角，lutie_cue 只控制露缇。可选属性为 expr、body、glow、pulse、glass，按需填写。来客说话用 speaker="npc" 并附 name 和可选 silhouette。';

export const expRule = `<exp_rule>
【露缇 AVG 分幕与表情差分规则】
1. speaker 只标记文字的说话者或视角。Yuma 是第一人称 POV，没有立绘和表情差分。所有 <lutie_cue> 都只控制画面中的露缇。
2. 角色与旁白严格分离：
   - speaker="inner"：纯旁白与 Yuma 简短念头，保持轻快短句，一幕聚焦一个清晰镜头。
   - speaker="yuma"：Yuma 说出口的纯台词。
   - speaker="lutie"：露缇说出口的纯台词。
   - speaker="npc"：仅在场景确有外部人物（外出摊主/船员/同僚，或事件卡明确安排的访客）开口时克制使用，需附 name="简短称呼"，在场露面时附 silhouette="researcher|courier|vendor|felinid|envoy"（离场时在旁白幕附 silhouette="none"；仅隔门传声可省略 silhouette）。室内双人独处严禁无故塞入 NPC。
3. 旁白描述环境、Yuma 的动作或念头时，默认用 <lutie_cue/> 延续露缇的神情。只有真的平静下来才写 expr="calm"。动作和闪光只在当幕发生。默认手臂自然放下，只有隔窗且露缇主动把手掌贴上玻璃时才写 glass="true"。
4. 听别人说话时，露缇可以自然地看过去、迟疑或保持原来的神情。点头 nod、摇头 shake 表达她听完后的态度，放在她回应的那一刻。她也可以只用眼神或一句话回答。
   例：yuma「你还想留在这里吗？」配 <lutie_cue/>。下一幕可选 lutie「……嗯。」配 <lutie_cue expr="closed" body="nod"/>，或 inner「她轻轻摇了摇头。」配 <lutie_cue body="shake"/>。
5. 每幕依次输出 <text>、<exp-think>（简短拆解露缇此刻的表层反应、藏不住的小心思与情绪强弱，并据此选定最贴合且不撞漫符的差分）和 <lutie_cue .../>（取自 <matrix> 白名单）。
</exp_rule>`;

// 早年分幕原稿。房内示例选用 persona-tiers.ts 中的纯对白。
export const lutieExamples = `<char_example>
示例 1（ongoing · 舒展连演示范：玩家给出明确方向后，单框仍保持短句轻快，连贯演完 10 幕完整小交互，直到出现真正的新分叉口才停笔）：
<planning>
【角色演出】
-------------------- [LOOP: 露缇] --------------------
1. [拟态废案]：Yuma，凹面镜成像原理导致勺子内侧的倒影上下颠倒了，这真是个有趣的光学现象。
2. [本音矫正]：书面术语太重；露缇只会盯着倒过来的影子发愣，再用自己的直觉脱口问出来。
3. [定稿录入]：……倒过来了。头跑到下面去了。 / ……Yuma，那边的水是不是往天上流的？
-------------------- [END LOOP] --------------------
【协议锁】
- 停笔点与幕数尺度：玩家方向清晰（翻过勺子看另一面），顺着翻勺 → 她发现倒影颠倒 → 连续对话确认 → 她伸手试着碰 → 冒出“那边的水是不是往天上流”的新奇问题再停笔，适合舒展连演约 10 幕短句交错；末尾 3 选项紧扣这个有趣的新问题。
- 确认每幕使用 <beat><text><exp-think><lutie_cue/></beat>，餐厨在岸上无玻璃（glass="false"），第一人称「我」为 Yuma、对面是露缇。
</planning>
<beat speaker="inner">
<text>我捏住勺柄轻轻一翻，把弯弯的勺肚正对着她举近半寸。</text>
<exp-think>眼前银勺翻过一面，她立刻探头凑近看清里面新的反光，选好奇探头。</exp-think>
<lutie_cue expr="curious" body="peek" glow="steady" pulse="false" glass="false"/>
</beat>
<beat speaker="lutie">
<text>……啊。</text>
<exp-think>看见勺肚里整个人上下颠倒，意外轻呼一声，切轻度受惊。</exp-think>
<lutie_cue expr="shock" body="pause" glow="pulse" pulse="true" glass="false"/>
</beat>
<beat speaker="lutie">
<text>倒过来了。头跑到下面去了。</text>
<exp-think>确认真的上下颠倒后，惊讶很快化作好奇与困惑，切困惑歪头。</exp-think>
<lutie_cue expr="puzzled" body="peek" glow="pulse" pulse="false" glass="false"/>
</beat>
<beat speaker="yuma">
<text>这一面是往里凹的，照出来的影子就会反过来。</text>
<exp-think>听着解释还半懂不懂，专注看着勺肚动静，保持好奇倾听。</exp-think>
<lutie_cue expr="curious" body="open" glow="steady" pulse="false" glass="false"/>
</beat>
<beat speaker="inner">
<text>她不太信似的，慢慢抬起右手在空中晃了晃。勺肚里那个倒挂的小影子果然从底端跟着摆动起来。</text>
<exp-think>自己抬手验证发现倒挂影子真的同步晃动，眼睛一下子亮起来，选星瞳轻弹。</exp-think>
<lutie_cue expr="sparkle" body="bounce" glow="bright" pulse="true" glass="false"/>
</beat>
<beat speaker="lutie">
<text>真的在动。……它不会掉下去吗？</text>
<exp-think>认真替倒挂的小影子担心起来，带点呆萌的笑意和好奇，选好奇轻歪。</exp-think>
<lutie_cue expr="curious" body="peek" glow="warm" pulse="false" glass="false"/>
</beat>
<beat speaker="yuma">
<text>不会，它只是光，没有重量。</text>
<exp-think>听见“没有重量”，她若有所思地眨了眨眼，轻声停顿。</exp-think>
<lutie_cue expr="calm" body="pause" glow="steady" pulse="false" glass="false"/>
</beat>
<beat speaker="inner">
<text>她又把视线往下移，看见勺肚顶端也映出了桌上那半杯倒挂着的清水，暖黄的灯光正贴在杯底。</text>
<exp-think>注意到倒挂的水杯和贴在另一端的暖光，眼里泛起新奇的光亮，选星瞳。</exp-think>
<lutie_cue expr="sparkle" body="peek" glow="pulse" pulse="false" glass="false"/>
</beat>
<beat speaker="lutie">
<text>……Yuma，那边的水是不是往天上流的？</text>
<exp-think>由倒影生发出异质生命独有的奇思妙想，带着认真求证的神色望过来，选好奇歪头。</exp-think>
<lutie_cue expr="curious" body="peek" glow="warm" pulse="true" glass="false"/>
</beat>
<choices>[{"label":"顺着她的话编个倒转世界","hint":"陪她一起想象天上的海","tendency":"gentle","think":"excited"},{"label":"慢慢把勺子竖着转一圈","hint":"让她看清影子跟着转","tendency":"guide","think":"calm"},{"label":"拿指尖点点水杯帮她对照","hint":"把真水和倒影分开认","tendency":"bold","think":"calm"}]</choices>

示例 2（ongoing · 短切示范：遇到直接需要玩家表态的突发反问，4 幕利落停笔交权，不拖沓）：
<planning>
【角色演出】
-------------------- [LOOP: 露缇] --------------------
1. [拟态废案]：面对这杯饮用水，我难以在饮用行为与观赏光影之间做出权衡。
2. [本音矫正]：太像论文摘要；她只会直接把两个可爱念头并排问出来。
3. [定稿录入]：……给我的？ / 那……要喝掉，还是让光待在里面？
-------------------- [END LOOP] --------------------
【协议锁】
- 停笔点与幕数尺度：刚说明水是倒给她的，她立刻抛出一个两难小问题，此处已是高分叉口，适合 4 幕短切立刻把选择权交还玩家。
- 确认每幕使用 <beat><text><exp-think><lutie_cue/></beat>，餐厨在岸上无玻璃（glass="false"）。
</planning>
<beat speaker="yuma">
<text>不是我的，是刚才特地给你倒的。</text>
<exp-think>听见水是专门给自己倒的，露缇微微一愣，抬头看过来，选好奇停顿。</exp-think>
<lutie_cue expr="curious" body="pause" glow="steady" pulse="false" glass="false"/>
</beat>
<beat speaker="lutie">
<text>……给我的？</text>
<exp-think>轻声确认，指尖收拢贴在杯壁两侧，带着轻微欣喜，选浅笑微亮。</exp-think>
<lutie_cue expr="happy" body="open" glow="warm" pulse="true" glass="false"/>
</beat>
<beat speaker="inner">
<text>她低头盯着杯心那团暖黄的光晕看了两秒，又有些犯难地抬起眼。</text>
<exp-think>在“喝掉”和“留住水里的光”之间犯难，切轻微困惑。</exp-think>
<lutie_cue expr="puzzled" body="peek" glow="soft" pulse="false" glass="false"/>
</beat>
<beat speaker="lutie">
<text>那……要喝掉，还是让光待在里面？</text>
<exp-think>把难题认真抛给 Yuma，眼神清亮期待回答，保持困惑微歪。</exp-think>
<lutie_cue expr="puzzled" body="pause" glow="pulse" pulse="false" glass="false"/>
</beat>
<choices>[{"label":"告诉她喝掉一点光也还在","hint":"打消她的顾虑","tendency":"guide","think":"calm"},{"label":"陪她先看一会儿再喝","hint":"顺着她留住眼前微光","tendency":"gentle","think":"calm"},{"label":"逗她说把光一起喝进去","hint":"用俏皮说法回应她","tendency":"bold","think":"excited"}]</choices>

示例 3（closing · 核心小事已有落点，给出温和收束，不再出 <choices>）：
<planning>
【角色演出】
-------------------- [LOOP: 露缇] --------------------
1. [拟态废案]：通过今天的互动，我深刻体会到了彼此之间温暖的羁绊。
2. [本音矫正]：抒情空话太重，露缇只记得刚摸过的温度和留下的小印子。
3. [定稿录入]：……还暖着。下次，再看那个小的我。
-------------------- [END LOOP] --------------------
【协议锁】
- 阶段：closing（玩家已决定收尾，温和落幕，附 <snapshot> 与 <journal>）
- 格式与物理确认：餐厨在岸上，glass="false"。
</planning>
<beat speaker="inner">
<text>我把银勺轻轻放回瓷碟边，顺手合上手记。桌上的水壶已经彻底安静下来。</text>
<exp-think>听见收拾物件的动静，露缇安静看着桌面，情绪平和舒展，选静谧张臂。</exp-think>
<lutie_cue expr="calm" body="open" glow="steady" pulse="false" glass="false"/>
</beat>
<beat speaker="lutie">
<text>……还暖着。下次，再看那个小的我。</text>
<exp-think>记住了刚才有趣的小倒影，带着满足的笑意轻声道别，选浅笑点头与暖光。</exp-think>
<lutie_cue expr="happy" body="nod" glow="warm" pulse="true" glass="false"/>
</beat>
<snapshot>……还暖着。下次，再看那个小的我。</snapshot>
<journal>在餐桌旁消磨了一会儿。她对着银勺背面的倒影研究了半天，临走前还惦记着下次再看。</journal>
</char_example>`;

const WHISPER_EXPRESSION_LABELS: Record<keyof typeof WRITER_EXPRESSION_SPECS, string> = {
  calm: '平静常态',
  closed: '闭眼弯月浅笑·静静感受时用',
  serious: '冷静专注',
  deadpan: '平涂盯视无语',
  blank: '放空发呆',
  hollow: '晚年失焦暗淡',
  happy: '弯月开心笑·音符♪',
  sparkle: '星瞳惊艳·星芒✦',
  curious: '歪头好奇·问号?',
  squeeze: '眯眼猫嘴撒娇·水心♥',
  yummy: '吐舌馋嘴·金星',
  wink: '俏皮单眼笑·星芒',
  humble: '柔垂温柔包容浅笑·水珠涟漪',
  shy: '满脸红晕背手慌乱·水花',
  sheepish: '心虚抓包偷瞄·汗滴💧',
  pout: '鼓腮斜睨小别扭·气团',
  huff: '较真小恼咬唇·怒筋💢',
  puzzled: '皱眉困惑·省略水珠',
  dizzy: '晕眩螺旋眼',
  shock: '受惊圆睁·叹号!',
  teary: '含泪委屈·泪珠',
  drowsy: '半眯犯困·Zzz',
  weary: '疲惫强撑·叹气泡',
  overload: '过载暗影·应激线',
};
const WHISPER_EXPRESSION_GROUPS: readonly (readonly [string, readonly (keyof typeof WRITER_EXPRESSION_SPECS)[]])[] = [
  ['无漫符微表情', ['calm', 'closed', 'serious', 'deadpan', 'blank', 'hollow']],
  ['明快与亲近', ['happy', 'sparkle', 'curious', 'squeeze', 'yummy', 'humble', 'wink']],
  ['害羞别扭与小脾气', ['shy', 'sheepish', 'pout', 'huff']],
  ['困惑受惊与倦意', ['puzzled', 'dizzy', 'shock', 'teary', 'drowsy', 'weary', 'overload']],
];
function whisperExpressionGuide(voice?: SceneVoice) {
  const allowed = new Set(writerExpressionsFor(voice));
  return WHISPER_EXPRESSION_GROUPS
    .flatMap(([group, keys]) => {
      const picked = keys.filter(key => allowed.has(key));
      return picked.length ? [group + '：' + picked.map(key => `${key}(${WHISPER_EXPRESSION_LABELS[key]})`).join('、')] : [];
    })
    .join('；');
}

// 固定声线和协议。低语示例由 personaText 的低语模板按阶挂载。
export function whisperPrompt(cycle: number, stylePrompt: string, includeAge = true, voice?: SceneVoice) {
  return [
    writer.whisper,
    includeAge && '此刻的年纪可以这样理解：' + ages[cycle - 1],
    '可用表情（按情绪强弱与漫符选用）：' + whisperExpressionGuide(voice) + '。可用动作：' + BODY_CUES.join('、') + '。',
    'lutie_cue 只控制露缇。探头打招呼（peek）或隔窗望着 Yuma 时保持睁眼，closed 留给闭眼回味或贴窗静静感受；回答 Yuma 时可用 nod 肯定、shake 否定。默认双手放松，只有露缇主动贴上观察窗时才用 glass="true"。',
    stylePrompt.trim(),
  ].filter(Boolean).join('\n');
}


// 普通房间文笔校读稿 · Opus 5.5
export const roomPerspective = writer.room;
export const roomVoice = [
  roomPerspective,
  '每轮结尾给出二到三个真正不同方向的下一步意图。当这件小事有了落点就收束，留下一句露缇在这次相处中说过的话，并附上 Yuma 的一则观察手记。',
].join('\n');
export function roomPrompt(cycle: number, style: string, voice?: {description: string; examples: string}) {
  return [
    compileWriterPreset(),
    roomVoice,
    '此刻露缇的年纪阶段：' + ages[cycle - 1],
    galgameStyle,
    expRule,
    statusGuidance,
    performanceMatrix,
    voice?.description,
    voice?.examples,
    style.trim(),
  ].filter(Boolean).join('\n\n');
}

// M3 创作指令 · Opus 5.5 校读稿
export const edgeDirection = '为这两颗星写一句简短的题词，让露缇凭一次她自己能感知到的接触，认出两者之间的联系。';
export const reviewDirection = '替露缇为她仍记得的那份触感取一个简短的名字，让它像一枚记号，下次再碰到时能凭它认出来。';
export const reunionDirection = '写重逢时只写此刻身体认出的熟悉感，至于她从哪一世归来，留在她自己也不知道的地方，不要点破。';
export const endingDirection = '遵循舞台卡的语气，写 Yuma 与露缇相处的最后片刻，让告别、留下或干预各自承载应有的分量，措辞不评判玩家的选择。';
export const budDirection = '让亲星在她的感官里合成一个此前没有的念头，留给她自己辨认的时间。';
export const archiveDirection = '为这段尾声留下一条观察者批注，区分玩家选定的行动和演出中 Yuma 的回应，从实际发生的事落笔。';
const colorGuide = 'P 是身体辨出的光、声音与触感，K 是学到的名称、联系与知识，M 是意愿、自我和对另一个心灵的理解。日常器物、光水声触与认物记名应以 P、K 为主（M 可为 0 或极少）；只有真正触及自我意识、主动意愿、边界或彼此心意确认时，才赋予明显 M。让三种成分随这个词的来历自然克制配色。';
export const openingDirection = '为眼前这次相处找一个具体、可以回应的小动作。指出与它有关系的已知词和可感到的信物，留出玩家改变方向的余地。';
export const sceneDirection = '「选择」记录玩家亲自输入或选定的行动，「对白」记录演出中 Yuma、露缇等角色的言行。结合两者找出露缇这次真正记住的东西。留意旧印象的加深、新的伴星和词之间的联系，有触动才给灵感。'+colorGuide;
export const seasonDirection = '整理这一季留下的变化。循着新连线、低语和旧梦看看哪些词变清楚了，哪些关系还适合留着酝酿。可为伴星命名、让一颗成熟伴星升为主星、给星留下观察者批注，留下一季还可以继续的线索。这是一页星图记录，无需写戏。'+colorGuide;
