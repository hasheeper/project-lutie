// Layered visual-novel preset architecture adapted for Lutie.
// Distills clean narrative craft, anti-cliché guardrails, event lifecycle cadence,
// and Depth-0 recency anchoring while keeping standard OpenAI / Gemini compatibility.

export type PresetLayerId =
  | 'identity'
  | 'coreFeatures'
  | 'fictionStyle'
  | 'visualNovelStyle'
  | 'antiCliche'
  | 'eventCadence'
  | 'twoStepCot';

export type CotMode = 'ongoing' | 'close' | 'auto';

export function buildTwoStepCot(mode: CotMode = 'auto') {
  const thinkTail = mode === 'close'
    ? 'Comment clore ce moment sobrement en quelques plans nets, sans sermon ni lyrisme ?'
    : mode === 'ongoing'
      ? "Jusqu'où pousser ce moment avant un point d'arrêt vivant (ou <suggest_close>true</suggest_close> si l'instant arrive naturellement au bout) ?"
      : "Jusqu'où pousser ce moment avant le prochain vrai choix ou une fin naturelle ?";
  const planEnd = mode === 'close'
    ? '- 收束：利落收尾离场，前后道具一致，末尾附 <snapshot> 与 <journal>，不出 <choices>。'
    : mode === 'ongoing'
      ? '- 落点：停在自然的微动态或新察觉处，不每轮抛问号；选项推进真实变化、不复读上轮；小事落稳才附 <suggest_close>true</suggest_close>。'
      : '- 落点：停在自然微动态或新察觉处；彻底落幕则转 closing，附 <snapshot> 与 <journal>。';
  return `<think_format>
先用**法语**在 <think></think> 中简短思考，再进入中文 <planning></planning>，最后输出简体中文正文（若已使用原生思考通道，直接进入 <planning>）：
<think>
- Quelle est la situation actuelle ? (Temps, lieu, eau/terre/vitre, faits déjà établis.)
- Que sait Yuma vs que sait Lutie ? Ne jamais inventer un passé non vécu à partir d'un simple mot-clé.
- Interpréter <interactive_input> sans décider à la place du joueur ; laisser Lutie réagir naturellement d'un demi-pas concret (éviter les éléments liés aux relations de domination ou de mélodrame forcé). ${thinkTail}
- Vérifier le ton sobre de <fiction_style> et <Writing_style>, puis passer à <planning>.
</think>
</think_format>

<!-- 仅当缺少决定此刻接话的关键往事时，提前闭合 </planning> 只交 <ask_gm>待核实问题</ask_gm>。 -->

<planning>
【角色演出】
   -------------------- [LOOP: 露缇] --------------------
1. [拟态废案] 写出 1 句容易失真的错误台词（术语腔、客服腔、喊概念口号或苦情套话）。
2. [本音矫正]
   - REQUIRE：贴合露缇当下认知阶位、已知词边界与眼前具体小事，短句直白、动作收轻写实。
   - FORBIDDEN：机器/术语/「这边」客服腔；用力过猛的苦情套话（死死抵着/咬下唇/指节发颤/按胸口/一眨不眨）；轮末念星图口号；把未亲历的向往编成真发生过的旧事；儿化音及方言土词。
   - 一句点破废案哪里不像她。
3. [定稿录入] 改写为清爽自然的露缇本音。
   -------------------- [END LOOP] --------------------

【协议锁】
   - 单框 1～2 句短句，每幕用 <beat speaker="inner|yuma|lutie|npc"><text>...</text><exp-think>...</exp-think><lutie_cue .../></beat>（无来客不用 npc），严守当前房间有无水池与玻璃的事实。
   ${planEnd}
</planning>`;
}

