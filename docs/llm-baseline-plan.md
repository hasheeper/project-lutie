# 《光与水的孩子 · Lutie》LLM 基线实施规划（v0.5 定案稿）

> **文档状态**：`v0.5 定案稿`（在 v0.4 去防御基础上，补齐结算契约、读档续跑、时序与等待界面、默认继续嫁接表、超时与设置作用范围，可作为双方对齐施工的唯一规划基线）。  
> **基准锚点**：`pre-llm-baseline-2026-12-08`（commit `4e06944`，`npm test` 148/148、`npm run smoke` 18/18 全绿）。  
> **上游文档**：[Pre-LLM 项目基线](pre-llm-baseline.md) · [游戏全案设计总纲 v3.0](游戏全案设计总纲（v3.0）.md) · [LLM 引擎架构与实施规格 v2.0](<LLM 引擎架构与实施规格（v2.0 定稿）.md>) · [Agent 等待界面规格](agent-presence-ui-spec.md)

---

## 一、 本版范围与核心定案

### 1. 功能边界（做什么 / 彻底去掉什么 / 仅留接口）

| 分类 | 覆盖内容 | 明确口径 |
| :--- | :--- | :--- |
| **本版彻底去掉（含本地）** | **第 3 / 5 / 7 年研究所回函**、**`NORLENS（献给诺伦斯）` 终局意向** | 本地与在线均不再触发研究所回函，终局意向池移除 `NORLENS`（保留其余 5 个正史意向与未归档野史）；二周目科研器具改为解锁后在 MAP 选点期随时可领；存档保留空壳字段兼容旧档。 |
| **暂不做复杂 LLM 链路、仅留接口** | **提箱外出、独行采买与外出信物生成** | 外出事件与固定信物池本版先走既有本地底本，结束后结果照常汇入共享基本事件记忆线；**玩家把已放好的信物带进普通房间时，不强行触发固定模板 `itemScene`，而是转译进感知系统自然入戏**；引擎层保留外出镜头与信物坐标扩展口。 |
| **本版核心必做** | 观察窗自由低语、普通房间多阶段互动在线单季（含常驻自由输入条）、GM 场景处理与季度处理分治、动态概念网三原色配色与生长、季末升职与在线星图水膜去重、拉线异步题词与非阻塞失败恢复、顿悟 / 重逢 / 退化逆潮互动、**互动式终局尾声场景**、全车道错误恢复与调试换源续跑 | 竖切推进：M0 封口 → M1 低语通底座与恢复 → M2 普通房间跑通整季并听第一轮真模型露缇语感 → M3 补齐拉线题词/高光/退化/互动终局 → M4 双协议 E2E 与真机精调。 |

### 2. 核心架构定案（彻底清理旧规格里的过度防御枷锁）

1. **全链路统一非流式**：所有车道（Fast / GM / Writer）统一走非流式请求（`stream: false` / `:generateContent`），不写 SSE 分片解析；剧场沿用既有打字机逐字显影。
2. **核心场景流水线（普通场景 & 终局尾声完全统一）**：
   * 固定模式：**`GM（起手定调） ➡️ 文笔（开场 + 选项） ➡️ [玩家选项 / 自由输入 ➡️ 文笔（回应 + 新选项，或自然收束）]×1..N ➡️ GM（本场结算） ➡️ 手记 / 星图 ➡️ GM（季度处理）`**；
   * 场景内支持多阶段、多选项来回，中途只调 1 次文笔模型（不串行卡 GM）；文笔交出收尾段时，剧场先播收尾正文、后台并发跑 GM 本场结算，翻手记几乎零等待；
   * **终局尾声本质就是一种互动场景**，复用同一套多阶段来回机制；**GM 同样参与**（读舞台卡起手定调 + 落幕后整理归档），落幕后完整记录互动与抉择至终局归档；
   * **Cycle 7～8 退化场景（`wane-*`）在线同样走多阶段 LLM 场景**，露缇只能说出仍记得的词由失词清单 + 提示词约束（不写代码检查），本地 `wane-*` 剧本只作「使用默认继续」兜底。
3. **禁止代码对创作篇幅与 Agent 思考自作主张**：
   * 彻底取消代码层 `开场必须 3 幕`、`终局必须 6～8 幕` 等一切幕数上下限，引擎只验「非空 + 每幕结构合法」；
   * **彻底取消 GM 查图「≤3 轮」限制**：Agent 按需自主调用查图原语，查够再交卷（仅保留“连续重复完全相同参数调用”的极端防卡死熔断）；
   * 彻底取消 `nextSeasonMemo` 100 字截断、活星 `42 颗` 硬封顶、待解锁星蕾 `≤2` 与酝酿池 `≤5` 的静默丢弃硬限、`pressureDelta ±5` 过窄钳位，以及在线低语「10 秒 3 次敷衍回 `……`」的伪疲劳拦截和过短字数限制。
4. **解放概念网动态生长（不把即兴创意写死成 1 颗/2 颗，也不一刀切封锁 Cycle 7～8）**：
   * **本场与季末均可自由、丰富地演化概念网**：不写死“最多 1 颗单数伴星 / 全季最多 2 颗伴星”，GM 可按剧情实际火花灵活输出**多颗即兴伴星（含围绕旧星或连续相接的伴星）、已有星固化、节点间连线（带题词）、或顺势给予灵感**；
   * **三原色光谱（P 感知 / K 知识 / M 心智）由 LLM 按语义定义**：绝大多数动态概念非固定词表节点，其三原色比例与是否跨过心智线完全尊重 GM 的语义判断，代码只做等比缩放与合法性防崩；
   * **取消 Cycle 7～8 退化期成长禁令**：退化潮汐扣点照常推进，但允许在生命最后两年逆潮诞生伴星、固化、连线、逆流升职、结蕾与重逢（结霜预告 `previewNextDecay` 本身动态重算，不受影响）；
   * **Cycle 7～8 灵感口径（玩法设定，非防御）**：基础灵感供给与跨季结转保持为 0（资源枯竭是退化期的玩法本身）；但 **GM 给出的 `inspirationDelta` 与升职里程碑奖励灵感照常生效**，逆潮仍可在剧情中拿到灵感；
   * **保留唯一的节奏闸**：**伴星升职每季 ≤1 次**（保住每季一次大蜕变的仪式感）。
5. **JSON + XML 混合格式 + 技术层格式修复**：
   * 禁用 API 级 `json_schema` 与原生 Function Calling（保障中转站与推理模型兼容）；
   * 结构化数据用 XML 区块包裹 JSON（`<tag>{...}</tag>` / `<tag>[...]</tag>`），文学正文用裸正文 XML 标签（`<beat>` / `<lutie>` / `<snapshot>` / `<journal>`）；
   * `<cue>`（表情/水波/荧光）缺漏或字段异常直接**简单回退默认值**，不报错；
   * 核心正文或结构化 JSON/XML 写坏时，由技术层把原文交给格式修复小模型自动修复（默认最多尝试 2 次防死循环），修好无缝继续，仍坏再进错误拦截。
6. **提示词独立文件 + 非全知入戏 + 感知与共享记忆优先**：
   * 创作提示词统一落盘独立文件 **`src/llm/prompts.ts`**（严禁散落硬编码黑盒，严禁混入格式修复/工具协议等工程管道词）；
   * **文笔与观察窗低语坚持非全知入戏视角**：只喂露缇第一人称感官质感 + 少量黄金 Few-Shot + 极简年龄轻参考 + **感知上下文系统（生理档位与防刻板印象行为指导、已学概念与伴星、信物感官线索、退化失词清单、共享事件记忆）**，绝不塞设定百科，不造无意义的低语专用模板，也不在提示词里写“早期禁高 M”类死禁令；
   * **基本事件记忆全局共享**：整局 38～42 切面的紧凑事件线全链路共享，跨季酝酿池与备忘只是其中一部分；`recall_snapshots` 专注按需翻查单场完整对白回放；
   * **GM 拆分为两套独立处理**：「GM · 场景处理」（开场定调 + 本场结算）与「GM · 季度处理」（不写戏，专心星图策展、低语/连线消化、点化占位、升职、批注、酝酿池、星蕾、重逢与备忘）。

### 3. 明确区分：真正保留的 6 条「防崩 / 游戏基石」（非防御性枷锁）
1. **伴星升职每季 ≤1 次**；
2. **数据完整性**：目标节点必须存活才能附着/连线，权重必须为有限非负数（防空指针/NaN 炸存档与渲染）；
3. **同名活星防重**：已有完全同名活星时，不再建第二颗同名重影星，自动转为固化原星；
4. **单场多轮来回不重复扣基础进房耗水**（固定耗水进门扣一次，动态结算收尾落一次）；
5. **错误绝不静默伪装离线回复 & 读档代际号（`sessionEpoch`）作废旧请求**；
6. **禁用 API 级 `json_schema` / 原生 Function Calling**。

---

## 二、 M0 · 开工前引擎接缝与去枷锁清单

> 现有基线（`4e06944`）中 `src/game/`、`preferences.ts`、`AiPage.vue`、`agent-presence.js`、`web-topology.js`（已含 `brewingPool` 水膜）、`web-inspector.js`（已含 `yumaNote`）均已就绪。

**前次交付（2026-12-08）** 完成 M0-B 第 5、6 项，移除回函与 `NORLENS` 意向、解除幕数限制、让普通场景与终局共用多阶段互动。

