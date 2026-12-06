# LUTIE 核心引擎 V3 实施方案

本方案采用已确认的后端范围与首轮平衡参数。玩法依据为[《全案设计总结（v2.0）》](./游戏全案设计总纲（v2.0）.md)第三、四、六节及认知硬校验。后端在 `src/game/` 独立实现，验收覆盖单元测试和完整离线周目。

## 1. 现状与改造范围

| 现有模块 | V3 施工 |
| --- | --- |
| `state.ts` 已有观测切面、AVG 游标、分段费用、快照和研究所状态 | 新入口沿用 `brief → choose/prelude → theatre → settle → web_step → summary` 和同步纯函数风格。观测、顿悟和重逢共用切面流程。 |
| `catalog.ts`、`constellations.ts`、`studies.ts` 有固定词表、主题星蕾与观测素材 | 保留固定种子、果实和素材。动态主星从本局星图读取，四组固定主题与二心智上限退出 V3。房间与信物仍可催化伴星升职。 |
| `web-engine.ts` 区分环境伴星与种子，连线没有数值贡献 | V3 用统一伴星、无向边和光谱函数计算双向贡献、升职与无弦闭环。 |
| `decay.ts` 固定交替熄灭 4/3 颗；`waning-scenes.ts` 已按最近失词叙述 | 新退化按点承伤。结霜预告与实际结算共用一次纯模拟，实况继续供离线剧本和低语读取。 |
| `outings.ts`、`state.ts` 的静水 `-30` 普遍应用 | 静水强泄压限定在水域。费用函数与预估共用；沿用开局上限 100、房间门槛、研究所报告和末次提箱回看。 |
| `readings.ts`、`events.ts` 由现有状态推导定性读数和反馈 | 追加节点与水膜读数。V3 提供轻量状态差分供动画播放。 |
| `src/browser/{run,save}.ts` 与 `prototype/` 现有调用依赖 V2 | V3 导出普通 ES 模块函数及只读视图。浏览器接线另行进行。独立 V3 JSON 存档从新周目开始。 |

后续实现范围为 `src/game/*.ts`、`tests/*.mjs` 与 `prototype/js/runtime/game/` 下对应的生成文件。前端、浏览器宿主与网络部分留在现有实现。生成产物时定向核对游戏模块，避免整套构建重写静态系统面板。

## 2. 玩法规则

### 2.1 光谱、加固与升职

- 主星存自身点数 `{p,k,m}` 和 `repeatCount`。有效点数等于自身与有效伴星贡献之和。普通伴星附在一个主星上；连接伴星附在一条无向边上，两端各获得全额贡献。主动连线带有连接伴星，初始预设边可只保留拓扑。
- 直接用 JS `number`。门槛和近似等值使用 `1e-6` 容差，排序按实际值和稳定 ID。以 `T=p+k+m`、`D=max(100,T)` 计算三轴 `p/D, k/D, m/D`，空位为 `max(0,100-T)/100`。增减贡献后由原始值重算。例如 `p=30` 得到 12 点知识时，感知仍占 30%；撤回这笔贡献后恢复原留白。100 是光谱容量基准，总点数允许超过 100。
- 认知加固为 `S×A`。其中 `S=1+普通伴星数+1.5×连接伴星数+repeatCount`，`A=1+0.3×max(0,有效维度数−1)+ratioM`。单轴比重达到 10% 算一个有效维度。高阶心智线为 `ratioM ≥ 20%`，达到该线的动态主星即野生心智。新局沿用六个起始词，三颗本能星各为 `30/0/0`，全图 M 为零。温度与布丁的示例初始向量分别为 `30/0/0` 和 `10/20/0`。
- 单个统一伴星模型记录宿主、来源、贡献和剩余护盾。普通伴星 10–15 点，连接伴星 20–25 点，蒸馏连接沿用原向量按比例缩放。归一化名称使用 NFKC、大小写、空白和标点处理，并辅以显式同义表。同义升职转为原星固化一次，保留原伴星；近义分化如「温度 → 余温」可升职。墓碑阻止同一身份重生。
- 普通伴星升职生成母星与新星之间的一条边，蒸馏伴星向两端各回补原向量的 **90%**。连接伴星升职将 `A—B` 裂为 `A—C—B`，两条新边各携带原向量的 **80%**。新星自身总量钳位 25–40，另带 2–3 颗出生伴星。升职自动建边属于同一动作。
- 每切面常规新增至多 2 颗普通伴星、成功升职或同义降级至多一次。出生组、驻留修补使用各自数量上限。活主星达到约 42 颗时暂停常规升职，保留固化、连线和高阶涌现。所有本地配方及实体 ID 使用稳定输入顺序。