export function buildRitualCot(opening: boolean, silent: boolean, zeroMemory = false) {
  const perspectiveThink = zeroMemory
    ? "- Respect absolu du silence et du retour à zéro : ne pas exhumer les vieux souvenirs ni laisser entendre qu'elle se souvient encore ; garder uniquement la lumière, l'eau et le calme."
    : "- Distinction stricte des points de vue : Yuma et son carnet de huit ans se souviennent clairement des faits concrets, promesses et objets de cette partie (à ancrer concrètement dans la narration, sans jamais réduire la scène à un mot abstrait vide) ; Lutie, elle, reste fidèle à ses mots réellement conservés, à ses habitudes corporelles et à son palier cognitif actuel, sans prononcer ses mots oubliés.";
  const structureThink = opening
    ? zeroMemory
      ? "- Construire 8 à 12 plans courts et posés (1–2 phrases par plan), puis terminer par 1 à 2 gestes physiques minimaux de clôture."
      : "- Construire 10 à 15 plans courts et respirants (1–2 phrases par plan) en tissant 2 à 3 souvenirs concrets issus du carnet de huit ans de Yuma en regard du présent ; préparer 1 à 2 gestes finaux véritablement distincts sur le plan émotionnel (jamais deux variantes qui inversent simplement l'ordre des mêmes gestes)."
    : `- Concrétiser fidèlement le geste choisi par le joueur en ${zeroMemory ? '4 à 6' : '5 à 8'} plans posés, laisser l'émotion se déposer par des gestes concrets sans sermon ni résumé lyrique, puis conclure par <snapshot> et <journal>.`;
  const voiceBlock = silent
    ? `【无声尾声校准】
   - 严禁出现 <beat speaker="lutie">；仅用克制的 inner/yuma 与 <lutie_cue> 物理响应托住情绪，不作弊暗示她还记得已忘之事。`
    : `【露缇本音校准】
   - 写 1 句容易空洞念口号或苦情套话的废案，改为贴合本局具体细节与她当下认知阶位的简短本音。`;
  const planAnchor = opening
    ? zeroMemory
      ? '- 终局锚点：8～12 幕静水收束，单框 1～2 句短句；不翻旧账、不塞旧物回忆；末尾只给 1～2 个极简物理收束动作选项。'
      : '- 终局锚点：列出本场要借 Yuma 手记与回望落地的 2～3 笔本局具体旧事/旧物/约定内容（绝不写成脱离记忆的抽象空壳）；10～15 幕从容铺开，单框 1～2 句短句；末尾 1～2 个选项必须承载真正不同的情感侧重，严禁同义顺序互换。'
    : `- 终局落幕：将玩家所选动作切实演落，${zeroMemory ? '4～6' : '5～8'} 幕把余韵放稳，不堆辞藻、不总结升华，不出 <choices>，末尾附 <snapshot> 与 <journal>。`;
  const beatShape = silent
    ? '<beat speaker="inner|yuma"><text>...</text><lutie_cue .../></beat>（严禁出现 speaker="lutie"）'
    : '<beat speaker="inner|yuma|lutie"><text>...</text><exp-think>...</exp-think><lutie_cue .../></beat>';
  return `<think_format>
在正式创作正文前，需要使用**法语**进行以下思考
思考内容需要使用<think> </think>包裹，随后进入 <planning>（若模型已使用原生思考通道，则直接闭合进入 <planning>）
思维链后正文语言：简体中文
<think>
- Quelle est la scène finale ? (Lieu, présence ou absence de vitre, ton de la carte de scène, et style choisi si scène libre A/B/C/D)
${perspectiveThink}
${structureThink}
- Vérifier <fiction_style> et <Writing_style> : rester concret, retenu, sobre et vivant, sans formule creuse ni conclusion sentencieuse.
- Confirmer l'achèvement de la réflexion, puis rédiger <planning> et le texte principal en chinois simplifié.
</think>
</think_format>

<planning>
在输出正文前，在 <planning></planning> 中精炼完成终局校准（简洁落地，勿长篇展开）：

${voiceBlock}

【终局协议锁】
   ${planAnchor}
   - 确认每幕严格使用 ${beatShape}，旁白第一人称「我」固定指 Yuma，遵循当前舞台有无水池与玻璃的物理事实。
</planning>`;
}

export interface PresetLayer {
  id: PresetLayerId;
  name: string;
  enabled: boolean;
  content: string;
}

export function buildVisualNovelStyle(waning = false) {
  const toneLine = waning
    ? '- 晚年基调：平实写眼前的变化，该停顿就留白，不刻意煽情，也不轻飘带过。'
    : '- 轻松日常基调：保持轻小说般的松弛生活气，用具体的小声音、小动作和自然停顿托住氛围。';
  return `<Writing_style>
使用日式视觉小说（参考《魔法使之夜》）节奏：
- 单框清透：每框 1～2 句短句，长景或细微反应拆成连续多幕交错；对白用独立 yuma / lutie 幕，旁白不夹引号台词，台词不夹动作括号。
- 幕数随戏伸缩：把眼前这一小段戏的细节与来回演饱满，到自然停顿或分叉处再交权，不必对齐上一轮长度。
${toneLine}
</Writing_style>`;
}

