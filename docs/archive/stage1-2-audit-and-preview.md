# 《project-lutie》实机存档核查报告与第一、二阶段修改点预览

> **勘探日期**：2026-12-20  
> **核查基线**：`project-lutie` HEAD `b5f05d7`（`@koma/protocol 0.5.20`）+ 本地未提交工作树（29 文件）；`koma-stage` HEAD `a008b00` + `packages/server/src/writer-memory.ts` 未提交改动。  
> **实机存档样本**：`koma-stage/.stage/agent-v05/stage.sqlite`（观测 7 · 分支 7 `324dba6b-8` C2S05～C8S41、分支 8 `403fdf43-c` C8S42 至终局 `ec628572`、以及 `C6S32` 截面 `8b1c243f` 十潮离线仿真）。  
> **说明**：本文档仅做勘探核实与修改点预览，**暂未改动任何业务代码**。

---

## 一、清单逐项核实总表（是否属实）

### 0. 工程基线与范围声明核对

| 清单项 | 核实结论 | 实机与代码证据 |
| --- | --- | --- |
| 基线版本 `@koma/protocol 0.5.19` | **已过时（实为 `0.5.20`）** | `package.json` 与 HEAD `b5f05d7` 已升至 `0.5.20`；`vendor/koma-protocol-0.5.19.tgz` 为残留 untracked 文件。 |
| 异常恢复与防幻觉修复已收官 | **属实** | 实机 `C8S41` 检查点 `6b52f2ad` 曾留有 429 报错正文；`b5f05d7` 已合入 `repairSource` 原稿校验与首幕重生成，Stage `a008b00` 已合入失败分类与恢复。 |
| 换季竞态报错清零已收官 | **属实** | `src/hosted/bridge-client.ts`（`b5f05d7`）已实现 `pendingGreeting` 中止并等待收据后再提交新命令。 |
| **「提箱同行 / 池边提水箱」已从当前版本移除** | **❌ 不属实（代码与 UI 均完整残留）** | `src/game/outings.ts`、`src/game/engine-v3.ts`、`src/game/waning-scenes.ts`、`prototype/js/outing-panel.js`、`prototype/js/theatre.js` 均完整保留「提箱同行」与「池边提箱回望」。且 `C8S42` 实机 `c079bf0a` 刚触发过池边提箱回望。**注意**：`src/game/endings.ts#L102` 的 `FOG_SEA` 解锁硬依赖 `shoal + carry`，且 6 件提箱池物品（含折页绘本、深湾螺等）仅在 `STOCK.*.carry` 中，移除时需一并重接。 |
| **工作区未提交改动与第一阶段基准的关系** | **⚠️ 存在直接冲突（必先处理）** | 当前工作树仍悬着上一轮未提交的 29 文件改动：其中 Step 2 删除了 `fictionStyle`、`galgameStyle`、`twoStepCot` 的「拟态废案 → 本音矫正 → 定稿录入」和尾锚篇幅加压，**与新计划第一阶段“锁死承重结构、不做破坏性精简”直接相悖**；但其中 Step 1（相对时间/双轨）与部分 Step 3（隐藏不在场已识信物、朴素物理、退潮错字与示例）符合新计划，需按文件精准保留/回退。 |

---

### 1. 第一阶段（C2～C6 叙事止血与微创定板）核对

| 清单项 | 核实结论 | 实机与源码证据 |
| --- | --- | --- |
| 保留法语 `<think>`、`<planning>` 拟态废案排毒工序（仅适配 `close` 协议锁）、`<exp-think>`、双层文风与篇幅加压 | **属实且必要** | 实机分支 7 在 C2～C6（旧版 `HEAD` 承重结构）下每轮稳定 **7～12 幕**；而未提交工作树撤掉 `fictionStyle` + `galgameStyle` + 拟态废案 + 尾锚加压后，篇幅驱动大幅减弱，且新加的 `ongoingBeatExample` 只有 6 幕。另 `HEAD:text-pipeline.ts#L150` 在 `mode === 'close'` 仍复用含 `<choices>` / `<suggest_close>` 的 `twoStepCot`，确实存在冲突。 |
| 不加观测本常驻位置提示 | **属实** | 分支 7 全程「观测本 / 手记」在 10 个切面出现；`lorebooks/habitat/观察舱分区/04 餐厨/暖灯下的餐桌.md#L10` 已有 `桌角摊着观察手记与钢笔`，其他房间不应再写死本子位置。 |
| 1) 隐藏不在场的已识信物 | **属实** | `HEAD:src/koma-app/text-pipeline.ts#L24-L26` 将所有不在场已识信物全量拼入 `character_and_scene`；实机分支 7 中「焦糖布丁」在无关的培育区（C5S21、C6S31）、客厅（C4S19）、星蕾场（C6S28）中被跨场 Cue，「欠条」跨场复读 3 次。 |
| 2) 防露缇抢研究员专业活 & 轮末报 A/B 菜单 | **属实** | `HEAD:src/llm/preset.ts#L138-L140` 的 `<planning> → FORBIDDEN` 尚未包含「替研究员懂实验规程/递送仪器」与「台词末尾替系统播报 A/B 选择题」。 |
| 3) 记忆底色化与相对时间体感 | **属实** | `HEAD` 仍以静态 `第N年` 排列历史且未标明底色约束。未提交工作树已在 `season-v3.ts`、`state-vfs.ts` 加上相对时间跨度（`前阵子 / 大半年前 / 一两年前 / 好几年前`）与非近期去原句；但 `共同经历.md` 尚未写入「心照不宣的共同底色（仅供防穿帮，单场主动提旧限 0～1 次）」定位。 |
| 4) 朴素物理与干燥房亲水防穿帮 | **属实，且客厅也有同类隐患** | `lorebooks/habitat/观察舱分区/04 卧室/床头的夜灯.md#L10` 原文确写「床沿铺着**干爽柔软的织物与薄毯**」；另查出 `04 客厅/移门与绘本.md#L10` 也写「铺着**织物地毯**的暖光客厅」（实机「毯」出现 8 次，其中客厅 4 次、卧室 2 次）。 |