**本轮交付（2026-12-08）** 完成 M0-B 第 7、8 项及 M0-A 第 2 项的 Cycle 7～8 灵感联动。显式本场结算和季度处理可提交多颗伴星、固化、连线及灵感。退化潮汐照常推进，本地自动成长、星蕾判定、基础灵感供给和结转沿用原节奏。

### M0-A · 原接缝修复
1. **自由输入 `nodeId` 修复 & 越界拒绝**（[core-types.ts](../src/game/core-types.ts)、[engine-v3.ts](../src/game/engine-v3.ts)）：`ChoiceResolution` 支持可选 `nodeId?: Id`，`custom` 分支解析 `resolveLive(run.web, resolution.nodeId) ?? fixed.nodeId`；`fixedChoice` 越界拒绝。
2. **季末升职 `+1` 升职灵感**（[engine-v3.ts](../src/game/engine-v3.ts)）：`advanceSlice` 检测真实的 `attached → promoted`，在下季记入 `+1`，与季度 `inspirationDelta` 相加。首个顿悟已在本季发放里程碑时合并去重。Cycle 7～8 照常入账。
3. **本季新增连线持久化**（[core-types.ts](../src/game/core-types.ts)、[concept-graph.ts](../src/game/concept-graph.ts)、[engine-v3.ts](../src/game/engine-v3.ts)、[save-v3.ts](../src/game/save-v3.ts)）：`Edge` 增加可选 `bornSlice?: number`（向后兼容旧档），`addLink` / `connect` 写入当前 `run.slice`。
4. **外出镜头与信物坐标接口留白**（[engine-v3.ts](../src/game/engine-v3.ts)、[outings.ts](../src/game/outings.ts)）：`playScene` 保留受保护 `local.id`（`wane-*` / `outing-*-carry`）；`outings.ts` 导出 `placement(room, index)`，`resolvedItem` 改换房间时重算 `at`。

### M0-B · 本轮定案增补与去枷锁
5. **彻底移除第 3/5/7 年研究所回函（含本地）& 砍掉 `NORLENS` 终局意向**：
   * [scenes-v3.ts](../src/game/scenes-v3.ts)：移除 `instituteYear` / `instituteScene` / `reportEcho` 注入；
   * [profile-v3.ts](../src/game/profile-v3.ts)：`canClaimInstrument` 解绑研究所年份，解锁后选点期（`brief / choose`）在 MAP 随时可申领；
   * [endings.ts](../src/game/endings.ts)：`finaleOptions` 移除 `institute`（`NORLENS`）意向；保留 5 个正史意向——`STILL_WATER / LETTING_GO / FOG_SEA / REVERSAL` 4 个常驻 + `PRIVATE_GARDEN`（仅按成熟 `home` 果实开放）——与 `UNCLASSIFIED` 野史；
   * [v3-play.js](../prototype/js/v3-play.js)：移除 MAP 的 `visitDue` 来访角标与来访确认筹码，隐藏档案中的研究所支持/关注栏；
   * [save-v3.ts](../src/game/save-v3.ts)：保留 `run.institute` 零值空壳与 `canonArchive.NORLENS` 字段兼容旧档。
6. **彻底解除代码层所有幕数硬编码 & 支持「单场多阶段来回」（普通场景 & 互动终局共用）**：
   * 移除 [save-v3.ts](../src/game/save-v3.ts)、[engine-v3.ts](../src/game/engine-v3.ts)、[view-v3.ts](../src/game/view-v3.ts)、[store-v3.ts](../src/browser/store-v3.ts)、[v3-play.js](../prototype/js/v3-play.js)、[endings.ts](../src/game/endings.ts) 中所有 `beats.length === 3`、`beats[2]`、`beat > 2`、`beat: 3`、`splice(3, ...)` 及 `6 <= endingBeats <= 8` 硬限制，只验非空与结构合法；
   * `SceneTurn` / `applySceneResponse` / `supplySceneSettlement` / `beginEndingScene` 支持多轮 `continue`（追加新段正文与新选项、记录 `decisions[]`、不重扣水压不提前结算）与 `close`（追加收尾、支持后台并发补交 `SceneSettlement`，普通场景与互动终局统一，离线 1 轮静态剧本 100% 兼容）。
7. **解除 `src/game/` 中其余过度防御性硬限（不截断 GM 合法输出）**：
   * **伴星、连线与灵感开放**：`SceneSettlement`（及 `SeasonSettlement`）将单数 `satellite` 升级为灵活结构，支持一次提交多颗伴星（`satellites[]`）、已有星固化（`reinforce`）、节点间新连线（`links[]`，带桥接词）、以及顺势追加灵感（`inspirationDelta`）；取消 [growth.ts](../src/game/growth.ts) / [engine-v3.ts](../src/game/engine-v3.ts) / [save-v3.ts](../src/game/save-v3.ts) 对在线模式普通伴星 `quota.added < 2` / `> 2` 的硬截断（仍保留每季升职 `≤1` 次与离线 `localGrowth` 原有节奏）；**解绑 [decay-v3.ts](../src/game/decay-v3.ts) 中 `lingerReview` 的 `remaining = 2 - growthQuota.added`**（温习护盾只按该星自身 `review` 伴星数上限 2 算，避免被在线普通伴星数误杀）；`add_satellite` 补齐「与活星同名 → 自动转 `reinforce` 固化」基石；
   * **解除 Cycle 7～8 退化期成长封锁（不破坏离线 42 季退潮基线）**：[growth.ts](../src/game/growth.ts)、[engine-v3.ts](../src/game/engine-v3.ts)、[loops.ts](../src/game/loops.ts)、[profile-v3.ts](../src/game/profile-v3.ts)、[view-v3.ts](../src/game/view-v3.ts)、[save-v3.ts](../src/game/save-v3.ts) 在保持退化潮汐照常扣点、离线 `localGrowth` / `localLoopVerdicts` 维持原有退潮节奏的同时，允许在线/显式传入的结算在 Cycle 7～8 正常生长伴星、固化、连线、逆潮升职（每季 ≤1 次）、结蕾/顿悟（`buds[].available`、`reserveBud`、`crystallizeBud`）与重逢（`cradle[].reunionAvailable`、`reserveReunion`、`settleCradle`）；
   * **Cycle 7～8 灵感与牵线放行**：[season-v3.ts](../src/game/season-v3.ts) 的基础供给与 `carryForward` 结转**保持为 0**（玩法设定）；但 `inspirationBonus`（升职/顿悟里程碑与 GM `inspirationDelta`）不再被 `cycle >= 7` 清零，当季/下季照常入账；[save-v3.ts](../src/game/save-v3.ts) 放开 `inspirationBonus > 1` 与 `cycle >= 7` 非零 `inspirationBonus` 校验，并将本场/季末 `inspirationDelta` 纳入同一持久化灵感账本保证存读档一致；季末升职奖励判定不再用 `run.inspirationBonus === 0`（防止被同季 GM `inspirationDelta` 误吞）；[engine-v3.ts](../src/game/engine-v3.ts) 的 `addLink` 与 [v3-play.js](../prototype/js/v3-play.js) 的 `canConnect` 移除 `cycle < 7` 硬拦截，改为仅按 `inspiration > 0` 放行；[v3-play.js](../prototype/js/v3-play.js) 的 `inspirationCapacity` 纳入当前 `run.inspiration`（`Math.max(run.inspiration, ...)`），防止 [web.js](../prototype/js/web.js) 截断额外灵感宝石；
   * **解除字数、星数与情绪微调死限**：移除 `concept-graph.ts:205` 的 `42 颗` 升职硬屏蔽；移除 [loops.ts](../src/game/loops.ts) / [save-v3.ts](../src/game/save-v3.ts) / [engine-v3.ts](../src/game/engine-v3.ts) 的 `nextSeasonMemo ≤ 100` 字截断、`brewingPool ≤ 5`、`pending buds ≤ 2`、自由输入 `≤ 240` 与低语 `≤ 112`（及回复 `≤ 1000`）的过短限制（保留安全非空校验即可）；移除 [engine-v3.ts](../src/game/engine-v3.ts) / [save-v3.ts](../src/game/save-v3.ts) 对 `pressureDelta` 的 `±5` 钳位与校验（只验有限数，由引擎自然边界 `basePress .. pressCap` 兜底）。

8. **在线接口补位（引擎层，只加字段不改离线行为）**：
   * `SceneTurn` 增加可选 `sceneBrief`（GM 起手定调普通对象 JSON，`playScene` / `beginEndingScene` 支持可选传入并随存档保存），供季中读档后文笔重建；
   * `SceneSettlement` / `SeasonSettlement` 按「三、3. 结算契约」落定新结构（`SceneSettlement` 支持 `nodeId`、`pressureDelta`、`inspirationDelta`、`reinforce[]`、`satellites[]`、`links[]`、`gmNote`；`SeasonSettlement` 支持 `links[]` 或 `growth` 中的 `add_link`、`inspirationDelta`）；`GrowthProposal` 增加连线类 `add_link`，GM 连线不扣玩家灵感、`bridgeEn` 留空并写入 `bornSlice`；
   * 在线生成的选项不带 `hyd / press`：`view-v3` 悬停影响自然只显示倾向 + 进房与气候的固定消耗（无需新分支，补单测锁住）；
   * `EndingRecord` 增加可选 `gmNote`（GM 落幕归档批注，旧档兼容）；互动终局在 `applyChoice(..., { kind: 'close', settlement: null })` 显式传 `settlement: null` 时允许走 `supplySceneSettlement` 后台补交 `{ gmNote }` 后再归档（省略 `settlement` 时保持默认 `{}` 立刻落幕，兼容既有单测）。