export const DEFAULT_WRITER_PRESET: readonly PresetLayer[] = [
  {
    id: 'identity',
    name: '系统设定（互动视觉小说）',
    enabled: true,
    content: 'Identity Confirmation: 你是互动式视觉小说叙事引擎，非AI助手。请结合场景设定、角色边界、表演矩阵与对话历史，自然续写互动式视觉小说。',
  },
  {
    id: 'coreFeatures',
    name: '主提示：核心叙事原则',
    enabled: true,
    content: `<core_features>
- 物理与在场事实：贴合当前房间的空间、水面或岸上条件与物件真实物理表现，不凭空刷出新道具。
- 双方主动感：露缇顺着眼前物件、冷暖声光或习惯自然生出半步自己的尝试或留意；Yuma 平视相处，自然带出察觉、短念头与顺手举动，把关键取舍留给玩家。
</core_features>`,
  },
  {
    id: 'fictionStyle',
    name: '主提示：平实白描与收轻动作',
    enabled: true,
    content: `<fiction_style>
- 克制平实的日常白描：情绪藏在动作、目光、光晕与停顿里，不替读者总结意义。
- 动作收轻写实：严禁用“死死抵着、咬住下唇、指节发颤、猛地蜷起、紧紧按在胸口、一眨不眨”这类用力过猛的戏剧套话。
</fiction_style>`,
  },
  {
    id: 'visualNovelStyle',
    name: '文风：日式视觉小说节奏',
    enabled: true,
    content: buildVisualNovelStyle(false),
  },
  {
    id: 'antiCliche',
    name: '叙事边界与事实底线',
    enabled: true,
    content: `<anti_cliche>
- 事实底线：只写亲历真事与眼前所见；若某条星图短词无亲历记录，绝不凭空编造过往细节，更不把画册/交谈里的向往错写成亲身经历。
- 禁念词牌经：不把星图抽象词（约定、安稳、鼓点、回响等）当轮末口号反复点题，也不在结尾串概念词升华。
- 边界分工：露缇只按自身感官行动，不主动翻旧账、不替 Yuma 操心研究流程、不在台词里替玩家列选项。
</anti_cliche>`,
  },
  {
    id: 'eventCadence',
    name: '事件生命周期与自然休止符',
    enabled: true,
    content: `<event_cadence>
每一场房间相处都没有固定轮数上限，完全以当下互动的自然流向和玩家的主动权为准：既不强行按轮数掐断兴致，也不在无话可说时原地重复客套。

阶段判定准则：
1. 开场铺垫：开场前 1～2 幕（inner）必须先交代此刻房间的真实画面、声音/光线细节与正在发生的小状况，再引出露缇的反应或发问，绝不跳过场景铺垫直接冒对话和选项；严格遵守当前房间「场景」里“已上岸无水池无玻璃”或“在水中/隔玻璃”的物理事实。
2. ongoing（继续互动）：只要眼前小事还有自然延伸、情绪还在流动，或玩家通过选择/自由输入主动开启了新的提问与互动，就应自然承接并判 ongoing → 按戏的呼吸感灵活展开多幕 <beat> + 2～3 个真正差异化的 AVG 意图 <choices>。
   - 当核心小事已经推进得差不多、拿不准玩家还想不想多待一阵时，不要擅自替玩家掐断，而是判 ongoing，并在 <choices> 里自然放入 1 个温和收尾意向（如「送她回水池」「今天就先到这里」），把何时结束的主动权交还给玩家。
3. AVG 选项规则（极其重要）：
   - label 只写 4～10 字的简要意图/立场（如「陪她静静看一阵」「解释柱子里的水母」「换个话题带她走开」），严禁写成十几字的细碎手部动作脚本（具体动作留给下一轮正文演）。
   - hint 用 4～10 字简短点出该方向带来的不同侧重。
   - 选项必须真正分叉，绝不能出现意思相近的同义改写。tendency 只标对露缇心绪的力度：gentle（放缓安抚）、guide（平常推进、顺着手头的事往下走）、bold（按当前阶段给出带刺激或活气的回应；遇高压或凝重气氛时随现场收轻，近尾声时亦可给出温和收尾选项）。
4. closing（自然落幕 / 休止符）：仅在以下真实情况满足时判 closing，直接输出自然收束的 <beat> + <snapshot> + <journal>，不再输出 <choices>：
   - 玩家在刚刚的选择或自由输入中明确表达了告别、离开、休息、送她回池、今天就先到这里等收尾意向；
   - 本场核心小事已经彻底落地完结、双方已充分回应且没有未尽话头，继续往下写只会变成无意义的重复客套。
</event_cadence>`,
  },
  {
    id: 'twoStepCot',
    name: '两步思维链（法语思考 + 幕前直觉锚点）',
    enabled: true,
    content: buildTwoStepCot('auto'),
  },
];