### 2.2 闭环与土壤

1. 枚举活图中 3 或 4 节点无弦环。四环中有对角线即剔除。按最小 ID 起转、比较正反序得到唯一环键。按平均认知加固降序、环键排序。首轮门槛为**均值 ≥4.0，且任意单点 ≥2.0**；两项完成率取较小值，低于 70% 为 `none`、未达标为 `brewing`、达标为 `ready`。
2. 成长季在离开 WEB 时取 Top-3，一季一批。已完成、有星蕾或仍在休眠的环先跳过。`PASS` 是本次无涌现，保存该时的浮点平均加固和有效维度；加固较快照增长至少 35% 或出现新的有效跨界可复审。`EMERGE` 是生成许可。本地判定要求至少两种主导方向且至少一个跨界节点，输出名称和倾向后仍由游戏规则校验。
3. 每季最多采纳一个新星蕾，同时至多悬停两枚。满额暂停审查，未采纳候选后续仍可排队。星蕾保存审核时的词条、闭环和血统，此后断边也保留。成长年玩家安排顿悟时占用当季唯一行动，完成 AVG 结算后结晶，标记环完成，并只连接仍存活的母星。待办、预留和结晶状态随存档保存。
4. 五场所为 `pool / office / support / living(dining) / outing`。固定种子和场所配置 `boundary, attachment, self, horizon` 四维土壤。动态节点出生用 **40% 场所 + 60% 母星平均**归一，缺母星时取场所。野生心智沿用同一继承规则。
5. 果实势能按存活的非本能、非果实主星求和 `reinforcement × 对应土壤分量 × 倍率`。普通倍率 1，野生心智首轮倍率 2。四轴对应 `boundary / home / identity / freedom`。首轮在 Cycle 4–6 结算首次达 12 时成熟并点亮相应果实，使用 `0/10/30` 初始向量和势能贡献突出的活星锚点。成熟纪录只写一次。退化后熄灭的果实仍可回看，路由只计活着的果实。

### 2.3 Cycle 7–8 退化守城

| 年度 | 五季衰退点 |
| --- | --- |
| Cycle 7 | 5 / 7 / 9 / 11 / 13 |
| Cycle 8 | 16 / 20 / 25 / 30 / 36 |

- 选敌直接排序**全图非基底活星**。优先有效 M 原始点数高、再按 K 高、连接度数少、加固低、稳定 ID。选定高位目标后，先打其直连最脆弱的非基底邻星一颗（度数、加固、ID），再打目标。外围承伤不递归，轮到下一个目标才重新排序。
- 每颗承伤星依次消耗普通伴星、连接伴星、本体。普通伴星低于 13 点挡 1 点，其余挡 2 点。连接低于 23 点挡 2 点，其余挡 3 点。组内先剥剩余护盾最弱者。本体首次受击时用 `max(2,ceil(2×reinforcement))` 初始化，只记录 `bodyShield` 剩余值。每点承伤减一盾，自身 P/K/M 保持原值；伴星消失照常撤回贡献，本体归零时熄灭、断边、撤回仍附在断边上的连接贡献。
- `water/light/touch` 永不熄灭。非基底耗尽后才处理仍带后天贡献的本能星，到其本体时卸除后天贡献并回到 `30/0/0`。全图再无合法承伤时，余点自然结束。
- `lingerReview(state,nodeId)` 每个退化季一次，和常规观测并行。预告该星会熄灭时，抵挡一次致命点，并让该星退出当季后续选敌。已有本体缺损时，按当前加固换算的护盾值补至多 2 点。其余情况下，弱盾补 2 颗、已有护盾补 1 颗，单星最多保有 2 颗驻留修补伴星。无实际增益时保留本季驻留机会。
- 退化季只执行常规观测和驻留，暂停成长、升职、新连线、星蕾破壳及晶核重逢。生理与观测还会记日志，但这些动作不会改写退化季图。`previewNextDecay(state)` 用同一个模拟器计算即将落地的一潮，结算前预告本季，结算后预告下一季；第六年最后一次结算后能预告首潮。驻留改变输入后立即重算。实际退化记录切面号以防存档恢复后重扣。

