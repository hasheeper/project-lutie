# 《光与水的孩子 · Lutie》核心流程与认知概念网研发规格与验收基准

> **文档定位**：多 AI 协作的研发规格与验收契约文档，基于 [初版游戏设计大纲（v1.0）](初版游戏设计大纲（v1.0）.md) 与 [2026-12-02 实码勘探报告](new-plan-audit.md) 收口编写。\
> **角色分工**：本文档起草方仅负责**前期勘探、规格对齐与逐阶段实机/自动化验收**，不直接编写业务代码；下游施工 AI 按本文档的里程碑（M1～M4）、数据契约与验收清单分批交付，每完成一个里程碑提交验收。

---

## 0. 本期研发边界（做什么 / 明确暂缓什么）

为避免范围蔓延、优先跑通游戏本体好玩的核心循环，本期严格按以下边界执行：

### 本期必做（In Scope）
1. **完整单局核心流程（Slice 01 ～ 42 / Cycle 01 ～ 08）**：统一 `src/game/` 状态机、v2 本地存档、当季外部简报、三档工况真实博弈、房间动线补齐、剧场结算真正回写概念网、修复当前实测已暴露的 5 项缺陷。
2. **认知概念网核心玩法（仅 YUMA 视角）**：三类小伴星（氛围护盾 / 种子升职 / 闭环彩光星蕾出金）、连线灵感预算、YUMA 推导与「快照记忆」回看、四象限生长拓扑与词库扩容。
3. **舱门外出与全息物品闭环**：`推门外出`（独行采买 / 提箱同行）、三个固定去向、第 3 / 5 / 7 年生物研究所关键分支、5 类感官全息物品动态落桌与催化种子升职。
4. **C07～C08 逆向退化玩法闭环（仅机制）**：双上限 `-15` 萎缩、地图逐区封锁、**秋叶式概念雪崩**（伴星先散消耗抗抹除值 → 每回合熄灭 3.5～4 颗主星 → 已知词表同步缩减并驱动退化演出）。
5. **AI 零返工插槽**：在规则层预留异步 `ContentProvider` 接口，本期全部使用确定性 `StaticContentProvider`（静态表 + 模板）跑通，确保最后接 LLM 时不动核心循环与 UI。

### 本期明确不做 / 延后（Out of Scope）
- **AI / LLM 工程**：暂不接模型 API、不做 Prompt 工程或后端代理（留到核心玩法全部验收后接入）。
- **音频系统**：暂不做 BGM、环境水声、音效、隔窗滤波（保留系统面板音频页 UI 现状即可）。
- **结局系统与 NG+ 多周目轮回**：暂不做终局「记忆晶核」锚点抉择 UI、多结局 CG/分支演职员表、双金共鸣真结局（第 42 切面结束先落一个简洁的「本轮观测汇总 + 重新开始」收口页）。
- **概念网 `LUTIE` 感官视角**：暂不做星图内的 `LUTIE` 切换（`web.js` 中保持置灰或隐藏，仅完善 `YUMA` 视角；观察舱主界面的右下角 `VIEW` 晶核保持原功能不回退）。
- **新增大型美术资产**：暂不要求重绘新房间图、幼体/果冻球独立立绘或新大肢体切片（优先复用现有立绘/3D 模型/3 张手绘室内图，修好资源打包路径）。

---

## 1. 当前代码基线与必须优先修复的 5 项实测缺陷