---

### 2. 第二阶段（C7～C8 退潮数值死锁与空间修复）核对

| 清单项 | 核实结论 | 实机与源码证据 |
| --- | --- | --- |
| 1) 晚年「永久紧绷/过载」底压死锁 | **100% 属实，且伴随浮压乘数放大** | 实机 `C7S33→C8S42`：`capOf` 从 `100` 跌至 `85→70→55→40→25`。`cognitive-load.ts#L45` 的 `Math.min(Math.round(.72 * pressCap), ...)` 使底压在 S37～S42 恒定锁死为 **`18/25 = 72%`**；而 `readings.ts#L22` 定义 `strained >= 0.75 * pressCap`（`18.75`，即 `19/25` 即紧绷！），容错空间仅 **1 点**！叠加 `surgeFactor[7]=2.1 / [8]=2.5` 与场后新增伴星/星线产生的 `interactionSurge`，导致实机 **C7S35～C8S40 连续 6 季卡死在紧绷/过载**（`50/55 → 40/40 → 25/25 → 22/25 → 21/25 → 20/25 → 19/25`），就算 S41～S42 浮压归零也永远回不到 `calm`（`< 10`）。 |
| 2) C7～C8 仍在新增伴星/星线 & 晚年始终停在 `Tier 3` | **100% 属实，且实机比预想更严重** | 实机分支 7/8 中，C7～C8 经历**全部 10 潮**后，S42 终局仍剩 **19 活星 / 76 伴星 / 56 实线 / 4 果实全活**，`voice` 全程死锁 **`T3/clingy`**！仅靠 `C8S38` 一场就边退潮边倒涨 3 伴星 + 1 实线；`glass`（玻璃）的 `repeatCount` 从 C6S32 的 `11` 暴涨到 C8S41 的 **`28`**；`C8S42` 第 10 潮（36 点预算）全部砸在 `glass` 肉身上，**零主星熄灭、零星线断裂**！`persona-tiers.ts` 的 `HEAD` 第 97 行确有错字「贴着好想一点」。前端 `prototype/js/v3-play.js#L286-L297` 仅显示 `entry.lost`（主星熄灭），缺失断裂星线与消散伴星反馈。 |
| 3) `浅水平台` 晚年假玻璃空间穿帮 | **100% 属实（实机连撞 2 次）** | 实机 **`C7S34` 与 `C7S36`** 玩家两次点选 `wetdeck`（浅水平台），均被强行演成“没去浅水平台，转而坐在厚弧形玻璃观察窗外呵白雾/贴掌”。精确根因在 `src/game/scenes-v3.ts#L62`：`cycle >= 7 && target in ROOMS && (!script || turn.eventId === RETURN_EVENT)` 强行返回 `{ kind: 'window' }`，连带 `hasObservationGlass` 变 `true`、世界书激活 `window` 而非 `wetdeck`、`context.ts#L43` 注入 `原本想去: 浅水平台`。 |
| 4) GM 缺失「第三幕阶段感知」导致连演隔窗哈白雾 | **100% 属实（实机连演 10 场）** | 实机 **C7S33～C8S42 全部 10 场全在观察窗隔玻璃贴掌/哈白雾/数二十下**。根因：`preset.ts#L145-L152` 的 `sceneStageGuidance` 仅在 `waning && tier <= 1` 切换退潮指引，在 Tier 3 时继续对 GM 下发「当前相处松弛有来有往，互动可自然留出灵活小点子」；`director.ts#L334` 季末指令与 `SKILL.md` 均无 C7/C8 专属指引；`第 7 年.md` / `第 8 年.md` 仅 1 句纯生理说明；且 `event-catalog.ts` 在 C7～C8 **没有任何可用事件卡**（0 张新卡）。 |

---

## 二、勘探新发现的 7 项隐藏问题与边界陷阱

除清单已列问题外，本次结合 `stage.sqlite` 实机存档与十潮数学仿真，新排查出以下关键问题：