### 2.4 静置柜、摇篮和器具

- 终局选中的是第八年最后一潮之后仍存活的非基底主星。一次选择须为 **1 颗高阶心智**或**2–3 颗普通主星**，也可跳过。每枚晶核存名称、周目、野生及心智标记、土壤、2–3 个不同语义锚点、最近对应快照或离线描述，以及宿主传入的时间戳。锚点优先取母星、连接星或真实观测接触词。候选需具备足够可靠的锚点。
- 静置柜只追加。开新局可选 0–3 枚放入摇篮，晶核从沉底状态开始，活图初始为零心智。沉底期间真实观测接触锚点时可触发既视感：同一晶核与锚点组合首次命中带来双倍理解、1 颗旧梦伴星及该事件首次正向选项压力减半。每场至多一次，旧梦伴星计入常规 2 颗预算。通用房间费用、工况和外出费用沿用自身规则。
- 普通晶核在 Cycle 2–3 可随锚点接触浮出，错过后在 Cycle 4–6 仍可浮出。高阶晶核从 Cycle 4 起有效重逢后转为 `ready_to_awaken`，须完成专属切面才浮出。既视感消费和苏醒资格分别判断。同义活星复遇时固化原星，晶核原件始终留柜。
- 历史事实记录真实干涸、提箱实际达到压力预警、第七年已结算退化。后续周目在研究所目录解锁相应器具，合格报告时申领，器具仅在本局生效。首轮测试值为隔音手提罐减提箱入场压力 8，局部微雾座指定岸上房间耗水乘 0.8，稳频音叉减以太工况额外压力 8。

### 2.5 终局、压力和读数

清潮后离开最后一个 WEB 步进入 `summary`，此时幸存图冻结。玩家只提交一次 **`finalizeRun(state, { intent, nodeIds }, createdAt)`**。同一组 `nodeIds` 先校验封晶容量和候选资格，再作为野史路由的最终锚点，同时生成晶核和结局档案。空数组代表跳过封晶，仍可结局。非法选择保留原状态；确认后重复调用不会发出第二套晶核或档案。

| 优先 | 舞台 | 路由条件 |
| --- | --- | --- |
| 1 | 野史 `UNCLASSIFIED` | 最强野生心智加固 ≥ 最强活着的成熟果实 ×1.3，或无活着的成熟果实且有野生心智，或本次封入晶核的节点非空且全为野生心智。由仅锚定规则触发时，选被封存的野生心智作舞台锚点；数值优势路径使用最强野生心智。 |
| 2 | 逆转之刹那 | **最终清潮后至少 2 颗成熟果实或高阶心智主星存活**，且玩家主动选择逆转。两类按 ID 去重，可混搭；清潮后的存活结果即守城判定。 |
| 3 | 献给诺伦斯 | 主动交给研究所、曾如实上报，且还有存活成熟果实。 |
| 4 | 放归迷雾海 | 主动放归、曾提箱到迷雾浅滩，且 `freedom` 成熟并存活。 |
| 5 | 箱庭私藏 | 主动留守，且 `home` 成熟并存活。 |
| 6 | 释怀与余响 | 主动告别，或采用默认意向且有存活成熟果实或末次提箱回看。 |
| 7 | 静水归初 | 其余默认路径。 |

