# 三层事件导演系统与事件卡库总纲（v2.0 复盘基线）

> **当前状态**　已编译 29 张事件卡，包括 22 张固定事件和 7 张突发事件。其中 20 张固定事件和 1 张突发事件已审定，另有 8 张待终审。
>
> **适用范围**　`project-lutie` 作品层（严禁修改 `../koma-stage` 宿主仓与 5 个锁定 `agent-presence` 前端文件）
>
> **关联规划文档**：[提箱同行活演、外带信物与事件卡库收尾计划](outing-items-and-events-plan.md) · [露缇认知阶位与安全人设涌现方案](persona-emergence-and-cognitive-tier.md) · [凝润与认知负荷压力 · 外出博弈方案](cognitive-load-and-outing-gambit.md) · [提示词结构与调优边界](lutie-prompt-craft.md) · [世界书目录说明](../../lorebooks/README.md)

---

## 一、 系统架构：三层事件共治与 v2.0 底层升级

所有事件最终都经由 `GM → run_writer → Writer` 管线活演，**引擎只管筛牌、冷却、预告、自动开书与消费记账，绝不写死逐句对白**。

| 层级 | 定位 | 频次 / 冷却 | 重复规则 | 内容来源 |
| :--- | :--- | :--- | :--- | :--- |
| **1. 涌现事件** | 日常陪伴、独处画面、概念网待印证连线与自由互动的常态主体 | 约 **50%～60%** 切面 | 持续自由生长 | GM 读取 State VFS、记忆账本、认知状态与房间器物即兴发挥 |
| **2. 固定事件** | **作者构思的世界观切片、物种对照、共居作息抓点、王牌信物与工况首见** | 冷却 ≥ 2 切面（每季至多 1 张预告） | **跨周目唯一（存 `profile.seenEventIds`）**；专属里程碑（如 `first_solo`）按局路由 | `events/fixed/*.md` |
| **3. 突发事件** | **轻度打破日常惯性的海边突发维护与生活小波澜**（温柔克制，非灾难） | 冷却 ≥ 3 切面 | **周目内不重复（存 `run.seenIncidentIds`）**，下周目重洗 | `events/incidents/*.md` |

### v2.0 已落地的四项关键引擎升级
1. **双轨事件卡正文 + 自动点亮世界书**（[build-events.ts](../../scripts/build-events.ts)、[lorebooks.ts](../../src/koma-app/lorebooks.ts)、[text-pipeline.ts](../../src/koma-app/text-pipeline.ts)）：
   - Frontmatter 支持 `lore: [bookId/entryId, ...]`，构建期强校验每条词条存在且为 `activation: gm`；进场时自动点亮供 Writer 使用（仍经认知脱敏，观察窗低语绝不串入）。
   - 正文拆分 `## 现场背景（Writer 可见）` → 经 `sceneDialogueText` 直入现场槽位 `event-premise`；其余 `## 导演参考与演出边界` 仅作 GM 导演私有参考。
2. **双视角递物解耦 + 修复场内历史失忆**（[perception.ts](../../src/llm/perception.ts)）：
   - Yuma 亲手递出未认识信物时，演出侧明确区分「Yuma 已知名称」与「露缇当前仅见感官」；历史轮次与场记改用 `sceneDialogueText`，解决第 1 轮教名后第 2 轮被误抹成 `……` 的缺陷。
3. **三层禁术语护栏**（[cognition-guard.ts](../../src/llm/cognition-guard.ts)）：
   - 源头世界书与事件卡正文零英文缩写、零论文腔；GM 结算契约明文约定；代码层 `isJargonConcept()` 硬拦截所有主星/伴星/星线/温习词中的科研术语与代号。
4. **专属触发器护栏 & NPC 剪影规范**：
   - `trigger: first_solo` 由本局 `firstSolo === 'pending'` 调度，下一次进入任意可用房间时优先触发，跨季仍有效。
   - 仅当外出或事件卡明确安排外部来客时，使用 5 枚纯黑 ACGN 剪影（`researcher / courier / vendor / felinid / envoy`），离场以 `silhouette="none"` 将舞台交还两人。

---

## 二、 创作方法论与审稿铁律（复盘与后续写卡准绳）

这轮逐批重塑事件卡库，沉淀出 **8 条经实战验证的核心创作方法与考量点**：