### 【隐藏核弹 1】护盾无限膨胀与“平摊削血”使十潮根本打不穿主星（核心根因不在晚年微澜新增）
对实机 `C6S32` 截面（`8b1c243f`，21 活星 / 120 伴星 / 59 实线）直接运行现行 `simulateDecay` 模拟完整十潮（**哪怕假设 100% 冻结 C7～C8 所有新增且玩家 0 次温习**）：
- **全图总防御 = 1,205 点**（唯一附着伴星护盾 `177` + 非本能主星肉身护盾 `1,028`），而 **十潮总预算仅 `172` 点**（`[5,7,9,11,13,16,20,25,30,36]`），仅覆盖总防御的 **14.3%**！
- 关键元凶有两处：
  1. `decay-v3.ts#L9` 的 `bodyCapacity(reinforcement) = max(2, ceil(2 * reinforcement))`，而 `reinforcementOf`（`spectrum.ts#L48`）将 `repeatCount` 无上限线性乘以 `activity`（约 `1.9~2.5`），导致实机核心星仅肉身护盾就高达 **69～138 点**（如 `home` 122、`glass` 107、`identity` 101、`pulse` 138、`暖意` 88）。
  2. `decay-v3.ts#L95` 每轮仅按 `points.m` 降序选 `target`，导致四颗果实伴星受损 `m` 下降后轮流交替接伤、一起磨成丝血，要么全活到 S42，要么在 S40～S41 同一季连崩 6～7 颗星跳崖跳过 `T2/T1`。
- **结论（已按最新设计定调）**：**不物理禁止 C7～C8 自然微澜新增**（保留“前脚刚约好新记忆、后脚连同旧词被潮水冲散”的入不敷出叙事张力），改为通过 **(a) `bodyCapacity` 对数软上限封顶 + 普通伴星单点冲刷（温习伴星保留满盾）+ 受损星优先收尾 + 图体量自适应潮势** 实现「大潮 ≫ 微澜」，再配合 **(b) 解除 `computeCognitiveTier` 结晶锁** 与 **(c) 消除晚年新增浮压惩罚** 彻底治本。

### 【隐藏核弹 2】`computeCognitiveTier` 的「结晶星蕾防降阶锁」会阻止降到 Tier 2/1
看 `src/game/cognitive-tier.ts#L19-L20`：
```ts
const crystal = web.buds.some(bud => !bud.fruitId && bud.status === 'crystallized' && findConcept(web, bud.concept.name)?.alive);
if (cycle >= 4 && learned >= 6 && lines >= 7 && (minds >= 2 || crystal)) return 3;
```
只要星图里还有 ≥ 6 颗习得星、≥ 7 条实线，**哪怕所有心智星与果实全灭，只要还剩任意 1 颗活着的非果实动态星蕾**（如实机中的「微风」「隔窗回响」「暖意」），`crystal` 就为 `true`，`Tier` 依然死锁在 `3`！移除 `cycle >= 7` 下的 `crystal` 旁路后，即可纯靠拓扑随核心星与星线褪色自然降阶。

### 【隐藏问题 3】晚年允许自然微澜新增，但须同步消除「新增反致紧绷」的量纲 Bug
- 在现行 `cognitive-load.ts#L127-L133` 中，前 6 年按 `pressCap = 100` 标定的 `stimulus`、`interactionSurge`、`seasonal.pressDelta` 在晚年 `pressCap` 萎缩至 `25` 后不仅未按容量缩放，还反被 `surgeFactor[7..8] = 2.1 / 2.5` 放大，等效放大 **8～10 倍**。
- 这导致晚年只要生出 2 颗新伴星 + 1 条新线，就会直接把压力顶死在 `strained / overload`。因此保留晚年微澜新增的同时，必须将晚年底压封顶比例下调（C7 ≤ 48%、C8 ≤ 36%）、下调 `surgeFactor` 与晚年 `interactionSurge` 权重并按 `pressCap / 100` 对齐刺激量纲。
- **保留与止损边界**：C7～C8 保留场后自然生出微澜伴星、新连线乃至偶发小概念的叙事能力；仅保留现有“晚年不触发四果成熟（`offerFruit`）”与“晚年不自动升职主星（`compileSeasonIncrement` 已有节奏提示）”的既有边界，不把晚年冻成只减不增的死板记分牌。

### 【隐藏问题 4】`engine-v3.ts#L613` 保存留影时漏传 `run.cycle`，导致演出与回看镜头割裂
- `view-v3.ts#L54` 调用 `sceneLocation(turn, run.cycle)`，而 `engine-v3.ts#L613` 写入 `snapshots` 时调用的是 `sceneLocation(turn)`（默认 `cycle = 0`）。
- 导致退潮期进房时演出是 `window`，写入留影簿的 `location` 却变成了 `room`（如 `wetdeck`），进而连带影响终局 `wild-memory` 挑选留影镜头。