### 1.1 快速文件地图（免施工 AI 盲扫全仓）
| 层级 | 核心文件 | 当前职责与状态 |
| --- | --- | --- |
| **纯 TS 规则层** | [`src/game/catalog.ts`](../../src/game/catalog.ts)、[`observation.ts`](../../src/game/observation.ts)、[`care.ts`](../../src/game/care.ts)、[`connections.ts`](../../src/game/connections.ts)、[`progress.ts`](../../src/game/progress.ts) | 共 344 行，仅覆盖旧版敲窗/照料/16 节点原型连线；经 `tsc -p tsconfig.runtime.json` 编译到 `prototype/js/runtime/game/` |
| **持久化层** | [`src/browser/save.ts`](../../src/browser/save.ts) | 仅 v1 存档（`discoveries / pending / connections / emergences` + `autoRecord`） |
| **Vue 面板层** | [`src/ui/system/SystemPanel.vue`](../../src/ui/system/SystemPanel.vue)、[`pages.ts`](../../src/ui/system/pages.ts)、[`host.ts`](../../src/ui/system/host.ts) | 4 页设置面板；「存档」页目前显示写死的 `CYCLE 04 / 08 · DAY 112` |
| **观察舱与感官** | [`prototype/index.html`](../../prototype/index.html)、[`prototype/js/core.js`](../../prototype/js/core.js)、[`main.js`](../../prototype/js/main.js)、[`hud.js`](../../prototype/js/hud.js)、[`sense.js`](../../prototype/js/sense.js) | `window.Lutie` store 与单一 RAF 渲染循环、液态玻璃 HUD、敲窗/照料/感官视角 |
| **切面演示层（未入 TS）** | [`prototype/js/vitals.js`](../../prototype/js/vitals.js)、[`rooms.js`](../../prototype/js/rooms.js)、[`shore.js`](../../prototype/js/shore.js)、[`passage.js`](../../prototype/js/passage.js)、[`theatre.js`](../../prototype/js/theatre.js)、[`demo.js`](../../prototype/js/demo.js) | 当前工作区新增原型；42 切面 UI、三档工况、地图选房、岸上 3 房、5 套手写剧本均在此，**均未存档且未与概念网打通** |
| **概念网渲染** | [`prototype/js/web.js`](../../prototype/js/web.js)（2386 行） | 力导向物理、双级缩放 LOD、拖拽连线、隐性小点唤醒、桥词菱形与心智结晶动画 |
| **3D 地图与工作台** | [`design-studio/space.mjs`](../../design-studio/space.mjs)、[`overview.js`](../../design-studio/overview.js)、[`prototype/js/map.js`](../../prototype/js/map.js)、[`map-fields.js`](../../prototype/js/map-fields.js) | 四区 100㎡ 模型（`habitat / office / support / living`），三视图叠加，**禁止破坏** |
| **2D 活立绘** | [`prototype/js/rig-host.js`](../../prototype/js/rig-host.js)、[`prototype/works/lutie/`](../../prototype/works/lutie/koma-work.json) | 78 层 / 73 骨 / 14 态语义表情 / 贴玻璃右手差分 / 说话口型，**禁止破坏** |
| **构建与测试** | [`vite.config.js`](../../vite.config.js)、[`tests/game.test.mjs`](../../tests/game.test.mjs)、[`tests/expressions.test.mjs`](../../tests/expressions.test.mjs)、[`tests/smoke.mjs`](../../tests/smoke.mjs) | `npm test` 32 项全通过；`design-studio` 9 项测试全通过 |

