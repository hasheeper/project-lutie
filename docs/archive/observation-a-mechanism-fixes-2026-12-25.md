# 观测 A 复盘 · 机制与内容调整计划（待次日处理）

> 复盘样本：`观测 A`（`agent-v05/stage.sqlite`，1 周目第 5 年 · 切面 21，全程 `air=still`，GM `gemini-4-neon` + Writer `gemini-4-argon`），交叉核对 `观测 1`（C4 S18）与 `观测 7`（Run 1 C8 S42 / Run 2 C2 S9）。
>
> **范围划分**：反八股写作提示词与滑窗复读提醒已单独提前处理；本文档沉淀本次排查出的 **5 项机制/内容/词条问题**，留待次日统一确认口径后实施。

---

## 一、独行采买道具抽取顺序固定，后排道具几乎排不到

### 现状与根因
- [outings.ts](file:///Users/liuhang/Documents/project-lutie/src/game/outings.ts#L300-L319) 的 `drawOutingItem` 通过 `pool.reduce((a, b) => (count(a.templateId) <= count(b.templateId) ? a : b))` 挑选道具。
- 由于所有未持有道具的 `count === 0` 且使用 `<=`，**每局永远严格按 `soloStock[dest]` 下标 `0 → 1 → 2` 顺序出货**：
  - 法叶街：焦糖布丁 → 银茶勺 → 小棱镜 → 折页绘本 → 八音盒 → 保水小薄毯
  - 浅滩：深湾螺 → 星砂瓶 → 玻璃浮球 → 漂流瓶 → 母贝壳
  - 研究所：单筒望远镜 → 风暴瓶 → 录声匣 → 热敏卡 → 标本夹 → 放大镜
- 实证：`观测 A` 6 次采买（`caramel-cup / field-scope / ocean-shell / storm-glass / silver-spoon / lamp-prism`）与 `观测 1` 5 次采买均严格命中前排下标。因 `SOLO_PER_YEAR = 2`，成长期每个地点通常只去 2～4 次，下标 3～5 的 8 件道具几乎永远抽不到。
- 副作用：`drift-bottle`（对应 `sea`、`horizon = 0.60`）卡在浅滩第 4 位，进一步拖垮「远方」果实成长；`picture-leaf`（折页绘本）卡在法叶街第 4 位，导致绑定它的固定事件卡 `fixed-painter-picture-leaf` 极难见到。

### 建议改法
1. 将 `drawOutingItem` 从“取首项 `<=`”改为**在最少持有数集合中做确定性洗牌抽选**（以 `runIndex`、存档/运行种子、`dest`、`slice`、`heldItems.length` 组合 hash，既保证同局不重样、跨周目换顺序，又保持 `engine-v3` 纯函数可复现与测试确定性）。
2. 检查 [event-catalog.ts](file:///Users/liuhang/Documents/project-lutie/src/game/event-catalog.ts) 中 3 张 `requireItemTemplate` 固定卡（`caramel-cup` / `lamp-prism` / `picture-leaf`），确认均按持有状态动态触发，无顺序硬依赖。

### 明日待拍板
- 首次去「法叶街」是否需要保留焦糖布丁高权重/保底（新手前期最直观的吃食反馈），还是三地完全平权洗牌？

---

## 二、四颗心智果实严重偏科：几乎次次先触发「边界」，其他三颗难出

### 现状与根因
按 [fruits.ts](file:///Users/liuhang/Documents/project-lutie/src/game/fruits.ts#L140-L176) 与 [spectrum.ts](file:///Users/liuhang/Documents/project-lutie/src/game/spectrum.ts) 精确重算各存档就绪度（`>= 1.0` 可触发）：

| 存档与进度 | 边界 (`boundary`, 阈值 4.5) | 依恋 (`home`, 阈值 4.0) | 自我 (`identity`, 阈值 3.5) | 远方 (`freedom`, 阈值 3.0) | 已成熟 |
| --- | :---: | :---: | :---: | :---: | --- |
| `观测 A`（C5 S21） | **1.937** | 1.613（被冷却挡至 S21） | 1.236 | **0.591** | 仅 `boundary` (S17) |
| `观测 1`（C4 S18） | **1.748** | 1.123（被冷却挡住） | 0.829 | 0.725 | 仅 `boundary` (S17) |
| `观测 7`（Run 2 C2 S9） | **1.081** | 0.736 | 0.466 | 0.300 | 未到 C4 |

四重结构性偏斜：
1. **初始非本能星偏边界**：[concept-graph.ts](file:///Users/liuhang/Documents/project-lutie/src/game/concept-graph.ts#L33) 排除 `water/light/touch` 后，初始 3 颗可参算星中 `glass` 与 `pain` 均为 `boundary = 0.55`，`attachment` 仅 1 颗（`name`），`self` 与 `horizon` 开局为 0。
2. **高频房间重复喂给边界**：[soil.ts](file:///Users/liuhang/Documents/project-lutie/src/game/soil.ts#L8-L14) + [growth.ts](file:///Users/liuhang/Documents/project-lutie/src/game/growth.ts#L9-L11) 中，`pool`（主水池 + 浅水平台 `wetdeck` + 所有顿悟/重逢特殊场）和 `office`（错层观察室）**全部给 `boundary = 0.55`**。结果 `观测 A` 20 颗活星中有 12 颗带着 `boundary = 0.55`。
3. **「远方 (`freedom`)」在 v3 几乎断血**：[outings.ts](file:///Users/liuhang/Documents/project-lutie/src/game/outings.ts#L36) 禁用了 `carry`（提箱同行），没有任何动态星会以 `place = 'outing'` 诞生；`horizon = 0.60` 仅剩 `sky / sea / crowd` 3 颗种子，其中 `crowd` 在 `soloStock` 中无对应信物、`sea`（漂流瓶）又卡在浅滩第 4 位。
4. **「自我 (`identity`)」入口窄 + 永远选最大值 + 4 切面硬冷却**：`self = 0.62` 仅来自低频房间 `support`（培育区）；跨入第 4 年（S15）时 `boundary` 必已大幅溢出稳抢第 1 颗，随后 `slice - at < 4` 将第 2 颗推到第 5 年（S21+），玩家在第 4 年体感沦为“永远只出边界”。

### 建议改法
1. **重配 [soil.ts](file:///Users/liuhang/Documents/project-lutie/src/game/soil.ts) 与房间归属**：
   - 将 `wetdeck`（浅水平台，无玻璃直接相触）从 `pool` 分离，归向 `attachment` 或混合 `attachment/boundary`；
   - 将 `office`（错层观察室，读信/看书/测记/照镜/录声/风暴瓶）从 `boundary = 0.55` 改偏 `self` + `horizon`（如 `boundary: 0.25, self: 0.35, horizon: 0.28, attachment: 0.12`），只让隔窗的 `pool` 承担高 `boundary`；
   - 给带外界/远方意象的信物种子（如 `sky / sea / book / wind / shell / echo` 等）赋予清晰 `horizon` 土壤基因，不再依赖已关闭的 `carry` 场景；
   - 平衡开局星 `pain` 的土壤基因（或略调 `boundary` 阈值至 `5.0~5.5`），消除 S0 起跑线压倒性领先。
2. **微调冷却**：将 `fruits.ts:154` 的 `slice - at < 4` 评估调整为 `3`（让 C4～C6 三年更从容地长出 2～3 颗不同路线果实，而不是第 4 年整年只见边界）。
3. **存档兼容**：只改新出生星与 `offerFruit` 判定，保持 `saveLine: "0.5"` 老存档完全可加载。

---

## 三、固定事件 `fixed-unfolded-afternoon`《水底松开轮廓的午后》演出跑偏

### 现状与根因
核对 `观测 A` S15（Floor 1411–1416）与 [34-unfolded-afternoon.md](file:///Users/liuhang/Documents/project-lutie/events/fixed/34-unfolded-afternoon.md)：
1. **核心戏剧点未送达 Writer**：原稿把最动人的核心——**“维持清晰的人类少女轮廓与四肢需要持续花力气与以太支撑，松开变回水母伞盖才是真正放松的下班状态，反衬平时陪 Yuma 上岸都在默默用力”**——只放在 GM 独见的 `## 导演参考与演出边界`；GM 按规则写给 Writer 的 `direction` 又仅含纯画面事实，导致 Writer 第 1 轮把原因写歪成**“今天新水太满了，稍微停下来身体自己就散开了”**，显得莫名其妙。
2. **中途被池底旧信物带偏主题**：开场顺带提了池底的深湾螺，第 2～3 轮整场跑偏成“拿水母伞缘当扩音器听海螺声”，完全没落回“平时维持人形很费力 / 在你面前不用一直撑着”的情感核心。

### 建议改法
- 修订 [34-unfolded-afternoon.md](file:///Users/liuhang/Documents/project-lutie/events/fixed/34-unfolded-afternoon.md) 的 `## 现场背景（Writer 可见）`，直接写入可感生理前提（**维持清晰的少女轮廓与双臂平时都需要暗自花力气撑着，沉在深水里卸力散成宽大柔软的水母伞盖才是她真正歇脚的本来样子**），并在 `导演参考` 补一句“本场聚焦‘暗自维持人形 vs 放心卸力’，不借池底其他旧信物转移焦点”。
- 修改后重新生成 `src/game/event-catalog.ts` 并跑测试确认事件目录同步。

---

## 四、灵感供给与待印证虚线（`pending`）严重过剩，GM 消化不过来

### 现状与根因
`观测 A` 全程 `air=still`（尚未开启潮涌模式），仅过 16 个切面（S5–S20）：
- **虚线严重积压**：玩家共牵出 **12 条待印证虚线**，GM 仅在 S13、S20 兑现 **2 条**（转化率 16.7%），盘面持续积压 **10～11 条 `pending`**（`观测 1` 到 S18 也已积压 6 条；`观测 7` 到退潮期仍有 5 条过期作废）。
- [state-vfs.ts](file:///Users/liuhang/Documents/project-lutie/src/llm/state-vfs.ts#L166-L172) 与 [context.ts](file:///Users/liuhang/Documents/project-lutie/src/llm/context.ts#L308) 会把全部 `pending` 无上限塞入 GM 的 `待印证` 字段，而一场戏能自然印证 0～1 条已是上限，上下文被 10+ 条旧虚线淹没。
- **四条灵感水龙头同时过宽**：
  1. **GM 普通场结算滥发**：[scene-settlement.ts](file:///Users/liuhang/Documents/project-lutie/src/koma-app/scene-settlement.ts#L59) 允许提交 `inspirationDelta`，`观测 A` 16 场里有 **9 场**（56%）GM 发了 `+1`；
  2. **升职/首次顿悟自动叠发**：[engine-v3.ts](file:///Users/liuhang/Documents/project-lutie/src/game/engine-v3.ts#L655-L656) 与 [engine-v3.ts](file:///Users/liuhang/Documents/project-lutie/src/game/engine-v3.ts#L934-L938) 在场内里程碑与季末升职又自动各 `+1`（`观测 A` 升职 5 次，再加 5 点）；
  3. **第 4 年起每季基础供给自动 +1 + 结转 +1（调音叉 +2）+ 潮涌 +1**：[season-v3.ts](file:///Users/liuhang/Documents/project-lutie/src/game/season-v3.ts#L90-L92) 叠加后 C4 单季频繁飙到 3～4 点；
  4. **牵虚线无在途上限**：[engine-v3.ts](file:///Users/liuhang/Documents/project-lutie/src/game/engine-v3.ts#L680-L685) 的 `addLink` 只要有灵感即可无限挂新 `pending`。

### 建议改法（供给 + 在途上限双管齐下）
1. **收紧灵感水龙头**：
   - 取消普通场 `commit_scene_settlement` 的 `inspirationDelta` 字段（或引擎仅在真正里程碑/升职/潮涌/特定节点发放，不再由 GM 场后自由派发）；
   - 评估第 4 年起是否保留“每季自动 +1”，或改成仅靠“结转 / 升职 / 潮涌 / 季末重大转折”获得，让成长期均值稳定在 **每 1～2 季产出 1 点灵感**，与 GM 每季 0～1 条的真实消化能力匹配。
2. **给在途 `pending` 虚线设硬/软上限（建议 3～4 条）**：
   - 当 `pending` 数量达到上限时，`addLink` 拒绝再挂新虚线，前端星图给出自然提示（如“她心里还记挂着几条待印证的线索，先陪她印证几条再牵新的吧”）；
   - 可选：允许玩家点击已挂但久未印证的虚线**撤回/解除**（决定是否返还或仅释放槽位），避免玩家被早期随手牵的线永久占坑。
3. **兼容老档**：校验 `save-v3.ts` 时对老存档已存在的超过上限的 `pending` 边放行（只限制新增，不判坏老档）。

### 明日待拍板
- 在途 `pending` 虚线上限定 **3 条** 还是 **4 条**？
- 是否允许玩家在星图上手动撤回旧虚线？
- 普通场 GM `inspirationDelta` 是直接取消，还是改成冷却/上限 1 次/年？

---

## 五、初始感知星 `pulse`「鼓点」更名为「声音」（已定名）

### 现状与根因
- [catalog.ts](file:///Users/liuhang/Documents/project-lutie/src/game/catalog.ts#L58-L62) 中 `pulse` 的中文名为 `鼓点`。
- 露缇在观察舱内并未接触过乐器“鼓”，且该词会持续诱导 Writer 把海螺声、雨声、说话声、心跳、星砂微震一律写成「说话的鼓点 / 隔墙听见鼓点 / 慢鼓点」，制造明显的伪诗意 AI 腔。
- 排除「拍子」（本身属于 AI 八股高危词，易带出 `慢半拍 / 一拍接一拍`），采用**感官底座与节奏意象解耦**：主星定名为最干净通用的 **「声音」**（与 `水 / 光 / 触碰 / 痛` 严丝合缝对齐），隔窗敲击的节奏温情留在批注、点亮剧情与后续伴星/子星（`敲两下`、`心跳`、`时钟`、`滴答`、`潮声`）里自然承载。

### 实施要点
- 将 [catalog.ts](file:///Users/liuhang/Documents/project-lutie/src/game/catalog.ts#L58-L62) 中 `pulse` 显示名改为 `声音`，批注微调为「隔着玻璃一下一下传过来的声音。有人在。」；同步调整 [catalog.ts](file:///Users/liuhang/Documents/project-lutie/src/game/catalog.ts#L133)（如 `每一下声响，都在一个数字里。`）与 [scripts.ts](file:///Users/liuhang/Documents/project-lutie/src/game/scripts.ts#L60)。
- 在 [concept-graph.ts](file:///Users/liuhang/Documents/project-lutie/src/game/concept-graph.ts#L42) 的 `currentName`（及 `findConcept`）加无损兼容映射（`鼓点 → 声音`，参考 `我是谁 → 自我`），确保 `saveLine: "0.5"` 老存档与二周目晶核无缝兼容。
- 同步更新 `tests/smoke.mjs` 等用例中写死的 `鼓点` 断言。

---

## 验收与校验清单（次日施工后必跑）
- `npm run build && npm test`
- `npm run smoke`
- `npm run verify:package`
- 重点回归验证：
  - 老存档（含旧 `鼓点`、超 4 条 `pending` 边、已成型旧星图）加载与推进 100% 兼容；
  - 模拟 3 次不同周目采买抽道具，后排道具可正常抽到；
  - 模拟偏向客厅/培育区/观察室的路线，C4 首颗果实可自然分化出 `依恋 / 自我 / 远方`，不再场场锁定 `边界`；
  - 实测 15 切面内灵感与 `pending` 虚线数量保持在 0～4 条健康区间。