### 【隐藏问题 5】C7～C8 携物进场被 `engine-v3.ts#L159` 硬屏蔽 + `wetdeck` 可携物品表极窄
- `engine-v3.ts#L159`：`presentedItemId: run.cycle < 7 ? action.itemId ?? null : null`（及 `event-director.ts#L32`）。
- `outings.ts#L168-L171`：`extraDestinations.wetdeck` 仅允许 3 件海边物品带到浅水平台。
- 虽然“C7～C8 主动携旧物赴约”列在第三阶段，但实现第二阶段修复 `wetdeck` 空间时，需注意不要在 `scenes-v3.ts` 误把 `wetdeck` 仍拦在观察窗外，并为第三阶段留好接口。

### 【隐藏问题 6】「提箱同行」移除与现有终局/信物池存在硬耦合
- `src/game/endings.ts#L102`：`FOG_SEA`（放归迷雾海）解锁要求 `outing.dest === 'shoal' && outing.mode === 'carry'`。
- `src/game/outings.ts#L112-L137`：`STOCK.*.carry` 包含 6 件专属信物（折页绘本、铜铃、以太砂、深湾螺、双生样本、观天镜片），其中 `picture-leaf`、`ocean-shell` 还在 `cognitive-load.ts#L90` 的 `keepsakes` 列表里影响独行负荷。
- `prototype/js/outing-panel.js` 仍渲染「提箱同行」按钮，`prototype/js/theatre.js#L1245` 与 `engine-v3.ts#L318` 仍保留「在池边提箱回望」。
- **建议**：明确是否在本阶段一并做“UI 隐藏提箱入口 + 迁移 `carry` 物品到 `solo` 池 / 重定 `FOG_SEA` 解锁条件”，还是留到第三阶段专项清理。

### 【隐藏问题 7】第三阶段终局实机实锤（观测 7 分支 8 `ec628572`）
- 玩家选 `intent: 'none'` + 封存 1 颗野生心智 `run-1-star-177`（「约定」），命中 `endings.ts#L146` 的 `anchoredWild` 条件，被强行路由进 `UNCLASSIFIED`（未归档的余响）覆盖正统结局；
- `endings.ts#L180` 为 `wild-memory` 取 `keySnapshots[0].location`（C2S05 客厅），导致第 8 年末 `hydCap=25`、早已无法离水的露缇突然坐回**干燥客厅茶几边**，满记忆聊拉钩与七色棱镜。

---

## 三、【第一步】具体文件修改点预览（第一阶段：C2～C6 叙事止血与微创定板）

> **策略总原则**：以 `HEAD`（`b5f05d7`，即「小银勺 / 渔猫阿卡 / 静水夜数心跳」同源承重骨架）为底板，**撤回工作树中破坏性的大刀阔斧精简**，仅做以下外科微创点穴，并保留工作树中已验证有效的相对时间与隐藏不在场信物改动。

