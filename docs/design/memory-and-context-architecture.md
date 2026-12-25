# 《光与水的孩子 · Lutie》记忆制度、State VFS 挂载与演进规范

> **规格状态（2026-12-26 同步）**　记忆微内核切片 0～4 及 2026-12-19 第一批增强（**GM 增量目录、中文 BM25 按需旧事召回、Writer `<ask_gm>` 单轮上行求证、`/promises/*` 约定账本、相对时间体感与前世纪事隔离**）均已全部落码。核心生理与八年成长世界书已审定合入 `lorebooks/habitat/`（原审校稿与 12-19 实施细节见 [归档索引](../archive/README.md)）。
>
> **引擎契约**　[统一变量、因果记忆与双向调焦微内核 RFC](../../../koma-stage/docs/memory-microkernel-rfc.md)。
>
> **执行边界**　State VFS 负责统一投影与认知脱敏；GM 采用 Strict Append-Only 持久流保护 Prefix Cache；Writer 保持无工具，仅在规划阶段发现关键往事缺失时可发一次 `<ask_gm>` 纸条由只读 GM 补全证据后重新交稿。

---

## 一、工程基线与「观测 4」只读核查

记忆工程动工前，Lutie `0.5.0` 与 `@koma/protocol 0.5.8` 已接通七房、外出、晚年十潮、星蕾与重逢、终局尾声、摇篮、两周目与共用六槽。[原接入收官记录](../archive/rooms-to-next-run-plan.md)

### 1. 从检查点到实发请求（改造前基线）

对 `stage.sqlite` 中「观测 4」第 2 年切面 5～7 的 `checkpoints.stateJson`、`floors.presentation` 与 `execution_events` 交叉核查。下表的楼层号是该库 `floors.rowid`，消息长度按字符统计。

| 开场楼层 | 场景 | 活星数 | Writer「想起的词」 | 生效实线 | 上季留存备忘 / 酝酿 | 进场 GM 实收备忘 / 酝酿 |
| --- | --- | ---: | --- | ---: | --- | --- |
| 112 | 主水池 | 6 | 玻璃、触碰、水 | 3 | 首场 | — |
| 121 | 餐厨 | 6 | 触碰、水 | 5 | 第 119 层，205 字 / 2 条 | 0 / 0 |
| 129 | 浅水平台 | 6 | 名字、触碰、水 | 6 | 第 127 层，313 字 / 3 条 | 0 / 0 |