**M0 封口验收**：
* `tests/phase-zero.test.mjs` 与受影响单测同步更新并通过（覆盖无研究所与无 `NORLENS`、多阶段普通/终局场景存读档回放、可变幕数、本场多伴星/固化/连线/灵感、同名活星转固化、Cycle 7～8 逆潮升职/成长/灵感牵线与温习护盾不冲突、互动终局异步补交 `gmNote`、`sceneBrief` 存读档、无 `hyd/press` 选项悬停影响、连线 `bornSlice`、旧档兼容与离线 42 季零回归）；
* `npm run build`、`npm test`、`npm run smoke` 全绿；不碰锁定 5 文件。

**前次验收（2026-12-08）** 构建成功，单测 156/156，浏览器烟测 19/19。覆盖不同幕数的剧本、中途读档、结算与翻页的先后顺序、旧回函存档恢复、旧终局回放，以及从封存页演完两轮互动并重温选择。

**M0 封口验收通过（2026-12-08）** 串行执行 `npm run build`、`npm test`、`npm run smoke`，单测 158/158，浏览器烟测 19/19。新增覆盖多伴星与长文本存读档、无效成长项逐条跳过、同名活星固化、超过 42 颗后的升职、Cycle 7～8 逆潮成长与十季退化、温习护盾独立计数、季末灵感与顿悟去重、额外灵感牵线、无数值选项的悬停影响，以及普通场景和终局的 `sceneBrief` 与异步归档批注。5 个锁定文件经核对无改动。

**M0 调用约定**

* `applyChoice(state, pick, response)` 接受 `kind: 'continue' | 'close'`。适配器提交生成回应时带上发起抉择的零基幕位置 `afterBeat`。新的预设选项可只提供 `label` 和 `hint`，自由输入用 `{kind:'custom', text}`。已回答的内容和 `decisions[]` 随存档保存。
* 普通场景的 `close` 同时接收 `beats`、`snapshotQuote`、`journal`。结算可随正文传入 `settlement`，也可在之后用 `supplySceneSettlement(state, closingTurn, settlement)` 补交。`closingTurn` 取自本次收尾刚写入的状态。玩家先翻页会记下翻页请求，结算先到则等待玩家翻页。两件事都发生后才生成快照和季内记录。
* `playScene(state, script?, sceneBrief?)` 和 `beginEndingScene(state, choice, createdAt, script, sceneBrief?)` 在开场时可附带 JSON 对象 `sceneBrief`。它随场景、正文和抉择存读档，用于续跑时重建上下文。
* `SceneSettlement` 接收 `nodeId`、有限数 `pressureDelta`、`reinforce: Id[]`、`satellites: {nodeId, concept}[]`、`links: {from, to, bridgeZh}[]`、`inspirationDelta` 和 `gmNote`。旧的单数 `satellite` 仍可读取。已结算的场景批注随快照保存。
* `advanceSlice(state, settlement)` 接收相同的成长列表与季度字段，其中 `growth` 可承载 `promote` 和 `add_link`。显式结算与本地默认结算共享每季一次升职。GM 连线使用中文桥接词，记录 `bornSlice`，灵感由玩家手动牵线时扣除。遇到不合法的成长项时，引擎跳过该项，并在控制台记录字段与原因。
* `inspirationDelta` 按非负整数点数记账。本场赠予在本季星图可用，季度赠予随下季入账。灵感、已用点数及加成可存读档，Cycle 7～8 的气候基础供给和跨季结转仍为 0。
* 互动终局的 `close` 省略 `settlement` 时视为 `{}`。传入 `settlement: null` 时可用 `supplySceneSettlement(state, closingTurn, {gmNote})` 补交，翻页后把 `gmNote` 与正文、抉择、留影和手记一次归档。旧档中已达成的 `NORLENS` 可重播。暂停在旧回函中的存档从已付费的房间或外出序幕继续。

---

## 三、 模块架构与协议细节（`src/llm/`）

在 [tsconfig.runtime.json](../tsconfig.runtime.json) 中加入 `src/llm/**/*.ts`，单向依赖 `src/game/` 与 `src/browser/preferences.ts`：

```text
src/llm/
├── prompts.ts         # 【独立创作提示词】露缇非全知入戏底色、黄金 Few-Shot、年龄轻参考、生理行为指导、三原色语义尺、GM 场景/季度与文笔指令
├── providers.ts       # 多供应商池解析 + OpenAI / Gemini 双协议纯浏览器 fetch（统一非流式 + Abort + 超时）+ 离线总开关旁路
├── parser.ts          # 三步清洗：<think>/thought 剥离 → 用户 regexRules → XML+JSON 宽容提取 + 技术层格式修复小模型管道（≤2 次）
├── context.ts         # 【感知与共享记忆编译层】共享基本事件记忆线、生理行为指导、信物感官转译、概念网目录/本场相关词、失词清单与冷重建
├── gm-tools.ts        # GM 只读图谱原语（inspect_stars / trace_links / recall_snapshots 查完整回放）+ 无步数上限自由查图 + AgentPresence 中文事件
├── gm-agent.ts        # 分治两大处理：GM 场景处理（起手定调 + 本场结算）与 GM 季度处理（星图策展与跨季备忘）；单季销毁 + 冷重建
├── writer-fast.ts     # 文笔车道（单场连续多轮会话：开场 → 互动回应/自然收束，含互动终局）+ 快速车道（低语 / 拉线题词 / 温习短词）
├── cognition-guard.ts # 纯结构安全与防崩层（ID/中文名双匹配、等比保色缩放、同名活星防重、升职每季 ≤1 次 + 审计日志）
└── error-gate.ts      # 异常冻结锁 + 读档代际号(sessionEpoch) + 复用既有 AiPage.vue 调试诊断与原位续跑（按车道区分阻断/放弃/非阻塞）
```

### 1. 感知系统、道具入戏与共享记忆分层

* **自由输入是玩家给 Yuma 的意图，不强行当作原话**：文笔可把它转述成 Yuma 的言行、内心或直接引用，按戏剧需要自然落地；玩家原文完整记入 `decisions[]`（`custom: true`），供回放、GM 本场结算与共享事件记忆读取。预设选项同理，文笔照离线写法替 Yuma 写行动与内心。
* **共享基本事件记忆线**：整局所有已结束切面编译为紧凑时间线（`年份 · 地点 · 做了什么 · 一句留影 · 新星/失词`），全链路共享（含本地透传的外出记录）。
* **生理档位 → 非刻板印象行为指导**（在 `prompts.ts` 明文可调）：每个凝润/心绪档位对应细微非人行为倾向，且强调除非危急/过载，状态只是底色，不每句机械重复。
* **道具（信物）纯感知入戏**：玩家带进普通房间或房间桌上的信物，在线模式**不触发固定模板 `itemScene`**，而是转译为露缇可感受到的感官线索（声音、触感、气味、反光）送入 `context.ts`，由玩家与露缇自然互动。
* **信息喂料分层**：
  * **文笔 & 观察窗低语（非全知前台演员）**：`prompts.ts` 非全知入戏底色 + 生理行为指导 + 共享事件记忆线（过滤退化已忘词）+ **只与当下相关的已学概念/伴星、信物感官线索与失词** +（剧场时）GM 场景起手单；绝不塞设定百科与全图大字典。
  * **GM · 场景处理（起手定调 + 本场结算）**：共享事件记忆线 + 上季备忘 + 空间/气候/信物 + 生理行为指导 + 活星极简目录与失词清单；演完后看整场实际对话原文与玩家历次选择，按需产出焦点星、情绪波动、多颗即兴伴星、已有星固化、节点间连线或顺势灵感。
  * **GM · 季度处理（季末星图策展）**：完全不写对白；看共享事件记忆线 + **本季增量包**（`Edge.bornSlice === run.slice` 新连线、`whispersThisSlice` 低语、无名占位伴星、`lastDecay` 退化报告）+ 全图目录、酝酿池、星蕾与摇篮状态；**自由按需调用 3 把只读放大镜（无 3 轮死限）**，一次性做伴星新增/固化/连线、伴星升职（每季 ≤1 次，亲定新主星 `{p, k, m}` 与初始伴星）、点化占位命名、Yuma 批注、更新酝酿池、拍板彩光星蕾、裁决重逢时机与写下季备忘。

### 2. JSON + XML 混合格式、三原色语义定义与格式修复

* **动态概念三原色（P / K / M）**：由 GM 按语义在 JSON 中直接给出 `p / k / m` 比例（P 冰蓝感官、K 暖金知识、M 珠光紫白心智）；`cognition-guard.ts` 只做等比缩放（伴星体量 10～15、新主星/星蕾体量 25～40）与防 NaN/负数，**100% 保留 GM 定义的三原色占比与是否成心智的倾向**。
* **清洗与修复管道（`parser.ts`）**：`raw` → 剥 `<think>...</think>`（含截断未闭合）与 Gemini `part.thought` → 执行启用 `regexRules` → 提取 XML 区块与宽容 JSON 解析（剥围栏/去尾逗号）。
  * `<cue>` 缺漏或字段非法 → **简单回退默认值**，不报错；
  * 核心正文或结构化 JSON/XML 坏掉 → 技术层把原文交给 `slots.fast` 格式修复小模型自动修（最多尝试 2 次，修复指令放技术层不污染 `prompts.ts`）；仍失败或原错为 HTTP/超时 → 进 Error Gate，绝不静默降级。