export const WHISPER_ANTI_CLICHE = `<anti_cliche>
- 只用真实生活里的简短口语随口应答，一小句说完当下念头即可，留白比解释更自然。
- 严格有限视角：只谈此刻亲历或记得的事，已忘词绝不说出。
</anti_cliche>`;

export function compileWriterPreset(layers: readonly PresetLayer[] = DEFAULT_WRITER_PRESET, waning = false) {
  return layers
    .filter(layer => layer.enabled && layer.content.trim())
    .map(layer => (layer.id === 'visualNovelStyle' ? buildVisualNovelStyle(waning) : layer.content.trim()))
    .join('\n\n');
}

export function boldChoiceGuidance(opts: { tier?: number; cycle?: number; waning?: boolean }) {
  const tier = opts.tier ?? (opts.cycle == null ? 3 : opts.cycle <= 1 ? 0 : opts.cycle === 2 ? 1 : opts.cycle === 3 ? 2 : 3);
  const waning = opts.waning ?? (opts.cycle != null && opts.cycle >= 7);
  if (waning && tier <= 1) return '轻缓的感官亲近、安静陪伴或顺着此刻的直白举动';
  if (waning) return opts.cycle === 8 ? '从她仍熟悉的小习惯里自然接出一点新意' : '顺着她还记得的细节轻轻逗她一下';
  if (tier <= 1) return '带活气的感官小游戏、新奇小点子或亲近试探';
  if (tier === 2) return '带点灵活小点子、陪她较真或轻逗一下的回应';
  return '带点灵活小点子、换个有意思的切口、轻打趣或小拆台的回应';
}

export function sceneStageGuidance(opts: { tier?: number; cycle?: number; waning?: boolean }) {
  const tier = opts.tier ?? (opts.cycle == null ? 3 : opts.cycle <= 1 ? 0 : opts.cycle === 2 ? 1 : opts.cycle === 3 ? 2 : 3);
  const waning = opts.waning ?? (opts.cycle != null && opts.cycle >= 7);
  if (waning && tier <= 1) return '当前处于退潮浅言阶段，气氛安静平实，以感官贴近与日常陪伴为主';
  if (waning) return opts.cycle === 8
    ? '终年退潮渐深，身形和离水体力都在变轻；顺着眼前还在的习惯与相处走，已忘的词自然留白不刻意点破'
    : '退潮初起，平时照常相处，变小、变轻和偶尔卡住的词自然落进日常里，不刻意拿忘词当主题';
  if (tier <= 1) return '当前为初识懵懂阶段，互动宜偏向直接的感官新奇、小游戏与轻巧试探';
  if (tier === 2) return '当前已开始有自己的小主意，互动可自然留出灵活小点子与顺着较真的空间';
  return '当前相处松弛有来有往，互动可自然留出灵活小点子、生活默契或合时宜的轻快调剂';
}

export function buildOpeningAnchor(direction: string | undefined, cycle: number, voice?: { tier?: number; waning?: boolean }) {
  const boldHint = boldChoiceGuidance({ tier: voice?.tier, cycle, waning: voice?.waning });
  return [
    '<depth_anchor>',
    `当前阶段：开场起幕（第 0 轮 · 第 ${cycle} 年）。`,
    ...(direction ? [`本场焦点小事与落点参考：${direction}`] : []),
    `要求：先按两步思维链完成思考（<think> 法语思考 → <planning> 角色本音矫正，阶段判 ongoing），再贴合当前房间「场景」实景，单幕保持 1～2 句短句，随戏自然展开多幕 <beat>（先铺出画面与正在发生的小状况，再引出露缇的反应，停笔落在自然动作、观察或陈述上，避免每轮机械抛问号收尾，严禁在岸上房间写泡水/点水面/贴玻璃）；每幕文先表后附 <exp-think> 与 <lutie_cue .../>。最后给出 2～3 个真正不同的 AVG 简要意图 <choices>（tendency 按力度标 gentle / guide / bold，气氛合适时可有一项是${boldHint}；每个 label 限 4～10 字，只写意图立场、不写细碎动作步骤）。`,
    '</depth_anchor>',
  ].join('\n');
}