1. **1 秒出画面 + 硬核可演抓手（拒绝纯氛围空壳）**
   - 凡是需要一百字科普才能解释“这是什么”的抽象意象一律淘汰；
   - 环境/日常卡绝不能只写“空气安静、光斑好看”的风景描写——**必须给出一件具体的异常、物件或动作冲突，让 Writer 和玩家 1 秒知道怎么接招**（例如 `tide` 潮涌从空泛“天花板水纹”重做为“灭掉的旧灯丝自己跟着水流闪 + 露缇伞盖微光被潮涌节拍带跑偏”；`still` 静水从“听翻书声”重做为“水泵骤停后胶质膜清晰听见 Yuma 的低频心跳与单滴水珠涟漪”）。
2. **以点概面：日常为壳，横向咬合物种生理/工艺/地理**
   - 跨周目唯一的固定卡绝不写成报菜名式的白开水日常，而是**用日常作息作外壳，钉死一枚能以点概面的小抓点**（例：例行检查扣住「无局部痛觉蹭出小白痕 + 掌心先捂暖冰凉玻棒」；日常喂食扣住「同桌两份截然不同的跨物种晚餐」；法叶街布丁扣住「诺伦斯以太软水 + 海藻凝露 + 慢炉薄焦糖露」既合硬核生理又有甜点店向往感）。
3. **舞台固定，反应涌现（绝不替露缇写死性格与独处剧本）**
   - 事件卡只搭起“此刻屋里正在发生什么具体生活场景与抓点”，**不预设露缇必须害羞、吐槽、吃醋或乖巧**——同一张检查卡或晚餐卡，C2 幼龄与 C5 成熟露缇自然会演出截然不同的灵气。
4. **严戒「粉红大象」+ 物理拆篇隔离剧透**
   - 已经讨论排除的方向，绝不用“不要写 XXX / 绝不剧透 YYY / 而非 ZZZ”写进事件卡或世界书（否定句会反向把 LLM 注意力钉死在禁区）；
   - 需要隐藏后期设定时用**物理拆篇**——例如把野生幽影水凝体 5～6 年回缩周期单独拆为 `nova/wild-umbragel-cycle`，仅由 W4 点亮，W1–W3 压根读不到。
5. **情感与时光刀法克制留白，绝不立明牌 Flag**
   - 时光/共居卡是盐不是主菜，整局 2～3 张点到为止；
   - 彻底禁止借露缇之口说出“以后还会长高吗 / 这一本以后也会写这么厚吗”这类许愿式明牌死亡问答，只呈现当下松弛好玩的共居实景，把余韵留给玩家走进 C7–8 时自己回味。
6. **「日常作息」与「突发维护」彻底分家**
   - 平日里本来就会做的常规生活（检查、喂食、公事回执、工况体验）归 `fixed/`；
   - 海边小屋偶发的维护状况与轻度波澜（短暂停电、管道共振、浅台潮盐渗入）一律归 `incidents/`，周目内不重复、下周目重洗。
7. **活灵活现的 NPC + 大陆地域真实感**
   - 用鲜活具体的访客与小人物承载诺瓦大陆生态，避免生搬硬套地域设定（例如诺伦斯西北海岸偏凉多雾，渔猫族原生于温暖东/南岸湿地，因此诺伦斯港口的渔猫技工是北上定居、怕冷爱裹厚领的外乡涉水技工）。
8. **世界书四层就近归类与零占用原则**
   - `habitat`（order 1，主书：本体生理、成长与观察舱）→ `norrens`（order 2：走几步能到/顺路带回的本地店铺、研究所与浅滩）→ `nova`（order 3：跨国宏观与大陆生态，全员 `activation: gm` 平时 0 占用）→ `memory`（order 4：动态记忆）。

---

## 三、 明确排除的方向（复盘避坑红线）

以下方向在多轮审定中已**明确否决并排除**，后续新增卡片或迭代时**不再走回头路**：