| 序号 | 目标文件 | 当前工作树处置 | 具体修改点预览 |
| --- | --- | --- | --- |
| 1 | `src/llm/preset.ts` | **恢复 `HEAD` 承重层 + 微创修改** | 1. 恢复 `fictionStyle`、`visualNovelStyle` 原文（含「把戏演透、拆成多幕演饱满」加压）及 `antiCliche` 原文；<br>2. 将 `twoStepCot` 改为 `buildTwoStepCot(mode: 'ongoing' \| 'close' \| 'auto')`，**完整保留**法语 `<think>`（含防支配护栏原句）与 `<planning>` 的 `[1. 拟态废案] → [2. 本音矫正] → [3. 定稿录入]`；<br>3. 仅在 `[2. 本音矫正] → FORBIDDEN` 末尾微创追加半句：`替研究员懂实验规程/递送科研仪器，或在台词末尾替系统播报 A/B 选择题？`；<br>4. 仅在 `mode === 'close'` 时替换 `【协议锁】` 与法语尾句为收尾口径（直接收束输出 `<snapshot>` + `<journal>`，不要求 `<choices>` 与 `<suggest_close>`）；`ongoing` 模式完整保留原【协议锁】与篇幅尺度。<br>5. （第二阶段联动）保留/升级 `sceneStageGuidance` 以支持 C7/C8 第三幕感知。 |
| 2 | `src/llm/prompts.ts` | **恢复 `HEAD` `galgameStyle` + 移除 6 幕短范例** | 1. 恢复 `galgameStyle` 双层文风（评估温和化其中 `stop and leave space` 一句的措辞，避免诱发 3～4 幕急刹车）；<br>2. 移除工作树新增的 `ongoingBeatExample` / `closeBeatExample`（避免 6 幕定长锚定），保留 `HEAD` 原有 `expRule`、`statusGuidance`、`roomVoice` 等结构；<br>3. 保留 `openingDirection` 中「符合直观物理常识（不硬嫁接玄学现象）」的微创点穴。 |
| 3 | `src/koma-app/text-pipeline.ts` | **以 `HEAD` 为基准 + 3 处微创** | 1. 恢复 `galgameStyle` 挂载、恢复 `tailText` 里的篇幅舒展加压（撤回任何削弱篇幅的早停删减）；<br>2. **微创点穴 1（隐藏不在场已识信物）**：保持移除 `sceneText` 中 `known-items`（不在当前房间的 `已认识的信物` 全量常驻行），仅由在场物品（`身边的东西` / `yuma-presented-item`）或主动调焦投影；<br>3. `twoStepCot` 使用 `buildTwoStepCot(mode === 'close' ? 'close' : 'ongoing')`（避免 `close` 模式撞车；确认其位置保持与基准一致的强效约束）；<br>4. 保持清理重复叠加的 `waningDirection` 层（交由 `persona-tiers.ts` 统一按阶投放）。 |
| 4 | `src/game/season-v3.ts`<br>`src/llm/state-vfs.ts`<br>`src/llm/recall.ts` | **保留工作树 Step 1 改动 + 精校** | 1. 保留 `elapsedLabel(now, then)`（相对时间跨度：`这一季 / 前阵子 / 大半年前 / 一两年前 / 好几年前`）与 `isRecentSlice`（近期保留原句、中远期去原句防复读）；<br>2. 保留 `recall.ts` 的 `recallFor` 分层闸门（常规点选 `choice` 不无故捞旧事，自由输入 `free` 或开场强命中才召回），核对停用词防止日常高频词误捞旧账。 |
| 5 | `lorebooks/memory/共同经历/共同经历.md`<br>（及 `koma-stage/packages/server/src/writer-memory.ts`） | **微调定位文案** | 1. `共同经历.md` 导语微调为 `[心照不宣的共同底色]` 定位：明示切面之间存在大量平淡同居日常，这些记录仅供防穿帮与化为熟稔习惯，玩家未主动提旧时单场主动提旧限 0～1 次；<br>2. 宿主 `writer-memory.ts#L18` 保持 `与此刻相连的旧事（备查）`（已改待提交）。 |
| 6 | `src/koma-app/SKILL.md`<br>`src/koma-app/director.ts` | **保留朴素物理要点 + 精校** | 保留 `SKILL.md` §二.1 中「自由日常场抓手须符合直观物理常识、不编造玄学声光谜语、不硬嫁接不相干感官现象」的约束（同时为第二阶段第 4 点留出 C7～C8 第三幕导演规则段落）。 |
| 7 | `lorebooks/habitat/观察舱分区/04 卧室/床头的夜灯.md`<br>（及 `04 客厅/移门与绘本.md`） | **新增微创修改** | 1. 卧室：将「干爽柔软的织物与薄毯」改为亲水不吸水适居陈设（如恒温水囊软垫、丝胶防粘薄帔），防 AI 按人类常识写“盖干爽棉毯”；<br>2. 客厅：微调地毯/沙发坐垫措辞，点明供露缇歇坐的防粘亲水软垫/防水垫巾，避免干燥客厅贴身接触织物穿帮；<br>3. 不在任何房间世界书新增观测本常驻位置。 |
| 8 | 配套测试与构建产物 | **同步更新** | 对齐 `tests/llm-parser.test.mjs`、`tests/koma-step3.test.mjs`、`tests/memory-recall.test.mjs` 等断言，并运行 `npm run build` 更新 `prototype/js/runtime/` 与 `dist-koma/`。 |

---

## 四、【第二步】具体文件修改点预览（第二阶段：C7～C8 退潮数值死锁与空间修复）

> **核心设计原则（已按最新指示定调）**：**保留 C7～C8 晚年自然生出微澜新伴星、新连线乃至新概念的“入不敷出”叙事体验，不冻结星图新增**；改为治理护盾膨胀与潮势穿透实现「**大潮 ≫ 微澜**」，同时解除结晶降阶锁、消除晚年新增的浮压惩罚、修复浅水平台假玻璃与 GM 第三幕感知。