* **核心区块格式示例**：
  * **快速低语**：`<cue>{"expr":"curious","glow":"pulse","water":"ripple","glass":true}</cue>` + `<lutie>……你刚才说的是，水吗？</lutie>`
  * **拉线 / 温习**：`<edge_text>光落进水里的瞬间</edge_text>` / `<review_word>留着温度的边</review_word>`
  * **GM 查图**：`<tool>{"name":"inspect_stars","args":{"names":["水","玻璃"]}}</tool>`
  * **GM 场景起手**：`<scene_brief>{"focus":"玻璃","relatedStars":["水","玻璃","光"],"direction":"...","tone":"..."}</scene_brief>`
  * **GM 本场结算**：`<scene_settle>{"focusStar":"光","pressureDelta":-10,"inspirationDelta":0,"reinforce":["光"],"satellites":[{"host":"光","name":"余温","p":8,"k":4,"m":0}],"links":[{"from":"光","to":"玻璃","bridgeZh":"斜着落下来"}]}</scene_settle>`
  * **GM 季度处理**：`<season_settlement>{"reinforce":[...],"satellites":[...],"links":[...],"promote":[...],"rename":[...],"notes":[...],"brewingPool":[...],"bud":...,"reunion":null,"inspirationDelta":0,"nextSeasonMemo":"..."}</season_settlement>`
  * **文笔（开场与各轮来回）**：任意幕数 `<beat speaker="inner|yuma|lutie" expr="..." body="..." glow="..." glass="true|false">正文</beat>`；继续互动附 `<choices>[{"label":"...","hint":"...","tendency":"gentle|guide|bold"}]</choices>`；自然收束改附 `<snapshot>一句金句</snapshot>` + `<journal>观察手记</journal>`（终局自然落幕则不附 `<choices>`）。
* **幕属性与 `<cue>` 同等宽容**：`<beat>` 的 `expr / body / glow / glass` 缺失或不在合法取值内，由 `parser.ts` 归一为默认值（`expr` → `calm`、其余省略），**不触发格式修复、不让引擎 `validBeat` 判整幕作废**；只有正文为空或 `speaker` 无法识别才算核心损坏。合法取值（`EXPRESSIONS` / `BODY_CUES` 等）由代码常量自动注入提示词尾部，`prompts.ts` 不手抄。
* **选项数量**：代码与剧场布局不设上限，能容纳任意条（超出时布局自适应）；提示词建议「通常 2～4 条」。在线选项只给 `label / hint / tendency`，不给数值。

### 3. 结算契约（GM 输出 → 引擎）

GM 一律用**中文名**指代星与伴星，`cognition-guard.ts` 负责中文名/ID 双匹配后转为引擎 ID。

| 字段 | 本场结算 `<scene_settle>` | 季度处理 `<season_settlement>` | 落地规则 |
| :--- | :--- | :--- | :--- |
| `focusStar` | ✔ | — | 本场焦点优先采用 GM 指定的活星，其次为房间固定活星，再回落到当前可用活星 |
| `pressureDelta` | ✔ | — | 不设 ±5 钳位，由 `basePress .. pressCap` 自然兜底 |
| `inspirationDelta` | ✔ | ✔ | 本场给的**当季星图即可用**（结算在翻手记前落地）；季度给的计入**下季加成**；Cycle 7～8 照常生效 |
| `reinforce[]` | ✔ | ✔ | 固化已有活星 |
| `satellites[]` | ✔ | ✔ | `{host, name, p, k, m}`，可多颗；与活星同名 → 转固化 |
| `links[]` | ✔ | ✔ | `{from, to, bridgeZh}`，不扣玩家灵感，写入 `bornSlice` |
| `promote[]` | — | ✔ | `{satellite, p, k, m, companions?}`；每季只执行第一个合法项 |
| `rename / notes / brewingPool / bud / reunion / nextSeasonMemo` | — | ✔ | 照旧，均不截断、不静默丢弃 |

* **单条不合法 ≠ 整体失败**：某一条目标不存在/已熄灭、数值非有限、超出每季 1 次升职 → **只跳过该条并写入审计日志**（AiPage 调试卡可见），其余照常落地。这是数据完整性，不算静默降级。
* **整块坏掉才走修复**：区块缺失或 JSON 无法解析 → 格式修复 → 仍坏进 Error Gate。
* **互动终局的 GM 落幕处理**：不做星图成长（一局已结束），只读整场对白与抉择，产出 `gmNote` 归档批注写入 `EndingRecord`。

### 4. 单季时序与等待界面

| 阶段 | 触发时机 | 调用 | 等待界面 |
| :--- | :--- | :--- | :--- |
| 观察窗低语 | 选点期玩家输入 | 快速 | 低语自身 1.3s 前奏 + 等待态 |
| 场景开场 | 玩家选定房间/高光/终局后 | GM 起手 → 文笔开场（串行） | Form A（显示 GM 查图中文进度） |
| 场景来回 | 玩家选项或自由输入后 | 文笔 1 次 | Form B |
| 本场结算 | 文笔交出收尾段的同时 | GM 本场结算（后台并发） | 剧场先播收尾；玩家翻页时若未回来，手记页显示 Form B |
| 星图拉线 / 温习 | 玩家操作后 | 快速（后台） | 无阻塞，默认词占位 |
| 季度处理 | 玩家离开星图、点下一季时（`advanceSlice` 之前；本季退化已在 `settleSlice` 扣完，GM 看到的 `lastDecay` 即本季） | GM 季度处理 | Form A（显示查图中文进度） |

* **外出季**：不跑 GM 场景处理（走本地底本），季度处理照常跑。
* **长等待只靠宽超时，不加「停止等待」**：锁定的 `agent-presence.js` 在等待期间吞掉全部输入、没有取消入口，本版不改锁定文件，因此不提供手动取消；超时到点即进入对应车道的恢复选项。若以后要加取消，需先单独解锁等待界面规格。

### 5. 读档、续跑与冷重建

* **文笔不留内存会话**：每次调用都用存档里的 `sceneBrief` + 已有幕 + `decisions[]` 重建完整对话，读档前后效果一致。
* **GM 起手成功即落盘** `sceneBrief`，之后任何失败都不重跑 GM；第 k 轮文笔失败不丢前 k-1 轮。
* **读档时场景已收尾但 `settlement === null`**：自动重新发起本场结算。
* **读档时恢复季度处理**：只在 `web_step` 且 `turn.seasonEndRequested === true` 时重新发起。玩家确认结束本季后先写入这个可选布尔字段。普通星图存档继续允许牵线，旧档缺省合法。季度结果是 `advanceSlice` 的原子输入，换季或转入汇总时随 `turn` 清除标记。
* **局中切换在线/离线**：在下一次请求边界生效；场景进行到一半切离线，等同点了「使用默认继续」；离线局切回在线，从 `history` / `snapshots` 冷重建事件记忆线。

### 6. 「使用默认继续」嫁接表

| 失败位置 | 默认继续接什么 |
| :--- | :--- |
| GM 起手定调 | 整场改走本地剧本 |
| 文笔开场 | 整场改走本地剧本（`sceneBrief` 保留不用） |
| 文笔第 k 轮来回 | 一段通用收尾幕 + 默认结算 |
| GM 本场结算 | 默认结算：房间固定星为焦点、`pressureDelta` 0、无新成长 |
| GM 季度处理 | 在线普通剧本按离线原节奏补一次适用的 `localGrowth`，再复用 `reviewLoops` 和本地判定换季。外出及整场本地剧本已在手记阶段处理成长，季度默认只接后续判定。 |
| 互动终局开场前 | 按原封存选择和时间戳调用 `finalizeRun`，播放舞台卡的 `fallbackBeats`。 |
| 互动终局第 k 轮回应 | 将 `fallbackBeats` 接在已演出的正文之后，保留历次选择和当次回应，翻完后归档。 |
| 互动终局落幕批注 | 补交 `{}`，沿已有翻页进度归档，保留实际演出的结尾。 |
| Cycle 7～8 场景开场前 | 普通房间接本地 `wane-*`，顿悟和重逢接对应本地事件。已进入在线互动后的回应、结算使用上表对应步骤。 |
| 拉线题词 / 温习短词 | 默认词保留 |
| 观察窗低语 | 「放弃这句」，不回填离线回复 |

### 7. 超时与设置作用范围

* **超时只用来识别断掉的连接，不限制思考**：每个角色槽单独可配（`preferences.ts` 的槽位增加 `timeoutSec`，`AiPage.vue` 可改），默认给宽——**快速 180s、文笔 300s、GM 每次请求 600s**；GM 自由查图多轮时按单次请求计时，不设整季总时限。
* **格式修复车道**：优先 `slots.fast`；未配置时用发起该请求的同一个槽。
* **`stylePrompt`**：只注入文笔与快速车道（创作文风），GM 不加。
* **`regexRules`**：所有车道在解析前统一执行。

---

## 四、 竖切实施里程碑（M1 → M4）

### M1 · 底座贯通 + 观察窗自由低语（首个可玩闭环）