| 排除项 | 为什么排除 | 替代定案 |
| :--- | :--- | :--- |
| **写死「露缇自己一个人在干什么」及「成长性格剧本」的固定事件卡** | 不同认知阶位（`WebV3`）与养法长出的露缇差异极大（例如均衡相处、直球拆台或黏近护专属），把独处爱好或性格反应写死进固定卡会直接撞车、扼杀涌现感。 | 彻底交由普通开场的 AI 涌现 + [人设涌现与认知阶位方案](persona-emergence-and-cognitive-tier.md)（年份回归纯生理潜力，认知阶位由星图确定性实测，Tier 2 统一平衡 / Tier 3 采用均衡基线与双偏向）。 |
| **C7–8 晚年人工回收旧物伏笔的催泪固定卡（原候选 T5）** | 晚年退潮已有系统的失词、褪色与星图熄灭安静发力，硬塞“重翻旧页念不出词”的固定卡显得刻意按头催泪。 | 砍掉 T5，时光系列收束为 3 张当下轻快共居痕卡（`06 / 15 / 16`）。 |
| **借角色之口立「以后还会……吗」明牌 Flag** | 连续发问许愿未来会让玩家瞬间出戏，破坏前六年真实松弛的日常呼吸感。 | 全卡零未来许愿句，只写当下好玩实景。 |
| **外部作品 OC 互串与重口黑深残元素** | 破坏《光与水的孩子》清透温柔的独立世界观调性。 | 严禁引入外部 OC、专属旧地名、血疫/吸血鬼/阴郁猎奇元素。 |
| **生命系列硬塞魔法使（`Sorcerer`）与单写精灵卡** | 魔法使与露缇生命课题无直接关系；精灵仅保留为诺瓦正史存在，非本作焦点。 | 生命系列聚焦野生水凝体、渔猫地域生态、雾光藻与普通海鸟。 |
| **抽象折线记录纸 / 纸面蓝灰波线对比（原 `12-life-waves.md`）** | 脱离具体可感物件，强行用“起伏蓝线 vs 趴底灰线”讲零术语隐喻，实战极易演成电波猜哑谜与鸡汤循环。 | 直接移除，保持每张卡都有直观物理抓手；以太敏锐度由具象现象卡（如 `22-tide-rogue-glow.md` 灭灯自亮）自然承载。 |
| **深雾海“恐怖异变 / 失序怪物凝体”** | 意象过重、百字说不清画面，且偏惊悚失调。 | 改定为聚焦自然适应高以太水域的水生植物「雾光藻」（`13-mist-glow-algae.md`）。 |
| **野生水凝体的“有性排卵”或“史莱姆一分为二分裂”** | 违背无性繁殖设定或画面过于廉价模板化。 | 定锚为**纯单亲无性「落囊破壳」**（成年体落绿豆大透明小凝囊沉落石缝，破壳出指甲盖大发光幼体球，Yuma 像养鱼苗一样拿吸管分缸照料）。 |
| **地球普通重油蛋奶布丁逻辑 / 无脑爱吃人类碳水** | 违背水凝体无人类消化道、靠离子与以太感知的硬核生理。 | 确立双轨喂食：普通重油干硬人类甜食露缇不喜不碰；实验室清澈微矿营养冻为日常最对口正餐；法叶街招牌布丁以**诺伦斯以太软水 + 海藻凝露 + 慢炉薄焦糖露**制就，硬核且充满甜点店向往感。 |
| **无抓点的白开水日常玩耍 / 日常教学卡** | 与普通房间日常拉不开差距，白占跨周目固定卡名额。 | 直接转化为高含金量**王牌信物事件**（玩耍绑 `lamp-prism` 切面小棱镜，教学绑 `picture-leaf` 折页绘本）。 |
| **用 `soilGene` 推导性格 / 放权 GM 自由文本篡改人设** | `soilGene` 实为场地足迹权重（`40%` 场地 + `60%` 父母星），测不出互动态度；GM 自由改人设写崩一条即毁全周目。 | 淘汰 `soilGene` 性格推导；GM 仅在作者预设枚举里做复盘判断并维护中性事实小本本。 |

---

## 四、 当前事件卡库全景盘点（共 29 张：22 固定 + 7 突发）

### 1. 固定事件库 `events/fixed/`（22 张）

