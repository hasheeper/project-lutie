# 外带信物、事件卡库收尾与提箱同行定案 · 现状与计划

> **文档状态**：2026-12-18 议题一已拍板定案（**现阶段不做提箱同行**），待续议题二～四拍板后统一落代码与事件卡
>
> **适用范围**：`project-lutie` 作品层（严禁触碰 5 个锁定 `agent-presence` 前端文件与 `characters/lutie/lutie-rig.psd`；涉及 `../koma-stage` 跨仓联调测试时须先单列评估并获明确授权）
>
> **关联文档**：[叙事质感、导演抓手、去重与记忆回调 · 问题诊断与改造计划](narrative-depth-and-pacing-plan.md)（**前置最高优**） · [三层事件导演系统与事件卡库总纲](event-director-system.md) · [凝润与认知负荷压力 · 外出博弈方案](cognitive-load-and-outing-gambit.md) · [露缇认知阶位与安全人设涌现方案](persona-emergence-and-cognitive-tier.md) · [Koma Stage × Lutie 职责边界收口评估（2026-12-18）](../hosted/koma-stage-lutie-boundary-closure-plan-2026-12-18.md)

---

## 一、 全项目场景活演与写死排查现状

基于当前基线（`project-lutie` `6babbf5` / `koma-stage` `610bb2b` / 协议 `0.5.16`），已对 Hosted 联机模式下的全部场景入口做完逐项排查（核对文件：[director.ts](../../src/koma-app/director.ts)、[game-actions.ts](../../src/koma-app/game-actions.ts)、[server-entry.ts](../../src/koma-app/server-entry.ts)、[scenes-v3.ts](../../src/game/scenes-v3.ts)、[hosted-flow.js](../../prototype/js/hosted-flow.js)、[opening.js](../../prototype/js/opening.js)）：

### 1. 全场景路由总览