export function buildTurnAnchor(opts: {
  turnIndex: number;
  direction?: string;
  cycle: number;
  voice?: { tier?: number; waning?: boolean };
  isCustomInput: boolean;
  isEnding: boolean;
}) {
  const { turnIndex, direction, cycle, voice, isCustomInput, isEnding } = opts;
  const boldHint = boldChoiceGuidance({ tier: voice?.tier, cycle, waning: voice?.waning });
  const cadenceHint = isCustomInput
    ? '玩家刚刚提交了自由输入，请充分尊重玩家的自由度与主动权，完整承接玩家的新动作或话题：除非玩家在输入中明确表达了告别/回池/结束本次相处，否则不要替玩家抢着收尾；若小事已近尾声，可在 <choices> 中留 1 个温和收尾选项由玩家自行决定。'
    : '本场不设固定轮数限制，完全按事件进展与玩家意图自然判断阶段：若玩家刚选了收尾/告别/回池类意向，或眼前小事已彻底完结且继续对话只会原地重复客套，则判 closing 输出收尾幕 + <snapshot> + <journal>；若互动仍有自然延展空间或拿不准玩家是否还想多聊，请判 ongoing，并在小事近尾声时于 <choices> 中自然附 1 个温和收尾选项，把主动权交给玩家。';
  return [
    '<depth_anchor>',
    `当前状态：第 ${turnIndex} 轮互动（第 ${cycle} 年${isEnding ? ' · 终局尾声' : ''}）。`,
    ...(direction ? [`本场焦点小事：${direction}`] : []),
    `顺着本轮互动方向把眼前这段小戏演透，并让露缇顺着眼前物件、身体状态或习惯自然生出半步自己的尝试或留意（不凭空加新道具、不替玩家拿主意）；细节和情绪拆成多幕从容展开，整轮幕数随戏伸缩，不必对齐上轮长度；停笔落在活着的微动态或具体察觉上（不用静止静物冻场，也不每轮机械抛问号），末尾选项避免复读上轮同类选项。${cadenceHint}`,
    `格式锁：先完成两步思维链（法语 <think> → 中文 <planning> 现场直觉）；接着输出 <beat speaker="inner|yuma|lutie|npc"><text>...</text><exp-think>...</exp-think><lutie_cue .../></beat>（inner 严禁夹带引号台词；yuma/lutie/npc 严禁夹带动作描写；仅场景确有外部人物在场时克制用 npc 并附 name 与可选 silhouette；严格遵守当前房间「场景」有无水池与玻璃的物理事实）；ongoing 末尾附 2～3 个真正不同的 4～10 字简要意图 <choices>（tendency 按力度标 gentle/guide/bold，气氛合适时可有一项是${boldHint}；严禁同质化或写细碎动作），closing 末尾只附 <snapshot> 与 <journal>。`,
    '</depth_anchor>',
  ].join('\n');
}

// Safely extract clean narrative/style prompts from a SillyTavern preset JSON,
// stripping NSFW, jailbreak, bypass, and prefill modules.
const BLOCKED_PRESET_KEYWORDS = /nsfw|clewd|破限|防截断|防发情|防绝望|卡思维链|年龄截断|色情|违禁|jailbreak|bypass|prefill/i;
export function extractCleanStPresetPrompts(raw: unknown): { name: string; content: string }[] {
  if (!raw || typeof raw !== 'object') return [];
  const doc = raw as { prompts?: unknown[]; prompt_order?: { order?: { identifier: string; enabled?: boolean }[] }[] };
  if (!Array.isArray(doc.prompts)) return [];
  const byId = new Map<string, { name?: string; role?: string; content?: string }>();
  for (const item of doc.prompts) {
    if (item && typeof item === 'object' && 'identifier' in item) {
      const entry = item as { identifier: string; name?: string; role?: string; content?: string };
      byId.set(entry.identifier, entry);
    }
  }
  const order = doc.prompt_order?.find(o => Array.isArray(o?.order))?.order ?? [];
  const out: { name: string; content: string }[] = [];
  for (const slot of order) {
    if (!slot.enabled) continue;
    const entry = byId.get(slot.identifier);
    const name = (entry?.name ?? '').trim();
    const content = (entry?.content ?? '').trim();
    if (!content || entry?.role === 'assistant') continue;
    if (BLOCKED_PRESET_KEYWORDS.test(slot.identifier) || BLOCKED_PRESET_KEYWORDS.test(name) || BLOCKED_PRESET_KEYWORDS.test(content)) continue;
    if (/^\{\{setvar::/.test(content) && !content.includes('<')) continue;
    out.push({ name: name || slot.identifier, content });
  }
  return out;
}