| 模块 | 目标文件 | 具体修改点预览 | 需确认的设计口径 |
| --- | --- | --- | --- |
| **1. 解除晚年底压死锁 & 消除新增浮压惩罚** | `src/game/cognitive-load.ts`<br>（联动 `tests/cognitive-load.test.mjs`） | 1. **下调晚年底压封顶与系数**：`basePressure()`（`L30-L46`）在 `cycle === 7` 封顶 `0.48 * pressCap`（`baseFactor = 0.45`）、`cycle === 8` 封顶 `0.36 * pressCap`（`baseFactor = 0.28`），确保 `cap=25` 时底压最多 `9/25`（落入 `calm` 安宁区），并随退潮进一步自然下降至 `0/25`；<br>2. **修正晚年刺激量纲与 `interactionSurge` 惩罚**：在 `loadPlan` / `remainingFloating` 中，当 `cycle >= 7` 时将 `surgeFactor` 下调至 `[1.15, 1.0]`，对晚年自然新增的 `interactionSurge` 折减为 `0.35x`，并按 `pressCap / 100` 等比缩放刺激与风物 `seasonal`（安抚按 `max(0.4, pressCap/100)` 缩放）。经三工况校验：即使叠加最重 `deep-pressure` + 新增 2 伴星 + 1 实线，常规安抚仍稳在 `安宁 / 活跃`，绝不把晚年微澜顶死红线。 | 已按 `C7 ≤ 48%、C8 ≤ 36%` 实测三工况（`still / mist / tide`）全平稳；仅玩家持续高刺激叠加浪涌才短暂触发 `紧绷`。 |
| **2a. 大潮 ≫ 微澜（保留晚年微澜新增，治理护盾与穿透）** | `src/game/decay-v3.ts`<br>`src/game/cognitive-tier.ts`<br>`src/llm/persona-tiers.ts`<br>`tests/koma-tides.test.mjs`<br>`tests/cognitive-tier.test.mjs`<br>`tests/growth-balance.mjs` | 1. **保留晚年自然新增**：`growth.ts`、`cognition-guard.ts`、`engine-v3.ts`、`loops.ts` **不再物理封禁** C7～C8 的伴星、连线与微澜新概念；<br>2. **收敛 `bodyCapacity` 软上限**（`decay-v3.ts#L9`）：由 `ceil(2 * reinforcement)` 改为对数封顶 `clamp(round(2 + 1.8 * log2(max(1, reinforcement))), 2, 9)`（低加固 `1→2, 2→4` 与原单测完全兼容；高频词如 `glass/home` 肉身封顶 `9` 点而非 `70～138` 点）；<br>3. **伴星分层抗潮 + 受损优先收尾 + 图体量自适应潮势**（`decay-v3.ts`）：<br>   - 普通伴星/连线伴星（`source !== 'review'`）在潮汐中每颗按 `1` 点冲刷消散；玩家主动 `lingerReview` 温习生成的伴星（`source === 'review'`）保留完整 `shield = 2` 护盾，突出温习护星的策略意义；<br>   - `simulateDecay` 选目标时优先收尾已经肉身受损（`bodyShield !== undefined`）的摇曳主星，消除“四果轮流削成丝血、末季同时暴毙跳阶”的断崖问题；<br>   - 潮势 `effectiveBudget = base[i] + round(attachedNonReviewSats * satRate[i])`（推荐 **方案 S1**：`base = [5, 9, 12, 15, 18, 21, 24, 27, 30, 34]`，`satRate = [0.07, 0.08, 0.11, 0.14, 0.17, 0.20, 0.22, 0.24, 0.26, 0.28]`；无伴星时 S33 保持 5 点，100% 兼容现有 `koma-tides.test.mjs`）；<br>4. **解除 `computeCognitiveTier` 结晶锁**（`cognitive-tier.ts#L19`）：将 `crystal` 旁路限定为 `cycle < 7 && ...`，确保晚年即便存在零星新印象，阶位仍随主干星图消退真实经历 `T3 → T2 → T1 → T0`；<br>5. **精校 `persona-tiers.ts`**：保留错字修复（原 `L97`）与分阶退潮示范（拉开 C7 卡壳旧称与 C8 少言归初，清理苦情腔；`deepWaning` 不再催促“学会新东西”）。 | 请审阅下方 **§四.1 实机 `C6S32` 方案 S1 十潮对比表** 与 **六类路线回归表** 拍板参数。 |
| **2c. 前端退潮结算清单反馈** | `prototype/js/v3-play.js`<br>（联动 `prototype/js/settle-ledger.js`） | 在 `v3-play.js#L286-L297` 的 `gains(run)` 中，直接读取 `run.lastDecay`（当 `lastDecay?.slice === run.slice` 时）：<br>1. **本季熄灭主星**（已有 `entry.lost`，可核验优先取 `lastDecay.extinguishedNodeIds`）；<br>2. **本季断裂星线**（新增：读取 `lastDecay.brokenEdgeIds`，拼为 `星A — 星B` 清单 chip）；<br>3. **消散伴星 / 受潮侵蚀**（新增：当本季有 `extinguishedSatelliteIds` 消散或 `hitNodeIds` 受蚀但未灭主星时，给出简明芯片反馈，避免 S41/S42 结算台静默无反馈）。 | 确认前端 chip 图标与文案风格（沿用 `settle-ledger.js` 现有可折叠芯片样式）。 |
| **3. 修复 `浅水平台` 晚年假玻璃穿帮** | `src/game/scenes-v3.ts`<br>`src/game/engine-v3.ts`<br>（核查 `src/llm/context.ts`、`src/koma-app/lorebooks.ts`、`src/koma-app/text-pipeline.ts`、`prototype/js/v3-play.js`） | 1. **核心修复**（`scenes-v3.ts#L62`）：仅当本地离线 `script?.id.startsWith('wane-')` 或 `target === 'pool'` 或 `turn.eventId === RETURN_EVENT` 且 `target === 'pool'` 时返回 `{ kind: 'window' }`；**托管/在线模式前往 `wetdeck`（以及其他实际可达的房间如 C7S33 的客厅/观察室）必须保持 `{ kind: 'room', room: target }`！**<br>2. 同步校验：`scenePlace(run)` 对 `wetdeck` 返回 `'wetdeck'` → `hasObservationGlass(run)` 返回 `false` → `lorebooks.ts` 正确激活 `01 浅水平台/浅台的回流.md`（无玻璃、可亲水直触）→ `scenePerformance(run)` 正确切换为无玻璃矩阵、禁用 `glass="true"` → `context.ts` 不再生成 `原本想去` 错位字段；<br>3. **修复留影镜头漏参**（`engine-v3.ts#L613`）：`sceneLocation(turn)` 补齐为 `sceneLocation(turn, run.cycle)`，保证演出与留影回看镜头严格一致；<br>4. 补充单元测试覆盖 C7/C8 进入 `wetdeck` 与 `pool` 的镜头、`hasObservationGlass`、世界书激活与 `parsePresentation` 玻璃校验。 | 确认 C7S33～S35 尚有 `hydCap >= 55/70/85` 时若玩家选进观察室/培育区/卧室等房间，也按真实同室演出（而非强拐观察窗）。 |
| **4. 唤醒 GM 的「第三幕阶段感知」** | `src/llm/preset.ts`<br>`src/koma-app/director.ts`<br>`src/koma-app/SKILL.md`<br>`lorebooks/habitat/成长周期/第 7 年.md`<br>`lorebooks/habitat/成长周期/第 8 年.md` | 1. **`preset.ts#L145-L152` `sceneStageGuidance`**：优先判定 `cycle >= 7` / `waning`，不再被 `tier === 3` 截胡——**C7** 明确提示已入全剧终章退潮初段，借前六年旧物/旧约呈现**无痛觉的认知错位**，允许眼前生出微小新印象但也知大潮将至；**C8** 明确提示已近全剧收官，重在**极简感官相守与平静归初留白**，严防苦情告别腔与连场重复同一套玻璃动作；<br>2. **`director.ts#L334` `finishSceneSeason`**：C7～C8 切换为退潮期专属季末任务文本（如实记下本季新浮现的微澜与褪去的旧词，不强求宏大升职，重点整理终章余温与下一幕备忘）；<br>3. **`SKILL.md`**：补充 C7～C8 第三幕导演细则（善用「主水池隔窗」与「浅水平台亲水」双舞台拉开节奏）；<br>4. **`第 7 年.md` / `第 8 年.md`**：各补 1～2 句克制白描状态事实（C7 温和失词与具象旧称回落、C8 安静少言与水边相守）。 | 保持白描事实口径，不写说教 KPI。 |