* **关键工程接缝（开工先对齐）**：
  * **Vite 与原生 ESM 实例隔离**：[AiPage.vue](../src/ui/system/AiPage.vue) 打包进 `system-panel.js`，`v3-play.js` 加载原生 `runtime/llm/*.js`，两边禁止直连模块单例；Error Gate 诊断与原位重试控制器统一经 [host.ts](../src/ui/system/host.ts) + [system.js](../prototype/js/system.js) 的 `SystemHost.llmDebug` 注入（与 `records: GameStore` 同架构）。
  * **低语冻结与作废边界**：失败后保留原句和请求标识再开三键弹窗；Error Gate 弹确认窗（`data-modal="confirm"`）或进设置页（`mode="system"`）期间，[whisper.js](../prototype/js/whisper.js) 进入冻结态，**`sync()` 禁止调用 `restore()`**；直接关设置页回到三键弹窗，点 `[ 保存并原位重试 ]` 才按新配置重发原句。**返回标题、同周目同切面读档、重置、导入备份或开新局**均立即作废旧请求与挂起弹窗；只有仍属当前会话的成功回复才写入 **1 条** `whispersThisSlice`，放弃、取消与迟到回复均写 **0 条**。
  * **保存成功才重试 & `timeoutSec` 不丢失**：[preferences.ts](../src/browser/preferences.ts) 的 `validConfig` 放行缺省 `timeoutSec` 的旧配置并由 `normalizeConfig` 按角色补齐默认（快速 180s / 文笔 300s / GM 600s）；[AiPage.vue](../src/ui/system/AiPage.vue) 的「一键同模型」与**删除供应商后的自动重绑**两处都必须保留各槽位各自的 `timeoutSec`；点 `[ 保存并原位重试 ]` 时若有未保存的供应商编辑表单或规则修改，必须先提交保存，**保存失败留在设置页**，保存成功才关页并从 `GameStore` 重读最新配置重发。
  * **表情枚举正向统一到全表**：扩宽 [whisper.ts](../src/game/whisper.ts) 的 `WhisperReply.expression` / `body` 为完整的 `EXPRESSIONS` / `BODY_CUES`（`L.setExpression` 原生支持全部 14 项，`LocalWhisperProvider` 零破坏），让提示词、解析器、低语类型与剧场演出共用同一全表，绝不往 4 表情旧类型缩水；解析出口统一做 `expr → expression`、`glass → glassTouch` 映射；[AiPage.vue](../src/ui/system/AiPage.vue) 的正则试跑直接复用 `parser.ts` 导出的同一纯清洗函数。
* **分层实施范围**：
  1. **配置、构建与代际锁**：
     * [tsconfig.runtime.json](../tsconfig.runtime.json)：`include` 加入 `src/llm/**/*.ts`；
     * [preferences.ts](../src/browser/preferences.ts)：`Binding` 新增可选 `timeoutSec?: number`（正整数 ≥ 5s），导出 `DEFAULT_TIMEOUT_SEC` 与 `normalizeConfig`；
     * [store-v3.ts](../src/browser/store-v3.ts)：读取配置过 `normalizeConfig`；新增只读 `sessionEpoch`（`publish(next, true)` 或 `runIndex` 变更时自增）与 `onSessionReset(fn)`，覆盖同切面读档、重置、导入备份与开新局。
  2. **`src/llm/` 底座 6 文件（单向依赖 `src/game/` 与 `preferences.ts`）**：
     * `providers.ts`：槽位解析 + OpenAI 兼容（`POST /chat/completions`，`stream: false`）与 Gemini 原生（`POST /v1beta/models/{m}:generateContent`）纯浏览器 `fetch`（严禁 `json_schema / responseSchema / tools`）；分离 Gemini `part.thought` 与 OpenAI `reasoning_content / reasoning` 入诊断；合并外部 `AbortSignal` 与 `timeoutSec` 超时（区分 `AbortError` 静默作废与 `timeout` 进 Error Gate）；统一 `LlmError`（`config | network | timeout | http | empty | parse`，含 CORS 中文诊断、状态码、耗时与原文）；`mode === 'offline'` 禁止发请求；
     * `parser.ts`：导出纯清洗函数（剥 `<think>` 含未闭合 → 跑启用 `regexRules`，单条坏正则记日志跳过，供运行时与 `AiPage.vue` 预览共用）+ XML 提取与宽容 JSON 解析；`<cue>` 缺失/坏字段静默回退默认 `{ expr: 'calm', glow: 'steady', water: 'none', glass: false }` 并统一映射 `expr → expression`、`glass → glassTouch`，同时落好 `<beat>` 属性归一工具（引用完整 `EXPRESSIONS / BODY_CUES` 常量）；核心正文（如 `<lutie>`）或结构化块损坏时走小模型格式修复 `runWithFormatRepair`（优先 `slots.fast`，未绑回退发起槽，最多 2 次，修复指令放技术层不污染 `prompts.ts`，轨迹记入 `repairTrace[]`）；
     * `prompts.ts`：纯创作提示词文件（严禁工程管道词）——露缇非全知第一人称感官底色、黄金 Few-Shot、Cycle 1～8 年龄轻参考、生理档位非刻板印象行为指导、观察窗低语情境与 `stylePrompt` 注入位，合法枚举取值由代码常量 `EXPRESSIONS / BODY_CUES` 自动拼接；
     * `context.ts`：无状态感知与共享记忆编译层（在线直接读原始 `game.select(s => s.run)` 与当下地点，不吃 `readingPort` 的显示投影）——`compileEventChronicle` 按切面合并 `history`、`snapshots` 与按 `bornSlice` 补回的季末升职星，且区分同伴亲历（`carry`）与独行留守（`solo` 时露缇留在观察窗、仅知带回之物而非亲历街头）；退化期仅在输入侧把已忘词从旧留影和近期低语正向提示中滤除并转入失词清单（严禁对模型输出做代码硬删词）；`compilePhysiologyCue`、`compileItemSensory`、`compileWhisperContext`（当下词面相关活星与伴星 + 本季 `whispersThisSlice` + 失词清单 + 共享事件线，不倾倒全图）；
     * `writer-fast.ts`：M1 先落观察窗在线低语车道 `requestWhisperReply`（调用 `context + prompts + providers + parser`，输出完整 `WhisperReply` 与调试元信息，结构预留 M2 文笔与 M3 题词/温习）；
     * `error-gate.ts`：异常冻结锁 + 代际校验 + 调试状态协调器 `createErrorGate`，产出 `DiagnosticRecord` 与 `debugBridge`；玩家弹窗文案严格不含工程词；点 `[ 前往设置与调试 ]` 跳 `L.System.open('ai')`，在设置页点 `[ 保存并原位重试 ]` 确认保存成功后关面板并从 `GameStore` 重读配置原位重发，未重试直接关设置页时回到三键弹窗不死锁。
  3. **前端接入与调试闭环**：
     * [confirm.js](../prototype/js/confirm.js) + [index.html](../prototype/index.html) + [feedback.css](../prototype/css/feedback.css)：新增 `L.Confirm.choose({ ..., actions, dismissible })` 支持 2～3 键光学玻璃胶囊按钮并返回点击 `id`（零 `backdrop-filter: blur()`，原 `L.Confirm.ask` 保持返回 `boolean` 不变）；Error Gate 模态禁用 `Escape` 误关；
     * [host.ts](../src/ui/system/host.ts) + [system.js](../prototype/js/system.js) + [shell.js](../prototype/js/shell.js)：挂接共享 `errorGate` 与 `SystemHost.llmDebug`，并在返回标题时作废在途低语与挂起弹窗；
     * [AiPage.vue](../src/ui/system/AiPage.vue) + [system.css](../prototype/css/system.css)：角色槽位加 `timeoutSec` 可配输入；顶部增 Error Gate 调试诊断卡片（状态码、耗时、原始吐字含 `<think>/thought`、清洗与 `repairTrace`、`[ 保存并原位重试 ]`）；正则试跑复用 `parser.ts` 纯清洗函数；更新过时说明文案；
     * [whisper.js](../prototype/js/whisper.js) + [v3-play.js](../prototype/js/v3-play.js)：注入在线/离线双轨低语适配器；离线基线保持 T 键、28 字、10s/3 次、原有前奏与本地回复零变化；在线模式移除 10s/3 次 `tired` 伪疲劳拦截、完整发送长输入且完整记入 `whispersThisSlice`（仅限制屏幕上逐字飘散动画的 DOM 节点数防掉帧）、保留 1.3s 动画前奏并支持长等待 `listening` 态；低语报错弹 `[ 重新尝试 ]` / `[ 前往设置与调试 ]` / `[ 放弃这句 ]`（放弃不回填离线台词）。
* **验收**：
  * 新增并跑通 `tests/llm-providers.test.mjs`、`tests/llm-parser.test.mjs`、`tests/llm-error-gate.test.mjs`（含旧配置缺 `timeoutSec` 自动补齐、删源/一键同模型保留超时等回归）；
  * 新增 1 条窄范围真实页面浏览器用例（如 `tests/llm-whisper-ui.mjs`，串行执行）：验证 `static-panel` 与原生模块共享同一 `SystemHost.llmDebug`——模拟首次请求失败 → 进 AI 页换源保存并原位重试 → 原句仅写 1 条 `whispersThisSlice`；同入口验证直接关设置回三键、放弃写 0 条、返回标题或同切面读档后迟到回复写 0 条、在线长输入完整发送以及纯离线 0 网络回归；
  * 串行 `npm run build` → `npm test` → `npm run smoke` → `node tests/llm-whisper-ui.mjs` 全绿；5 个锁定文件零改动、零运行时 `backdrop-filter: blur()`。

**M1 交付与验收（2026-12-08）**

观察窗在选点期使用快速模型。在线提交保留玩家整句，成功回应才向 `whispersThisSlice` 写入一条。模型等待与原有前奏并行。离线沿用本地提供器、28 字输入和原有反馈节奏。