| 场景类型 | 当前 Hosted 路由 | 是否写死 | 现状判定 |
| :--- | :--- | :--- | :--- |
| **提箱同行（`carry`）** | `departOuting → chooseOuting → completeOuting`（`lane: 'reducer'`） | **是（全写死）** | **已拍板：现阶段不做提箱同行**（详见 1.3 明确论断）；后续结合议题二决定入口隐藏/信物合流或仅修文案冻存 |
| **初次启程序章** | [opening.js](../../prototype/js/opening.js#L6-L80)（`FIRST_RUN_BEATS`） | 是（固定片头） | 9 段插画幻灯片 + 轻敲玻璃教学 + 露缇首句，属一次性引导片头，保持固定 |
| **独行采买（`solo`）** | `departOuting({mode:'solo'})` 即时结算 + 首次进房触发 `24-first-solo-return.md` + 窗前主动轻语 | 否（进房 & 轻语均活演） | 机制清爽，不占切面；后续在房间携物互动全走活演 |
| **7 房日常 / 固定与突发事件卡 / 携物互动** | `enterScene → openScene → respondScene` | 否（GM + Writer） | 已全线活演，含双视角递物、自动点亮世界书、场后分幕复盘 |
| **晚年退潮十潮（C7–8 含第 42 切面池边回望）** | `enterScene → openScene → respondScene`（含 `lookback`） | 否（GM + Writer） | 已全线活演；[waning-scenes.ts](../../src/game/waning-scenes.ts) 仅作离线兜底 |
| **星蕾顿悟 & 晶核重逢** | `enterScene({budId / coreId}) → openScene → respondScene` | 否（GM + Writer） | 已全线活演；`specialScene()` 仅作离线兜底 |
| **终局尾声（6 个结局舞台）** | `reserveEnding → openEnding → respondScene` | 否（GM + Writer） | 正常活演；仅在模型失败时由玩家主动点「播放尾声底本」回退 [endings.ts](../../src/game/endings.ts#L13-L80) |
| **观察窗低语 / 4 类主动轻语 / 退潮驻留温习** | `direct_writer`（`whisper / greetWhisper / lingerReview`） | 否（Writer） | 已全线活演 |
| **模型报错本地收束兜底** | `respondSceneLocally` / `finishSceneNotesLocally` | 是（异常降级） | [scenes-v3.ts](../../src/game/scenes-v3.ts#L274-L286)，仅异常降级使用 |

### 2. 「提箱同行（`carry`）」写死现状与核心问题

提箱同行目前在 C3–6 解锁（完成初次独行重逢 + 在房内认出至少 1 件外带信物），每年仅限 1 次，凝润与压力代价全游戏最高。但实现上仍停留在早期 Hosted `0.5.8` 阶段的纯 `reducer` 过渡写法：

1. **绕过整个导演与演出管线**：
   - `departOuting({ mode: 'carry' })`、`chooseOuting`、`completeOuting` 均落入 [director.ts](../../src/koma-app/director.ts#L330-L331) 的 `default: return { lane: 'reducer' }`；
   - [game-actions.ts](../../src/koma-app/game-actions.ts#L173-L178) 直接调用无参 `playScene(paid)`，拉取 [outing-scenes.ts](../../src/game/outing-scenes.ts#L33-L110) 的固定 4 句剧本 + 2 个死选项；
   - 不走 GM 简报、没有自由文本输入、没有多轮演进、没有星图增量与分幕复盘，只在结算时写一句静态摘要。
2. **底本文案严重过时且违背当前人设**：
   - [outing-scenes.ts](../../src/game/outing-scenes.ts#L33-L52) 仍是最初离线原型台词，露缇台词中直接残留已明令禁止的第一人称**「我」**（如“我听得到你”“我的手够不到”），且完全无视当前的认知阶位（Tier 1–4）、记忆账本与高散光视觉边界。
   - 顺查：离线/异常兜底文案中也存在少量同类「我」残留（[endings.ts](../../src/game/endings.ts#L31) `LETTING_GO`、`UNCLASSIFIED`、[waning-scenes.ts](../../src/game/waning-scenes.ts#L96)、[scenes-v3.ts](../../src/game/scenes-v3.ts#L169)），可在改造时一并清理。
3. **现成世界书与玩法基础尚未接通**：
   - 机制侧已具备完整规则：[outing-load.ts](../../src/game/outing-load.ts#L22-L31) 在 `carry` 结算时自动点亮对应宏大概念主星（`street → crowd` / `shoal → sea` / `institute → sky`）、首次到访挂 `first_carry-<dest>` 余响心事、按去重顺序授予目的地 `carry` 信物；
   - 世界书侧早已预埋按场地条件触发的词条——`norrens/market`（`match: { place: "street" }`）与 `norrens/shoal`（`match: { place: "shoal" }`），以及 `norrens/institute-hq`、`norrens/faye-sweets`、`norrens/mist-sea`——但因提箱同行从未走过 Writer，前两条 `place` 词条至今形同虚设。

### 3. 【2026-12-18 明确论断】现阶段不做提箱同行

经专题评估，正式确立以下设计论断并冻结「提箱同行活演改造」：

1. **平替活演的定位失衡**：单纯将 4 句死剧本改接入 `openScene / respondScene / commit_scene_settlement`，在玩法结构上本质仍是「换了一张外景背景图的单场事件卡」，缺乏区别于房间事件卡的独立机制纵深；而改动牵涉双端状态机、水箱物理约束以及 `../koma-stage/tests/` 下 4 个跨仓测试，投入产出比明显失衡。
2. **开放叙事承诺与有限资产的结构性矛盾（以“雪山与火车”实机案例为准）**：
   - 在 AI 活演驱动下，玩家与露缇会自发种下大量私人远方 Flag（例如约定「以后坐火车去看雪山」）。只要把「出行」做成 3 个固定目的地的硬编码清单，就永远无法覆盖玩家自己演出来的世界，反而会在打开外出面板时暴露空气墙、放大“约定烂尾”的失落感；
   - 且从《Lutie》的底层设定出发，水凝体寿命有限、离不开恒温水体、离开观测舱即承受极高感官负荷，“去不了雪山”在物理和主题上本就是受限容器的真实边界。玩家真正在意的并非“非要画 100 张外景 CG”，而是**系统不能装作忘了这个约定、必须有承接与回收的出口**。
3. **本阶段与后续专题的分工收敛**：
   - **现阶段不做提箱同行功能开发/活演改造**，聚焦把「独行带回 + 房间日常 + 15 件信物 + 事件卡收尾」做深做扎实；原 6 件 `carry` 专属信物的去留与是否并入独行池，并入**议题二**统一拍板（旧 `outing-scenes.ts` 若暂留过渡兼容，则仅清理残留的第一人称「我」，不触碰跨仓流程）；
   - **私人远方 Flag 回收正式纳入「结局系统专题」考量**：重点设计如何通过室内微缩代偿（把风雪、列车声、明信片等远方片段带回舱内）以及退潮期/终局尾声（含 `UNCLASSIFIED` 动态心智专属尾声与晶核封存）接住并兑现玩家亲手演出来的私人承诺；同时在结局专题中重定 `FOG_SEA`（放归迷雾海）原硬绑定 `shoal + carry` 的前置条件；
   - **远期视觉扩展备选（不列入本阶段）**：若未来重开“动态远方/旅途留影”能力，仅考虑接入生图模型生成**纯空镜水彩氛围背景或旅途明信片（绝不生含露缇人物 CG）**，贴合无晶状体高散光水彩视觉并缓存至存档，避免人物变脸与破坏水凝体物理边界。

---

## 二、 15 件外带信物（道具）现状体检

数据定义位于 [outings.ts](../../src/game/outings.ts#L105-L178)。按露缇当前感官基准（**无晶状体高散光「水彩晕染视觉」+ 全身胶质膜低频听/触 + 离子/以太味觉**）逐件核查：

| 目的地 | 方式 | `templateId` / 展示名 | 默认房（跨房可携） | 当前 `sensory` 描写 | 感官自洽体检 | 专属事件卡 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **法叶街** | solo | `caramel-cup` 法叶街的焦糖布丁 | `dining` | 浅杯里琥珀色的一层，轻碰就晃，有微甜的焦香 | ✅ 贴合 | ✅ `03-faye-street-amber` |
| **法叶街** | solo | `silver-spoon` 甜食铺的小银勺 | `dining` | 细柄末端凹下去，凉凉的表面盛着一小片光 | ✅ 贴合 | ❌ 无 |
| **法叶街** | solo | `lamp-prism` 橱窗的切面小棱镜 | `living`（`bedroom`） | 透明硬片转动时，墙角泛出游走的冷暖彩晕 | ✅ 已校准 | ✅ `19-prism-light-play` |
| **法叶街** | carry | `picture-leaf` 街边画家的折页绘本 | `living`（`bedroom`） | 薄片一层叠一层，展开时露出一块块颜色 | ✅ 贴合（色块感） | ✅ `20-painter-picture-leaf` |
| **法叶街** | carry | `market-bell` 午市的铜铃 | `office` | 垂着的小金属壳一动便发出清脆的短音 | ✅ 贴合 | ❌ 无 |
| **迷雾浅滩** | solo | `sand-glass` 海浪磨平的碎玻璃 | `office` | 半透明的淡色碎片，边缘摸起来很圆滑 | ✅ 贴合 | ❌ 无 |
| **迷雾浅滩** | solo | `shell-chime` 浅滩的贝壳风铃 | `pool`（`wetdeck`） | 一串浅色薄片轻碰，声音细细地散开 | ✅ 贴合 | ❌ 无 |
| **迷雾浅滩** | solo | `tide-mirror` 退潮后留下的水镜 | `office`（`wetdeck`） | 浅浅的亮面随视线一晃，映出反向的影子 | ⚠️ **视觉偏锐**：清晰“反向的影子”偏镜面成像，宜改为晃动光影/色晕 | ❌ 无 |
| **迷雾浅滩** | carry | `ether-sand` 外海带回的以太砂 | `support` | 松散微粒间有点点冷光，靠近时明暗交替 | ✅ 贴合 | ❌ 无 |
| **迷雾浅滩** | carry | `ocean-shell` 留着潮声的深湾螺 | `pool`（`wetdeck`） | 弯曲的硬壳有一个开口，凑近能听见很远的低响 | ✅ 极贴合低频听觉 | ❌ 无 |
| **研究所** | solo | `mimic-sample` 研究所的拟态样片 | `support` | 薄膜的轮廓随周围的颜色轻轻变化 | ⚠️ **视觉+重题**：偏轮廓辨识，且与培育柱四连卡题材接近 | ❌ 无 |
| **研究所** | solo | `clock-key` 值班钟的黄铜钥匙 | `office` | 金黄色的小件边缘有齿，转动时轻响一声 | ✅ 贴合触听觉 | ❌ 无 |
| **研究所** | solo | `sample-slide` 带刻度的样本玻片 | `office` | 窄而透明的片上，细线一格一格排列 | ❌ **明显冲突**：“一格一格细刻度线”超出无晶状体分辨率 | ❌ 无 |
| **研究所** | carry | `twin-sample` 观察井的双生样本 | `support` | 两团微亮的东西隔着薄壁相互闪动 | ⚠️ **题材略重**：与 `09-wild-gel-chorus`（双柱同步亮）意象相近 | ❌ 无 |
| **研究所** | carry | `field-scope` 屋顶的观天镜片 | `living`（`bedroom`） | 圆片边缘冰凉，透过去看，远处的亮点大了些 | ❌ **明显冲突**：光学望远成像与无晶状体散光视觉矛盾 | ❌ 无 |

### 道具侧三大待解问题
1. **视觉物理硬冲突修正**：`sample-slide`、`field-scope`、`tide-mirror` 需要决定是**重写感官切口**（如改成触觉刻痕/聚光光斑/晃动亮片），还是**替换成更契合露缇感官的新信物**（替换时须兼顾旧存档 `templateId` 兼容）。
2. **研究所样片去重**：`mimic-sample` 与 `twin-sample` 落在 `support` 培育区，和现有培育柱四连固定卡（`01 / 08 / 09 / 10`）存在题材挤压，需评估是做出明确差异化（例如非水凝体样本/研究所工程小物）还是改换道具。
3. **专属事件卡分布严重不均**：目前 3 张王牌信物卡全在法叶街（`caramel-cup` / `lamp-prism` / `picture-leaf`），迷雾浅滩（5 件）与研究所本部（5 件）均为 **0 专属事件卡**。

---

## 三、 事件卡库（29 张）与闲置资产现状

当前事件卡库共 29 张（22 固定 + 7 突发），其中 **21 张已审定定稿**（第一至第三大类 20 张固定卡 + `incidents/07-shore-salt-scale.md`），**尚余 8 张旧卡待终审**。

### 1. 8 张待审旧卡逐张体检

| 分类 | 文件 | 当前问题诊断 |
| :--- | :--- | :--- |
| 第四类（风物） | [04-ether-lamp-craft.md](../../events/fixed/04-ether-lamp-craft.md) 不烫手的辉光灯 | 正文残余 `ET1` 术语；缺 `## 现场背景` 与 `lore` 绑定；抓手偏平（仅“摸灯罩不烫手”） |
| 第四类（风物） | [05-fog-sea-ferry.md](../../events/fixed/05-fog-sea-ferry.md) 雾海彼岸的列车低鸣 | 已有现场背景与 `norrens/mist-sea`，但抓手偏氛围单薄；边界含粉红大象句（“不强迫露缇立刻产生离开的冲动”） |
| 突发事件 | [01-brief-blackout.md](../../events/incidents/01-brief-blackout.md) 沿岸电网短暂停电 | 缺 `## 现场背景`；含粉红大象句（“不演成危及生命的设备故障或惊慌事故”）；待定是否联动高压心事 |
| 突发事件 | [02-rain-moth-on-glass.md](../../events/incidents/02-rain-moth-on-glass.md) 窗外避雨的小光虫 | 缺 `## 现场背景`；含粉红大象句（“不必强行捉虫或赋予沉重寓意”）；需明确 `pool` 隔窗 vs `office` 窗外边界 |
| 突发事件 | [03-pipe-hum.md](../../events/incidents/03-pipe-hum.md) 循环管道低沉潮音 | 缺 `## 现场背景`；含粉红大象句（“绝不演成失控险情”）；底子很好，待定是否联动高压心事 |
| 突发事件 | [04-damp-notebook.md](../../events/incidents/04-damp-notebook.md) 被雾气晕开的墨痕 | 缺 `## 现场背景`；“凑近看清……酷似小小水母的蓝灰墨斑”偏精细识图，宜改为大块蓝灰晕渍互动 |
| 突发事件 | [05-quiet-mimicry.md](../../events/incidents/05-quiet-mimicry.md) 悄悄模仿的小动作 | **撞红线**：缺 `## 现场背景`；直接预设露缇独处照玻璃练习撑下巴/叹气、撞见后害羞发僵的性格剧本，且与视觉条件打架 |
| 突发事件 | [06-shallow-petals.md](../../events/incidents/06-shallow-petals.md) 飘进浅台的淡色花瓣 | 缺 `## 现场背景`；底子轻盈贴合，可补硬一点的动作抓手与季节感 |

### 2. 已就绪但尚未盘活的内容资产

- **NPC 纯黑剪影（5 枚已入库，仅用 1 枚）**：
  - ✅ `felinid`：已在 `11-felinid-mechanic.md` 登场；
  - ⏳ `vendor`（商贩/摊主）、`researcher`（研究所前辈）、`courier`（收发员）、`envoy`（联邦代表）：目前 0 出场，极适合统筹分配进「提箱同行三地活演」与「第四大类风物卡」。
- **世界书词条（已有内容但缺卡触发）**：
  - `norrens/market`、`norrens/shoal`：随提箱同行活演自动生效；
  - `nova/elmia`（艾尔米亚帝国工艺商货）、`nova/tudath`（神圣图沓教国）、`nova/arcadia`（阿尔卡迪亚联邦，目前仅在渔猫卡顺带点亮）、`nova/nova-geography-craft`（三国工艺对照）：适合在第四大类风物卡与新王牌信物卡中成体系带出。

---

## 四、 接下来的分阶段推进计划

坚持**「先逐块讨论拍板 → 再分阶段落代码与写卡 → 最后统一回归验收」**的节奏：

### 阶段 0 · 专题讨论与拍板

按依赖关系分成 4 个议题，逐个定案，不提前擅自改稿：

1. **议题一：提箱同行（`carry`）去留与边界（✅ 已拍板定案）**
   - **定案**：**现阶段不做提箱同行**（不改活演、不建新外出玩法、不触碰 `../koma-stage` 跨仓测试）；
   - 原挂在 `carry` 下的 6 件信物归属及前端入口收起/冻存方式，随议题二一并落定；
   - 玩家自发远方 Flag（如“雪山与火车”）的代偿与回收、以及 `FOG_SEA` 结局前置解耦，正式移交**结局系统专题**统筹考量。
2. **议题二：15 件外带信物逐件审定（👉 下一步进入）**
   - 拍板 `sample-slide`、`field-scope`、`tide-mirror`、`mimic-sample`、`twin-sample` 是微调感官描述还是替换新物件；
   - 拍板原 6 件 `carry` 信物（尤其已有王牌卡的 `picture-leaf` 折页绘本、以及 `ocean-shell` 深湾螺等）在现阶段不做提箱同行后的获取归属（如合流进独行采买池），以及**独行池集齐后再次独行的防重复掉落规则**（解决 S18 重复掉第二杯焦糖布丁）；
   - 从迷雾浅滩与研究所各挑出 **1～2 件**升格为王牌信物事件卡（与法叶街 3 张形成三地均衡）。
3. **议题三：第四大类「窗外世界与诺瓦大国风物」补全**
   - 拍板 `04-ether-lamp-craft.md` 重构抓手与 `05-fog-sea-ferry.md` 精修方案；
   - 拍板本大类新增几张大国风物 / NPC 来客 / 浅滩与研究所王牌信物卡，盘活 `courier / researcher / envoy / vendor` 与 `nova/*` 世界书。
4. **议题四：6 张旧突发事件卡统审**
   - 拍板 `05-quiet-mimicry.md` 的替换方案；
   - 统审 `01 / 02 / 03 / 04 / 06` 的双轨正文、硬抓手、去粉红大象，以及是否让 `01 / 03` 接入高压心事联动。

### 阶段 1 · 提箱同行收口与兜底文案清理（已降级为轻量收口）

- 不改提箱活演管线、不触碰 `../koma-stage`；
- 按议题二拍板结果决定是否隐藏前端提箱入口或冻结旧过场，仅清理 [outing-scenes.ts](../../src/game/outing-scenes.ts) 与其他离线/异常兜底里的第一人称「我」。

### 阶段 2 · 道具表定稿与事件卡库收尾（待议题二～四定案后实施）

- 更新 [outings.ts](../../src/game/outings.ts)（道具名、感官描述、`itemAliases` 旧档兼容映射、可携房间）；
- 重写并扩充 `events/fixed/` 第四类、王牌信物卡与 `events/incidents/01`～`06`，全部遵循「双轨正文 + `lore` 绑定 + 零术语 + 零粉红大象」规范；
- 同步更新 [event-director-system.md](event-director-system.md) 总览清单与 [tests/event-director.test.mjs](../../tests/event-director.test.mjs)、[tests/outings.test.mjs](../../tests/outings.test.mjs)。

### 阶段 3 · 全量构建、测试与 4312 实机验片

- 运行 `npm run build`（自动编译人设、事件库、运行时镜像与 `dist-koma/lutie.koma-app`）；
- 运行全量单测 `npm test`、独立包检验 `npm run verify:package`、`tests/koma-step2.test.mjs` 三端字节一致性与 `tests/koma-step3.test.mjs`；
- 重启本地 Koma Stage `4312`，实机验演新信物感官、防重复掉落与收尾事件卡。

---

## 五、 关键约束与跨仓风险备忘

1. **提箱同行接口的跨仓联调影响（重要）**：
   - 经排查，隔壁宿主仓的 4 个联调测试直接引用了 `departOuting / chooseOuting / completeOuting`：
     - `../koma-stage/tests/outings-ui.ts`
     - `../koma-stage/tests/next-run-fixture.ts`
     - `../koma-stage/tests/next-run-ui.ts`
     - `../koma-stage/tests/tides.test.ts`（检验退潮期拒绝 `carry`）
   - **已定案规避风险**：因现阶段不做提箱同行改造，后端保留 `departOuting / chooseOuting / completeOuting` 既有契约不变，本轮零破坏 `../koma-stage` 跨仓联调测试（若前端需暂隐藏入口，仅影响 UI 层或待议题二同步核对 `outings-ui.ts`）。
2. **旧存档与别名兼容**：
   - 任何被改名或调整的道具，必须在 `itemAliases` 保留旧展示名且保持旧存档 `templateId` 可安全加载（见 [save-v3.ts](../../src/game/save-v3.ts)）。
3. **既有硬边界不变**：
   - 严禁修改 5 个锁定 `agent-presence` 文件与提交 `characters/lutie/lutie-rig.psd`；
   - 所有新卡与兜底文案严守：露缇不自称「我」、零英文科研缩写、零粉红大象否定句、零未来许愿明牌 Flag、不写死露缇独处剧本。
4. **已登记但明确延后的跨专题项（本专题不顺手改动）**：
   - **结局系统专题（四大终极概念果实 + 私人远方 Flag 回收 + `FOG_SEA` 解耦）**：
     - 四大果实（`matureFruits`）重设计：不可达标即静默直给、不可同场齐爆，至少须走类似星蕾的酝酿与确认机制；
     - **纳入“开放叙事私人 Flag（如雪山、火车）回收”机制考量**：通过室内微缩代偿与退潮/终局尾声（含 `UNCLASSIFIED` 专属尾声与晶核封存）接住玩家自发演出的远方约定，避免因外景资产有限导致约定蒸发烂尾；
     - 同步解耦「放归迷雾海（`FOG_SEA`）」结局对 `shoal + carry` 提箱记录的硬前置；远期视觉扩展仅保留“纯空镜水彩氛围背景 / 旅途明信片按需生图（不画人物）”备选方向；
   - **前端心智星图「拧成麻花 / 蜘蛛网」拥堵、长虚线串星穿心与星域标题遮挡缓解**：留待前端星图视觉与布局专题统一治理；
   - **`koma-stage` 宿主侧 GM 上下文膨胀治理（`records[].stateDelta` 回声 / `memory.paths` 全量倾倒 / 历史旧快照折叠）**：留待后续跨仓联调优化专题。详见 [event-director-system.md](event-director-system.md) 第五节 C。
