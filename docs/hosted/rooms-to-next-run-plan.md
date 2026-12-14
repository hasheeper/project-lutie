# Lutie Hosted 接入计划 · 从多场地到第二周目

2026-12-13 · §2 四项玩法口径、新房参数、跨房信物、02 站位与声场、六槽以及 §1.3 三项修复已批准。五个切片均由作品实现，Koma Stage 仅更新测试。§1 与各切片中的原始勘探记录以 Lutie `5c9d8e2`、Koma Stage `f0ef772` 当时的工作区为准。切片 1～5 实施结果见 §4。[集成路线图](integration-roadmap.md) · [适配总案](lutie-adapter.md)

**切片 1 已接通四个分区、七个房间。** 默认静水工况下，连续三次餐厨相处后，第 8 切面凝润为 0，可以选择主水池补满，第 9 切面重新进入生活区。浅水平台和卧室分别拥有独立的行动、相处记录和回放。

| 交付项 | 当前实际进度 | 何时算完成 |
| --- | --- | --- |
| 其他房间与外出 | 七个房间与六条外出路线已完成 Hosted 整季回归。空间调度展示三地实景，独行留窗，提箱同行按目的地切景。 | 六条路线各取得一件信物。法叶街布丁已验证取得、携入餐厨、认识与后续 Writer 投影。 |
| 晚年、终局与多周目 | 同一分支从新档连续跑完两周目，累计 76 个常规切面、20 次退潮、2 次归档。五种正史与野史另有独立终局样本覆盖。 | 已验证非空凝晶、摇篮继承、三件仪器、苏醒与重逢、档案回放、六槽双向读写与周目起点重置。 |

## 1. 施工前实测与代码证据

### 1.1 进度会在哪里中断

使用已有作品包的 `modelSamples` 在内存调用 `dispatch → projectWriter / 工具 → apply → state.parse`。每季进餐厨、开场、主动合书、结算、读完末页、开星图、换季。下表为每次进场前的凝润，最后一个数对应首次拒绝进场。

| 固定工况 | 从第 5 切面起的凝润 | 首次无法进餐厨 | 此时引擎允许回池 |
| --- | --- | --- | --- |
| 静水恒温（默认） | 100 → 73 → 34 → 0 | 第 8 切面 | 是 |
| 漫雾同居 | 100 → 91 → 78 → 65 → 52 → 40 → 23 → 10 | 第 12 切面 | 是 |
| 以太潮汐 | 100 → 82 → 56 → 30 → 4 | 第 9 切面 | 是 |