#### 第一大类 · 生命 & 原生种族（7 张 · ✅ 已审定落地）
| 文件 | ID / 标题 | 房间 / 年份 | 条件 / 自动点亮 | 定位 |
| :--- | :--- | :--- | :--- | :--- |
| [01-wild-gel-contrast.md](../../events/fixed/01-wild-gel-contrast.md) | `fixed-wild-gel-contrast` · 培育柱里的远亲 | `support` · `C2–3` | `water` / `nova/wild-umbragel` | 野生同源初对照 |
| [08-wild-gel-brood.md](../../events/fixed/08-wild-gel-brood.md) | `fixed-wild-gel-brood` · 玻璃吸管里的光籽苗 | `support` · `C2–4` | `water` / `nova/wild-umbragel, norrens/institute-hq` | 单亲无性落囊破壳 + 鱼苗式育苗 |
| [09-wild-gel-chorus.md](../../events/fixed/09-wild-gel-chorus.md) | `fixed-wild-gel-chorus` · 跟着水柱一起亮 | `support` · `C3–5` | `light` / `nova/wild-umbragel` | 双柱群体微光同步节拍 |
| [10-wild-gel-reset.md](../../events/fixed/10-wild-gel-reset.md) | `fixed-wild-gel-reset` · 缩回柱底的小光球 | `support` · `C4–6` | `nova/wild-umbragel, nova/wild-umbragel-cycle` | 野生 5–6 年自然回缩周期（物理拆篇） |
| [11-felinid-mechanic.md](../../events/fixed/11-felinid-mechanic.md) | `fixed-felinid-mechanic` · 带摇铃的渔猫技工 | `wetdeck, support` · `C3–5` | `nova/felinid, nova/arcadia` | NPC `felinid` 外乡涉水技工 + 地域生态 |
| [13-mist-glow-algae.md](../../events/fixed/13-mist-glow-algae.md) | `fixed-mist-glow-algae` · 瓶里的雾光藻 | `support, office` · `C4–6` | `mist, tide` / `nova/mist-sea-flora, norrens/mist-sea` | 深雾海高以太植物的自然适应 |
| [14-coastal-seabird.md](../../events/fixed/14-coastal-seabird.md) | `fixed-coastal-seabird` · 窗台抖水的普通海鸟 | `living, bedroom` · `C2–5` | `nova/ether-basics` | 寻常陆海鸟类与以太生命对照 |

#### 第二大类 · 时光刻度与共居痕（3 张 · ✅ 已审定落地）
| 文件 | ID / 标题 | 房间 / 年份 | 自动点亮 | 定位（零明牌 Flag） |
| :--- | :--- | :--- | :--- | :--- |
| [06-old-field-sketch.md](../../events/fixed/06-old-field-sketch.md) | `fixed-old-field-sketch` · 夹在旧页里的幼体素描 | `office, bedroom` · `C3–5` | `habitat/early-years` | 翻出 Yuma 十六岁笨拙画技黑历史 |
| [15-new-field-notebook.md](../../events/fixed/15-new-field-notebook.md) | `fixed-new-field-notebook` · 换新的观测本 | `office, dining` · `C4–6` | `habitat/early-years` | 写满卷边旧本 × 崭新空白本的生活厚度 |
| [16-doorframe-pencil-marks.md](../../events/fixed/16-doorframe-pencil-marks.md) | `fixed-doorframe-pencil-marks` · 门框边的浅铅笔杠 | `living, bedroom` · `C3–5` | `habitat/early-years` | 贴门框踮脚拌嘴“伞盖算不算身高” |