### 四.1 实机 `C6S32` 截面十潮仿真对比表（推荐方案 S1，含晚年自然微澜新增）

> **仿真口径**：起点为实机存档 `8b1c243f`（**21 活星 / 120 伴星 / 59 实线 / 8 心智 / 4 果实全活**）。为模拟晚年“入不敷出”的自然微澜，**每季在退潮结算前均注入 `+2 颗新伴星 + 2 次 reinforce + 隔季 +1 条新实线`**；场次按 `pool / wetdeck` 交替、`still` 工况 + 真实当季风物 + 常规 GM 安抚 `-5`。

#### ① 不温习 + 晚年微澜（自然静水归初，完整经历 `T3 → T2 → T1 → T0`）

| 切面 | 入场阶 | 潮势 | 熄灭主星 | 断线 | 散伴星 | 余星 | 余心智 | 存活果实 | 余线 | 余伴星 | 潮后阶 | 结算压力 |
| --- | :---: | ---: | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | :---: | --- |
| C7S33 | T3 | 12 | — | 0 | 8 | 21 | 8 | 边界/远方/依恋/自我 | 59 | 114 | T3 | 32/85（安宁） |
| C7S34 | T3 | 18 | 安稳 | 4 | 13 | 20 | 8 | 边界/远方/依恋/自我 | 56 | 104 | T3 | 30/70（活跃） |
| C7S35 | T3 | 24 | 自我、微风 | 13 | 11 | 18 | 6 | 边界/远方/依恋 | 43 | 95 | T3 | 27/55（活跃） |
| C7S36 | T3 | 29 | 暖意 | 7 | 18 | 17 | 4 | 边界/远方/依恋 | 37 | 80 | T3 | 19/40（活跃） |
| C7S37 | T3 | 32 | 边界、鼓点 | 11 | 16 | 15 | 3 | 远方/依恋 | 26 | 66 | T3 | 12/25（活跃） |
| C8S38 | T3 | 35 | 约定、远方 | 6 | 15 | 13 | 1 | 依恋 | 21 | 54 | **T2** | 8/25（安宁） |
| C8S39 | **T2** | 36 | 依恋、绘本、玻璃 | 9 | 20 | 10 | 0 | 无 | 12 | 36 | **T1** | 4/25（安宁） |
| C8S40 | **T1** | 36 | 隔窗回响、布丁、人群、名字、棱镜 | 8 | 10 | 5 | 0 | 无 | 5 | 29 | **T1** | 2/25（安宁） |
| C8S41 | **T1** | 38 | 餐具、痛 | 3 | 31 | 3 | 0 | 无 | 2 | 0 | **T0** | 0/25（安宁） |
| C8S42 | **T0** | 35 | —（当季新伴星随潮散去） | 0 | 2 | 3 | 0 | 无 | 2 | 0 | **T0** | 0/25（安宁） |