每个舞台输出主题、平权叙事护栏、可选副标题节点、三张核心快照及 6–8 幕本地演出。快照优先使用真实开局、舞台相关、末年记录并去重，缺项用标明来源的底本补足。正统归档固定六槽，每槽追加不同周目的记录；野史追加到独立列表。

- **静水减压**限定在水域。`still` 的 `-30` 在 `pool` 生效，其他房间和外出照常计天气、选项和研究所审查。预估与实际结算走同一费用计算，并覆盖器具和首见冲击。生理开局上限继续用 100，保留现在的早期房间路线。
- **定性读数**通过 `readings.ts` 输出初生空廓、渐趋丰盈、圆满饱和，纯粹感官、纯粹知识、二元交融、三界贯通、心智觉醒，以及微弱摇曳、清晰稳固、深植于心。首轮充盈分界为 0.4 和 1，稳固分界为 3 和 7。质地优先判定心智线，再按有效维度分三元、二元及单轴。光谱可用于绘图，水膜枚举为 `none / brewing / ready`。默认文案用定性词，汇总给宏观年份和快照数。

## 3. 游戏状态、只读数据与调用接口

新入口拟为 `src/game/engine-v3.ts`。常规动作直接传入状态并返回下一状态，与现在的 `game.update(s => reducer(s, ...))` 同形。无效动作原样返回，阶段与当季实际记录防止重复执行。前端以 `readGame(state)` 取得只读数据，按需调用 `diffAnimations(previous,next)`。下面列出首轮接口与主要数据结构。