#### 第三大类 · 共居真日常 × 硬核喂食 × 王牌信物 × 三工况切换 × 初次独行（10 张 · ✅ 已审定落地）
| 文件 | ID / 标题 | 房间 / 年份 | 条件 / 自动点亮 | 定位 |
| :--- | :--- | :--- | :--- | :--- |
| [02-institute-letter.md](../../events/fixed/02-institute-letter.md) | `fixed-institute-letter` · 牛皮纸信背面的便签 | `office` · `C2–5` | `norrens/institute-hq` | 正面蓝印公文 × 背面暖心手写批注 |
| [17-unnoticed-scuff.md](../../events/fixed/17-unnoticed-scuff.md) | `fixed-unnoticed-scuff` · 没发觉的小白痕 | `wetdeck, office` · `C2–5` | `touch` | 例行检查：无痛觉小白痕 + 掌心捂暖玻棒 |
| [18-two-dinners.md](../../events/fixed/18-two-dinners.md) | `fixed-two-dinners` · 同桌的两份晚餐 | `dining` · `C2–5` | `habitat/diet-taste` | 人类热食 × 实验室清澈营养冻跨物种对照 |
| [03-faye-street-amber.md](../../events/fixed/03-faye-street-amber.md) | `fixed-faye-street-amber` · 法叶街的甜食纸袋 | `dining` · `C2–6` | `caramel-cup` / `norrens/faye-sweets, habitat/diet-taste` | 诺伦斯软水凝露焦糖布丁与甜点店向往感 |
| [19-prism-light-play.md](../../events/fixed/19-prism-light-play.md) | `fixed-prism-light-play` · 切面小棱镜与捉光游戏 | `living, bedroom` · `C2–6` | `lamp-prism` | 日常玩耍转信物：眼斑捕捉连续游走的冷暖彩晕与掌背捉光 |
| [20-painter-picture-leaf.md](../../events/fixed/20-painter-picture-leaf.md) | `fixed-painter-picture-leaf` · 折页绘本里的远方白雪 | `living, bedroom` · `C2–6` | `picture-leaf` / `nova/nova-geography-craft` | 日常教学转信物：手绘折页推开诺瓦画卷 |
| [21-mist-window-canvas.md](../../events/fixed/21-mist-window-canvas.md) | `fixed-mist-window-canvas` · 雾玻璃上的透明画板 | `living, bedroom, dining` · `C2–6` | `air: [mist]` | 润雾工况：雾窗划缝画画 + 岸上久玩不发紧 |
| [22-tide-rogue-glow.md](../../events/fixed/22-tide-rogue-glow.md) | `fixed-tide-rogue-glow` · 被水流带跑偏的微光 | `pool, wetdeck, living` · `C2–6` | `air: [tide]` / `nova/ether-basics` | 潮涌工况：灭灯自亮 + 伞盖微光被节拍带跑偏 |
| [23-still-water-heartbeat.md](../../events/fixed/23-still-water-heartbeat.md) | `fixed-still-water-heartbeat` · 水泵停歇后的心跳声 | `pool, bedroom, living` · `C2–6` | `air: [still]` | 静水工况：低鸣骤收 + 低频心跳与单滴大涟漪 |
| [24-first-solo-return.md](../../events/fixed/24-first-solo-return.md) | `fixed-first-solo-return` · 门重新打开的时候 | 全 7 房 · `C2–8` | `trigger: first_solo` | 初次独行归来必演重逢安抚 + 顺势衔接带回信物 |

#### 第四大类 · 窗外世界与诺瓦大国风物（2 张旧卡 · ⏳ 待审定扩充）
| 文件 | ID / 标题 | 现状说明 |
| :--- | :--- | :--- |
| [04-ether-lamp-craft.md](../../events/fixed/04-ether-lamp-craft.md) | `fixed-ether-lamp-craft` · 不烫手的辉光灯 | ⏳ **旧版待重构**：正文仍残余 `ET1` 缩写术语、缺 `## 现场背景` 与 `lore` 绑定 |
| [05-fog-sea-ferry.md](../../events/fixed/05-fog-sea-ferry.md) | `fixed-fog-sea-ferry` · 雾海彼岸的列车低鸣 | ⏳ 已先接入 `norrens/mist-sea` 与 `## 现场背景`，待归入本大类统审抓手与粉红大象 |

### 2. 突发事件库 `events/incidents/`（7 张）
| 文件 | ID / 标题 | 现状说明 |
| :--- | :--- | :--- |
| [07-shore-salt-scale.md](../../events/incidents/07-shore-salt-scale.md) | `incident-shore-salt-scale` · 石阶上的浅白潮盐 | ✅ **已由原 F7 迁入并定稿**（突发维护代表作，已补现场背景、清粉红大象） |
| [01-brief-blackout.md](../../events/incidents/01-brief-blackout.md) | `incident-brief-blackout` · 沿岸电网短暂停电 | ⏳ 旧版待审（补 `## 现场背景`、评估与未消化高压概念联动） |
| [02-rain-moth-on-glass.md](../../events/incidents/02-rain-moth-on-glass.md) | `incident-rain-moth-on-glass` · 窗外避雨的小光虫 | ⏳ 旧版待审 |
| [03-pipe-hum.md](../../events/incidents/03-pipe-hum.md) | `incident-pipe-hum` · 循环管道低沉潮音 | ⏳ 旧版待审（突发维护，评估与未消化高压概念联动） |
| [04-damp-notebook.md](../../events/incidents/04-damp-notebook.md) | `incident-damp-notebook` · 被雾气晕开的墨痕 | ⏳ 旧版待审 |
| [05-quiet-mimicry.md](../../events/incidents/05-quiet-mimicry.md) | `incident-quiet-mimicry` · 悄悄模仿的小动作 | ⏳ 旧版待审（需重点核查是否与“不写死露缇独处剧本”红线冲突，决定改抓手或替换） |
| [06-shallow-petals.md](../../events/incidents/06-shallow-petals.md) | `incident-shallow-petals` · 飘进浅台的淡色花瓣 | ⏳ 旧版待审 |