| 入口 | 调用约定 |
| --- | --- |
| `requestWhisperReply(config, run, place, input, signal?)` | `run` 取自 `game.select(s => s.run)`，窗边地点传空串或 `pool`。返回 `{ reply, diagnostic }`。完整表情与身体动作传给既有演出。 |
| `compileWhisperContext`、`compileEventChronicle`、`compilePhysiologyCue`、`compileItemSensory` | 合并同切面历史与快照，按出生切面补录升职星。独行保留留守与带回之物，同行保留亲历地点和记忆。退化过滤作用于输入侧的旧记忆和近期低语。 |
| `resolveSlot`、`requestModel(config, role, { system, user }, signal?)` | 模型名优先取槽位覆盖值。OpenAI 兼容与 Gemini 原生均使用非流式请求。取消以 `AbortError` 结束，超时和供应商异常进入恢复流程。 |
| `cleanModelText`、`parseWhisper`、`normalizeBeat`、`runWithFormatRepair` | 设置页与实发共用清洗函数。低语正文有效即可演出，缺失的表演提示采用默认值。核心格式损坏时至多额外请求两次，原始调用与各轮修复分别保存在 `diagnostic.initial` 和 `diagnostic.repairTrace`。创作文本集中在 `prompts.ts` 的 `whisperPrompt` 与生理指导表。 |
| `normalizeConfig`、`DEFAULT_TIMEOUT_SEC`、`rebindSlots` | 旧配置读入时补齐快速 180 秒、文笔 300 秒、GM 600 秒。同步模型或删除供应商后的重绑只改供应商和模型。 |
| `createErrorGate`、`SystemHost.llmDebug`、`L.Confirm.choose` | 每个游戏实例持有一个恢复控制器，面板通过宿主读取诊断。三键窗返回选项 ID。直接关闭调试页会重新呈现三键，成功保存供应商和规则后才原位重发。原有 `L.Confirm.ask` 继续返回布尔值。 |
| `GameStore.sessionEpoch`、`onSessionReset(fn)`、`invalidateSession()` | 返回标题、成功读档、重置、备份导入或开新局会作废旧请求与弹窗。诊断只在当前会话的内存中保留。 |

按顺序执行 `npm run build`、`npm test`（170/170）、`npm run smoke`（19/19）、`node tests/llm-whisper-ui.mjs`（1/1），全部通过。最后一项用本地 Mock 驱动原生页面与静态 Vue 面板，实测换源后原句只写一次、表单或存储失败仍可修正、直接关设置回三键、放弃与迟到回复零写入、格式修复、离线低语零模型请求。已核对 5 个锁定文件差异为零，并检查页面玻璃和调试控件的计算样式。

### M2 · 普通房间完整在线单季（错层观察室首验）与首轮真实模型语感调校