```ts
import type { ActionTarget, AirMode, CurrentTurn, RoomId, RunState, SliceLogEntry,
  SnapshotMemory } from './state.ts';
import type { Beat, SliceScript } from './providers.ts';
import type { Destination, Outing, OutingMode } from './outings.ts';

type Id = string;
type Points = Readonly<{ p: number; k: number; m: number }>;
type Spectrum = Readonly<Points & { empty: number }>;
type SoilGene = Readonly<{ boundary: number; attachment: number; self: number; horizon: number }>;
type FruitId = 'boundary' | 'home' | 'identity' | 'freedom';
type Place = 'pool' | 'office' | 'support' | 'living' | 'outing';
type Frozen<T> = T extends object ? { readonly [K in keyof T]: Frozen<T[K]> } : T;

type Star = Readonly<{
  id: Id; name: string; semanticKey: string;
  role: 'seed' | 'dynamic' | 'fruit';
  isInstinctBase: boolean; alive: boolean; bornSlice: number;
  intrinsic: Points; repeatCount: number; bodyShield?: number;
  soilGene: SoilGene; place: Place; parentIds: readonly Id[];
}>;
type Attachment = Readonly<{ kind: 'star'; starId: Id } | { kind: 'edge'; edgeId: Id }>;
type Satellite = Readonly<{
  id: Id; name: string; semanticKey: string; attachment: Attachment;
  source: 'event' | 'emergence' | 'link' | 'distillation' | 'review' | 'old_dream';
  status: 'attached' | 'lost' | 'promoted'; contribution: Points; shield: number;
  promotedTo?: Id;
  catalyst?: Readonly<{ targetId: Id; rooms: readonly RoomId[]; itemTags: readonly string[] }>;
}>;
type Edge = Readonly<{
  id: Id; ends: readonly [Id, Id]; status: 'live' | 'split' | 'broken';
  satelliteId?: Id; bridgeZh?: string; bridgeEn?: string;
}>;
type Concept = Readonly<{ name: string; points: Points }>;
type Loop = Readonly<{
  key: string; nodeIds: readonly Id[]; mean: number; minimum: number;
  effectiveDimensions: readonly number[];
}>;
type Bud = Readonly<{
  id: Id; loopKey: string; parentIds: readonly Id[]; eventId: Id;
  status: 'pending' | 'reserved' | 'crystallized';
  place: Place; soilGene: SoilGene; concept: Concept; theme: string;
}>;
type WebV3 = Readonly<{
  nodes: Readonly<Record<Id, Star>>;
  satellites: Readonly<Record<Id, Satellite>>;
  edges: Readonly<Record<Id, Edge>>;
  buds: readonly Bud[];
  loopCooldowns: Readonly<Record<string, number>>;
  loopCooldownDimensions: Readonly<Record<string, readonly number[]>>;
  completedLoops: readonly string[];
  fruitMaturedAt: Readonly<Partial<Record<FruitId, number>>>;
  pendingReveal: readonly Id[];
  nextId: number;
}>;

type DecayReport = Readonly<{
  slice: number;
  hitNodeIds: readonly Id[]; extinguishedNodeIds: readonly Id[];
  hitSatelliteIds: readonly Id[]; extinguishedSatelliteIds: readonly Id[];
  brokenEdgeIds: readonly Id[]; resetInstinctIds: readonly Id[];
}>;
type Review = Readonly<{
  slice: number; nodeId: Id; kind: 'block_lethal' | 'repair_body' | 'grow_shield';
}>;
type Core = Readonly<{
  id: Id; runIndex: number; name: string; isWild: boolean; isMind: boolean;
  soilGene: SoilGene; parentAnchors: readonly [string, string] | readonly [string, string, string];
  snapshot: Readonly<{ quote: string; memoryId?: Id }>;
  createdAt: number;
}>;
type CradleSlot = Readonly<{
  coreId: Id; status: 'submerged' | 'ready_to_awaken' | 'awakened';
  usedAnchors: readonly string[]; awakenedNodeId?: Id;
}>;
type ResearchFact = 'dried_out' | 'outing_strain' | 'cycle_7_decay';
type InstrumentId = 'soundproof_carrier' | 'local_mist_seat' | 'ether_tuning_fork';
type CanonStage = 'STILL_WATER' | 'LETTING_GO' | 'PRIVATE_GARDEN' | 'NORLENS' | 'FOG_SEA' | 'REVERSAL';
type StageId = CanonStage | 'UNCLASSIFIED';
type EndingIntent = 'none' | 'farewell' | 'keep' | 'institute' | 'release' | 'reverse';
type FinaleChoice = Readonly<{ intent: EndingIntent; nodeIds: readonly Id[] }>;
type StageSnapshot = Readonly<{ quote: string; source: 'observation' | 'fallback'; memoryId?: Id }>;
type EndingBeat = Frozen<Omit<Beat, 'choices'>>;
type EndingStageSheet = Readonly<{
  stageId: StageId; isWild: boolean; title: string;
  subtitleNode: Readonly<{ id: Id; name: string }> | null;
  visualTheme: string; toneGuardrail: string;
  keySnapshots: readonly [StageSnapshot, StageSnapshot, StageSnapshot];
  fallbackBeats: readonly EndingBeat[]; // 运行时校验 6–8 幕
}>;
type EndingRecord = Readonly<{
  runIndex: number; stage: EndingStageSheet; beats: readonly EndingBeat[];
  coreIds: readonly Id[]; completedAt: number;
}>;
type Profile = Readonly<{
  cabinet: readonly Core[]; researchFacts: readonly ResearchFact[];
  canonArchive: Readonly<Record<CanonStage, readonly EndingRecord[]>>;
  wildArchive: readonly EndingRecord[];
}>;

type SceneTarget = ActionTarget | 'bud_insight' | 'core_reunion';
type SceneLocation = Readonly<
  | { kind: 'window' }
  | { kind: 'room'; room: Exclude<RoomId, 'pool'> }
  | { kind: 'outing'; dest: Destination }
>;
type SceneReplay = Readonly<{
  sceneId: Id; where: string;
  choice: Readonly<{ index: number; label: string }>;
  beats: readonly EndingBeat[];
}>;
type Memory = Frozen<Omit<SnapshotMemory, 'room'> & {
  id: Id; room: SceneTarget; anchorKeys: readonly string[];
  location?: SceneLocation; replay?: SceneReplay;
}>;
type SceneTurn = Frozen<Omit<CurrentTurn, 'target'> & {
  target: SceneTarget;
  special?: { kind: 'bud'; budId: Id } | { kind: 'reunion'; coreId: Id };
  resonance?: { coreId: Id; anchor: string; nodeId: Id };
}>;
type RunV3 = Frozen<Omit<RunState,
  'version' | 'web' | 'turn' | 'snapshots' | 'history'> & {
  runIndex: number; web: WebV3; turn: SceneTurn | null;
  snapshots: readonly Memory[];
  history: readonly (Omit<SliceLogEntry, 'room'> & { room: SceneTarget })[];
  cradle: readonly CradleSlot[];
  research: { eligible: readonly InstrumentId[]; claimed: readonly InstrumentId[] };
  review: Review | null; lastDecay: DecayReport | null; lastLoopReviewSlice?: number;
  ending: EndingRecord | null;
}>;
type GameV3 = Readonly<{ version: 3; run: RunV3; profile: Profile }>;

type Reading<T extends string> = Readonly<{ kind: T; label: string }>;
type Fullness = 'hollow' | 'filling' | 'full';
type Texture = 'perception' | 'knowledge' | 'blended' | 'triple' | 'mind' | 'latent_mind' | 'unformed';
type Stability = 'flickering' | 'steady' | 'rooted';
type Membrane = 'none' | 'brewing' | 'ready';
type StarView = Readonly<Pick<Star, 'id' | 'name' | 'role' | 'alive' | 'isInstinctBase' | 'parentIds'> & {
  isMind: boolean; spectrum: Spectrum; halo: 1 | 2 | 3; satelliteIds: readonly Id[];
  fullness: Reading<Fullness>; texture: Reading<Texture>; stability: Reading<Stability>;
}>;
type LoopView = Readonly<Pick<Loop, 'key' | 'nodeIds'> & {
  membrane: Membrane; sleeping: boolean; budId?: Id;
}>;
type Action = Readonly<{ kind: 'room'; room: RoomId; itemId?: Id }
  | { kind: 'outing'; dest: Destination; mode: OutingMode }>;
type Impact = Readonly<{
  hydration: Reading<'gain' | 'still' | 'cost'>; pressure: Reading<'gain' | 'still' | 'cost'>;
  hydrationFill: number; pressureFill: number;
  hydrationMagnitude: 0 | 1 | 2 | 3; pressureMagnitude: 0 | 1 | 2 | 3;
  risk?: 'critical' | 'overload' | 'both';
}>;
type RunView = Readonly<{
  runIndex: number; cycle: number; phase: RunV3['phase']; air: AirMode; inspiration: number;
  brief: Readonly<{ title: string; note: string }>;
  vitals: Readonly<{
    hydration: Reading<'critical' | 'parched' | 'steady' | 'brim'>;
    pressure: Reading<'calm' | 'lively' | 'strained' | 'overload'>;
    hydrationFill: number; pressureFill: number;
  }>;
  scene: Readonly<{
    id: Id; where: string; beat: number; choice: number | null; beats: readonly EndingBeat[];
    target: SceneTarget; location: SceneLocation; outing: Readonly<Outing> | null;
    choices: readonly Readonly<{ index: number; label: string; hint: string; impact: Impact }>[];
  }> | null;
  nodes: readonly StarView[];
  satellites: readonly Pick<Satellite, 'id' | 'name' | 'status' | 'source' | 'attachment' | 'promotedTo'>[];
  edges: readonly Edge[];
  loops: readonly LoopView[];
  buds: readonly Readonly<Pick<Bud, 'id' | 'parentIds' | 'status'> & { title: string; available: boolean }>[];
  decay: Omit<DecayReport, 'slice'> | null;
  reviewAvailable: boolean;
  memories: readonly Readonly<Pick<Memory, 'id' | 'nodeId' | 'room' | 'quote'> & {
    cycle: number; location: SceneLocation | null; outing: Readonly<Outing> | null; replay: SceneReplay | null;
  }>[];
  snapshotCount: number; items: Frozen<RunState['items']>;
  cabinet: readonly Pick<Core, 'id' | 'name' | 'runIndex' | 'isMind' | 'isWild' | 'snapshot'>[];
  cradle: readonly Readonly<Pick<CradleSlot, 'coreId' | 'status' | 'awakenedNodeId'> & { name: string }>[];
  canonArchive: Profile['canonArchive']; wildArchive: Profile['wildArchive'];
  instruments: readonly Readonly<{ id: InstrumentId; name: string; canClaim: boolean; claimed: boolean }>[];
  finale: Readonly<{
    intents: readonly EndingIntent[];
    candidates: readonly Readonly<{ id: Id; name: string; isWild: boolean; isMind: boolean }>[];
    ending: EndingRecord | null;
  }> | null;
}>;

type AnimationEvent =
  | Readonly<{ type: 'graph_changed'; bornNodeIds: readonly Id[]; bornSatelliteIds: readonly Id[];
      addedEdgeIds: readonly Id[]; lostSatelliteIds: readonly Id[]; removedEdgeIds: readonly Id[];
      promotions: readonly Readonly<{ satelliteId: Id; nodeId: Id }>[] }>
  | Readonly<{ type: 'bud_ready'; ids: readonly Id[] }>
  | Readonly<{ type: 'decay_applied'; outcome: DecayReport }>
  | Readonly<{ type: 'core_resonance'; coreId: Id; kind: 'deja_vu' | 'awakened' }>
  | Readonly<{ type: 'ending_ready'; stageId: StageId }>;

type GrowthProposal = Readonly<
  { kind: 'reinforce'; nodeId: Id }
  | { kind: 'add_satellite'; nodeId: Id; concept: Concept }
  | { kind: 'promote'; satelliteId: Id; concept: Concept }
>;
type GrowthContext = Readonly<{
  slice: number; cycle: number; place: Place; script: Frozen<SliceScript>; branch: number;
  focus: readonly StarView[]; satellites: readonly Satellite[];
}>;
type LoopContext = Readonly<{ place: Place; candidates: readonly Loop[]; nodes: readonly StarView[] }>;
type LoopVerdict = Readonly<
  { key: string; kind: 'PASS' }
  | { key: string; kind: 'EMERGE'; concept: Concept; theme: string }
>;

interface LoopJudge {
  judge(input: LoopContext): Promise<readonly LoopVerdict[]>;
}
interface EvolutionEngine {
  propose(input: GrowthContext): Promise<readonly GrowthProposal[]>;
}
interface EndingRenderer {
  render(sheet: EndingStageSheet): Promise<readonly EndingBeat[]>;
}

declare function startNewRun(): GameV3;
declare function restoreGame(json: string | null): GameV3;
declare function serializeGame(state: GameV3): string;
declare function readGame(state: GameV3): RunView;
declare function diffAnimations(previous: GameV3, next: GameV3): readonly AnimationEvent[];
declare function forecastAction(state: GameV3, action: Action):
  Readonly<{ allowed: boolean; reason?: string; impact?: Impact }>;

declare function chooseAction(state: GameV3): GameV3;
declare function selectAir(state: GameV3, air: AirMode): GameV3;
declare function commitAction(state: GameV3, action: Action): GameV3;
declare function playScene(state: GameV3): GameV3;
declare function setBeat(state: GameV3, beat: number): GameV3;
declare function applyChoice(state: GameV3, index: number): GameV3;
declare function settleSlice(state: GameV3, growth?: readonly GrowthProposal[]): GameV3;
declare function enterWebStep(state: GameV3): GameV3;
declare function addLink(state: GameV3, from: Id, to: Id,
  bridge?: Readonly<{ zh: string; en?: string }>): GameV3;
declare function revealWeb(state: GameV3): GameV3;
declare function advanceSlice(state: GameV3, verdicts?: readonly LoopVerdict[]): GameV3;
declare function reserveBud(state: GameV3, budId: Id): GameV3;
declare function reserveReunion(state: GameV3, coreId: Id): GameV3;
declare function claimInstrument(state: GameV3, id: InstrumentId): GameV3;

declare function previewNextDecay(state: GameV3): DecayReport | null;
declare function lingerReview(state: GameV3, targetNodeId: Id): GameV3;
declare function contextForGrowth(state: GameV3): GrowthContext | null;
declare function collectEligibleLoops(state: GameV3): LoopContext | null;
declare function previewEnding(state: GameV3, choice: FinaleChoice): EndingStageSheet | null;
declare function finalizeRun(state: GameV3, choice: FinaleChoice, createdAt: number,
  renderedBeats?: readonly EndingBeat[]): GameV3;
declare function startNextRun(state: GameV3, coreIds: readonly Id[]): GameV3;

declare function readFullness(spectrum: Spectrum): Reading<Fullness>;
declare function readTexture(spectrum: Spectrum): Reading<Texture>;
declare function readStability(reinforcement: number): Reading<Stability>;
declare function readMembrane(loop: Loop): Membrane;
```