---

## 五、 接下来需要补全的待办事项清单

> 完整勘探、写死场景排查、15 件道具逐件体检与分阶段改造方案，已独立收编至 [提箱同行活演、外带信物与事件卡库收尾 · 现状与计划](outing-items-and-events-plan.md)。

### A. 事件卡库内容收尾（近期直接推进）
1. **审定并扩充第四大类「窗外世界与诺瓦大国风物」**：
   - 重写 [04-ether-lamp-craft.md](../../events/fixed/04-ether-lamp-craft.md)（彻底清除 `ET1` 缩写、接入 `nova/nova-geography-craft` 等词条、升级可演抓手）；
   - 复核 [05-fog-sea-ferry.md](../../events/fixed/05-fog-sea-ferry.md)；
   - 拍板是否补充 2～3 张大国风物与活客 NPC 卡（盘活尚未登场的剪影：`courier` 研究所收发员 / `researcher` 研究所前辈 / `envoy` 联邦工程代表，以及是否追加深湾螺 / 值班钟铜钥匙 / 屋顶观天镜片等备选王牌信物卡）。
2. **统审 6 张旧突发事件卡（`events/incidents/01`～`06`）**：
   - 统一补齐 `## 现场背景（Writer 可见）`、扫除粉红大象、确认抓手可演性；
   - 重点复核 `05-quiet-mimicry.md` 是否越界预设了露缇独处反应，必要时改写或替换为更干净的海边突发小状况；
   - 标注哪几张突发维护/惊吓适合在后续接入「未消化高压概念」。
3. **内容库全量验收与提交**：
   - 跑通 `node scripts/build-events.ts && npm run build && npm test && npm run verify:package`；
   - 核查 5 个锁定前端文件与 `../koma-stage` 为零 diff、排除 `characters/lutie/lutie-rig.psd` 后做本地提交，并提醒重启 Koma Stage 加载最新独立包。

### B. 已接入的系统与后续美术排期
1. **认知阶位解耦与安全人设涌现**（详规见 [persona-emergence-and-cognitive-tier.md](persona-emergence-and-cognitive-tier.md)）：
   - Phase 1–5：年份词条纯生理化 + `computeCognitiveTier` 4 阶实测 + `胶质膜与眼斑.md` 松绑 + Tier 2 统一平衡 / Tier 3 默认均衡 `none`，仅在相邻两季同向时定型为 `candid` 或 `clingy` + 分阶对白示例 + GM 季末提案与分幕记忆。
   - Phase 6（美术就绪后）：接入 `pout / deadpan` 两组微进攻表情部件。
2. **凝润与认知负荷压力系统 & 外出博弈**（详规见 [cognitive-load-and-outing-gambit.md](cognitive-load-and-outing-gambit.md)）：
   - 星图与心事决定底压。系统自动解锁仅计底压，当场互动产生的星图增量才计入瞬时浮压。初次独行重逢优先于工况首切与信物事件。
   - C3–6 完成重逢且在房间认出至少一件外带信物后，便携黄铜水箱开放 `carry`。重逢、安抚与认物分别记账。