餐厨和客厅要求凝润上限至少 85、当前凝润大于 20。工况切换本身无法补水。地图在确认前拦住其他行动，服务端又在 Cycle 07 起拒绝餐厨。即使给足凝润，第 33 切面仍会中断。[进场检查](../../prototype/js/v3-play.js#L108) · [行动消耗](../../src/game/action-cost.ts#L9) · [Hosted 入口](../../src/koma-app/game-actions.ts#L36)

### 1.2 现有能力和缺口

| 路径 | 已经可复用 | Hosted 断点 |
| --- | --- | --- |
| 地图与进场 | 01 水域和 04 生活区分别有浅水平台、卧室的预览入口。04 已支持客厅和餐厨行动切换。 | 进场、预载、恢复镜头均写死 `dining`。本次用 V3 已登记的五个房间和六种外出分别生成剧场状态，只有餐厨的 `chamber.turn` 有值。浅水平台、卧室尚无独立行动，需补测。[地图](../../prototype/js/console-map.js#L306) · [投影](../../src/koma-app/server-entry.ts#L64) · [读取端](../../prototype/js/shell.js#L17) |
| 导演与抽屉 | 现有弹性串行、装配台、单场分幕卡、重试与重演可沿用。 | 开场任务、Writer 当轮输入、脚本地点、玩家动作、子区标题、词条点亮和场记权限均绑定餐厨。改命令名还会影响超时、取消入场和旧分支重演。[导演](../../src/koma-app/director.ts#L159) · [抽屉词表](../../src/koma-app/inspector.ts#L5) · [加载与恢复](../../prototype/js/hosted-flow.js#L1) · [桥接超时](../../src/hosted/bridge-client.ts#L209) |
| 外出与信物 | 三地 × 两模式、15 个信物模板、摆放坐标和相处记忆均已有。逐一用 V3 选首项，六条都能入库、换季、读回。 | 独立版在线模式也用本地外出底本。Hosted 当前把所有选项送给 `respondDining`，末页一律等待 `closingDecisionId`，本地剧本没有这笔 GM 决定。[独立版分流](../../prototype/js/season-flow.js#L5) · [底本](../../src/game/outing-scenes.ts#L52) · [剧场](../../prototype/js/theatre.js#L590) |
| 晚年与特殊事件 | HUD 已提供 `decay`、`reviewAvailable`、`buds`、`cradle`、`instruments`。星图已有交互与动效。 | 温习、倾听、重逢、领取仍跳到未开放提示。第 42 切面的场内提箱回望在 Hosted 被隐藏。桥只发 `commit / replace`，退潮与苏醒动效缺少引擎差分。[入口](../../prototype/js/v3-play.js#L198) · [回望](../../prototype/js/theatre.js#L560) · [差分](../../src/game/view-v3.ts#L120) · [桥](../../src/hosted/bridge-client.ts#L148) |
| 终局与跨局 | 在内存用 V3 从 5 走到 42，得到 38 条历史、10 次退潮。引擎空封后，向作品包发送 `nextRun({ coreIds: [] })`，返回第 2 周目、第 5 切面、`runStart: true`。 | `finale-folio.js` 用 `!game.hosted` 禁用封存，提交依赖本地 `game.update`。Hosted 还缺待封存恢复、尾声演出、归档批注。已封存的存档摘要仍显示「观察窗」。[封存与摇篮](../../prototype/js/finale-folio.js#L55) · [生命周期命令](../../src/koma-app/server-entry.ts#L190) |

已有浏览器测试分别预置了外出归来的状态和已封存的摇篮存档，覆盖了后半段。验收还需要从地图点击出发、从最后一潮亲手封存。[外出预置](../../../koma-stage/tests/ecology.ts#L17) · [终局预置](../../../koma-stage/tests/observation.ts#L42)

### 1.3 三个需要单独修复的边界

1. **尾声手动合书会卡住。** 同一份尾声开场与收尾，在内存分别走普通选项和 `closeSceneWithResponse`。两份存档均可读回，补入同一批注后，前者进入 `summary`，后者仍在 `theatre`。显式合书将结果存入 `script.exitChoice`，而 `finishEndingScene` 只索引 `choices[turn.choice]`。应统一用已有的 `sceneSelection` 读取。[写入](../../src/game/engine-v3.ts#L244) · [选择解析](../../src/game/scenes-v3.ts#L62) · [归档](../../src/game/endings.ts#L193)
2. **晶核苏醒可能漏记既视感。** 用摇篮样本命中「水」与「玻璃」锚点，普通晶核能苏醒，但多轮 `SceneResponse` 路径没有记录 `turn.resonance`，`usedAnchors` 仍为空。固定底本走了另一条会调用 `prepareResonance` 的路径。应在在线场结算确定真实焦点后复用锚点判定，验证旧梦与消费记录各一次。[回应](../../src/game/engine-v3.ts#L214) · [共鸣规则](../../src/game/profile-v3.ts#L92)
3. **新开局可能混合两个周目的状态。** 样本从第 7 周目进入第 8 周目，再于未终局时执行 `newObservation`，结果为第 1 周目、保留 5 枚旧晶核、可领仪器从 1 件变为 0 件。当前代码只替换 `profile`，新 `run` 已按空档初始化。应按同一份档案计算周目编号、摇篮与仪器资格，并检查晶核 ID 冲突。[开局处理](../../src/koma-app/server-entry.ts#L198) · [周目初始化](../../src/game/engine-v3.ts#L30)

## 2. 已批准的玩法口径

下列四项按现行 V3 和回归用例执行。[设计总纲第六节](../design/游戏全案设计总纲（v3.0）.md#L115) · [后续取舍记录](../archive/llm-baseline-plan.md#L15) · [在线规则测试](../../tests/phase-zero.test.mjs#L247)

| 议题 | 执行口径 |
| --- | --- |
| 晚年成长 | 沿用在线逆潮规则。基础灵感与结转归零，GM 显式奖励、升职奖励、有效连线、星蕾和重逢继续按引擎裁定。预告随图变化重算，十潮照常扣点。实测在第 32、33 切面的季末分别提交有效星蕾和 2 点奖励，下一季均可预约。 |
| 结局范围 | 按当前可达的五个正史舞台加野史交付。保留研究所外出，旧档「献给诺伦斯」可重播。第 3、5、7 年研究所回函及新触发 `NORLENS` 已在独立版退役。[路由](../../src/game/endings.ts#L93) · [旧档兼容](../../src/game/save-v3.ts#L391) |
| 外出与抽屉 | 独行、提箱均采用已有本地剧本及固定信物池。游戏内保留完整演出和回放，主区在外出结算后只记一条结果，季末 GM 读取本季经历。选择地点、切镜头、翻页、领取和温习只更新必要状态。 |
| 周目与开局 | 同一分支用 `nextRun` 继承档案并更新周目起点。标题「新开局」另建开局，未封存时从本周目起点初始化，已封存时沿用空槽进入下一周目的语义。独立新存档使用空档案。跨分支按所选检查点还原。 |

## 3. 分五步实施

### 切片 1 · 四个分区、七个房间共用演出链

地图沿用四个分区，01 区可选两间，04 区可选三间。沿用现有资源键 `wetdeck` 和 `bedroom`。地图旧称「亲水平台」对应浅水平台，旧档中的 `pool` 仍指原水域行动。[场景资源](../../prototype/js/scene-backgrounds.js#L1) · [地图选区](../../prototype/js/rooms.js#L38) · [现有房间类型](../../src/game/state.ts#L17)

| 地图分区 | 房间 | 行动 ID | 当前状态与接入内容 |
| --- | --- | --- | --- |
| 01 | 主水池（水域） | `pool` | 已有回池行动，接通补水、泄压与主观察舱镜头 |
| 01 | **浅水平台** | `wetdeck` | 已有[平台背景](../../references/game-hud/backgrounds/room-wetdeck.webp)，新增独立行动、平台镜头和场地词条 |
| 02 | 错层观察室 | `office` | 已有行动，需修正为露缇与 Yuma 同在室内、可直接接触的相处场景 |
| 03 | 维生与培育区 | `support` | 已有行动，接通培育区镜头与场内互动 |
| 04 | 客厅 | `living` | 已有行动，接通客厅演出与生活区切换 |
| 04 | 餐厨 | `dining` | Hosted 已可演，作为共用链路与旧档回归基准 |
| 04 | **卧室** | `bedroom` | 已有[卧室背景](../../references/game-hud/backgrounds/room-bedroom.webp)，新增独立行动、卧室镜头和场地词条 |

#### 错层观察室与默认观察窗的站位（已确认）

两种场景中 Yuma 都在错层观察室。区别在于露缇位于玻璃哪一侧。默认观察窗是日常视角，七个房间中计入的是 02 错层观察室。[设计总纲](../design/游戏全案设计总纲（v3.0）.md#L89)

| 入口 | Yuma 的位置 | 露缇的位置 | 互动与投影 |
| --- | --- | --- | --- |
| 默认观察窗、观察窗低语 `window` | 错层观察室内 | 水池中，玻璃另一侧 | 隔窗交流，可触发贴窗表现。低语沿用轻量调用，单独低语不消耗切面 |
| 地图选择 02 错层观察室 `office` | 错层观察室内 | 已离水，与 Yuma 同在室内 | 两人处于玻璃同一侧，可以直接接触、递交物品。观察窗朝向水池，作为房间背景。按普通房间完成相处与结算 |

**现有实现的冲突与切片 1 修正项**

- **地图和演出。** 当前地图将 02 描述为隔窗对望，场景切换还会在 `office` 下隐藏露缇。接入时让室内立绘可见，进场、重挂、存读与回放使用同一室内站位。回到默认观察窗时恢复水中站位。[地图说明](../../prototype/js/console-map.js#L35) · [角色显隐](../../prototype/js/shore.js#L51)
- **世界书与上下文。** 现有 `office` 词条和场景投影都将露缇放在池内。分别按上表核对 `office` 与 `window` 词条、GM 场地事实和 Writer 实发内容。普通观察室相处只激活 `office` 场地词条，默认低语只激活 `window` 场地词条。玻璃作为场景设施或星图焦点，不能据此推断两人隔窗。[观察室词条](<../../lorebooks/habitat/观察舱分区/02 错层观察室/水面以下的观察位.md>) · [观察窗词条](<../../lorebooks/habitat/观察舱分区/01 观察窗/窗边的水纹.md>) · [场景投影](../../src/llm/context.ts#L14) · [世界书路由](../../src/koma-app/lorebooks.ts#L7)
- **本地底本与回归。** 独立版首访脚本、部分后续片段及首访测试仍沿用隔窗设定。核对首次、再次进入和本地兜底，修正依赖两人分处玻璃两侧的内容与断言。保留旧档已记录的演出原文。[首访](../../src/game/scripts.ts#L4) · [后续片段](../../src/game/studies.ts#L100) · [首访断言](../../tests/v3-run.test.mjs#L416)

**专项验收**　同一存档走「默认观察窗低语 → 进入 02 同室相处 → 场中存读 → 结算后回到默认观察窗 → 回放 02」。逐步核对露缇的站位、双方能否直接接触、场地词条与实际送模文本。另测晚年 `wane-*` 接管演出时按实际窗景投影，原定行程单独记录。[晚年镜头用例](../../tests/llm-m3.test.mjs#L93)

#### 02 的动作、声音与晚年开放条件

| 核查点 | 实码结论与施工要求 |
| --- | --- |
| GM 与 Writer | `SKILL.md` 只以餐厨示例说明物理条件。`roomVoice` 四行均为通用声线，Hosted 取前三行。两者沿用原稿。把双方位置交给场地投影，修正 `roomScenes.office`、世界书和地图。`performanceMatrix` 第 70 行仍把两种场景都列为可贴窗，装配时按实际场景提供可用通道，示例中的餐厨事实只适用于示例。[任务书](../../src/koma-app/SKILL.md#L4) · [声线](../../src/llm/prompts.ts#L244) · [动作矩阵](../../src/llm/prompts.ts#L70) · [Hosted 组装](../../src/koma-app/text-pipeline.ts#L62) |
| 贴掌与点击 | `tap` 是 Rig 指针触发器。模型的 14 种表情与 `BODY_CUES` 中均无此键，贴窗经 `glass → glassTouch → glass_touch` 传递。Codec 目前只检查布尔值。新生成的同室场景在解析后、保存前清零贴窗效果，转场清理残留手势。保留正常表情、点击和脉冲。隔窗敲击按当前窗景启用，复核 `main.js` 对 02 的指针早退及视差例外。[白名单](../../src/game/providers.ts#L22) · [解析](../../src/llm/codec.ts#L50) · [贴窗](../../prototype/js/rig-host.js#L35) · [点击](../../prototype/js/rig-host.js#L258) · [指针](../../prototype/js/main.js#L101) |
| Koma Sound | `Shore.set` 写入或删除 `data-room`，声音桥监听该属性。实测 `soundSpace` 对 `office` 返回 `shore_other`，回窗清空房间键后返回 `window`。默认语音低通 18,000 → 1,150 Hz，窗格通道增益 0 → 0.13。室内仍有少量混响。验收进场、读档、退出和回放时的属性与快照，核对实际频率受宏参数及平滑过渡的影响。[切景](../../prototype/js/shore.js#L49) · [路由](../../src/audio/lutie-bridge.ts#L53) · [监听](../../src/audio/lutie-bridge.ts#L374) · [快照](../../src/audio/recipes/lutie.v1.json#L55) · [混音](../../src/audio/core/engine.ts#L241) |
| 干燥办公区 | 02 的 `need=55, hyd=-10, press=+8, shore=false`。现行 `shore` 同时控制当前凝润门槛和微雾座，画面另由 `data-place` 决定。第 34、35 切面上限 70、55，04 需要 85，02 仍可选。第 36 切面上限 40，02 关闭。实测即使当前凝润为 0，34、35 仍允许选 02。保留原数值，普通同室镜头按离水表现，晚年受 `wane-*` 接管时按实际窗景呈现。[阈值](../../src/game/state.ts#L199) · [进场规则](../../src/game/action-cost.ts#L15) · [晚年用例](../../tests/v3-run.test.mjs#L190) |

**离水表现与进场资格分开判定。** 地图 `office` 缺 `ashore`，老转场按此回窗。V3 另走 `depart` 分支。两处均应按实际镜头选择室内背景，保留数值侧 `shore=false`。进 02 时使 `glassTouch=false` 同时作用于剧场和 Writer 阅读块，核验指针触碰与玻璃敲击音分流。回窗再启用贴掌。第 34–35 切面可选 02，现行 `wane-*` 会接管为窗景，验收分别记录选区、入场费用和实际站位。[地图属性](../../prototype/js/rooms.js#L38) · [转场](../../prototype/js/rooms.js#L135) · [指针早退](../../prototype/js/main.js#L122) · [剧场差分](../../prototype/js/theatre.js#L512) · [阅读块](../../src/koma-app/text-pipeline.ts#L91) · [退潮剧本](../../src/game/scenes-v3.ts#L170)

**02 是紧邻水池的干燥办公区。** 沿用原湿度图的 CPU 读数及 GLSL 着色。入场阈值由 V3 独立控制。[湿度图](../../prototype/js/map-fields.js#L47)

#### 浅水平台与卧室的参数定案

- 将 01 和 04 的预览切换升级为房间选择。切换时同步更新地点、实景、可带信物、体征预估和进入按钮。浏览时不扣费、不入流，确认后才提交选中房间的 ID。补齐剧场转场、预载与回放所需的背景和地点名称。[场景切换](../../prototype/js/shore.js#L27)
- 在 V3 的 `RoomId`、`ROOMS`、本地底本、预载、镜头注册及存档校验中接入两个目标。各占一个切面。`turn.target`、历史、标题与回放保留独立房间 ID，星图 `Place` 沿用所属分区。焦点从初始已亮的节点中选取，失词时沿用活星回退。[星图归属](../../src/game/growth.ts#L8) · [初始节点](../../src/game/concept-graph.ts#L15) · [焦点回退](../../src/game/scenes-v3.ts#L16)

| 参数 | 浅水平台 `wetdeck` | 卧室 `bedroom` |
| --- | --- | --- |
| 分区 / 星图归属 | 01 / `pool` | 04 / `living` |
| `need` / 当前凝润 / `shore` | 0 / 允许 0 / false | 85 / 大于 20 / true |
| 基础凝润 / 压力 / 焦点 | +20 / −8 / `touch` 触碰 | −20 / +4 / `name` 名字 |
| 普通镜头 / `#hull` | 平台全屏，隐藏舱框，双方在浅台边直接互动 | 卧室全屏，隐藏舱框，双方同室 |
| 声学快照 / 语音低通 | `shore_other` / 18,000 Hz | `shore_living` / 18,000 Hz，卧室与客厅共用生活区声场 |

两个资源键已存在，`placeNames` 和 `Shore` 注册表仍缺两间。补齐后均走 `data-place="shore"`，由现有 CSS 隐藏水下层、玻璃与舱框。当前直接传这两个键给声音桥都会得到 `shore_other`，卧室需显式并入 `shore_living`。退潮覆盖按实际窗景恢复舱框和隔窗声音。[资源与地名](../../prototype/js/scene-backgrounds.js#L1) · [注册](../../prototype/js/v3-play.js#L259) · [恢复](../../prototype/js/shore.js#L135) · [舱框](../../prototype/css/shore.css#L82)

**工况表**　每格为「凝润变化 / 压力变化」，压力含入场与当季气候两步。按无天气修正、无仪器、无 GM 增量且未触及上下限计算。前两行是现行规则，后两行是新增规则。

| 房间 | 静水恒温 | 漫雾同居 | 以太潮汐 |
| --- | ---: | ---: | ---: |
| 主水池 | +100 / −75 | +90 / −35 | +75 / −20 |
| 错层观察室 | −15 / +8 | −5 / +18 | −10 / +33 |
| 浅水平台 | +20 / −8 | +20 / +2 | +20 / +17 |
| 卧室 | −30 / +4 | −10 / +14 | −20 / +29 |

静水额外 −30 泄压与 `poolRefillBonus` 专属主水池。浅水平台固定补 20，须在 `entryDelta` 单列，避免上岸消耗倍率放大补水。卧室沿用 `Math.round(−20 × air.shore × shoreHydMul × 微雾座系数)`，微雾座系数为 0.8，未领为 1。02 仍受上岸耗水倍率影响。气候压力叠加 `pressDelta`，以太稳频音叉在潮汐下再减 8。预估和提交各按入场、气候顺序逐步限幅，静水专属规则以 V3 为准。[工况常数](../../src/game/state.ts#L205) · [费用与气候](../../src/game/action-cost.ts#L27) · [预估](../../src/game/action-cost.ts#L67) · [场结算](../../src/game/engine-v3.ts#L367)

#### 信物原位存放与跨房携带

15 种模板各有一个 `room`。抽取时按归属房间和已有实例数计算 `at`，同房依次轮用三个锚点，多出的实例按 `placement` 偏移。当前无模板归属两间新房。右栏为新增的携带许可。[模板清单](../../src/game/outings.ts#L69) · [坐标与偏移](../../src/game/outings.ts#L132) · [抽取](../../src/game/outings.ts#L166)

| 原房间 | 模板 ID | 现有锚点 [x, y, z] | 可额外带往 |
| --- | --- | --- | --- |
| 主水池 · 2 | `shell-chime`、`ocean-shell` | [−2.4, 0.9, 0.3] <br> [−3.8, 0.9, 0.15] <br> [−5.1, 0.9, 0.05] | 两件均可带到浅水平台 |
| 错层观察室 · 5 | `market-bell`、`sand-glass`、`tide-mirror`、`clock-key`、`sample-slide` | [1.3, 0.85, −0.5] <br> [0.25, 0.85, −1.2] <br> [1.6, 0.85, −2.5] | `tide-mirror` 可带到浅水平台 |
| 维生与培育区 · 3 | `ether-sand`、`mimic-sample`、`twin-sample` | [4.8, 0.9, −2.7] <br> [3.3, 0.9, −2.6] <br> [5.25, 0.9, −1.1] | 沿用原归属 |
| 客厅 · 3 | `lamp-prism`、`picture-leaf`、`field-scope` | [3.4, 0.85, 2.7] <br> [2.15, 0.85, 2.2] <br> [4.8, 0.85, 2.7] | 三件均可带到卧室 |
| 餐厨 · 2 | `caramel-cup`、`silver-spoon` | [−3.6, 0.85, 1.9] <br> [−2.3, 0.85, 2.35] <br> [−4.9, 0.85, 2.25] | 沿用原归属 |

- 每场最多带一件。保留实例 ID、原 `room` 与 `at`，按模板增加可携目的地。旧档缺模板时按原归属处理。新房选择器显示已持有且允许携入的物品，选中后将同一枚光点临时投到目标桌面，取消、换房、归档后恢复原位。地图光点和列表点击都会按 `item.room` 跳回原房，需同时优先保留合法的当前目的地。补齐 `zoneOf(wetdeck)=0`、`zoneOf(bedroom)=3` 和 `TABLES` 对应键。进场后按已提交的房间及实例 ID 恢复。[地图过滤](../../prototype/js/console-map.js#L314) · [分区](../../prototype/js/rooms.js#L46) · [光点](../../prototype/js/rooms.js#L183) · [列表](../../prototype/js/rooms.js#L491)
- 临时锚点取桌面上方约 0.10 m。平台固定小桌中心 `x=−2.30, z=(front+0.8)/2`，默认 `front=−0.45`，桌面高 0.48，水面基准 −0.15，传入 **[−2.30, 0.73, 0.175]**。卧室床头柜高 0.50，避开中心灯座，传入 **[5.82, 0.60, 2.66]**。平台实际投影按地图参数换算局部高度，验收光点与现有标签、灯罩的遮挡。[平面参数](../../design-studio/space.mjs#L18) · [湿区小桌](../../design-studio/model.js#L254) · [床头柜](../../design-studio/model.js#L339) · [高度换算](../../prototype/js/rooms.js#L386)
- 一个可携判定同时供地图、进场和 V3 存档校验使用。当前 `actionProblem`、历史与当轮读档都要求原房间相等，只放开 UI 会造成拒绝进场或写后读档失败。还需核对本地底本按实际地点标记、GM 按 `presentedItemId` 跨房查曾经展示、Writer 仅投影本场可见实例、守门按本次展示 ID 确认。Cycle 07 起现有 `presentedItemId` 为空，晚年窗景收起携入入口，避免宣称已展示。[进场](../../src/game/action-cost.ts#L18) · [读档](../../src/game/save-v3.ts#L322) · [底本](../../src/game/outing-scenes.ts#L125) · [GM](../../src/llm/context.ts#L89) · [Writer](../../src/llm/context.ts#L212) · [展示](../../src/game/engine-v3.ts#L106) · [守门](../../src/llm/cognition-guard.ts#L111)

#### 七间共用的 Hosted 链路

- 统一走 `enterScene → openScene → respondScene → completeScene → openSceneWeb → finishSceneSeason`。入口携带房间 ID 与可选信物实例，后续由已提交的 `turn` 决定地点。服务端复用 `forecastAction / commitAction(..., 'narrative')`，入场扣费一次。
- 同步更新 `requiresModels`、`floorActions`、`stream.actions`、`entryAction`、预设标签、Mock 样本、等待和超时。末页确认与后台结算沿用一笔 `decisionId`。一个场景只产生一个子区和一张归档卡。[宿主撤销与重演](../../../koma-stage/packages/server/src/ledger.ts#L532) · [主区聚合](../../../koma-stage/packages/workbench/src/stream.ts#L200)
- 区分行动目标、镜头与世界书场地。普通回池激活 `pool`，低语、退潮窗景激活 `window`。在主世界书「观察舱分区」下补齐「01 浅水平台」和「04 卧室」的 Markdown 词条，分别按 `wetdeck`、`bedroom` 匹配，避免同时注入主水池或客厅的场地描述。进场、读档、回放采用相同镜头。[镜头](../../src/game/scenes-v3.ts#L49) · [世界书匹配](../../src/koma-app/lorebooks.ts#L7)

#### 双仓动作名、半场旧档与重挂

**切片 1 的改名可在作品包完成。** Stage 读取 Manifest 中的服务端入口，再从经过校验的入口模块读取 `extension` 和 `inspector`。动作名和呈现词表由后两者提供。宿主生产代码的进场撤销、重演、入流、结算联接和子区分组均使用通用字段。切片 1 需更新 Stage 的 Mock 夹具与回归用例。[加载器](../../../koma-stage/packages/server/src/app-package.ts#L27) · [词表契约](../../../koma-stage/packages/server/src/inspector.ts#L4) · [撤销和重演](../../../koma-stage/packages/server/src/ledger.ts#L527) · [前端合并](../../../koma-stage/packages/workbench/src/stream.ts#L201)

| 位置 | 迁移规则 |
| --- | --- |
| 命令边界 | 所有新请求、重试、撤销、重演、Mock 和本地代办走通用 Scene 命令。已落盘的旧餐厨历史保留动作词表与必要别名，在原子区续接回应。 |
| 注册与恢复 | `openScene → enterScene` 按 `entryAction` 撤销。开场动作名只属于命令，`GameV3` 不保存动作名。未开演的旧开发档 `prelude` 排除在兼容范围外。 |
| 单卡与结算 | `enterScene` 唯一创建 `zoneId=入场 floorId`。已有半场沿用 `s.zone`、标题、场记、点亮项和轮数，开场或回应各增一轮。最后一次回应的展示仍带原 `zone`。`commit_scene_settlement / completeScene` 及 `decisionId` 贯穿新旧档。`localSubmit` 统一为 `finishSceneNotesLocally`。确认回执静默，引用实际 `settlementFloorId`。[子区创建](../../src/koma-app/server-entry.ts#L124) · [单值契约](../../../koma-stage/packages/server/src/inspector.ts#L8) · [历史聚合](../../../koma-stage/packages/server/src/ledger.ts#L384) · [分组](../../../koma-stage/packages/workbench/src/zones.ts#L11) |

**混合动作实测。** 用 `0.5.0` 作品包、内存 SQLite 和 Mock 走到 `enterDining → openDining → respondDining` 第 2 轮后重挂。当前包直接调用 `respondScene` 返回 `INVALID_ACTION`。仅在内存增加作品侧别名和词表后，以 `respondScene` 收尾并 `completeScene` 确认，`groupZones` 得到同一 ID 的第 3 轮、1 组场景、1 份复盘，确认 `floorId=null`。这验证了数据分组。正式验收须经浏览器断言唯一 `StageZoneCard`，另测新入场未开演时撤销、旧响应重演与本地收尾。[夹具](../../../koma-stage/tests/zone-fixture.ts#L82) · [组件入口](../../../koma-stage/packages/workbench/src/StageStream.vue#L191) · [浏览器断言](../../../koma-stage/tests/dining-ui.ts#L322)

**重挂竞态已在 Stage 修复，列为切片 1 必过回归。** `Ledger.refresh` 取消旧挂载，按会话、分支和 `background/<decisionId>` 去重，复用首笔预期检查点。旧任务退出释放占位后，仍为同一待结算决定才转交最新挂载。两种提交顺序通过 `joinedActions`、同源检查点与 `decisionId` 校验汇合。保留原动作和后台请求 ID，防止重挂时重复提交。现有快速重挂测试通过，实测断言为两次尝试、一次完成、一份留影、零 `pendingError`。扩展至新旧混合动作、GM 先到、末页先到、本地接管后迟到失败及切支隔离。[待办](../../src/koma-app/director.ts#L323) · [重挂调度](../../../koma-stage/packages/server/src/ledger.ts#L646) · [提交校验](../../../koma-stage/packages/server/src/ledger.ts#L718) · [连续重挂](../../../koma-stage/tests/scene-recap.test.ts#L88) · [本地接管](../../../koma-stage/tests/scene-recap.test.ts#L119)

**验收**　七个房间各走一次地图选择、开场、固定选项、自由输入、合书、归档与季末。浅水平台和卧室各加一次跨房携物、场中存读与回放，覆盖准入、拒绝、未认识和已认识。复现第 8 切面凝润为 0，确认能回池并在下一季上岸。抽查装配台中当前场地与年岁各出现一次，跨房间无上一场的场记、点亮项和对白历史。

### 切片 2 · 三地外出与信物回流

- Hosted 使用三个作品侧 `reducer` 命令。`departOuting({dest, mode})` 在同一检查点保存费用和底本，`chooseOuting({pick})` 保存所选分支，`completeOuting({})` 在末页结算并发布唯一一条归航摘要。两段之间的翻页留在客户端，重挂从最近一次选择前后的段首继续。[命令](../../src/koma-app/game-actions.ts) · [游戏投影](../../src/koma-app/server-entry.ts) · [地图](../../prototype/js/console-map.js)
- 复用 `checkOuting`、`outingCost`、`playScene`、`applyChoice`、`settleSlice`。出发时冻结 `narrative` 规则。服务端保存所选底本和分支，客户端按底本提供选项与翻页，末页走本地结算。外出开场、选项和场结算模型调用数为 0，季末沿用 GM 与本地兜底。
- 法叶街、迷雾浅滩、研究所本部逐一验证独行留窗和提箱外景。提箱预载按目的地选择，演出和回放按已落盘脚本定位。凝润上限低于 100 时封舱，提箱另需当前凝润至少 60、每年最多一次。[外出规则与物品池](../../src/game/outings.ts#L17)
- 取得写 `history.itemId`，下一次明确携带写 `presentedItemId`，经守门确认才记录 `recognizedItemId` 对应的认识证据。校验 GM 结算先到、玩家末页先到都能定位真实结算楼层。[信物规则](../design/llm-narrative-concept-ecology.md#L72)

**验收**　六种组合均有正确费用、镜头、留影、信物和落点。法叶街独行带回布丁，下一季带进餐厨，检查认识前后的 Writer 请求。刷新、重试、读旧档均只扣一次费用、发一件物品。

### 切片 3 · 十潮、驻留温习与特殊切面

按 `capOf`、`actionProblem` 推进自然封区。浅水平台随 01 水域开放，卧室随 04 生活区开放。表中统计可选行动，晚年实际窗景由剧本决定。02 沿用进场资格，03 和 04 的 `shore=true` 房间另需当前凝润大于 20。[年表](../../src/game/season-v3.ts) · [房间阈值](../../src/game/state.ts#L195)

| 切面 | 凝润上限 | 现有 V3 实测（凝润充足） | 新增开放 | 合计房间 |
| --- | ---: | --- | --- | ---: |
| 5–32 | 100 | 现有五间，外出按条件开放 | 浅水平台、卧室 | 7 |
| 33 | 85 | 现有五间，外出关闭 | 浅水平台、卧室 | 7 |
| 34 | 70 | 主水池、错层观察室、维生与培育区 | 浅水平台 | 4 |
| 35 | 55 | 主水池、错层观察室 | 浅水平台 | 3 |
| 36 | 40 | 主水池 | 浅水平台 | 2 |
| 37–42 | 25 | 主水池 | 浅水平台 | 2 |

- 保留晚年 `wane-*` 镜头覆盖与原定行程，重用年岁、失词、低语与已脱敏的历史投影。第 42 切面通过独立回望按钮确认，调用 `canRecallAtWindow / applyLookbackChoice`。普通自由文本与外出提箱各自保持原有语义。[回望判定](../../src/game/engine-v3.ts#L254)
- 场结算按 `lastDecay.slice` 去重。十潮预算依次为 5、7、9、11、13、16、20、25、30、36。[退潮预算](../../src/game/decay-v3.ts#L6) · [实际扣点](../../src/game/engine-v3.ts#L448)
- 把退潮、星蕾、升职和晶核苏醒的差分接回现有星图动画。仅对同一周目连续提交播放，初次挂载、读档和切支按当前视图重建。[星图动画](../../prototype/js/web-topology.js#L48)

#### 驻留温习与 Fast 题词

**一次点击、一条 `lingerReview` 命令、一个检查点。** 作品 `dispatch` 使用服务端状态与 `nodeId` 同步预判温习结果，复核活星、受击集合和当季资格。抵挡致命伤与修补本体走 `reducer`，新增护盾走一次静默 `direct_writer`。两条路径共用一个落盘出口，保留原活动子区。动作不进 `floorActions / stream.actions`，无公开回复、无对话楼层。[温习规则](../../src/game/decay-v3.ts#L124) · [调度](../../../koma-stage/packages/server/src/ledger.ts#L692)

- `generationProfileRef='fast'`，空历史，省略 `publication`。复用 `reviewDirection` 与脱敏的 `compileWordContext`，`parseReviewWord` 后由 `cognition-guard` 校验 2～5 字、无嵌套、无失词泄漏。失败或非法返回默认词 `X的重温`，一次应用 `lingerReview(state,id,label)`。沿用宿主现有预算。[直调](../../../koma-stage/packages/server/src/agent.ts#L89) · [短词](../../src/llm/codec.ts#L106)
- **已验证的接口边界。** SDK 正常返回空文本或非法词时，原命令直接落默认词。断网、HTTP 400 / 429 或手动停止时，宿主在 `decode` 前结束事务，原检查点与本季资格保留。恢复窗可取消或按最新绑定重试。服务端需要提供调用失败回调，作品才能在同一笔传输失败的事务里写入默认词。[调用顺序](../../../koma-stage/packages/server/src/agent.ts#L112) · [隔离验证](../../../koma-stage/tests/tides.test.ts)
- 独立版允许在题词失败后采用默认词。默认值由 `node.name.slice(0,110) + '的重温'` 产生，长星名可超过 5 字。2～5 字限制针对模型提交的短词。默认名会进入当季 `compileSeasonIncrement` 的「待点化」。季末 GM 对 `source='review'` 的改名也复用短词守门，拒绝无效改名时保留原值，其他来源沿用原规则。[默认词](../../src/game/decay-v3.ts#L144) · [独立版恢复](../../prototype/js/star-words.js#L62) · [季末候选](../../src/llm/context.ts#L253) · [改名应用](../../src/game/engine-v3.ts#L535)

**季末结霜预告已经同步重算。** 工具 `advance_season` 提交 `finishSceneSeason`，经 `guardSeasonSettlement → advanceSlice` 先更新星图，再进入下一季。提交时 `projectView → readGame → previewNextDecay` 用最新图计算。`settle/web_step` 看下一潮，`brief` 看本潮，`summary` 返回空。第 32 → 33 切面以初始六星做对照，季末强化 `glass` 前预计熄灭 `[glass, name]`，提交后变为 `[name]`。当次 HUD 的六组 ID 与重算结果一致，`lastDecay` 仍为空。[回归用例](../../tests/koma-tides.test.mjs) · [换季](../../src/game/engine-v3.ts#L590) · [预告](../../src/game/decay-v3.ts#L117)

#### 星蕾与重逢的场地契约

| 预约 | `turn.target` 与身份 | 镜头、场地与权限 |
| --- | --- | --- |
| `reserveBud` | `bud_insight`、`special.budId`、原星蕾 `eventId` | 观察窗 `window`。传入当前念头、主题和存活亲星。成长沿用星蕾原 `place`，结算只凝成一次 |
| `reserveReunion` | `core_reunion`、`special.coreId`、原重逢事件 ID | 观察窗 `window`。GM 可查柜藏及有效锚点，Writer 只读当下感知与活星。核对 Cycle 04 和可苏醒资格 |

两者各占一切面。预约创建的 `turn` 缺普通房间的 `rules`，以 `special.kind` 校验并走独立分流，保留 `playScene` 对本地事件 ID 的保护。`chamber.turn` 补投影特殊类型、当前镜头和必要身份，避免普通餐厨守卫拒绝。重逢历史遵循现有脱敏逻辑。[预约](../../src/game/engine-v3.ts#L114) · [事件 ID](../../src/game/engine-v3.ts#L159) · [成长归属](../../src/game/engine-v3.ts#L331) · [脱敏](../../src/llm/context.ts#L232)

**已定位空间冲突。** 两种事件的镜头、世界书实测均命中 `window`，`currentRoom` 却把非房间镜头回退为 `pool`，导致地点写观察窗、场景给出主水池无玻璃描述。Hosted 的 `sceneText` 还会在已有 `场景` 时省略地点。统一由作品解析实际场地，优先尾声地点，再识别特殊事件和退潮覆盖，普通回池单独落 `pool`。GM 与 Writer 共用场地判定。舱内七房与 `window` 的设定正文只取内置 `habitat`，漏书、漏槽及错配通过单测暴露。仅舱外场景使用场景投影。验收检查最终 `messages[]` 中恰有一份正确站位。[镜头](../../src/game/scenes-v3.ts#L49) · [世界书](../../src/koma-app/lorebooks.ts#L7) · [场景回退](../../src/llm/context.ts#L177) · [装配](../../src/koma-app/text-pipeline.ts#L28)

**验收**　从第 32 切面换季到第 42 切面，十次退潮各落一次。覆盖三种温习效果、失词、连线失效、星蕾、重逢和回望。第 42 切面场结算后仍能开星图，完成季末进入 `summary`。

### 切片 4 · 凝晶、互动尾声与唯一归档

1. 复用现有凝晶页，按 HUD 候选提示可选组合。服务端通过 `previewEnding / reserveEnding` 校验意向和节点，允许空封、1 颗心智、2–3 颗普通星。第一次提交保存选择和时间戳，重试与重挂复用同一份 `pendingEnding`。
2. 预约时建立一个尾声子区。GM 定调，Writer 开场与多轮回应，玩家确认落幕。复用独立版尾声流程。开场失败可按同一预约用 `finalizeRun` 播放已有底本。演出开始后失败保留已演段落与原输入，允许重试或用舞台底本收尾。归档批注失败允许空批注完成。[独立版尾声](../../prototype/js/season-flow.js#L91) · [预约与开演](../../src/game/engine-v3.ts#L168) · [归档规则](../../src/game/endings.ts#L188)

#### 尾声地点、镜头与情感平权

`EndingStageSheet` 提供 `visualTheme` 和三张 `keySnapshots`，地点由 `endingLocation(stage)` 计算。预约后、开演前用 `endingSheet(state)` 取卡片，开演后优先用存档中的 `turn.finale.location`。`target='pool'` 是读档校验要求的占位值。`sceneLocation` 已优先返回尾声地点，HUD 也已传出 `scene.location`。[舞台契约](../../src/game/core-types.ts#L91) · [主题表](../../src/game/endings.ts#L14) · [地点路由](../../src/game/endings.ts#L168) · [落盘](../../src/game/engine-v3.ts#L187) · [读档](../../src/game/save-v3.ts#L252) · [镜头](../../src/game/scenes-v3.ts#L49) · [HUD](../../src/game/view-v3.ts#L52)

| 尾声 | `visualTheme` | 真实场地与背景 |
| --- | --- | --- |
| 静水归初、释怀与余响、逆转之刹那 | `still-water`、`afterglow`、`turning-tide` | `window`，恢复舷窗、水中站位和隔窗声场 |
| 箱庭私藏 | `lamplight` | `room/living`，客厅 |
| 放归迷雾海 | `fog-sea` | `outing/shoal`，迷雾浅滩 |
| 野史 · 未归档的余响 | `wild-memory` | 依次取首张带地点的关键留影，均无地点才用 `window` |
| 仅旧档回放 | `institute` | `outing/institute`，研究所 |

- **接通前端。** Hosted `chamber.turn` 当前只传餐厨，预载和 `sceneRoom` 也固定为餐厨。补齐预约地点与尾声投影。预载、进场、重挂、回放共用上表。`cameraKey(window)` 的资源别名是 `pool`，还原时用 `Shore.restore('')` 清除 `data-room`。旧野史回放沿用同周目记忆补查。预约与开演共用地点，舱内仅匹配 `habitat`，舱外如 `outing/shoal` 用场景投影，禁止将占位目标透传成原定回池行程。[投影](../../src/koma-app/server-entry.ts#L64) · [预载](../../prototype/js/v3-play.js#L166) · [镜头选择](../../prototype/js/v3-play.js#L279) · [剧场](../../prototype/js/theatre.js#L725) · [资源别名](../../prototype/js/scene-backgrounds.js#L20) · [回窗](../../prototype/js/shore.js#L52) · [档案回放](../../prototype/js/ending-exhibit.js#L398)
- **复用原稿。** 舞台 `toneGuardrail` 已规定情感平权，原版 `endingDirection` 已明确不评判玩家。`compileEndingContext` 包含语气、意向、封存对象、三张带来源的留影和失词边界，缺实际地点。Hosted GM 和 Writer 当前均取普通房间上下文，`sceneText` 也未投影尾声专属字段。按独立版把舞台与实际地点接进导演简报、开场、后续回应及归档批注。Writer 按字段渲染脱敏文本，检查最终报文中的护栏、地点和留影来源，沿用现有提示词原文。[舞台护栏](../../src/game/endings.ts#L152) · [反说教原文](../../src/llm/prompts.ts#L268) · [上下文](../../src/llm/context.ts#L202) · [独立版 Writer](../../src/llm/writer-fast.ts#L54) · [GM](../../src/llm/gm-agent.ts#L73) · [Hosted GM](../../src/koma-app/director.ts#L253) · [Writer](../../src/koma-app/director.ts#L307) · [装配](../../src/koma-app/text-pipeline.ts#L18)

#### 尾声批注、汇合与抽屉归档

**现状。** 普通场工具强制至少一幕，`completeScene` 进入 `settleSlice`，末页先到时 `supplySceneSettlement` 也会回调它。引擎随后才对尾声早退。尾声收束若省略 `response.settlement` 会默认写入 `{}`，使 `pending` 跳过真实批注。当前作品还依赖 `settle` 阶段的新增留影判断是否汇合，尾声直接进入 `summary` 会漏判。[工具](../../src/koma-app/director.ts#L103) · [分幕约束](../../src/koma-app/inspector.ts#L63) · [确认入口](../../src/koma-app/game-actions.ts#L92) · [默认值与回调](../../src/game/engine-v3.ts#L251) · [普通结算](../../src/game/engine-v3.ts#L348) · [完成判定](../../src/koma-app/server-entry.ts#L134)

1. **作品交付。** 尾声复用同名终止工具 `commit_scene_settlement`。仅在 `turn.finale` 下由作品动态收窄入参为严格的 `{gmNote}`，普通场继续校验分幕。尾声落幕显式写 `settlement:null`，复用 `pending / joinedActions`。现有工具注册读取固定 Schema，切片 4 验收须分别核对模型所见 Schema 与作品执行时校验，避免跨会话修改共享对象。[注册](../../../koma-stage/packages/server/src/agent.ts#L190)
2. **两路汇合。** 在普通场处理前分流，末页校验用 `sceneSelection` 同时覆盖选项与 `exitChoice`。末页先到仅置 `journalRequested=true`，批注先到仅存 `settlement={gmNote}`。两齐时清理等待标志，直接调用 `finishEndingScene` 一次，尾声全程跳过 `settleSlice`。本地接管用 `{}` 省略批注。以本次生成 `run.ending` 为完成条件，写入正史或野史及静置柜，普通历史、星图、体征和退潮次数保持结局前数值。验收两种中间态读档、迟到回执与重复确认。[末页约束](../../src/game/save-v3.ts#L256) · [选择解析](../../src/game/scenes-v3.ts#L62) · [归档](../../src/game/endings.ts#L193)
3. **抽屉投影。** 内存校验 `{gmNote}` 无法直接通过通用 `Recap`，`{title:stage.title, overview:gmNote, episodes:[]}` 可以。仅在作品的 `result.recap` 生成后一种展示结构。空批注时可展示标明来源的实际收尾留影。GM 先到时随复盘置 `awaitingConfirmation:true`，稍后静默 `completeScene` 回传真实 `settlementFloorId`。末页先到则在批注楼层直接交付完成态。无虚构幕次或跳转锚点。[通用结构](../../../koma-stage/packages/protocol/src/recap.ts#L13) · [先到楼层](../../../koma-stage/packages/server/src/ledger.ts#L384) · [确认关联](../../../koma-stage/packages/server/src/ledger.ts#L402) · [等待判定](../../../koma-stage/packages/server/src/ledger.ts#L426)
4. **卡片与原文。** 带子区时 `StageSceneCluster → StageZoneCard` 显示空幕总览。原始工具名与后台动作一致，沿用 `ledger.ts` 的 `recapTool` 取证。本地接管无 GM 原文。[卡片](../../../koma-stage/packages/workbench/src/StageZoneCard.vue#L63) · [取证](../../../koma-stage/packages/server/src/ledger.ts#L428)

**任务书与 Mock。** 复用 `archiveDirection`，按场景在测试夹具供给同名工具的普通分幕或尾声批注样本。

**验收**　覆盖静水、释怀、箱庭、放归、逆转及野史的可达条件。放归要求浅滩提箱经历和对应成熟果实。测试空封、非法混选、重复点击、两种结算先后、尾声中途存读与回放。归档后查到一份完整记录，切面仍为 42。抽屉只有一张归档卡，显示批注，零分幕锚点，无残留等待行，原文入口可核对真实工具参数。

### 切片 5 · 摇篮继承、存档与两周目回归

- 摇篮从静置柜选 0–3 个不同的 **晶核 ID**，封存阶段使用的是 **当前星图节点 ID**。沿用 `nextRun` 和 `runStart`，新周目回到 Cycle 02、第 5 切面，保留柜藏、档案与科研事实。普通晶核和高阶心智分别验证锚点苏醒与 Cycle 04 起的专属重逢。
- 在现有错层观察室入口接回隔音手提罐、局部微雾座、以太稳频音叉。验证跨周目解锁、当局领取、重复领取无效和下一局重新申领。修正 §1.3 的既视感与开局初始化问题。[科研与晶核](../../src/game/profile-v3.ts)

#### Hosted 存档入口与检查点

**以现行实现为准。** [适配总案中固定关闭留影簿的条款](lutie-adapter.md#L24)已过时。Stage 独占 SQLite 存档，启动器和游戏内留影簿共享同一会话的六个手动快照槽。自动进度跟随当前分支头，手动槽固定引用保存当时的分支和检查点，两者可以不同。

| 边界 | 当前契约与验收要求 |
| --- | --- |
| 入口开关 | Lutie 已声明 `slot-1…slot-6`。宿主按 `!!extension.saveSlots?.length` 下发 `manualSaves`，当前为 `true`，`aiSettings=false`。无槽作品在游戏内隐藏按钮，禁用打开动作。单机的本地存档和档案合并逻辑仅供 Standalone。[六槽](../../src/browser/store-v3.ts#L10) · [作品声明](../../src/koma-app/server-entry.ts#L81) · [能力](../../../koma-stage/packages/server/src/http.ts#L113) · [游戏入口](../../prototype/js/shell.js#L123) |
| 共用操作 | 游戏内 `SaveFolio → hostedFolio → ui.folio → /api/folio`，大厅通过同一账本读写槽位和便签。同步失败只提供重读，Hosted 禁止回退写入本地存储。会话、分支管理和重置由宿主处理。[列表](../../src/ui/system/SaveFolio.vue#L29) · [读写](../../src/ui/system/SaveFolio.vue#L105) · [失败态](../../src/ui/system/SaveFolio.vue#L183) · [桥](../../src/hosted/bridge-client.ts#L103) · [转发](../../../koma-stage/packages/workbench/src/surface.ts#L159) · [大厅](../../../koma-stage/packages/workbench/src/Launcher.vue#L153) |
| 存取语义 | 保存只写槽位引用，删除仅移除引用及便签。读到仍有效的原分支头就沿用该分支，历史点或已归档分支的快照新建分支。并发校验挂载身份、预期检查点及槽版本。读档后重挂，按所选检查点恢复档案与待办，原分支进度可继续。现有用例已覆盖跨入口共享、旧版本拒绝、旧点分叉和会话隔离。[选点](../../../koma-stage/packages/server/src/ledger.ts#L213) · [读表](../../../koma-stage/packages/server/src/ledger.ts#L260) · [事务](../../../koma-stage/packages/server/src/ledger.ts#L274) · [共享回归](../../../koma-stage/packages/server/src/ledger.test.ts#L35) |

切片 5 补齐待凝晶、已预约、尾声进行中、已归档和下一周目的摘要，按快照显示周目、地点及阶段。双向验证游戏存大厅读、大厅存游戏读、重置到本周目起点、A → B → A 切支和独立存档隔离。会话目录与挂载均校验 `app + release`，兼容测试用同一 `0.5.0` 标识的旧档副本。跨版本发现与迁移须另行验证。[摘要](../../src/koma-app/server-entry.ts#L82) · [元数据](../../src/browser/store-v3.ts#L19) · [目录](../../../koma-stage/packages/server/src/ledger.ts#L310) · [挂载](../../../koma-stage/packages/server/src/ledger.ts#L141)

**验收**　隔离 Mock 在真实宿主账本连续跑两周目，共 76 个常规切面、20 次退潮、2 次终局归档。另用浏览器走关键入口，至少一条路线从正常新档经外出、退潮、非空凝晶进入二周目，验证领取、重逢和首周目档案回放。

## 4. 验证范围与交付顺序

**施工前基线。** Lutie `npm test` **210/210**，Stage `vitest run --no-cache` **12 文件、63/63**。Manifest 覆盖 36 个共享 ESM 及服务端入口。五个演算加载文件按[适配总案](lutie-adapter.md#L12)锁定。

**每个切片的合并门禁。** 以下数量是当前回归基线，新增测试一并运行。遇到协议改动先在 Stage 构建配对的 `@koma/protocol`，再执行下表。验收只使用隔离 SQLite 和 Mock。

| 顺序 | 目录与命令 | 通过条件 |
| --- | --- | --- |
| 1 | Lutie · `npm run build` | 类型检查、运行时 ESM、作品包和前端完整构建。`build:koma` 自动刷新 Manifest 中服务端与所有共享模块的 SHA-256。[脚本](../../package.json#L7) · [摘要生成](../../scripts/build-koma.ts#L47) |
| 2 | Lutie · `npm test` | 全量 210 项及新增用例。逐项校验包内、项目根和 `dist/` 三份共享 ESM 与新清单一致，宿主加载时再验证入口与共享模块。[全量入口](../../package.json#L10) · [三份产物](../../tests/koma-step2.test.mjs#L194) · [宿主校验](../../../koma-stage/packages/server/src/app-package.ts#L16) |
| 3 | Lutie · `npm run smoke` | 全量 19 项及新增用例。覆盖原转场、演算等待与交互回归。[脚本](../../package.json#L9) |
| 4 | Koma Stage · `pnpm typecheck`、`pnpm build`、`pnpm test` | 类型检查、配对构建和 Vitest 全量通过。61 项为原要求，实测基线已更新为 63 项，含重挂与共享存档回归。[脚本](../../../koma-stage/package.json#L9) |
| 5 | Koma Stage · `pnpm test:browser` | 现有观察、生态与餐厨的 Mock 浏览器链路全过，新增当片验收接入同一命令。切片 5 加两周目连续通关。[浏览器入口](../../../koma-stage/package.json#L15) |

每条模型路径覆盖停止、400/429、解析失败、换模型重试、输入保留和重复提交。手动存档、重挂与切支重点选在入场已扣费、末页待结算、退潮刚落地、凝晶已预约和跨周目五个位置。各切片记录两仓版本、构建摘要、用例通过数与实际场景证据。

### 切片 1 实测记录 · 2026-12-13

双仓验收使用 Lutie `a8bd5d6`、Stage `79a7c9e` 对应的当前工作区，作品包 `0.5.0`，协议 `0.5.8`。Lutie 构建通过，单测 **213/213**，Smoke **19/19**。Stage 类型检查、构建、Vitest **12 文件 65/65** 与 Mock 浏览器回归通过。构建后逐份校验 36 个共享模块在根目录、作品包与 `dist` 的副本，加上服务端入口共 109 项 SHA-256 匹配。服务端入口摘要为 `342f796d493fae7b4fb1e657ec04efa05598257c8e0a164bcda4746fe16f69b3`。

| 场景 | 浏览器与账本实测 |
| --- | --- |
| 第 5–8 切面 | 餐厨三次，凝润 100 → 73 → 34 → 0。生活区禁入，主水池 0 → 100。 |
| 第 9–10 切面 | 卧室携 `picture-leaf`，凝润 100 → 73。浅水平台携 `shell-chime`，73 → 93。两件信物由隔离库预置，验证选取、取消、临时光点、恢复原位及存读后实例一致。 |
| 第 11–13 切面 | 客厅 93 → 54，培育区 54 → 33，错层观察室 33 → 23。每场均走固定选项、自由回应、合书、结算及换季，进入第 14 切面，共 9 份留影。 |
| 场地与声音 | 观察窗低语、七房开场逐次核对 Writer 实收的场地与年岁各一份。主水池和观察窗共用窗景、分别命中 `pool` 和 `window`。浅水平台直接接触，02 离水同室，均为 `shore_other`。卧室为 `shore_living`。三处通过共享留影簿接口读回场中检查点并验证回放声场，换季回到 `window`。 |
| 旧餐厨续接 | 在隔离 SQLite 中还原已落盘的 `enterDining / openDining / respondDining` 动作名。第 2 轮重挂后沿用原子区，以通用命令完成第 3、4 轮，浏览器只显示 1 张归档卡。重试、重演、撤销未开演进场及待结算重挂由账本用例分别验证。 |

在 Stage 设置 `STAGE_SHOTS_DIR` 后运行 `pnpm test:browser` 可复现 `rooms.json`、`*-context.png`、`*-map.png`、`*-restore.png`、`*-replay.png` 及 `dining-upgrade.png`。[七房浏览器用例](../../../koma-stage/tests/rooms-ui.ts) · [旧楼层与重挂](../../../koma-stage/tests/scene-recap.test.ts) · [工况和信物](../../tests/koma-step2.test.mjs#L221) · [场地与动作](../../tests/koma-lorebook.test.mjs#L79)

### 切片 2 实测记录 · 2026-12-13

Lutie `a8bd5d6+`（作品包 `0.5.0`）、Stage `79a7c9e+`（协议 `0.5.8`）。Lutie 构建通过，单测 **215/215**，Smoke **19/19**。36 个共享模块的三份副本与服务端入口共 109 项 SHA-256 一致。服务端入口摘要为 `2f3896c4dc5add95e98eaa0078a0860b5447408d56862950686844f1e8657103`。Stage 类型检查、构建、Vitest **12 文件 65/65** 与全量 Mock 浏览器回归通过。

浏览器从第 5 切面同一出发前存档分别出发。下表是确认出发后、选择分支前的凝润与心绪读数，起点为 100 / 6。每条路线从出发到归航均为 0 次模型调用，产生 1 件信物、1 份留影和 1 条主区摘要。三次独行均在观察窗演出与回放，三次提箱均使用对应外景。

| 目的地 | 独行采买 | 提箱同行 |
| --- | --- | --- |
| 法叶街生活区 | 100 / 9 · 焦糖布丁 → 餐厨 | 68 / 44 · 折页绘本 → 客厅 |
| 西北迷雾浅滩 | 100 / 9 · 碎玻璃 → 错层观察室 | 63 / 48 · 以太砂 → 维生与培育区 |
| 生物研究所本部 | 100 / 9 · 拟态样片 → 维生与培育区 | 66 / 46 · 双生样本 → 维生与培育区 |

- **重复提交与恢复。** 三个命令逐一重送同一请求，均读回原回执。浅滩提箱在扣费后存档、选择后回读、再选并刷新，凝润仍为 63，信物仅在最后一页发放。另以无模型绑定的内存宿主复核本地换季和同年再次提箱受限。
- **信物认识。** 法叶街独行带回布丁，季末 GM 收到目的地、方式、物品和存放地点。第 6 切面带进餐厨，Writer 仅收到感官描述。分别让 GM 先结算和玩家先读完，两条分支的认识记录均指向各自真实的结算楼层。再换季携带后，实发请求出现全名。

在 Stage 执行 `pnpm test:browser` 可复现 `outings.json`、`outing-map-*.png`、`outing-*-carry.png`、`outing-street-solo.png`、`outing-return.png` 和 `outing-replay.png`。[外出浏览器用例](../../../koma-stage/tests/outings-ui.ts) · [作品命令、分支和准入用例](../../tests/koma-step3.test.mjs#L41)

### 切片 3 实测记录 · 2026-12-13

Lutie `a8bd5d6+`（作品包 `0.5.0`）、Stage `79a7c9e+`（协议 `0.5.8`）。Lutie 构建通过，单测 **221/221**，Smoke **19/19**。36 个共享 ESM 的三份副本和服务端入口共 **109/109** 项 SHA-256 一致，入口摘要为 `518f209cc5e27fa5f618e524e9b7caa8a4be7d573fbb449a12c54ba7752f6767`。Stage 类型检查、构建、Vitest **13 文件 67/67** 与全量 Mock 浏览器测试通过。Stage 的变更集中在测试目录。

| 检查项 | 观测结果 |
| --- | --- |
| 连续十潮 | V3 推进到第 32 切面后，隔离 SQLite 宿主连续完成第 32～42 切面 11 场，从第 33 切面起每场退潮一次。第 34、35 切面选择错层观察室，静水工况下凝润分别为 70 → 51、51 → 36，演出均由 `wane-*` 接管，落在观察窗。第 42 切面汇总有 38 份留影。 |
| 驻留温习 | 本体修补 7 → 9、致命抵挡走本地计算。新增护盾走 Fast。空文本、单字、超长、嵌套及失词校验覆盖，默认词可由季末点化。浏览器断网后重试成功，倒影增加两颗「微凉」，只新增一个检查点，楼层与公开回复均为零。 |
| 停止与恢复 | 向本地 Mock 端点注入 400、429 和挂起后停止。三次均保留原检查点和资格。更换 Fast 绑定后重试，收到空文本时同笔落入「倒影的重温」。重复回执与再次提交均未多扣资格。 |
| 特殊切面 | 独立样本从星图倾听星蕾和预约晶核重逢，事件 ID 分别为 `insight-bud-9`、`reunion-core-7-twilight`，场结算后分别凝成、苏醒。实发场地只含一份观察窗词条。重逢的柜藏原名、前世留影与导演私记均留在 GM 侧。 |
| 回望与恢复 | 第 42 切面取消确认保留原进度。确认后回望写入本轮并隐藏入口，输入同文自由回应仍需单独确认。浏览器样本抵挡玻璃的致命伤，另有两颗星熄灭、三条线断开。结算重挂后能继续开星图，完成本季进入 `summary`。凝晶提交从切片 4 开始。 |
| 星图反馈 | 连续提交由 HUD 还原退潮、星蕾、升职与晶核差分。浏览器在正常动效下捕获退潮阶段。重挂、切支与周目变化按快照重建。 |

运行 `pnpm test:browser` 可复现 `tides.json` 与 `tides-*.png`。[作品侧回归](../../tests/koma-tides.test.mjs) · [十潮账本与 Fast 故障注入](../../../koma-stage/tests/tides.test.ts) · [浏览器用例](../../../koma-stage/tests/tides-ui.ts)

### 切片 4 实测记录 · 2026-12-13

Lutie `a8bd5d6+`（作品包 `0.5.0`）与 Stage `79a7c9e+`（协议 `0.5.8`）。Lutie 构建、单测 **229/229**、Smoke **19/19** 通过。36 个共享 ESM 的三份副本与服务端入口共 **109/109** 项 SHA-256 一致。服务端入口摘要为 `3f4813a25d1f7d49c82b288ea87d409bae77fcbcef1ad28d3ab1332eca3ba08b`。Stage 类型检查、构建、Vitest **14 文件 69/69** 与全量 Mock 浏览器回归通过。Stage 生产代码与加载动画锁定文件均通过改动前后核对。

| 检查项 | 实测结果 |
| --- | --- |
| 凝晶与预约 | 作品包用第 42 切面终局样本验证静水、释怀、箱庭、放归、逆转和野史。支持空封、单颗心智、两至三颗普通星。重复、混选、单颗普通星和缺少浅滩提箱或成熟果实的放归均被拒绝。重复请求复用回执，重挂和手动留影簿读回沿用首次选择、时间戳和子区。 |
| 互动与镜头 | 浏览器覆盖浅滩放归、客厅箱庭、错层观察室野史与观察窗静水。现场与重温均核对背景和主题。六种结局从开场到落幕逐次核对 Writer 报文中的站位、三张留影来源、意向、封存对象和原版护栏。 |
| 同名工具与汇合 | 作品用 `AsyncLocalStorage` 隔离请求。并发普通场要求 `title / episodes`，尾声仅接受 `{gmNote}`。两种先后顺序都在中间状态重挂。末页确认静默完成，归档卡以真实工具参数提供原文且无分幕锚点。归档前后逐字段比对，除终局记录外，本周目仍为第 42 切面，星图、历史、留影、体征和退潮记录一致。 |
| 故障与恢复 | 浅滩开场失败后重挂续演。静水开场直接用底本，野史保留自由输入和已演段落后用底本收尾，客厅在批注失败后使用本地手记。四种路径各有一张主区归档卡。另以本地 HTTP Mock 验证开场、自由回应、手动收尾和归档的 400、429、停止、格式错误与更换模型重试。 |

自动化使用隔离 SQLite 和按场景提供工具返回值的 Mock。Stage 内置静态 Mock 按动作名查单份样本，`commit_scene_settlement` 固定携带普通分幕字段，在尾声会触发异常恢复窗。实测点「使用本地手记继续」可归档，卡片显示尾声摘句。完整两周目连续通关由切片 5 验收。

运行 `pnpm test:browser` 可复现 `ending.json` 和 `ending-*.png`。[作品侧六种结局](../../tests/koma-ending.test.mjs) · [并发工具与归档账本](../../../koma-stage/tests/ending.test.ts) · [浏览器与回放](../../../koma-stage/tests/ending-ui.ts)

### 切片 5 实测记录 · 2026-12-13

Lutie `a8bd5d6+`（0.5.0）与 Stage `79a7c9e+`（协议 0.5.8）。Lutie 构建、单测 **232/232**、Smoke **19/19** 通过。独立版留影簿通过 1600×900 和 1280×720 两档浏览器验收。Stage 类型检查、构建、Vitest **15 文件 70/70** 与全量 Mock 浏览器回归通过。36 个共享模块的三份副本和服务端入口共 **109/109** 项 SHA-256 一致。服务端入口摘要为 `6f1bf5f64e082a27d026b42b3ed39db0ba27f320dd6341eb93829564b1ac26d7`。Stage 生产目录、五个加载动画文件、地图湿度场及原稿提示词通过切片前后哈希比对。

连续回归使用内存 SQLite 和按场景返回工具参数的 Mock，由 `extension.initial()` 建档，逐季执行正式命令。第一周目末季的 Mock 通过 `advance_season` 提交伴星、升职与连线，守门通过后得到带「水、光」两个锚点的心智「回声」。[测试输入与逐季命令](../../../koma-stage/tests/next-run-fixture.ts) · [两周目断言](../../../koma-stage/tests/next-run.test.ts)

| 边界 | 实测结果 |
| --- | --- |
| 凝晶与摇篮 | 第一周目第 42 切面按节点 ID 封存一枚心智，归入野史。摇篮只接受静置柜内 0～3 枚不同晶核 ID。第二周目继承柜藏、档案与研究事实，在同一分支写入新的 `runStart`，回到 Cycle 02、第 5 切面。第二次归档后用标题新开局进入第三周目，摇篮为空，仪器可重新申领。 |
| 既视感 | 多轮场在末页与 GM 批注汇合后按最终焦点判定。两种先后顺序各自读回中间检查点，均只消费一次「玻璃」、生成一枚旧梦，随后普通晶核苏醒。心智在第二周目第 5 切面首次命中「水」，重复命中没有额外消费。第 15 切面达到 Cycle 04 并就绪，第 16 切面走专属重逢后苏醒。[引擎](../../src/game/engine-v3.ts) · [回归](../../tests/koma-ending.test.mjs) |
| 科研仪器 | 第一周目提箱至浅滩，两次餐厨后耗干凝润，回池后调潮汐工况，再次提箱达到高压，晚年经历退潮。第二周目从 02 错层观察室领取局部微雾座、隔音手提罐、以太稳频音叉。每件走一次静默 reducer，零模型调用，零叙事楼层。重复申领时检查点保持原位。[命令](../../src/koma-app/game-actions.ts) · [入口](../../prototype/js/v3-play.js) |
| 开局与分支 | 未封存时标题新开局沿用本周目编号、摇篮与起始科研资格，清空本次的领取和锚点记录。旧档编号落后于柜藏或历代档案时，重开按已封存的最高周目校正。工作台重置在准确的 `runStart` 分叉，切回原支恢复领用状态。独立新会话的档案、摇篮与槽位均为空。 |
| 六槽与兼容 | 核对待凝晶、尾声已预约、尾声进行中、已归档、下一周目起点和二次归档六个检查点。每份摘要按当时的周目、镜头、阶段生成。另用 `a8bd5d6` 的 0.5.0 运行时生成已封存、潜伏、待重逢三份旧档副本，逐一存取并比对原检查点与档案，验证范围限同版本。 |

浏览器从标题跳过序章，提箱前往浅滩，完成末次退潮、非空凝晶、互动尾声、摇篮选位和三件仪器领取。游戏内保存二周目起点，大厅保存领用后的快照并从起点分叉，游戏读回领用后的原支，重温首周目浅滩尾声，再进入重逢。重复的中间季节通过同一账本执行命令，第 42 与第二周目第 16 切面重新挂载时核对检查点。运行 `pnpm test:browser` 可复现 `next-run.json` 和 `next-run-*.png`。[浏览器用例](../../../koma-stage/tests/next-run-ui.ts)