- 本地闭环、成长与演出以纯函数直接跑通，也是省略可选插件结果时的默认行为。未来宿主只在需要时取相应输入、等待三个插件之一，再把提案交回同步规则函数。等待期间可用当前状态的对象身份比对起始状态，避免应用过期结果。引擎始终重新校验候选、数值、名称、阶段与演出格式。终局由引擎路由，渲染器只提供台词。
- WEB 按稳定 ID 索引节点、边和伴星，消费光谱和定性读数。结霜每次从当前状态读取，实际退化从 `decay_applied` 播放。状态投影负责普通刷新，五类差分只用于动画。退化造成的边和伴星损失集中在退化事件，避免同一次变化播两遍。重新载入只读取当前视图。
- 本地 AVG 复用现有静态剧本生成函数，随同步动作载入。进场、选分支和结算按阶段应用各自费用。顿悟与重逢也必须走完选项和结算，恢复 V3 时沿用已存阶段。最后一潮在观测结算时发生，随后开放一次终局确认。

## 4. V3 存档

存档是 `JSON.stringify({ version: 3, run, profile })`。读取时安全解析并检查版本、必要字段和关键引用。空档、无效 JSON、缺少必要字段或 `version !== 3` 均返回干净的 V3 新局。浏览器后续接线建议使用独立键 `lutie.game.core.v3`，旧键 `lutie.game.progress` 可原样保留。后端验收用同步编码与恢复测试验证周目快照、柜藏、档案和摇篮；只读光谱与预告从原始存档重算。