### C. 已识别但暂缓修改的跨专题待办（留待后续统一拍板）
1. **结局系统专题（四大终极果实重设计 × 私人远方 Flag 回收 × 提箱前置解耦）**：
   - **四大果实现状问题（2026-12-18 实测复现）**：[loops.ts](../../src/game/loops.ts#L142-L164) 的 `matureFruits` 第 1–3 年锁门、第 4 年放开后只要单轴累加分 `≥ 12` 即无节流静默产出，导致进入第 4 年首场（`slice 15`）直接**四果齐爆**（实测四轴得分 `54.79 / 49.75 / 23.03 / 23.00`），瞬间拉高底压并造成认知阶位跳级；同时果实只调用 `birthStar` 未建连线、沦为孤星，且 `identity` 后端命名「自我」与前端 [catalog.ts](../../src/game/catalog.ts#L164)「我是谁」不一致。
   - **已拍板底线（四大果实）**：绝不能达成数值条件就静默直接塞进星图、更不可同场齐爆；至少须改造为类似**星蕾（Bud）的酝酿 → 倾听/确认（或专属演绎事件）**机制，同步厘清其与母星的连线/牵引方式并统一 `identity` 命名。
   - **纳入考量：开放叙事私人 Flag 回收与提箱同行退场（2026-12-18 明确论断）**：
     - 现阶段正式**不做提箱同行**（详见 [outing-items-and-events-plan.md](outing-items-and-events-plan.md) 1.3 节）：固定外景清单无法承接玩家在活演中自发立下的远方承诺（如实机存档中的「雪山与火车」），平替成单场活演也只沦为换皮事件卡；
     - 结局专题须重点设计**“玩家私人远方 Flag 的室内代偿与终局回收”**（在退潮期、终局尾声 `UNCLASSIFIED` 或晶核封存中真正接住玩家演出的约定，把受限容器去不了远方的遗憾转化为核心情感收束，而非系统失忆导致的烂尾）；
     - 同步重定 [endings.ts](../../src/game/endings.ts#L101-L102) 中「放归迷雾海（`FOG_SEA`）」原硬依赖 `shoal + carry` 提箱记录的解锁条件；若远期引入生图模型，仅限**无人物纯空镜水彩氛围背景或旅途明信片**（贴合无晶状体水彩视觉并存档缓存），绝不实时生含露缇人物 CG。
2. **前端心智星图「拧成麻花 / 蜘蛛网」拥堵缓解 —— 归入「前端星图视觉与布局专题」**：
   - **现状问题（2026-12-18 实测，切面 15 → 切面 19 持续恶化）**：
     - **核心区拧成麻花**：行至第 4 年中段（19 颗主星 / 43+ 条边）时，中央高频枢纽星（`水 / 玻璃 / 隔窗回响 / 光 / 痛 / 触碰 / 暖意 / 安稳 / 鼓点`）高度挤在画面中央约 35% 区域内，多条同向与交叉弧线叠成毛线团/麻花，肉眼难以区分端到端归属；而右下（`我是谁`）、左下（`名字 / 绘本`）、右上（`人群`）周边大面积留白，整体空间利用严重失衡；
     - **长虚线串星穿心**：多条跨区待印证虚线直接横穿其他主星外圈或核心（如切面 19 实机截图里 `布丁 — 暖意` 虚线连续串过 `水 / 痛 / 触碰`，`名字 — 触碰` 虚线穿过 `依恋`，`光 — 我是谁` 斜穿半屏，`痛 — 玻璃` 陷在密集弧线中央）；
     - **孤星钉死 & 标题被遮挡**：无连线节点（`peers.length === 0`）会被 [web-layout.js](../../prototype/js/web-layout.js#L63) 跳过排布（如早期 `边界` 原地压住虚线中点）；顶部星体与密集弧线直接盖住背景星域标题（`远方` 压住 `II · 人间烟火`，`光` 与连线遮住 `I · 水域本能`）。
   - **后续治理方向**：协同排查**视觉降噪与层次分流**（默认压暗/半透明非焦点连线，悬停或选中主星时高亮其一跳邻域并弱化无关边）、**排布与避障重构**（加大高阶枢纽星的斥力与外张舒展度以利用四周空域、对孤立节点与跨区长虚线增加绕星/避障曲线、星域标题层防重叠或动态让位）以及**连线产出节奏**（评估是否对高度密集枢纽星限制重复建边密度）。
3. **`koma-stage` 宿主侧 GM 上下文膨胀深度治理 —— 绑定「宿主联调优化专题」**：
   - **现状问题（2026-12-18 观测 7 实测）**：S15 经 `native_tail` 压到 `13.4k` tokens 后，仅 4 个切面（S15 → S19）又飙回 `117.1k` tokens（场均净增 ~2.6 万 tokens），高水位叠加中转波动在 S19 触发 300s 超时。作品层已先完成 `可升职候选` 与 `inspect_stars` 瘦身（减幅 69%–97%），但剩余最大出血点位于 `../koma-stage` 宿主侧：`records[].stateDelta` 重复回倒 GM 刚改完的完整 `before + after` 节点 JSON（单场 ~1.6 万字符）、`memory.paths` 每场全量倾倒百余条 `/graph/satellites/*` 路径、持久历史不折叠已过期旧轮次快照。
   - **后续治理方向**：待获跨仓授权后，在宿主侧对 GM 自身 mutation 回声去重/摘要化、按需检索 `memory.paths`，并对历史旧轮次的过期快照与工具回执做折叠或下调自动压缩水位。