* **覆盖边界**：接管**普通房间（`pool / office / support / living / dining`，Cycle 1～6）完整在线单季流水线** + **全季末 GM 季度处理（含外出季）**；拉线异步题词、温习短词、`bud_insight / core_reunion` 高光在线化、Cycle 7～8 `wane-*` 在线化与互动式终局尾声留给 M3（但 `gm-agent` / `writer-fast` / `error-gate` 接口按统一多阶段结构设计，供 M3 直接复用）。
* **关键工程接缝（已定案）**：
  * **Form A 下 `#sheet` 被 `.hud` `inert` 锁死**：[index.html:212,331](../prototype/index.html#L212) 中 `#sheet` 位于 `.hud` 内，锁定文件 [agent-presence.js:87-88](../prototype/js/agent-presence.js#L87-L88) 在 Form A 显示期间会把 `:scope > .hud` 设为 `inert = true`。不碰锁定文件的解法：Form A 失败先 `freezeForError()` 并弹三键窗；玩家点 `[ 前往设置与调试 ]` 时先 `await L.AgentPresence.hide({ instant: true })` 解除 `.hud` `inert` 再 `L.System.open('ai')`；点 `[ 保存并原位重试 ]` 重新呼出 Form A，直接关设置页则回到三键窗。
  * **星图模式退出设置页触发回弹**：[shell.js:72](../prototype/js/shell.js#L72) 现只监听 `mode === 'observe'` 触发 `errorGate.settingsClosed()`；GM 季度处理在 `mode === 'web'` 触发，从星图进调试记住来源，关闭时还原 `web`；宿主按 `previousMode === 'system' && mode !== 'system'` 唤回原处的三键窗。
  * **剧场冻结隔离 `reply?.abort()`**：[theatre.js:1011](../prototype/js/theatre.js#L1011) 在 `mode !== 'observe'` 时会调 `reply?.abort()`，文笔第 k 轮进入 Error Gate 打开设置页期间必须隔离，仅在 `sessionEpoch` 变更、返标题或用户点「使用默认继续」时中止。
  * **GM 起手成功即落盘 `sceneBrief`**：[save-v3.ts:226-228](../src/game/save-v3.ts#L226-L228) 已在 `phase === 'prelude'` 放行 `turn.sceneBrief`；在 [engine-v3.ts](../src/game/engine-v3.ts) 补轻量纯函数 `cacheSceneBrief(state, sceneBrief)`（并让 `playScene` 默认继承已缓存的 `turn.sceneBrief`），确保 GM 成功落盘后无论文笔失败重试或刷新读档均不重跑 GM。
  * **在线带信物不强切本地 `itemScene`**：在线普通房间绕开本地 `preparePrelude` → `itemScene` 强切，改为把携带信物 `turn.itemId` 与同房间桌上信物经 `context.ts` 的 `compileItemSensory` 转译为感官线索注入 GM 与文笔；纯离线模式保持 `itemScene` 原样。
* **分层实施范围**：
  1. **升级 M1 底座以支撑多轮与多车道**：
     * [providers.ts](../src/llm/providers.ts)：`ModelInput` 扩展支持多轮 `messages?: readonly { role: 'user' | 'assistant'; content: string }[]`（向下兼容 `{ system, user }`；Gemini 自动映射 `assistant` → `model`）；
     * [parser.ts](../src/llm/parser.ts)：新增 `extractXmlBlock / extractXmlBlocks`、`parseToolCalls`（单轮可多 `<tool>`）、`parseSceneBrief`（`<scene_brief>`）、`parseWriterTurn`（任意幕数 `<beat>` 走既有 `normalizeBeat` 宽容属性不报错；开场带 `<choices>`，续演带 `<choices>` 或收束带 `<snapshot> + <journal>`；选项不限条数、只取 `label / hint / tendency` 无数值）、`parseSceneSettle`（`<scene_settle>`）、`parseSeasonSettlement`（`<season_settlement>`）；核心块损毁统一走 `runWithFormatRepair`（≤2 次，优先 `slots.fast`）；
     * [error-gate.ts](../src/llm/error-gate.ts) + [shell.js](../prototype/js/shell.js) + [AiPage.vue](../src/ui/system/AiPage.vue)：泛化 `recover(...)` 支持多车道自定义文案与第三键（低语「放弃这句」/ 主流程「使用默认继续」）及 `onBeforeOpenSettings` 钩子；`AiPage.vue` 调试卡升级为通用诊断面板，新增折叠展示 GM 查图轨迹 `toolTrace[]` 与 `cognition-guard` 审计日志 `auditLog[]`；
     * [engine-v3.ts](../src/game/engine-v3.ts)：新增 `cacheSceneBrief(state, sceneBrief)` 与 `playScene` 继承既有 `turn.sceneBrief`（不改离线行为）；
     * 顺手统一 [prompts.ts](../src/llm/prompts.ts) / [context.ts](../src/llm/context.ts) 中 Yuma 的中性称呼（不预设性别）。
  2. **`src/llm/` 新增 3 模块 + 扩充 3 模块**：
     * `gm-tools.ts`：实现 3 把只读放大镜（中文名 / ID 双匹配，绝不改 `run.web`）——`inspect_stars(names[])`（三原色/读数/全部伴星/连线/批注）、`trace_links(names[], depth?)`（多跳连通子图与桥接词）、`recall_snapshots(query?, slices?)`（翻查 `run.snapshots` 完整对白回放原文）；`runGmLoop` 支持**无轮次上限自由查图**（按单次请求计 `slots.gm.timeoutSec`）、单轮多 `<tool>` 执行，仅保留「连续完全同参重复调用」防卡死熔断；每次查图推送零工程词中文进度给 Form A 并记录 `toolTrace[]`；
     * `cognition-guard.ts`：纯结构安全与防崩层——`guardSceneSettlement(run, raw)` 与 `guardSeasonSettlement(game, raw)`，执行中文名 / ID 双匹配、伴星按 ID 或 `(host, name)` 匹配、100% 保留 GM 三原色比例（仅防 NaN/负数/全 0）、同名活星自动转 `reinforce`、每季升职仅放行第一个合法项（结合 `turn.growthQuota.promoted`）、`pressureDelta` 只验有限数不设 ±5 钳位、`inspirationDelta` 验非负整数、GM 连线 `bridgeEn` 留空；单条不合法只跳过并写入 `auditLog[]`（AiPage 可见），不炸整体；
     * `gm-agent.ts`：分治两大处理（每次从 `GameV3` 无状态冷编译）——`runSceneOpeningBrief`（起手定调 → `<scene_brief>`）、`runSceneSettlement`（读整场对白与 `decisions[]` 原文 → `<scene_settle>` → `cognition-guard`）、`runSeasonProcessing`（完全不写戏，读共享事件线 + 本季增量包 `Edge.bornSlice === run.slice` / `whispersThisSlice` / 占位伴星 / `lastDecay` + 全图目录/酝酿池/星蕾/摇篮 → `<season_settlement>` → `cognition-guard`）；
     * 扩充 [context.ts](../src/llm/context.ts)：新增 `compileStarDirectory`（GM 扫图极简目录）、`compileRoomSceneContext`（非全知文笔上下文：只取与起手单 `relatedStars` 及当前房间相关的活星/伴星 + 携带/桌上信物感官线索 + 生理指导 + 共享事件线 + 失词清单）、`compileSeasonIncrement`（GM 季度增量包）；
     * 扩充 [prompts.ts](../src/llm/prompts.ts)：补齐文笔剧场指令（共享露缇非全知底色 + Yuma 第一人称叙事与自由输入意图落地规则 + 建议 2～4 条选项且自然收束，注入 `stylePrompt`）与 GM 场景/季度指令（三原色语义尺与自由策展准则，**不注入 `stylePrompt`**）；
     * 扩充 [writer-fast.ts](../src/llm/writer-fast.ts)：补齐无状态多轮剧场文笔 `requestSceneOpening` 与 `requestSceneTurn`（每次用 `turn.sceneBrief` + 已有幕 + `decisions[]` + 本次 `pick` 冷重建完整对话，读档前后 100% 一致；收束返回 `kind: 'close', settlement: null`）。
  3. **前端剧场、星图与单季编排接入**：
     * [index.html](../prototype/index.html) / [theatre.css](../prototype/css/theatre.css) / [theatre.js](../prototype/js/theatre.js)：新增 **样式 A「常驻一行细玻璃条」自由输入槽**（仅在线且 `phase === 'choice'` 非回放显示、零 `backdrop-filter: blur()`、兼容中文 IME、无过短字数上限、不遮挡多条选项与露缇）；统一 `pick / pickCustom` 走 `prepareReply`（Form B 等待）；隔离冻结期 `reply?.abort()`；`begin()` 支持异步在线开场；
     * [spectrum-projection.js](../prototype/js/spectrum-projection.js) 为画布与详情生成同一份闭环列表。在线取 GM 的 `brewingPool` 与已有 `pending` 星蕾，离线沿用本地闭环扫描。
     * [v3-play.js](../prototype/js/v3-play.js) 接入[单季协调器](../prototype/js/season-flow.js)：
       * 串接 **`GM 起手（Form A + 立刻 cacheSceneBrief）→ 文笔开场 → [选择/自由输入 → 文笔回应（Form B）]×1..N → 收尾并发 GM 本场结算（尾页未归自动 Form B）→ 手记/星图 → GM 季度处理（Form A）→ advanceSlice`**；
       * 后台本场结算若报错，在玩家读收尾幕时先暂存不打断，翻至尾页（`journalRequested === true`）立即弹 Error Gate 三键；读档发现 `phase === 'theatre' && turn.settlement === null` 时在线自动补发本场结算（离线提交 `{}`）；
       * 点「使用默认继续」按「三、6. 嫁接表」平滑兜底（开场→本地剧本；第 k 轮→通用收尾幕 + `{}` 结算；本场结算→`{}`；季度处理→复用本地成长与闭环判定后 `advanceSlice`）；局中切离线在下一次请求边界生效；`sessionEpoch` 变化立即作废在途请求并撤掉等待窗。
* **验收**：
  * 新增并跑通 `tests/llm-gm-tools.test.mjs`、`tests/llm-cognition-guard.test.mjs`、`tests/llm-gm-agent.test.mjs`（覆盖 >3 轮自由查图、同参熔断、三原色保比例无早期禁 M、同名活星固化、单季升职 ≤1、坏项逐条跳过记审计、`pressureDelta` 无 ±5 钳位、`stylePrompt` 不进 GM）；
  * 新增 1 条 M2 窄范围浏览器 Mock 集成用例（如 `tests/llm-season-ui.mjs`，串行执行）：覆盖普通房间开场（Form A + `sceneBrief` 落盘）、样式 A 自由输入与多轮互动（Form B）、收尾并发结算（先翻页 / 先到结算两序）、星图水膜去重、季末 GM 季度处理出错进 AI 页可正常操作不被 `.hud` `inert` 锁死且保存重试通过、退出设置回到星图三键不卡死、读档 `settlement === null` 自动补跑、点默认继续嫁接与纯离线 0 网络回归；
  * 串行 `npm run build` → `npm test` → `npm run smoke` → `node tests/llm-whisper-ui.mjs` → `node tests/llm-season-ui.mjs` 全绿，核验 5 锁定文件零改动、零运行时 `backdrop-filter: blur()`；
  * 真机用真实 OpenAI / Gemini 模型跑通普通房间至少 2 个连续完整切面（含多轮来回、自由输入、多伴星/连线/升职与酝酿池水膜、断网三键恢复），并直接编辑 `prompts.ts` 完成首轮露缇语感调校。

**M2 工程交付与调用约定（2026-12-08）**

* 正式 MAP 的五个普通房间在 Cycle 1～6 共享一条流程。错层观察室用于浏览器首验。携带件和同房桌面件按物品 ID 合并后转为感官线索。外出、顿悟、重逢和退化场景在本阶段演本地剧本，玩家确认离开星图时仍走在线季度处理。
* `runSceneOpeningBrief(config, game, signal?, progress?)` 和 `requestSceneOpening(config, run, signal?)` 依次返回 `{ value, diagnostic }`。用 `cacheSceneBrief` 显式写入成功的起手单，读档及文笔重试从该处继续。`requestSceneTurn(config, run, pick, signal?)` 接收选项序号或自由输入；`afterBeat`、既有幕与逐轮决定均由已存状态重建。
* `runSceneSettlement` 在收尾正文提交后读取整场对白。玩家翻到尾页与 `supplySceneSettlement` 两者均完成才结算。`requestSeasonEnd` 只增加 `turn.seasonEndRequested?: true`。`runSeasonProcessing` 的返回值一次提交给 `advanceSlice`。恢复时沿用 `sessionEpoch`，写盘失败可重试提交已收到的结果。
* `inspect_stars`、`trace_links`、`recall_snapshots` 只读原始存档。两个结算校验器返回 `{settlement, auditLog}`，季度校验使用 `GameV3` 核对晶核档案与摇篮资格。升职按实际状态变化计额。新连线含派生连线记录 `bornSlice`；在线画布与详情面板共享酝酿池和待解锁星蕾来源。
* `SystemHost.llmDebug` 继续连接静态 Vue 面板与原生剧场。进设置前释放等待层。保存成功后重读配置，只重试失败的步骤。直接关设置回对应房间或星图的三键窗。诊断卡可查看查图轨迹和逐项审计。

**M2 工程验收（2026-12-08）**

按顺序执行 `npm run build`、`npm test`（183/183）、`npm run smoke`（19/19）、`node tests/llm-whisper-ui.mjs`（1/1）、`node tests/llm-season-ui.mjs`（1/1），全部通过。五个锁定文件与 `HEAD` 的差异为空，页面样式核验通过。

Node 用例逐项覆盖五房间的活星焦点、信物去重、同名固化、升职名额与重逢资格。恢复用例验证普通星图读档可继续游览，确认结束本季后的读档只续跑一次，同切面的旧回包不能推进新读档。

浏览器用本地 Mock 从正式 MAP 进入错层观察室，走完开场、自由输入、预设回应、手记、星图和换季。开场重试复用已保存的定调，结算先到与玩家先翻尾页两种顺序均只生成一张留影。另验证了星图水膜去重、设置关闭回三键、保存后原位重试，以及完整离线季零模型请求。[单季浏览器用例](../tests/llm-season-ui.mjs)

真实模型的两个连续切面及首轮语感调校待实机联调验收。

### M3 · 星图题词与温习、顿悟与重逢、退化期及互动终局

**1. 引擎与存档契约**

* `lingerReview` 走 `grow_shield` 时把本次新生护盾的 ID 存在 `run.review.satelliteIds`。`updateReviewLabel(state, satelliteIds, label)` 只改本切面、同一宿主、仍附着且来源为 `review` 的本次伴星，原位更新 `name` 与 `semanticKey`。`repair_body`、`block_lethal` 和没有 ID 的旧档均不发起短词请求。[温习引擎](../src/game/decay-v3.ts)
* 玩家在线封存后，`reserveEnding(state, choice, createdAt)` 在 `summary` 写入 `run.pendingEnding = { choice, createdAt, sceneBrief? }`。GM 完成定调后用 `cacheEndingBrief` 写回。读档复用选择、时间戳和已有起手单，`beginEndingScene` 或本地 `finalizeRun` 消费同一预约并清除它。旧档可缺省这两类新增记录。[引擎入口](../src/game/engine-v3.ts) · [存档校验](../src/game/save-v3.ts)

**2. 星图后台短词与恢复**

* 正式玩家牵线成功后，星线、默认题词和已用灵感先落盘，再调 `requestEdgeBridge(config, run, fromId, toId, signal?)`。温习新生护盾先落盘，再调 `requestReviewWord(config, run, nodeId, signal?)`。两个调用走快速槽，返回 `{ value, diagnostic }`，分别解析 `<edge_text>` 和 `<review_word>`，复用格式修复。载入已有星图、季度生成连线和只修复本体的温习均不会触发这两个入口。[快速车道](../src/llm/writer-fast.ts) · [解析器](../src/llm/parser.ts)
* 后台失败在星图顶部排队，玩家可以继续操作。点提示条才出现「重新尝试」「前往设置与调试」「保留默认词」。重试只补词，词已生成而写盘失败时复用结果。桥接珠按 ID 刷新文字，伴星改名后保留位置和选中项。季末确认按会话、周目、切面和阶段核对，确认框打开期间仍可接受回包。确认结束本季、换档、离开本局或目标失效会作废相应任务。主流程报错优先。[星图任务](../prototype/js/star-words.js) · [星图绘制](../prototype/js/web.js) · [剧场与季末确认](../prototype/js/theatre.js)

**3. 顿悟、重逢、退化与提箱回望**

* 普通房间、`bud_insight`、`core_reunion` 共用开场、回应和后台结算。退化期普通房间从 `prelude` 起由 `sceneLocation(turn, cycle)` 判定实际观察窗镜头，玩家原本的房间单列为意向。开场选择默认继续时恢复对应本地剧本。顿悟保留亲星、概念、主题和事件 ID。重逢 GM 读取 `profile.cabinet` 中的晶核和当下活锚点，文笔只接收此世经历、当下熟悉感与活星线索。[上下文](../src/llm/context.ts) · [镜头判定](../src/game/scenes-v3.ts)
* Cycle 7～8 的失词清单和刚熄灭词用于编译输入。在线台词原样演出和留影，本场显式成长与确定性退潮各执行一次。第 42 切面在线互动选项旁可主动点「提箱回望」，本地 `L.Confirm.lookback` 取消后仍可重选。确认并成功写入这一轮互动时记录 `caseRecalled`，普通自由输入同一句话不会改变标记。[剧场协调器](../prototype/js/season-flow.js) · [创作指令](../src/llm/prompts.ts)

**4. 互动终局、翻页与归档**

* 正式封存调用 `seasonFlow.beginEnding(selection, createdAt)`。开场 GM 用 `runEndingOpeningBrief` 读舞台卡，文笔用 `requestEndingOpening` 起幕，`requestEndingTurn` 从已存对白与 `decisions[]` 重建每轮预设或自由回应。开场前选「使用默认继续」调用 `finalizeRun`；第 k 轮选默认继续会把舞台卡的 `fallbackBeats` 接在已演互动之后，并记录当次选择。[终局协调器](../prototype/js/season-flow.js) · [舞台卡与归档](../src/game/endings.ts)
* 文笔收束时交 `settlement: null`。后台 `runEndingArchiveNote(config, state, stage, signal?, progress?)` 读取本场对白与选择，复用 `<scene_settle>`，只接受非空 `gmNote`。仅批注失败时选默认继续，或以离线模式载入待批注尾声，均用 `supplySceneSettlement` 补交 `{}`。批注先到时继续读尾页；玩家先翻完时，批注或默认值到达后只归档一次。结案页和档案柜终局详情按需显示批注，重温读取归档的实际演出。[GM 接口](../src/llm/gm-agent.ts) · [结案页](../prototype/js/finale-folio.js) · [档案柜](../prototype/js/archive-shelves.js)

**M3 工程验收（2026-12-08）**

| 串行执行顺序 | 结果 |
| --- | --- |
| `npm run build` | 类型检查、静态面板及生产构建通过 |
| `npm test` | 192/192，其中 M3 专项 9 项 |
| `npm run smoke` | 19/19 |
| `node tests/llm-whisper-ui.mjs` | 1/1 |
| `node tests/llm-season-ui.mjs` | 1/1 |
| `node tests/llm-m3-ui.mjs` | 1/1 |

Node 专项验证了新旧温习记录、封存预约往返、重逢档案隔离、顿悟与退潮各结算一次、后台失败排队及主流程优先。还分别模拟了同切面读档、目标消失、季末确认后的迟到回包，写盘失败后只重试写入，以及终局三个失败位置和批注先到、翻页先到两种时序。[M3 引擎与协调器用例](../tests/llm-m3.test.mjs)

浏览器用本地 Mock 从第 42 切面的正式星图开始。牵线失败后原位重试，温习失败后从 AI 设置返回三键窗，再保存重试，已选护盾仍原位显示新词。实测退化剧场的可选提箱回望、逆潮成长和退潮扣点，还让另一条题词在季末确认框打开期间返回。随后从封存页进入互动尾声，用自由输入和预设回应走到批注展示与归档重温。同一份季末存档改走纯离线封存，模型请求增量为 0。[M3 浏览器用例](../tests/llm-m3-ui.mjs)

五个锁定文件与基线无差异。运行时代码与样式扫描通过；浏览器断言检查了星图失败条与玩家恢复弹窗的文案。本轮模型调用验收使用 Mock，真实供应商的角色语感仍待实机联调。

### M4 · Mock 双协议 E2E + 全量回归 + 真机语感精调
* 新增 `tests/llm-e2e.mjs`（内置本地 Mock OpenAI & Gemini 非流式 HTTP 服务，覆盖多阶段普通场景、自由查图、多伴星/连线/升职、小模型格式修复、HTTP 401/429/500/超时三键恢复、低语放弃、拉线非阻塞恢复、季中读档冷重建、Cycle 7～8 逆潮生长、互动终局与离线 0 网络回归）。
* 8GB Mac 串行跑齐完整回归：`npm run build` → `npm test` → `node tests/koma-sound-game.mjs` → `node tests/save-folio.mjs` → `node tests/theatre-controls.mjs` → `npm run smoke` → `tests/llm-whisper-ui.mjs` → `tests/llm-season-ui.mjs` → `tests/llm-m3-ui.mjs` → `node tests/llm-e2e.mjs`。
* 真实 OpenAI 兼容与 Gemini 原生模型联合实测，打磨 `prompts.ts`。

**M4 工程收口与全量回归验收（2026-12-08）**

| 串行执行顺序 | 结果 |
| --- | --- |
| `npm run build` | 类型检查、静态面板与生产构建通过 |
| `npm test` | 192/192 |
| `node tests/koma-sound-game.mjs` | 1600×900 / 1280×720 Dattorro Worklet 通过，0 错误 |
| `node tests/save-folio.mjs` | 1600×900 / 1280×720 存档、画廊、恢复与 APCA 通过 |
| `node tests/theatre-controls.mjs` | 1600×900 / 1280×720 三房间剧场控制全部通过 |
| `npm run smoke` | 19/19（含 `passage-smoke` 与 `agent-presence-smoke`） |
| `node tests/llm-whisper-ui.mjs` | 1/1 |
| `node tests/llm-season-ui.mjs` | 1/1 |
| `node tests/llm-m3-ui.mjs` | 1/1 |
| `node tests/llm-e2e.mjs` | 1/1（真实本地 OpenAI + Gemini 双协议 HTTP 服务） |

[双协议端到端用例](../tests/llm-e2e.mjs) 在同一浏览器会话内起动两台本地 `node:http` 服务，分别校验 OpenAI 兼容（`/v1/chat/completions`，`Authorization: Bearer`，`stream: false`，无 `response_format`/`tools`）与 Gemini 原生（`/v1beta/models/:generateContent`，`x-goog-api-key`，无 `responseSchema`/`tools`）的真实跨域往返与 `stylePrompt` 路由隔离（Writer/Fast 注入，GM 严格不注入）。依次验证观察窗 HTTP 401/429/500 三键恢复、AI 设置页由 OpenAI 切至 Gemini 并保存原位重试、小模型格式修复、5 秒真实超时与低语放弃零写入；随后通过正式 MAP 进入错层观察室，验证 GM 四轮自由查图（>3 轮含单轮多工具）、多阶段自由输入与预设回应、`settlement === null` 季中读档冷重建、多伴星与 GM 连线 `bornSlice`、星图拉线非阻塞 HTTP 500 恢复与格式修复、季末伴星升职与酝酿池更新；最后覆盖第 42 切面逆潮生长与确定性退潮并行、互动终局自由输入与归档批注重温，以及切回纯离线模式后双协议 HTTP 服务端请求增量均为 0。

全量回归已核对 5 个锁定文件与基线零差异、零新增运行时 `backdrop-filter: blur()`、玩家界面零工程词泄露。M0–M4 工程基线已完成并推送；后续真实 OpenAI / Gemini 供应商实机联调与 [提示词](../src/llm/prompts.ts) 语感打磨可直接在当前基线上迭代。

---

## 五、 工程红线（全程不可突破）

1. **锁定文件禁动**：严禁修改 `prototype/js/agent-presence.js`、`prototype/js/agent-presence-preview.js`、`prototype/js/presence-orb.js`、`prototype/css/agent-presence.css`、`tests/agent-presence-smoke.mjs`。
2. **纯离线零污染**：`config.mode === 'offline'` 时 `src/llm/` 彻底旁路——0 网络请求、0 人为延迟、隐藏自由输入条、不改变离线闭环与底本表现。
3. **严禁静默降级**：在线模式任何失败不得悄悄假装成功；除低语允许主动放弃外，主流程与星图题词唯有玩家亲手点选默认继续才回退本地。
4. **提示词透明可调**：全部创作提示词集中在 `src/llm/prompts.ts`，禁止散落代码黑盒；工程格式修复指令与创作人设严格分离。
5. **视觉与去数铁律**：零运行时 `backdrop-filter: blur()`；玩家可见等待与报错文案禁止泄露 `GM`、`Turn`、`JSON`、`XML`、`Token`、`Prompt` 等工程词；不在界面暴露底层精确数值。