- **认知投影**　原 `compileRoomSceneContext` 依场地、焦点与关联星筛选，样本只有 2～3 个名称。第 129 层有 3 条实线具备 `bridgeZh`，其中 2 个连接词出现在「相连的印象」，缺少两端概念和成熟度。切片 1 直接从完整活星集编译目录。[目录与一跳投影](../../src/llm/state-vfs.ts#L106)
- **GM 待办**　`pending` 已有独立投影，第 121、129 层各见 1 条。`nextSeasonMemo / brewingPool / buds` 则被限制在 `finishSceneSeason`。独立版进场已接入备忘。三个开场的 `经历` 和 `场景.共同经历` 逐字相同。[Hosted](../../src/koma-app/director.ts#L274) · [独立版](../../src/llm/gm-agent.ts#L52)
- **场内互通**　`whispersThisSlice` 原先供低语和季末使用，普通进房缺少该字段。这一项由源码核查，观测 4 的三场没有当季低语样本。验收另外构造低语后进房的新开局。[低语投影](../../src/llm/state-vfs.ts#L243) · [现有词条](../../lorebooks/memory/共同经历/这一季的低语.md)
- **形象与成长**　常驻物种条目为三句感官原理，第 2 年为一句成长提示。双端共享内容的审定范围见第三节。[核心生理](../../lorebooks/habitat/核心生理/胶质膜与眼斑.md) · [第 2 年](../../lorebooks/habitat/成长周期/第%202%20年.md)

### 2. 已有分幕、缺失回流与重复消耗

| 结算楼层 | 分幕数 | 各幕摘要字符数 | 对应对白轮次 |
| --- | ---: | --- | --- |
| 118 · 主水池 | 3 | 98、114、108 | 1–2、3–4、5–6 |
| 126 · 餐厨 | 2 | 122、109 | 1–3、4–5 |
| 134 · 浅水平台 | 2 | 102、109 | 1–2、3–5 |

- 三场都复用 `ep-1`、`ep-2`。7 句留影均能在各自轮次找到。第 129 层 Writer 共同经历 177 字，前 5 幕完整摘要命中 0 份。实发消息正文 17,263 字符，其中 system 16,281 字符，约 94.3%。原 `compileEventChronicle` 主要拼接选择、留影和得失词。切片 1 改为按切面合并历史和留影，切片 2 接入分幕摘要。[经历投影](../../src/llm/state-vfs.ts#L170) · [分幕范围](../../src/koma-app/inspector.ts#L81)
- 第 118→119 层的 GM 请求重复带入相同的 6,209 字符轮次数据，第 126→127 层重复 5,091 字符。当前样本库 `summaries` 为 0 行。切片 4 验收以季末**新增消息中重复对白为零**计量，字符统计与缓存 token 分开。
- 餐厨检查点 165 已收尾且 `zone === null`，166 玩家已确认、GM 待交，167 才进入 `settle`。仅最后一步满足常规压缩的汇合条件。[收尾与 Zone](../../src/koma-app/server-entry.ts#L159)

**样本边界**　「观测 4」仅导出为只读回归参考。新契约用新开局和新测试夹具验收，禁止把历史楼层导入正式因果账本、猜测缺失差分或为开发档保留兼容分支。

---

## 二、露缇记忆的五大本体维度与导演元叙事层

依据 [游戏全案设计总纲（v3.0）](游戏全案设计总纲（v3.0）.md) 与底层 `RunV3 / GameV3` 规则，露缇的记忆正式界定为 **5 个本体维度 + 1 个导演元叙事层**：

| 维度 | 底层数据载体 | 叙事与成长作用 |
| :--- | :--- | :--- |
| **① 概念语义记忆（Semantic）** | 活主星（`nodes`：P/K/M 光谱、空廓→轮廓→丰盈→心智觉醒质地、认知加固）、平权伴星（`satellites`）、已生效星线（`edges[live]` 及 `bridgeZh`）、待结晶星蕾（`buds`） | 决定露缇**懂什么词、理解到感官/知识/心智哪一层、能把哪些事物自然联想在一起** |
| **② 情景事件记忆（Episodic）** | 散场原子分幕（`episodes`：摘要 + 留影原句 + 精确楼层区间）、观察手记（`journal`）、当季观察窗低语（`whispersThisSlice`）、本场实时对白 | 决定露缇**记得与 Yuma 共同做过的具体小事、建立的默契暗号与情感温度** |
| **③ 具身与物件记忆（Embodied & Object）** | 8 年形体与心智成长阶段（`Cycle 1～8`）、实时生理态（凝润度/压力/工况）、信物三态（取得 `items` / 展示经历 `presentedItemId` / 认识 `recognitions`） | 决定她**此刻的身体质感、说话节拍，以及面对眼前信物是陌生感官试探还是叫出名字** |
| **④ 遗忘与残痕记忆（Negative）** | Cycle 7–8 退潮熄灭的主星与伴星（`lostWords`、`lastDecay`） | 确立**“名字想不起来，但身体触感可能先回来”**的失词边界与晚年脆弱感 |
| **⑤ 跨周目宿命记忆（Trans-run）** | 液态以太静置柜（`profile.cabinet`）、共鸣摇篮沉底暗星（`cradle`）、重逢析出的虹彩「旧梦伴星」 | 呈现**既视感与无名熟悉感**，角色自身始终不知“前世”真相 |
| *（附）⑥ 导演元叙事层（Meta-GM）* | 待印证虚线（`edges[pending]`）、涌现酝酿池（`brewingPool`）、季末备忘（`nextSeasonMemo`）、4 维土壤与结局势能、导演随身软便签（`/notes/gm_memo`） | **不属于露缇的记忆**；专供 GM 把握长程剧情弧线、回收伏笔与推进概念网演进 |

---

## 三、双端共用的「常驻基本底盘」补全规范

**先审稿，后实施。** 切片 1 在改动世界书正文前，先依据[《游戏全案设计总纲（v3.0）》](游戏全案设计总纲（v3.0）.md) 的物种、形体、年岁和低语原文整理核心生理与 Cycle 1～8 逐年草稿，标出出处，交人工审定。下列维度用于核对草稿范围。审定后才更新 `lorebooks/habitat/` 的 Markdown 资产。角色、文风、预设及 `SKILL.md` 原稿遵守既有创作审定边界。

**GM 与 Writer 双端共享**同一份已审定的核心生理、当前年份成长档案与当前场地正文。GM 进场能读到生效正文，动态点亮候选索引另列。首次投递及跨年切换按增量进入 GM 队尾，压缩后从新锚点恢复有效底盘。Writer 经可见性过滤后由世界书 Marker 装配。精确数值与导演底牌仅向 GM 开放。

1. **露缇核心外形与物种质感（扩写 `核心生理/`）**：
   - 补全半透明水母伞盖与发翼轮廓、淡青至柔粉的生物微光呼吸感、微凉饱水的胶质触感；
   - 写明**入水舒展浮动**（失重轻盈、随水流摆动）与**离水短时拟态**（可落座、端物、行走，随凝润消耗逐渐发紧微干）的具身差异；
   - 保持胶质膜低频振动听觉与眼斑色块/光影视觉的异种感官底色，以及与研究员 Yuma 的日常同居关系基底。
2. **`Cycle 1～8` 四维成长档案（扩写 `成长周期/第 1～8 年.md`）**：
   - 每年从目前的 1 句话扩充为清晰的**四维成长阶梯**，严守 `Cycle N = 第 N 年 = (N-1)～N 岁`：
     1. **形体外观**：幼体化形 → `Cycle 2` 拟态雏形（`0.84x` 水润青透）→ `Cycle 3` 过渡 → `Cycle 4～6` 抽条成熟（`1.00x`）→ `Cycle 7～8` 凝胶稀释与克制回缩；
     2. **语言与句式节奏**：单音拟声 → 复述带停顿 → 主动追问 → 分清你我 → 主动提起共同经历 → 玩笑与沉默 → 晚年断续找词；
     3. **认知与自我意识边界**：纯感官直观 → 词物绑定 → 关系联想 → 心智自觉 → 逆向退化但触感先于名字回来；
     4. **情绪表达特点**：直白反应 → 细碎好奇与小误解 → 细腻体贴与主见 → 温和告别余韵。
3. **三类物理站位铁律（严格对齐现行 [scenes-v3.ts](../../src/game/scenes-v3.ts) 与 [state.ts](../../src/game/state.ts)）**：
   - **① 隔窗深水（`hasObservationGlass === true`）**：`window`（默认观察窗）+ `pool`（主水池）——露缇在深水池中，Yuma 在观察窗一侧，始终隔着弧形玻璃，通过贴掌、叩窗、光影与手势互动；
   - **② 亲水无玻璃（`hasObservationGlass === false`）**：`wetdeck`（浅水平台）——露缇浮在浅台石阶边，Yuma 坐于池沿石阶/矮桌旁，**无观察玻璃**，可直接探手入水、触碰指尖或摆看小物件；
   - **③ 离水同室无玻璃（`hasObservationGlass === false`）**：`office`（错层观察室）+ `support`（维生与培育区）+ `living`（客厅）+ `dining`（餐厨）+ `bedroom`（卧室）——露缇已离水与 Yuma 同在室内直接相处（注：`office` 室内的观察窗仅是朝向背后水池的建筑设施，两人站在玻璃同一侧）。

---

## 四、Lutie ➔ Koma Stage `State VFS` 单一管线精确映射

**单一管线**　`GameV3` 继续作为唯一持久化游戏事实源，保留 `src/game/` 数学内核、光谱守恒、退潮与终局路由。自记忆切片 1 起，由作品声明路径、`visibility`、`tier`、LOD 0/1/2 与纯函数投影。检查点保存权威状态，VFS 按需取值，禁止持久化第二份完整状态树。

- 直接复用 [readStar](../../src/game/view-v3.ts#L14)、[starMetrics](../../src/game/concept-graph.ts#L30) 与 [sceneContext](../../src/game/scenes-v3.ts#L12)。全目录枚举全部存活主星，现场按本轮焦点从 `live` 实线取 1 跳邻居。`sceneContext` 的局部六节点截取仅用于原有局部用途，不能裁掉目录中的其余活星。
- 低语、进房、续演、收尾、温习与尾声共用路径取值和视角过滤。`whispersThisSlice` 在当季低语与进房投影互通，换季后退出当季工作集。`openScene` 即可见 `nextSeasonMemo / brewingPool / pending / buds`。每份经历只进入一次上下文。
- 迁入字段同步淘汰 `context.ts` 的旧拼串。`compileRoomSceneContext` 的窄筛选、`compileEventChronicle` 的按钮串和双份经历直接由 VFS 事实投影接管。切片 2 接入当前周目最近两幕，切片 3 把近期、触碰路径和导演点选合并为同一份去重清单。独立版与 Hosted 复用领域纯函数。
- Writer 继续使用原生 `sequence[]`、世界书 Marker、场记与 `chat_history`。固定选项和观察窗低语走 `direct_writer`，自由输入经 GM 后委派。观察窗低语在 Zone 外独立投影，禁止沿用已散场 Lens。

### 1. 路径映射与可见性 / 层级 / LOD 规格表

| VFS 路径 | `tier` | `visibility` | `LOD 0`（常驻目录） | `LOD 1`（进场对焦 / Lens 调焦） | `LOD 2`（GM 工具下钻） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/vitals/*`<br>*(凝润度 / 压力 / 工况 / 风物)* | `ephemeral` | `public`<br>*(经 `render` 定性翻译)* | 当前 4 档定性身体感受、工况、当季风物摘要（绝不入记忆倒排索引） | 同 `LOD 0`（随当前空间实时渲染） | 精确数值（`hyd / press / caps`，仅 `gm_only` 调试/规则参考） |
| `/graph/nodes/*`<br>*(全部活主星)* | `persistent` | 节点名与质地：`public`<br>精确数值：`gm_only` | **双端共见认知疆界**：按 `[心智觉醒 / 熟悉渐丰 / 初生朦胧]` 分组列出全部已点亮活星名（去数值化） | 展开本场 `touchedPaths` 命中活星及 1-hop 关联星的**附着伴星短词**与**已生效实线 `bridgeZh`** | `inspect_state` 拉取精确 `P/K/M` 光谱、认知加固度 `S×A`、年轮与 4 维土壤权重 |
| `/graph/edges/*`<br>*(已生效星线 `live`)* | `persistent` | `public` | 活星线总数（细节不进 `LOD 0`） | 本场相关活星之间的 `A — B：bridgeZh` 因果短语 | 完整边生命周期（`createdSlice / bornSlice / split / broken`） |
| `/items/*`<br>*(信物三态)* | `persistent` | `masked` | 在场信物计数与已认识信物名录 | **未认识**：仅输出纯感官外观描述（选字段阶段即隔离，严禁回退原名）；<br>**已认识**：输出「名称 + 感官」；认识瞬间在对应幕产生路径 Diff 绑定该幕 | `gm_only` 完整字段：`templateId`、真实名称、潜在概念 `target`、完整展示历史 |
| `/lost_words/*`<br>*(Cycle 7–8 退潮失词)* | `persistent` | `public`（禁说红线）+<br>全局投影遮蔽器 | **双重职责**：① 双端明确列出已遗忘词作为露缇禁说红线；② 驱动历史分幕与旧物投影自动遮蔽失词，但**完整保留玩家当轮输入原话**（演出“听着耳熟却叫不出名字”） | 标注上季退潮刚失去的词（`recentLoss`），触发“触感先于名字回来”的演绎氛围 | 完整 `lastDecay` 退潮清单与剥离记录 |
| `/cabinet/*` 与 `/cradle/*` | `persistent` | 当前周目授权晶核事实 `gm_only`，既视感 `masked` | GM 见本周目继承的沉底暗星锚点 | Writer 仅见当下感官既视感线索与已析出的旧梦伴星短词 | GM 仅能查当前周目已继承的晶核事实，禁止回查前周目对白、便签和导演底牌 |
| `/hooks/*` | `persistent` | `gm_only` | 列出全部 `open` 项，包括 `pending`、`brewingPool`、`nextSeasonMemo`、`buds` | 命中线索展开缘由，兑现后转 `settled`，退出待办，触及时按已知默契递进 | 查阅同周目钩子历史，`superseded / expired` 仅在此可见 |
| `/notes/gm_memo` | `ephemeral` | `gm_only` | 独立预算，基线为锚点时的全文，`note.replace` 变化追加至 GM 队尾 | 随检查点恢复 | 隔离于 Writer 及持久路径倒排 |
| 当季低语 `whispersThisSlice` | 工作集 `ephemeral`，已提交楼层持久保存 | `masked` | 当季低语计数 | 投递相关低语与回应，双方当季可见，换季清空 | 同周目已提交的低语楼层 |
| `episodes` 账本 | `persistent` | `masked` | 近期时间序 1～2 条衔接提示 | 按路径及 Lens 召回 `digest + quote`，按当前失词与信物认识状态重新过滤 | `read_episode` 沿首尾对白楼层和谱系回查完整 `summary` 与原始对白 |

`open → settled → superseded / expired` 的变化沿用对象稳定 ID。待印证虚线兑现后按原边 ID 关联已生效实线。低语沿用其真实楼层作为持久情景证据，当季与分幕平权参与召回，跨季退出当季工作集。GM 工具下钻与 Writer 选材分开，所有历史摘要、留影、场记和点选内容发送前按当前认知重新投影。保留玩家本轮原话。遗忘词表进入禁说边界，正向事实中遮蔽失词。[认知掩码](../../src/llm/perception.ts#L36) · [虚线兑现](../../src/game/concept-graph.ts#L173)

### 2. 两步汇合与两阶结算

#### 汇合事务

`commit_scene_settlement` 交付 GM 提案，`completeScene` 确认玩家读完。两路按同一 `decisionId` 汇合，先到的一路只保存待汇合材料和回执。GM 先到时保留其真实结算楼层，玩家先到时使用静默确认检查点。`zone === null` 只表示现场关闭。恢复待交状态时按原决定接续，重挂、重试与切支均按当前谱系核对。

第二路到达后，基于最新有效 head 复核决定，执行下述确定性结算。正式状态检查点、`episodes`、`episode_mutations`、真实楼层关联、head CAS 与成功回执在**同一 SQLite 事务**内发布。失败整体回滚，单路等待或已撤销的尝试不得提前发布差分。每条可达谱系只汇合一次。模型调用在事务外执行。常规场间 Compaction 的最早触发点是**汇合事务成功提交之后**。[作品两路处理](../../src/koma-app/game-actions.ts#L222) · [宿主回执关联](../../../koma-stage/packages/server/src/ledger.ts#L397) · [提交与重放](../../../koma-stage/packages/server/src/ledger.ts#L725)

#### 逐幕演进，整场收尾一次

Hosted 普通场的 `commit_scene_settlement` 按幕接收 `reinforce / satellites / links / newLinks / recognizedItemId / touch`，整场接收 `title / overview / focusStar / pressureDelta / inspirationDelta / gmNote`。作品按实际轮次整理连续分区，核对每幕 `highlight`。缺省或错引时取本幕最后一句露缇原话，若本幕没有露缇台词则取最后一句原文。`digest` 缺省时取 `summary`，按 Unicode 码点截至 25 字。完整摘要和 GM 原始交付分别保存在分幕账本和执行审计中。[交付契约与原句核对](../../src/koma-app/scene-settlement.ts#L29) · [成长执行](../../src/game/engine-v3.ts#L377)

| 步骤 | 作品执行内容 | 变更归属 |
| --- | --- | --- |
| ① `S0 → S1 → … → Sk` | 按真实轮次依次消费各幕认知提议。活星巩固、伴星生成、连线与虚线兑现、展示过的信物认识共用 `SceneGuardContext`，累计配额、去重和端点冲突校验。每幕可显式标 1～2 个高光路径 `touch`。 | 每步对比前后持久路径，记录实际生效的 `StateDelta` 并绑定该幕。展示 `deltas` 和 GM 原始提案只作核对。 |
| ② 整场单次收尾 | `settleSlice()` 的场级流程仅执行一次，处理工况消耗、压力、最终焦点、晶核共鸣、星蕾兑现、晚年退潮、灵感核算、留影、历史与阶段切换。 | 统一记为 `scene` 等实际来源，禁止为收尾效果反推某幕。 |

**沿用现行玩法数值。** 保留作品守门规则。现行外部伴星提议可一次实际增加 3 颗，本地成长的两颗限制仅适用其原有路径。`inspirationDelta` 继续要求非负安全整数，按整场口径核算一次。禁止因拆幕增加新上限、重置累计上下文或逐幕重复调用 `settleSlice()`。[成长执行](../../src/game/growth.ts#L88) · [配额用例](../../tests/v3-graph.test.mjs#L86) · [灵感规则](../../src/game/season-v3.ts#L17) · [整场引擎](../../src/game/engine-v3.ts#L365)

**特殊出口。** `turn.finale` 继续用同名 `commit_scene_settlement({ gmNote })`，按两路归档，`episodes: []`，跳过普通逐幕成长。外出和本地完成沿用现有确定性出口，有真实持久变化时按来源入账。场地经过、手动操作和静默握手均不得自动伪造 GM 分幕或 `touch`。

### 3. 统一因果账本与周目可见性

- `episodes` 以宿主全局唯一 `episodeId` 为主键，`sourceEpisodeId` 原样保留模型的 `ep-1` 等标识。必填 `zoneId`、最终汇合 `checkpointId`、GM 交付楼层、`startTurn / endTurn`、`startFloorId / endFloorId`、`summary`、25 字内 `digest` 和留影原句 `quote`。按本场真实轮次找首尾楼层，沿当前谱系读原对白。完整摘要可下钻，短摘要与留影从切片 2 起经 VFS 回流 Writer。
- `episode_mutations` 用 `MutationSource` 区分五类来源。每条都必须具有 `checkpointId`、事务内顺序、来源及其标识、路径、操作和完整的操作载荷。仅 `episode` 来源绑定对应的 `episodeId`。两表严格非空，新增、更新、移除和 `touch` 依各自操作记录真实证据。平淡幕可有 0 条差分，禁止写空差分占位。
- 只读当前 head 沿 `parent` 逆行到当前 `runStart` 的闭区间。`blame`、按幕查询、原对白、GM 回合、便签、Lens 与 `summaries` 均遵循此范围，显式给出 ID 也须验证可达。`nextRun` 在同支创建新的 `runStart`，`resetRun` 回到本周目起点。二周目只走当前继承晶核与合法既视感投影，禁止跨界召回一周目的原始对白与导演底牌。

| `MutationSource` | Lutie 归属实例 |
| --- | --- |
| `episode` | 本幕巩固活星、获得伴星、兑现虚线、认识信物、显式高光 `touch` |
| `scene` | 整场晶核共鸣、退潮熄灭与断裂、星蕾结晶 |
| `season` | 季末升职、酝酿池和备忘变化 |
| `action` | 玩家手动牵线、外出获物、驻留温习的护盾生成或修补 |
| `run` | 终局封存、下一周目摇篮继承 |

### 4. LOD 自动召回与 Zone Working Memory Lens

| 分区 | 参考预算（tokens） | 计量口径 |
| --- | ---: | --- |
| LOD 0 全景目录 | 300–500 | 按视角列定性分档、总数、名称和有效待办，长说明下沉 |
| LOD 1 现场事实 | 600–1,200 | 本场触碰路径、严格 1 跳邻居与本轮新增事实 |
| 历史分幕召回 | 400–800 | 近期衔接、路径命中、Lens 点选合并计算，按幕计一次 |
| `gm_memo` | 独立计算 | GM 私有，2000 字静默截断，变更随增量送达 |

固定预设、工具声明、当前场内对白分别计量，汇总后校验模型上下文余量。以上是各分区参考预算。历史召回另有硬上限，按 `Origin + Latest > 高光 touch` 排序，单路径最多 2 幕，跨路径按宿主 `episodeId` 去重，再同时执行全局总幕数上限和历史 token 预算，任一用尽即停。首轮验收以全局 6 幕为可调参数，点选与近期衔接也计入。多条路径命中同一幕时保留各自的命中理由，正文只投递一次。

- 进场或自由输入时，GM 可通过 `inspect_state({ paths, includeHistory? })` 和 `read_episode({ episodeId, includeRawTurns? })` 下钻。查询命中本身不会写入高光。
- `curate_scene_context` 对候选路径、分幕与辅助世界书执行 `select` 选入、`emphasize` 前景突出、`de_emphasize` 降为背景、`suppress` 本场屏蔽。Lens 只随当前 Zone 的已提交上下文恢复，不改变 `GameV3` 事实。散场失效，重演与切支按检查点还原。
- 场中固定选项沿用本场 Lens，观察窗低语独立走快车道。Writer 全程无工具，调焦不能绕过当前认知遮蔽、周目截断和召回上限。

#### 切片 3 的作品接线

- 场地、在场信物、场景简报、本轮输入、当季低语和特殊事件决定焦点。取活星与一跳实线，再取这些星上附着的伴星。已兑现的虚线从待办移入本场触及的已沉淀默契，断裂、拆分和过期只保留查阅记录。[VFS](../../src/llm/state-vfs.ts)
- 作品将 `ZoneState.lens` 随演出检查点一起保存。选中远端活星可带入该星的一跳印象。前景取当下可见正文和过滤后的提示，背景折为短句，屏蔽移除相应的投影。辅助书按启用状态、场景条件和字段非空规则求值，失词禁说边界始终保留。散场清空 Zone，观察窗低语重新选择。[作品入口](../../src/koma-app/server-entry.ts) · [世界书](../../src/koma-app/lorebooks.ts)
- 同一检查点已经发布分幕时，宿主传入该场新建的持久路径集合，作品据此跳过重复的本地留影。旧幕的摘要、引句与前景提示按本轮的认识状态重新过滤。玩家当轮自由输入保持原话。[认知测试](../../tests/koma-lorebook.test.mjs)
- 目录与现场采用 500、1,200 估算 token 的参考值。生理读数、活星名录、失词边界和必需现场事实优先保留。历史召回单独执行每路径 2 幕、全局 6 幕与 800 估算 token 的上限。工作台可从 `writer_request.historyRecall` 查看命中原因，从 `memoryUsage` 查看投影分区估算。模型实际计费以供应商回执为准。

### 5. 持久 GM 线与 Prefix Cache

| 位置 | 角色 | 持久内容 |
| --- | --- | --- |
| Msg 0 | `system` | 通用宪法 + `SKILL.md` + 工具协议声明。整段静态，当前任务、场景与可用工具约束放入队尾。 |
| Msg 1 | `user` | 锚点基线 `@ Checkpoint #K`。使用 `summaries` 中覆盖 K 的进展摘要、**K 时刻**的 State VFS LOD 0 与 `gm_memo`。 |
| Msg 2..N | 按实际角色顺序追加 | 当前任务和输入、自上一条 GM 消息已覆盖位置以来的 `StateDelta`、新增 LOD 1、新增对白轮次，随后追加本次真实 GM 回复、工具调用及结果。 |

从当前 head 在本周目祖先链中找最近可达的 `coveredThroughCheckpointId`。首次从 `runStart` 建线。重挂、切支和重演均按锚点原始基线与已提交回合的确切消息增量重放，保持工具声明、角色、顺序和内容逐字节恒等。禁止按 `branchId` 维护可变会话数组，禁止用最新 LOD 0/1 或新世界书改写旧前缀。只重放当前谱系已提交的回合，失败、取消与废弃尝试限于各自审计。

| GM 唤醒时机 | 本次只追加的任务数据 |
| --- | --- |
| `openScene` | 上一覆盖点之后的状态变化、有效待办变化、本场新增 LOD 1、已审定成长与空间底盘的新增内容、尚未送达的低语。 |
| `respondScene` 自由输入 | 此前直出后尚未送达的对白、新输入、场内事实变化与新增关联。 |
| `commit_scene_settlement` | 补齐尚未送达的轮次、留影与结算任务。本场完整证据可从已提交前缀和新增轮次恢复。 |
| `finishSceneSeason` | 汇合生效的差分、星图动作及本季尚未投递的增量。若散场已覆盖全部对白，季末新增同场对白为 **0**。 |

按已提交 GM 回合记录实际覆盖的检查点、Zone、轮次与事实。将现行 `policy.task` 及随场景变化的任务约束置于队尾。静态协议固定声明，普通结算和尾声的 `commit_scene_settlement` 继续由作品按任务校验对应入参。保留真实 GM 回复、工具调用及结果。缓存目标为稳定长程场景 **90%+**，Mock 验收前缀字节与新增内容，实际命中率单独按供应商缓存 token 统计。

**双水位**　软阈值越线后等待真正汇合事务成功提交，场间零热窗压缩才可执行。`summaries` 按 `(coveredThroughCheckpointId, perspectiveScope, summaryVersion)` 保存进展，重建锚点时使用 K 的基线与便签，保留宪法、`SKILL.md` 和完整工具定义。已覆盖原文及 LOD 2 工具 JSON 整体退出后续消息，审计可回查。压缩失败只补摘要。仅超长单场逼近硬上限时允许应急压缩，保留活跃 Lens、`zone_notes`、当前任务和轮次覆盖位置，维持结算待交状态。

---

## 五、记忆系统切片与作品验收

| 顺序 | 责任仓 | 交付范围 |
| --- | --- | --- |
| 切片 0 | Stage | `text_compat` / `native` 双模工具传输、吞尾标签兼容、剥思考块、截断回写、单次自修与同通道探测。 |
| 切片 1 | 双仓 | State VFS 声明式访问投影与 LOD 0/1 直接接管记忆断链修复。同步整理核心生理和 Cycle 1～8 世界书草稿，人工审定后双端共享。 |
| 切片 2 | 双仓 | 两步汇合原子提交、逐幕演进与整场单次收尾、`episodes` 和统一持久差分、全局 ID 与周目隔离、分幕摘要回流 Writer。 |
| 切片 3 | 双仓 | LOD 自动召回、分区预算与去重、Zone Working Memory Lens 四档调焦、`inspect_state` 与 `read_episode`。 |
| 切片 4 | Stage 为主 | Strict Append-Only 持久 GM 线、检查点谱系重放、增量投递、汇合后场间零热窗 Compaction 与 `summaries` 落盘。 |

### 对应验收样本

- **切片 0**　新供应商默认 `text_compat`，现有配置保留 `native` 可选。先剥离 `<think> / <thinking>`，只执行首个调用，历史同步截断。渠道命中 `stopSequences` 吞掉末尾 `</tool_call>` 时，完整有效参数补闭合并执行一次。残缺参数不得执行，围栏与尾逗号宽容解析，解析或 Zod 错误经 `error="true"` 单次回灌自修。两种通道用相同工具定义、预算与探测，Writer 无工具。
- **切片 1**　新夹具重现 6 颗活星、3 条酝酿、备忘与待印证连线。核对两端实发目录、质地、1 跳实线、低语后进房、经历去重、未识信物与失词掩码。人工审定后验证当前年份生理和成长正文双端可见，覆盖七房、观察窗与特殊镜头。
- **切片 2**　新开局完成 17 轮 3 幕，验证两种汇合顺序、中间重挂、切支、失败回滚与重试。多场重复 `ep-1` 仍可准确回读，逐幕生效差分和整场单次效果分明。验证五类来源、尾声空分幕、跨周目隔离及下一场 Writer 实际收到了分幕记忆。
- **切片 3**　验证跨路径重复命中、单路径和全局上限、钩子三态、四档 Lens 及 GM 下钻。第 5 轮分叉，双方只召回可达记忆。Cycle 7～8 召回旧幕时重算失词，二周目重逢只投影合法既视感。
- **切片 4**　重放第 126→127 层等价的新夹具，断言散场覆盖的 5,091 字符同场数据在季末新增部分为 0。核对前缀哈希、压缩前分叉、软阈值等待、硬上限现场保留、摘要失败独立重试和全套工具可用性。

每片以隔离 SQLite 与 Mock 自动化核对真实编译消息和落库结果。双仓全量门禁沿用[原接入计划](../archive/rooms-to-next-run-plan.md)，含 Lutie 构建与 Manifest SHA-256、单测、Smoke，以及 Stage 类型检查、构建、单测和浏览器回归。

### 后续演进落盘（2026-12-19 ～ 2026-12-26）

- **GM 增量瘦身、按需旧事召回与 Writer `<ask_gm>` 上行求证**（原详细方案已归档至 [memory-recall-and-writer-ask-gm-plan.md](../archive/memory-recall-and-writer-ask-gm-plan.md)）：
  - **同源按需检索**（[recall.ts](../../src/llm/recall.ts)）：使用中文 BM25 + 停用词过滤，仅在开场或自由输入真正命中线索时按需召回 Top 1～2 段旧事，避免普通按钮与合书轮强捞旧账；
  - **Writer 单轮 `<ask_gm>` 上行求证**：房间演出与观察窗玩家低语开放；每轮最多 1 次只读 GM 补全证据，原输入重新出稿，玩家只看到最终一轮正文；
  - **约定账本 `/promises/*`**：仅收录有后续跟进价值的真实承诺与心愿（`open / echoed / fulfilled / cancelled`），逐字抄录实选或实演原句；
  - **相对时间体感与前世隔离**：`/memories/*` 投影自然相对跨度（`前阵子 / 大半年前 / 一两年前`），不在场旧信物不硬塞前景；二周目起 GM 可读 `周目档案` 与历世 `RunChronicle`，Writer 侧严格零泄漏前世后台词。

### 记忆切片 1 实测 · 2026-12-13

Lutie `a8bd5d6+` 与 Stage `79a7c9e+`，作品包 `0.5.0`，协议 `0.5.9`。双仓构建、类型检查通过。Lutie 单测 **236/236**、Smoke **19/19**，Stage 单测 **17 文件 86/86**。36 个共享 ESM 的三份副本与服务端入口共 **109/109** 项 SHA-256 一致，入口摘要为 `8550e74f5343a580c26268e0465db606b5fa93665447cc25b2a01acc5c507133`。

- 隔离 SQLite 从上季留影进入本季低语与餐厨。GM 实收 6 颗活星、3 条酝酿、备忘与待印证星线。双端各收到一次上季留影、本季低语、玻璃与水的连接词和邻星伴星。第二跳与导演待办从 Writer 正文排除。检查点仍只保存作品状态。[实发测试](../../../koma-stage/tests/state-vfs.test.ts)
- 另用 7 星夹具核对目录突破六节点局部截取。按 `readStar` 的既有读数，心智星优先归入「心智觉醒」，其余 `hollow` 归入「初生朦胧」，剩余归入「熟悉渐丰」。当季低语换季清空，退潮后的禁说词单列，当前玩家原话逐字保留。[分档](../../src/llm/state-vfs.ts#L22) · [作品测试](../../tests/koma-lorebook.test.mjs#L20)
- 七房、观察窗、星蕾、重逢与尾声逐页对照 GM 和 Writer 生效的主书正文。八年按现行书页核对，原审校稿已归档见[独立审校稿](../archive/habitat-growth-draft.md)。[特殊事件测试](../../tests/koma-tides.test.mjs#L98) · [尾声测试](../../tests/koma-ending.test.mjs#L24)
- Stage 全量 Mock 浏览器回归通过，覆盖七房、三地外出、晚年十潮、四种尾声镜头、六槽存读和二周目重逢。餐厨抓包的 4 次 Writer 请求均包含 6 颗活星、本季低语及各一次的三条主书正文。在 Stage 执行 `STAGE_SHOTS_DIR=test-results/memory-slice1-20261213 pnpm test:browser` 可复现 `mock-requests.json` 与场景记录。[浏览器入口](../../../koma-stage/tests/dining-ui.ts#L500)

### 记忆切片 2、3 联合验收 · 2026-12-14

作品包 `0.5.0`，协议 `0.5.11`。双仓构建与类型检查通过。Lutie 单测 **249/249**、Smoke **19/19**，Stage 单测 **20 文件 91/91**。38 个共享 ESM 的三份副本与服务端入口共 **115/115** 项 SHA-256 一致，入口摘要为 `f160f475813071b71bcdd8592fab0d7d884ce904ca43c0d352a9d3799a4ee380`。

- **切片 2**　用 17 轮、3 幕的同一场景验证第二幕写入故障后整笔回滚，原请求重试只发布一次。第 5 轮分叉后保留继承的对白楼层，排除原支后续分幕。另覆盖玩家先确认、GM 先交付、快速重挂、重复的模型幕号、季末和下一周目。[因果账本夹具](../../../koma-stage/tests/causality.test.ts) · [汇合](../../../koma-stage/tests/scene-recap.test.ts)
- **切片 3**　原生、文本两种传输都经过真实工具调度与 Writer 组装，覆盖远端选入、前景提示、降为背景、本场屏蔽。重挂和固定选项继承已提交调焦。注入 Writer 故障后检查点和调焦均回到上次交付，切支恢复各自选择。[调焦回归](../../../koma-stage/tests/working-memory.test.ts) · [召回限额](../../../koma-stage/packages/server/src/recall.test.ts)
- **外出用例**　独行购买当场留在空间调度页，检查信物、存放房间、切面与携带按钮。提箱同行仍验证开场和演出镜头。浏览器在确认换季前监听 `#seasonSequence`，记录显现与隐藏，覆盖减少动态效果时的短过场。[独立版 Smoke](../../tests/passage-smoke.mjs) · [Hosted 过场](../../../koma-stage/tests/season-sequence.ts)
- **浏览器回归**　Stage 全量 Mock 浏览器巡检通过，覆盖七房、三地六条外出路线、三组晚年场景和四种终局。六条外出路线均为零模型调用。游戏内与宿主均显示六槽，实测写入两槽并读回。二周目第 4 年第 16 切面重逢，继承晶核状态为 `awakened`。在 Stage 执行 `STAGE_SHOTS_DIR=test-results/memory-slice3 pnpm test:browser` 可复现。[外出记录](../../../koma-stage/test-results/memory-slice3/outings.json) · [二周目记录](../../../koma-stage/test-results/memory-slice3/next-run.json)