## 5. 实施与测试

| 步骤 | 施工 | 验收 |
| --- | --- | --- |
| 1. 动态星图 | V3 类型、光谱、节点/伴星/边及两种升职 | 光谱总和与回退误差、10%/20%/100 边界、双向贡献撤回、蒸馏 90%/80%、字面去重和切面配额。 |
| 2. 闭环与成长 | 3/4 无弦搜索、Top-3、星蕾切片、土壤、固定果实和本地提案 | 四环弦、环键去重、稳定排序、35% 与跨界复审、满蕾顺延、断边仍留蕾、真实支付一次切片、42 节点图、土壤归一和果实一次成熟。 |
| 3. 退化与费用 | 全图优先级、三层承伤、驻留、同步预告和静水校准 | 十潮数值、全图排序、外围先挡、盾值下降时自身向量不动、殉爆撤回和本能保护；三种驻留行为及预告等于实况；岸上和外出无静水强减压。 |
| 4. 终局与跨局 | 合并终局确认、柜藏、摇篮及科研器具 | 六种正统与三条野史入口；任意两种成熟/高阶心智搭配可解锁逆转；同一组 ID 决定野史锚定并封晶；空选、非法选及重复确认；跨三局保住首局晶核，摇篮开局零 M、真实苏醒和器具限定。 |
| 5. 对外接口与整局 | 同步 JSON、只读视图和动画差分，导出三类异步插件接口 | 旧版本直接新开、V3 在 AVG/结算/未凝晶状态往返；加载无动画重播；本地完整 42 切面及次局、相同输入结果可复现；现有测试继续通过。 |

后端验收运行 `npx tsc --noEmit -p tsconfig.runtime.json`、`npx vue-tsc --noEmit` 与 `npm test`，并核对生成的游戏模块。先完整跑一局，再根据实际生长密度和清潮后的幸存情况调首轮参数。