### 1.2 实测已暴露的 5 项核心缺陷（须在 M1 一并根治）
1. **剧场结算与概念网完全脱节**：[`theatre.js`](../../prototype/js/theatre.js#L984-L1000) 结算日记中打印的“种子萌芽 / 棱镜升职金色知识节点 / 星蕾充能”全是静态字符串，不修改 `L.Web` 也不写入存档。
2. **快照记忆金句错配玩家分支**：[`theatre.js`](../../prototype/js/theatre.js#L291-L296) 每套剧本只写死一句 `journal.quote`（例如在客厅选“棱镜彩虹”，结算却摘录另一分支的“看海”台词），且结算卡片关闭后即丢弃。
3. **回合末自动补满凝润破坏“上岸↔回水”核心张力**：[`vitals.js`](../../prototype/js/vitals.js#L528-L529) 在 `endSlice()` 中无条件执行 `refill`（`静水恒温` 下 `refill = 1`），导致玩家去了高耗水客厅后无需选 `01 水池`，下回合自动满血到 100。**修正原则**：回满凝润 / 大幅泄压必须由玩家主动选择 `01 水域与亲水台` 或使用池内照料触发；`静水恒温` 应加成**选水池时的恢复量**与每回合稳定降压，而不是让岸上探索白嫖回满。
4. **v1 存档缺位 + 硬编码第 4 年中盘开局**：[`vitals.js`](../../prototype/js/vitals.js#L58) 默认 `slice: 18`，刷新后切面、凝润、压力、工况全部重置，无法跑完整单周目。
5. **岸上室内背景在生产构建包中 404**：[`shore.js`](../../prototype/js/shore.js#L24-L28) 以裸字符串引用 `../references/game-hud/shore-*.png`，既未通过 Vite 资源导入（如 `new URL(..., import.meta.url).href`），也未列入 [`vite.config.js`](../../vite.config.js#L44) 的静态复制列表，导致 `dist/` 预览全部 404。

---

## 2. 架构纪律与红线（所有施工 AI 共同遵守）

1. **纯规则进 `src/game/`，渲染留 `prototype/js/`**：
   - 所有状态流转、生理结算、简报修正、概念网拓扑/伴星/升职/闭环星蕾/秋叶熄灭、外出与物品催化规则，必须写成**零 DOM、零 `window` 依赖的纯 TypeScript 模块**放在 `src/game/`，保证 `node --test` 毫秒级可测。
   - 浏览器持久化统一收口在 `src/browser/save.ts`。
   - `prototype/js/*.js` 仅作为视图与动画适配层，消费 `src/game/` 输出的状态和变更事件；保留兼容期 `window.Lutie` 命名空间与现有视觉动效、液态玻璃和渲染循环。
2. **双运行模式构建纪律**：
   - 任何时候执行 `npm run build` 必须 `0 error`（依次通过 `vue-tsc`、`tsc -p tsconfig.runtime.json`、`vite build --mode static-panel`、`vite build`）。
   - 同时保障 `npm run dev`、直接静态托管（读取 `prototype/js/runtime/`）与 `dist/` 在根路径 `/` 及子路径 `/project-lutie/` 均无 404 和控制台报错。
3. **只读保护区（非必要严禁改动）**：
   - `prototype/works/lutie/`（立绘切片、骨骼、`lutie-live.js`）
   - `design-studio/`（3D 空间模型与测试）
   - `prototype/css/tokens.css` 字体体系与已定型的液态玻璃视觉语言
   - 既有调试入口 `?preview=...` 与 `window.LutieDemo` 需保持可用（可增量扩展新调试方法，勿破坏旧命令）。
4. **14 态合法表情白名单约束**：
   - 所有剧本 `beat.expression` 必须严格落在 `lutie-live.js` 的 14 态白名单内：
     `calm | happy | sparkle | curious | squeeze | yummy | puzzled | dizzy | shock | teary | drowsy | blank | overload | hollow`
   - 身体动作字段沿用 `rig-host.js` / `lutie-live.js` 现有合法值（`rest | open | peek | pause | bounce | nod | double | droop | flinch | sway | nestle | sleep | shake | brace`）及 `glassTouch`。

---

## 3. 统一数据契约与 AI 预留插槽

### 3.1 单局状态与 v2 存档结构（`src/game/state.ts` + `src/browser/save.ts`）
`localStorage` 键沿用 `lutie.game.progress`（v2 Schema；读取到旧版 `version: 1` 数据时，安全迁移已发现/已连线概念或干净回退到新局初始态，损坏 JSON 必须安全回退且不抛异常）：

```ts
export type AirMode = 'still' | 'mist' | 'tide';
export type TurnPhase =
  | 'brief'     // 切面开场：查看双生理槽、当季外部简报、切换工况
  | 'choose'    // 决策中：MAP 选房间 或 推门外出
  | 'prelude'   // 观察窗/房间前奏破冰（同步等待 ScriptProvider）
  | 'theatre'   // AVG 剧场演绎 + 情境抉择
  | 'settle'    // 回顾式手写日记结算（已提交状态变更）
  | 'web_step'  // 概念网结算：新星凝聚 / 种子升职 / 消耗连线灵感拉线
  | 'summary';  // Slice 42 结束后的简易观测汇总占位页

export interface RunState {
  version: 2;
  slice: number;                  // 1..42（前 32 成长 C01–06，后 10 退化 C07–08）
  cycle: number;                  // 1..8，由 slice 确定性派生
  phase: TurnPhase;
  vitals: {
    hyd: number;                  // 当前凝润 0..hydCap
    hydCap: number;               // 100 -> C07 起每切面 -15 至 25
    press: number;                // 当前压力 basePress..pressCap
    pressCap: number;             // 100 -> C07 起每切面 -15 至 25
    basePress: number;            // 由概念网当前存活大节点数动态派生
    zeroHydTriggered: boolean;    // 首次凝润归零是否已解锁 [干渴/脆弱]
    overloadTriggered: boolean;   // 首次压力触顶是否已解锁 [刺痛/眩晕]
  };
  air: AirMode;
  seasonBrief: {
    id: string;
    title: string;
    summary: string;
    modifiers: {
      shoreHydMul?: number;       // 如寒潮加重岸上耗水
      pressDelta?: number;        // 如以太浪涌增压
      budChargeBonus?: number;    // 星蕾充能加成
      poolRefillBonus?: number;
    };
  };
  inspiration: number;            // 本回合剩余连线灵感（基础 2，以太潮汐 +1）
  web: WebState;                  // 概念网全量状态（见 3.2）
  items: PlacedItem[];            // 已带回并落桌的全息物品（见 M3）
  snapshots: SnapshotMemory[];    // 已截取并绑定节点的剧场金句
  institute: {                    // 第 3/5/7 年研究所关键分支记录
    reports: Record<3 | 5 | 7, 'hide' | 'report' | null>;
    supportLevel: number;         // 上报换取的高级支持等级
    scrutiny: number;             // 研究所关注度/心理负担标记
  };
  history: SliceLogEntry[];       // 简明切面记录（房间/外出、选项、获得/熄灭概念）
}
```

### 3.2 认知概念网数据模型（仅 YUMA 视角）
```ts
export type ConceptTier = 'perception' | 'knowledge' | 'mind';
export type Quadrant = 'water' | 'boundary' | 'human' | 'world'; // 四象限生长区

export interface AmbientSat {
  id: string;
  zh: string;                     // 如 "·冰凉的"、"·会起雾的"
  en: string;
  hostId: string;                 // 依附的大节点 ID
  bornSlice: number;
  lost?: boolean;                 // C07–08 飞散或凝润归零震碎
}

export interface SeedSat {
  id: string;
  targetKnowledgeId: string;      // 升职后对应的金色【知识】大节点 ID
  hostId: string;                 // 当前潜意识依附的父节点
  zh: string;                     // 如 "◎倒影"、"◎棱镜"
  triggerItems?: string[];        // 可催化其升职的物品 ID 或感官标签
  triggerRooms?: string[];        // 可催化其升职的房间/事件标签
  promoted: boolean;
}

export interface StarBud {
  id: string;
  targetMindId: string;           // 破茧后对应的 SSR【心智】大节点 ID
  title: string;                  // 如 "❖ 隔开我们的……？"
  loopNodeIds: string[];          // 结成闭环的 3–4 颗高亮大节点
  charge: number;                 // 当前充能值
  required: number;               // 破茧所需充能（如 4 或 5）
  singularityEventId: string;     // 满能后解锁的专属奇点事件 ID
  hatched: boolean;
}

export interface WebState {
  litNodes: string[];             // 当前点亮且存活的大节点 ID（按发现顺序）
  extinguishedNodes: string[];    // C07–08 已熄灭的大节点 ID
  extinguishedThisSlice: string[];// 本切面刚熄灭的大节点（供退化剧本读取）
  pendingReveal: string[];        // 待在 WEB 打开时播放凝聚/升职动画的节点
  links: Array<{
    from: string;
    to: string;
    bridgeZh?: string;
    bridgeEn?: string;
    slice: number;
    broken?: boolean;             // 任一端节点熄灭后断裂
  }>;
  ambientSats: AmbientSat[];      // 每颗存活氛围伴星为其 hostId 提供 +1 抗抹除值
  seedSats: SeedSat[];            // 空心种子伴星 ◎
  starBuds: StarBud[];            // 彩光星蕾 ❖
  mindLimit: number;              // 单局 SSR 心智硬上限（默认 2）
}
```

### 3.3 面向“最后接 AI”的 4 个零返工异步插槽（`src/game/providers.ts`）
所有内容生成均通过 `ContentProvider` 注入，**本期只实现 `StaticContentProvider`，禁止在核心循环里写死同步查表假设**：

| 接口 | 输入上下文（已对齐大纲第五章 1 跳切片口径） | 输出契约 | 本期静态实现 vs 后期 LLM 替换 |
| --- | --- | --- | --- |
| `generateSlice(ctx)` | `{ slice, cycle, actionTarget, air, vitals, activeMinds, focus1HopSubgraph, knownWhitelist, extinguishedThisSlice, heldItems, institute }` | `Promise<SliceScript>`（4～6 幕 + 第 3 幕 2～3 选 1 + 合法 14 态表情 + 结构化 `effects[]` + **每分支自带 `snapshotQuote`**） | 本期从确定性剧本池按优先级（奇点 > 研究所节点 > 退化熄灭事件 > 物品催化事件 > 房间/外出通用剧本）匹配并立刻 `resolve`；后期直接换异步 LLM 请求，由 `prelude` 微交互自然掩护延迟 |
| `resolveLinkBridge(a, b, ctx)` | 两端节点定义 + 当前心智与邻域 | `Promise<{ bridgeZh, bridgeEn, wakeSeedId? }>` | 本期查扩展版 `ASSOCIATIONS` 静态表 + 组合兜底词；后期 LLM 动态题写语境小字 |
| `generateAmbientSat(hostId, summary)` | 目标主星 + 本季互动摘要 | `Promise<{ zh, en }>` | 本期从节点预设氛围词池轮换抽取（不重复）；后期 AI 生成 |
| `resolveOutingItem(dest, mode, ctx)` | 外出模式、目的地、已有物品列表 | `Promise<PlacedItem>` | 本期从 3 去向预设信物库抽取（含 5 类感官图标与落桌坐标）；后期支持 AI 即兴信物自动归类 |

---

## 4. 分阶段任务规格与硬性验收清单（M1 ～ M4）

施工 AI 必须按 **M1 → M2 → M3 → M4** 顺序推进，**每个里程碑独立验收通过后再进入下一阶段**。

---

### Milestone 1：统一状态机、单回合真闭环、外部简报与 v2 存档

#### 需求规格
1. **状态机与存档迁移**：
   - 在 `src/game/` 建立 `RunState` 与纯函数状态推进引擎（`startNewRun`、`selectAir`、`commitAction`、`applyChoice`、`settleSlice`、`finishWebStep`、`advanceSlice`）。
   - `src/browser/save.ts` 升级为 v2 完整存档，且 [SystemPanel.vue](../../src/ui/system/pages.ts#L115-L117) 存档页的「当前记录」读取真实 `CYCLE / SLICE / 保存时间`，并增加「重置本轮（新开 Cycle 01）」入口。
   - 默认新玩家从 **Cycle 01 / Slice 01**（幼体初始底盘词 + 满凝润 100 + 低压力）开局；保留 `?preview=...` 供验收和视觉审片秒跳各阶段。
2. **修复 5 项实测缺陷**：
   - **结算真回写**：`theatre.js` 选项绑定结构化 `Effect[]`（点亮感知、生成氛围伴星、萌芽种子伴星、催化种子升职、星蕾充能、记录快照金句），在 `settle` 阶段真实提交到 `RunState` 并同步 `L.Web` 与本地存档。
   - **快照金句绑定分支**：每个选项分支指定自己专属的 `snapshotQuote`（必须是该分支实际说过的台词），写入 `RunState.snapshots`（含 `nodeId / slice / room / quote`）。
   - **修复回合自动满水**：移除 `vitals.js` 在非水池行动后的自动 `refill`；凝润恢复必须来自选择 `01 水域与亲水台`、照料给水或选项补水，使“上岸探索 ↔ 回水休养”成为真实决策。
   - **基础压力与极限生理联动**：`basePress` 由当前存活的大节点数量动态计算；凝润 `<= 0` 触发伴星震碎并首次解锁 `[干渴]`（感知）；压力达到 `pressCap` 触发应激并首次解锁 `[刺痛]`（感知）。
   - **修复岸上背景打包路径**：将 `shore-*.png` 改为 Vite 可识别的模块资源引用或加入构建静态资产复制，彻底消除生产包 404。
3. **补齐当季外部简报 & 完整房间动线**：
   - 在主界面观察舱顶部/边栏轻量化呈现当季外部简报（至少预设 8 种季候简报：如寒潮、暖流、深水静压、以太浪涌、雾季、研究所补给日等），与三档工况形成清晰数值联动（并在选房/工况切换时反映在数值预测 `forecast` 上）。
   - 补齐 `01 水域与亲水台` 专属泡脚/回水休养剧本；在 `04 人类生活区` 区分客厅 / 餐厨子入口（地图点选 04 区后可选进入「客厅」或「餐厨」，或提供清晰双气泡）。
   - `settle` 结算页主动作改为引导进入 `CONCEPT WEB`（查看本季新星凝聚、伴星变动并拉线），在概念网完成本回合后提供「结束本季 / 进入下一切面」按钮（也允许直接跳过连线进入下一切面）。
   - 统一规范剧场节奏为 **4～6 幕（第 3 幕弹出 2～3 项情境抉择）**，通过 `StaticContentProvider`（异步 `Promise`）驱动 `prelude` 衔接。

#### M1 硬性验收标准（验收方实测项）
- [ ] **单测全绿**：`npm test` 覆盖 `RunState` 完整回合流转、简报修正、基础压力随节点数动态变化、凝润归零/过载首次解锁感知、v1→v2 迁移与坏档回退。
- [ ] **核心闭环实机验证**：
  1. 新建存档从 `Cycle 01 · Slice 01` 正常开局；可见当季外部简报，切换三档工况时数值预测同步变化。
  2. 进入 `04 人类生活区 → 客厅` 选「棱镜彩虹」分支：结算日志记录**该分支实际说过的台词**；切入 `WEB` 后看到新节点/伴星真实凝聚，概念计数真实 +1；点击结束本季进入下一切面后，凝润**不会**在未选水池时自动回满到 100。
  3. 刷新页面后：`slice`、`cycle`、`hyd / press`、`air`、已解锁节点、快照记忆全部无损恢复。
  4. 进入 `01 水域与亲水台` 播放水池专属剧本并真实回满凝润、大幅泄压。
- [ ] **生产包零 404**：`npm run build` 成功，在 `dist/` 根路径 `/` 和 `/project-lutie/` 子路径下加载客厅/餐厨/培育区背景均返回 HTTP 200，0 控制台错误。
- [ ] **旧回归不破**：`tests/expressions.test.mjs`、`design-studio` 9 项测试、`npm run smoke` 全通过。

---

### Milestone 2：认知概念网核心玩法重构（仅 YUMA 视角）

#### 需求规格
1. **词库与四象限模型升级（`src/game/catalog.ts`）**：
   - 将词库结构升级为面向 **85～90 词** 的四象限数据 schema（`water` 水域本能 / `boundary` 边界与自我 / `human` 人间烟火 / `world` 外界与时间），先落地 **40～45 个完整大节点**（含 18 个通识底盘词 + 至少 3 条差异化成长分支 + 4 颗可觉醒 SSR【心智】，例如 `♦边界`、`♦依恋`、`♦我是谁`、`♦自由/远方`），确保单局巅峰可达 ~35–40 大节点 + 100+ 伴星 + ~40 连线。
   - 每个大节点包含：`id / tier / quadrant / en / zh / baseShield / yumaHint / ambientPool[] / seedDefs[]`。
2. **三类小伴星完整规则与视觉演出（`src/game/web-engine.ts` + `prototype/js/web.js`）**：
   - **氛围伴星（`ambient`）**：随房间互动/抉择动态滋生并挂到对应主星周围，支持 `web.js` 运行时动态增删与物理排斥；每颗提供 +1 抗抹除护盾，节点选中时可见护盾计数。
   - **种子伴星（`seed` · 空心星环 `◎`）**：作为空心虚环依附主星；当事件/物品满足催化条件时，触发**原地“升职”动画**：空心星环脱离依附、膨胀化为正式金色【知识】大节点，保留连线并加入可手动拉线节点集。
   - **彩光星蕾（`bud` · `❖`）与奇点破茧出金**：
     - 移除旧版“两点直连直接出心智”的捷径；
     - 玩家手动连线形成有效**主题闭环**（3～4 颗指定/同主题高亮大节点闭合）时，在闭环几何中心结出 `❖ 彩光星蕾`（带独特菱形彩光脉动与充能环）；
     - 后续通过对应主题互动、连线或在 `以太潮汐` 工况下行动（充能 ×2）为其充能；
     - 充能满格时标记**专属奇点事件就绪**（主界面/MAP 给出清晰提示）；演绎完专属奇点剧场后，星蕾在概念网破茧点亮 SSR【心智】晶核；
     - 严格执行**单局 SSR【心智】上限 1～2 颗**（达到上限后新闭环不再结出第 3 颗可破茧星蕾，仅给高阶连线桥词与护盾奖励）。
3. **连线灵感预算 & YUMA 推导/快照卡片**：
   - 每回合提供固定连线灵感（基础 2 点，`以太潮汐` +1 点），在概念网底栏清晰展示剩余灵感；灵感归零时仍可浏览缩放、点击查卡，但拖拽拉线给出轻提示并收回。
   - 点击任意已点亮节点打开 **YUMA 推导卡片**（仅 YUMA 视角，保持 `LUTIE` 按钮置灰/隐藏）：展示节点编号与层级、当前伴星/抗抹除值、YUMA 的观察推导提示，以及绑定在该节点上的**「快照记忆」台词列表**。
4. **大规模星图可读性与性能**：
   - 保证 40 个大节点 + 100+ 伴星 + 45 条连线同屏渲染时，标签不严重重叠、镜头平移缩放顺畅、两级视距缩放（远景仅看大节点与主干星座，近景/聚焦展开伴星词与桥词）体验清晰。

#### M2 硬性验收标准（验收方实测项）
- [ ] **单测全绿**：覆盖三类伴星增删、种子原地升职状态转换、图闭环检测算法、星蕾充能与 `以太潮汐 ×2` 加成、奇点出金、单局 SSR 心智上限（≤2）拦截、连线灵感扣减与回合重置。
- [ ] **实机核心链路验证**：
  1. 概念网初始词库 ≥40 节点，按四象限清晰分布；`LUTIE` 视角仍保持未启用状态。
  2. 触发一次**氛围伴星滋生**：星图主星旁动态长出新小伴星，节点抗抹除值 +1。
  3. 触发一次**种子伴星 `◎` 遇事件/物品升职**：原地转为金色【知识】大节点并可立即参与手动拉线。
  4. 手动连线消耗**连线灵感**（耗尽后拦截拉线；切 `以太潮汐` 下回合灵感确实 +1）。
  5. 手动连成主题闭环 → 环心结出 `❖ 彩光星蕾` → 喂满充能 → 触发专属奇点小剧场 → 破茧点亮 SSR【心智】；验证单局最多出 2 颗心智。
  6. 点击节点可展开 **YUMA 推导卡**并看到此前剧场存入的「快照记忆」金句，刷新后仍在。
  7. 构造 40 大节点 + 100+ 伴星压力测试态（可通过 `LutieDemo` 注入），确认画面不报错、可流畅拖拽缩放。

---

### Milestone 3：舱门外出与全息物品系统闭环

#### 需求规格
1. **激活 MAP「推门外出」决策面板（替换 [`rooms.js`](../../prototype/js/rooms.js#L191-L199) 占位）**：
   - 当 `hydCap >= 100`（未封门）且选择「推门外出」时，打开简洁的舱门外出面板（不画外部大地图、无商店/金钱买卖）：
     - **模式选择**：
       - **独行采买**（低耗，露缇留守舱内）：必带回 1 件对应去向的掌心信物，进入「露缇趴门等待」专属留守小剧场，积累 `等待 / 门外` 相关伴星或种子。
       - **提箱同行**（高耗凝润 + 高压力，有最低凝润门槛）：露缇塞进 20kg 便携黄铜水箱外出远足，直接产出天花板下学不到的宏大概念（如 `[真正的海]`、`[天空]`、`[人群]`）与高阶信物。
     - **三个固定去向**：
       1. `法叶街生活区`（烟火气甜品/生活器物）
       2. `西北迷雾浅滩`（自然以太/海浪标本）
       3. `生物研究所本部`（样本交流与关键主线）
2. **第 3 / 5 / 7 年「生物研究所本部」关键剧情分支**：
   - 在 Cycle 03、Cycle 05、Cycle 07（若舱门尚未在 C07 完全锁死前触发或通过研究所来访事件触发）安排关键节点事件：**「隐瞒她的智慧 vs 如实上报换取高级支持」**。
   - 选择「隐瞒」：保护露缇隐私、降低压力风险或解锁亲密/秘密类概念种子；选择「如实上报」：提升 `supportLevel`（换取额外高级补给/更高灵感或设备增益），同时抬升 `scrutiny` 与心理压力代价。结果持久化进 `RunState.institute` 并在后续切面/剧场文案中有可感知的反馈。
3. **动态全息物品落桌与催化升职**：
   - 将 [`rooms.js`](../../prototype/js/rooms.js#L45-L58) 中写死的 5 个演示 `TOKENS` 替换为真实读取 `RunState.items`。
   - 所有信物归入 5 类抽象感官图标（触感 `◆` / 光影 `○` / 味觉 `△` / 声响 `≈` / 以太 `✦`），并携带归属房间与 3D 桌面坐标（每区预留多个桌面锚点避免重叠）。
   - 带回舱内后，物品自动浮现在 `MAP` 对应桌面；当玩家进入该房间或点击桌面物品带入本季互动时，若概念网存在匹配该物品的**种子伴星 `◎`**，直接触发对应催化剧本并让种子**原地升职为金色【知识】大节点**。

#### M3 硬性验收标准（验收方实测项）
- [ ] **单测全绿**：覆盖独行采买/提箱同行门槛与消耗计算、3 去向信物产出与去重、5 类感官图标映射、第 3/5/7 年研究所分支记录与增益效果、物品催化种子升职判定。
- [ ] **实机核心链路验证**：
  1. 在 `MAP` 点击「推门外出」，面板正常打开（不再提示“待接入”）；执行一次「独行采买 → 法叶街」，完整演完“露缇趴门等待”留守剧场，带回新信物并看到 `MAP` 对应桌面**动态多出一个全息光点与引线标签**。
  2. 执行一次「提箱同行 → 西北迷雾浅滩」，验证高额凝润/压力消耗与宏大概念（如 `[真正的海]`）点亮；凝润不足时提箱模式清晰置灰拦截。
  3. 触发至少一处**带回信物 → 进房互动 → 催化种子伴星升职为金色知识大节点**的完整闭环。
  4. 跳转或游玩至 Cycle 03 / 05 / 07 研究所节点，验证「隐瞒 vs 上报」分支真实写入存档并改变后续数值/支持状态。
  5. 刷新后所有已落桌全息物品与研究所分支状态无损恢复。

---

### Milestone 4：C07～C08 逆向退化与秋叶式概念雪崩（仅机制闭环）

#### 需求规格
1. **秋叶式概念雪崩算法（`src/game/decay.ts`）**：
   - 进入第 7 年（`Slice 33`）起，除已有双上限每切面 `-15`（`100 → 25`）与 `MAP` 分区逐级锁死外，每切面结算同步执行**概念雪崩**：
     1. **伴星先散**：目标大节点周围的**氛围伴星**率先飞散剥落（优先消耗抗抹除护盾值，护盾越厚越晚熄灭）；
     2. **主星熄灭**：每切面按规则熄灭 **3～4 颗大节点**（目标速率 3.5～4 颗/切面，优先外围低护盾节点，高护盾与 SSR 心智尽量留到最后），将其从 `litNodes` 移入 `extinguishedNodes`，记录到 `extinguishedThisSlice`，断开关联连线并同步降低 `basePress`。
   - 视觉演出（`web.js`）：打开概念网时，本切面飞散的伴星与熄灭的大节点播放温和哀伤的**秋叶飘散 / 光晕渐熄**动画，已熄灭节点退回暗灰空位，连线断裂褪色。
2. **认知倒退同步演出（剧场读取真实熄灭状态）**：
   - 将 `theatre.js` 原本写死的单一 `WANE` 剧本升级为**状态感知的退化分发**：
     - 仅使用 `knownWhitelist = litNodes`；
     - 当 `[玻璃]` 刚熄灭或已熄灭时，触发“重新撞上观察窗，以为水变硬了”；
     - 当 `[布丁]` 熄灭后，触发“只识甜水不识布丁”；
     - 当 `[名字]` 等核心词仍亮或熄灭时，台词呈现相应遗忘层级；
     - 第 8 年末提供一次特殊的“提箱回望”交互（水箱从昔日 20kg 拥挤沉重变得“轻如一捧水”）。
3. **第 42 切面暂定收口页（预留结局入口）**：
   - 跑完 `Slice 42` 后进入 `phase = 'summary'`，展示本局统计（总经历切面、最高峰节点数、觉醒的 SSR 心智、精选快照记忆、最终残存星点），提供「重新开始新的一轮」按钮（清档重开 Cycle 01），为后续单独接入「记忆晶核抉择 UI / 多结局 / NG+」留出清晰出口。

#### M4 硬性验收标准（验收方实测项）
- [ ] **单测全绿**：模拟 40 节点 + 100 伴星进入 Slice 33～42，验证氛围伴星护盾确实延缓对应主星熄灭、每回合熄灭量稳定在 3～4 颗、连线同步断裂、已知词白名单同步缩减、`basePress` 同步回落、到 Slice 42 正常进入 `summary`。
- [ ] **实机核心链路验证**：
  1. 从 Slice 32 推进至 Slice 33～42：验证双上限每切面 `-15`、地图从舱门 → 04 生活区 → 03 培育区 → 02 观察室逐级灰化封锁至仅余 `01 水池`。
  2. 打开 `WEB` 可直观看到伴星飞散与大节点逐季熄灭、连线断裂，而非静止不变。
  3. 验证熄灭某关键概念（如 `[玻璃]` 或 `[布丁]`）后，下一场退化剧场准确命中对应的认知倒退演出。
  4. 完整跑至 Slice 42 结束进入 `summary` 汇总页，点击重开能干净回到 `Cycle 01 / Slice 01` 且无残留脏状态。

---

## 5. 验收方回归验证命令与交付门槛

每个里程碑提交验收前，施工 AI 须先自跑以下全部检查并汇报结果；验收方将基于相同命令 + 独立 Playwright 实机交互复核：

```sh
# 1. 纯规则与活立绘单测（须全绿，且包含本阶段新增单测）
npm test

# 2. 3D 空间工作台回归（须 9/9 通过）
node --test design-studio/tests/space.test.mjs

# 3. 类型检查 + 静态运行时编译 + 生产包构建（须 0 error）
npm run build

# 4. 生产包双路径冒烟测试（须 0 报错、0 404）
npm run smoke
```

### 每次交接给验收方需附带的简报内容
1. **本阶段完成项与变更文件清单**（明确哪些进了 `src/game/`，哪些在 `prototype/js/`）。
2. **新增的单元测试名称与运行结果**。
3. **验收复现路径**（含 `?preview=` 或 `LutieDemo` 快捷验证指令，便于验收方在 1 分钟内定点核查所有边界状态）。
4. **已知未决事项或对后续阶段接口的微调说明**（尤其是 `ContentProvider` 契约变化）。