#### ② 常规温习（保果优先）+ 晚年微澜（稳保 1 颗核心果实至终局，沉浸体验 3 场 `T2` + 归初 `T0`）

| 切面 | 入场阶 | 潮势 | 玩家温习 | 熄灭主星 | 断线 | 散伴星 | 余星 | 余心智 | 存活果实 | 余线 | 余伴星 | 潮后阶 | 结算压力 |
| --- | :---: | ---: | --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | :---: | --- |
| C7S33 | T3 | 12 | 安稳(护盾) | — | 0 | 10 | 21 | 8 | 边界/远方/依恋/自我 | 59 | 114 | T3 | 32/85（安宁） |
| C7S34 | T3 | 18 | 自我(护盾) | 安稳 | 4 | 14 | 20 | 8 | 边界/远方/依恋/自我 | 56 | 105 | T3 | 30/70（活跃） |
| C7S35 | T3 | 24 | 自我(挡死) | — | 0 | 12 | 20 | 6 | 边界/远方/依恋/自我 | 56 | 95 | T3 | 27/55（活跃） |
| C7S36 | T3 | 29 | 依恋(挡死) | 自我、暖意 | 14 | 13 | 18 | 4 | 边界/远方/依恋 | 43 | 85 | T3 | 19/40（活跃） |
| C7S37 | T3 | 33 | 依恋(挡死) | 约定、远方、绘本 | 9 | 16 | 15 | 2 | 边界/依恋 | 34 | 71 | T3 | 12/25（活跃） |
| C8S38 | T3 | 36 | 依恋(挡死) | 鼓点、边界 | 10 | 18 | 13 | 1 | 依恋 | 25 | 56 | **T2** | 8/25（安宁） |
| C8S39 | **T2** | 37 | 依恋(挡死) | 人群、玻璃 | 8 | 21 | 11 | 1 | 依恋 | 17 | 37 | **T2** | 5/25（安宁） |
| C8S40 | **T2** | 37 | 依恋(挡死) | 微风、布丁、隔窗回响 | 9 | 12 | 8 | 1 | 依恋 | 9 | 28 | **T2** | 3/25（安宁） |
| C8S41 | **T2** | 38 | 依恋(挡死) | 名字、棱镜、餐具、痛 | 5 | 26 | 4 | 1 | 依恋 | 4 | 4 | **T0** | 1/25（安宁） |
| C8S42 | **T0** | 36 | 依恋(挡死) | —（留守「依恋」入终局） | 0 | 6 | 4 | 1 | 依恋 | 4 | 0 | **T0** | 1/25（安宁） |

#### ③ 六类全周期路线回归（轻/中/重度共 30 局 + 晚年微澜）与三工况压力校验

- **六类路线回归**：从轻度 `mixed`（S32 均 13 星 / 35 伴星）到重度 `linking`（S32 均 26 星 / 90 伴星 / 66 线）：
  - **不温习**：30/30 局全部自然退行至 `T0`、0 果残留；
  - **常规温习**：**30/30 局全部 100% 稳保 1 颗核心果实至终局封存**。
- **三工况极限压力校验**（叠加 `deep-pressure +6` + 晚年新增 2 伴星 + 1 实线）：
  - `still / mist / tide` 三工况在 `C7 (cap=40/25)` 与 `C8 (cap=25)` 下，即便零安抚最高也仅 `24/40(活跃)` / `15/25(活跃)`，常规安抚 `-6` 后稳定回落至 `安宁 / 活跃`，彻底消除晚年新增导致的永久紧绷死锁。
- **既有单测兼容**：无伴星初始 6 星测试在 S33 预算仍为 `5`、`bodyCap(1)=2, bodyCap(2)=4`，`koma-tides.test.mjs` 原断言保持兼容。

---

## 五、执行前待确认项

1. **方案 S1 数值曲线拍板**：如对上方 §四.1 的「不温习 vs 常规温习」十潮节奏（`T3 → T2 → T1 → T0` 退行节拍与压力曲线）满意，即可按此落盘代码；如需让 `T2` 再提前 1～2 季（如在 C7S37 末就进 T2/T1），可再微调 C7 前段潮势。
2. **第一步启动确认**：确认先执行【第一步】（按 §三 精准恢复 `HEAD` Writer 承重结构 + 保留有效相对时间/双轨改动 + 4 处微创点穴），再执行【第二步】（方案 S1 数值 + 浅水平台空间 + GM 第三幕感知 + 前端退潮结算清单）。
3. **「提箱同行」裁剪时机**：确认留在第三阶段连同 `FOG_SEA` 结局与 6 件信物一并重接（本轮第一、二阶段暂不动提箱代码）。
