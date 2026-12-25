# Cycle 01「桌面生态缸」全流程接入计划 · 评审稿

> **历史归档**　当前范围与验收见[C1 统一计划](../design/cycle1-nursery-plan.md)。　｜　**后续评审**　首周目从序章直入 C2，塑形从二周目归档入口解锁。下文首轮 `completeNursery` 分支为早期设想。旧物的点数和宿主、手势的后续用途、在线初始化与固定事件的修订建议见[初生记忆与第一次结算](cycle1-nursery-first-impressions-2026-12-25.md)。

依据本轮交接要求和设计定稿 §3～§7。视觉与动效已定版。本稿覆盖开局规则、双端持久化、Koma Sound、四步交互和终局回望。三个阶段分别校验、汇报。[设计定稿](cycle1-nursery-tank-plan.md)

**目标体验**　一周目保持原版序章直入 Cycle 02，不弹桌面生态缸。二周目起在归档后点击「开启下一次观察」正式解锁 Cycle 01「桌面生态缸」：铺底与埋核 → 置物 → 滴水与双旋钮 → 破壳初见 → 进入新一轮观察舱；并在该轮 C8 首次落幕后回到同一只缸静默回望（水和灯仍听操作，幼体已沉寂）。

## 一、二审结论与约定

当前引擎已经预留建局参数，四步选择可以全部在本地完成。一周目保持现有序章直入 `DEMO_START_SLICE`（第 5 切面、C2），走默认均衡开局；二周目起才在归档后触发 C1 桌面生态缸塑形。塑形期间零模型请求、零季节推进，完整选择随 `startNextRun` / `nextRun` 一次性原子提交。

| 核对项 | 项目现状与处理 |
| --- | --- |
| 数据接口 | `NurseryConfig.constitution`、`soilBias`、`bonusSatellites` 和 `startNextRun(state, coreIds, nursery?)` 已存在。按最新要求采用两参数 `applyNursery(state, nursery)`。晶核 ID 只走下一局的外层参数。[类型](../../src/game/core-types.ts) · [引擎](../../src/game/engine-v3.ts) |
| 本轮起点 | 本地 `update` 目前只在换周目时更新 `folio.opening`。Hosted 的 `restartObservation` 只带回晶核 ID。两处都要能恢复塑形后的开局，否则重开会丢失土壤、伴星和体质。[本地存储](../../src/browser/store-v3.ts) · [重开逻辑](../../src/game/engine-v3.ts) |
| 双端一致 | Hosted 的界面读 `hud`，行动预估和序章读 `chamber`。两路都需拿到快照与体质。旧物候选从权威 Profile 计算，向界面提供候选 ID，避免用精简归档猜测完整记录。[投影](../../src/koma-app/server-entry.ts) · [运行端口](../../prototype/js/shell.js) |
| 体感文本 | `context.ts` 重导出 `compilePhysiologyCue`，实际实现位于 `perception.ts`，状态读取路径为 `/vitals/body`。共用一处定性文案，核对双端实际模型输入。[体感](../../src/llm/perception.ts) · [读取路径](../../src/llm/state-vfs.ts) |
| 序章入口 | `transitionToAct` 在减弱动效下会提前返回，现有捕获监听会截走指针与按键。把流程判断放在动效分支之前，独立标记首次进入、恢复和主动重播。[序章](../../prototype/js/opening.js) |
| 声音入口 | 按最新清单新增五组，敲缸复用 `world.pane.tap`。独立预览绕过正式 shell，音频桥还会对所有 preview 静音。正式模式预览须显式安装并启用音频，保留其他预览的静音约定。[音频桥](../../src/audio/lutie-bridge.ts) · [入口](../../prototype/js/boot.js) |
| 真实晶核 | 旧档允许缺少 `spectrum`，预览的 `paintCrystal` 会直接取颜色下标。接入真实柜子时沿用归档页的浅蓝回退色。晶核位置由入缸顺序推导。[归档画法](../../prototype/js/ending-exhibit.js) · [生态缸](../../prototype/js/nursery-orb.js) |

### 设计稿留白处的建议值

以下为本稿提议，供评审时直接调整。

- **底沙**　细白海砂取 `attachment`，深湾玄武砾取 `boundary`，柔光以太砂取 `self`。三者分别偏向温和包覆、坚实分界和内在微光。远海水样可独立引向 `horizon`。
- **伴星**　每件旧物恰好生成一颗，总点数定为 10，`m = 0`。现有 `addSatellite` 会把小于 10 的总量补至 10，统一在目录里配足，提交前后数值一致。沿用原有通用建网接口和历史调用约定。[伴星逻辑](../../src/game/concept-graph.ts) · [原有用例](../../tests/v3-run.test.mjs)
- **跳过**　记录细白海砂、空旧物、空水样、静静看着、双旋钮居中、`skipped: true`。体质均衡，土壤与伴星沿用普通开局。二周目保留玩家已明确埋入的晶核顺序，空选即空缸开局。C8 也可回望这份快照。
- **两个跳过入口**　生态缸内的「跳过」完成默认塑形后接图鉴与观察舱。序章自身的「跳过」和 Esc 沿用直接进舱语义，首轮尚待塑形时先落下默认快照。重看序章只控制播放。
- **回望时长**　首次进入后暂按 8 秒无操作自动归档。拧动、点按或键盘操作会重新计时，拖动或页面隐藏期间暂停。玩家可随时点「继续归档」。减弱动效下保留操作与主动继续。
- **刺激倍率**　按文档中的「认知刺激」收窄到 `loadPlan.stimulus`，仅改变场所与外出带来的刺激。测试将单独对照选项压力、互动增长与 GM 调整。

## 二、阶段一 · 规则、协议、存档和声音

### 1A　先定数据流与目录

在 [core-types.ts](../../src/game/core-types.ts) 提取 `NurseryConstitution`，新增轻量 `NurseryTankRecord`。快照保存 `substrate`、`decorId`、`sampleId`、`firstGesture`、`flow`、`lumen`、`skipped?`。使用稳定 ID，只有跳过记录允许空旧物和空水样。`NurseryConfig` 增加可选 `tank`，`RunV3` 和 `RunView` 增加可选 `nurseryTank`、`constitution`。新塑形局明确写入均衡态，缺省字段的旧档原样往返。

新增 `src/game/nursery.ts`，只放纯数据、确定性选择与编译逻辑。浏览器和 Hosted 共用同一份生成模块。共享文件枚举已自动覆盖新增的 game 模块。[构建规则](../../scripts/shared-runtime.ts)

| 输入 | 编译结果 | 要验证的边界 |
| --- | --- | --- |
| 三种底沙 | 对应轴加 0.06 | 水样同轴时累加，异轴时分别保留，增量合计至多 0.28，交由 `newWeb` 统一归一化 |
| 磨圆浅滩砾、折光旧玻璃片、低鸣小铜环 | 宿主依次为 `touch / glass / water`，建议 `(p,k,m)` 依次为 `(8,2,0) / (4,6,0) / (7,3,0)` | 宿主均为开局已有节点。感官图标另取 `touch / light / sound`，确保图标有对应路径 |
| 二周目代表性信物 | 用已归档的留影、晶核名、锚点和摘句匹配已有信物目录的名称与别名，先取最近周目，同局按目录顺序去重，追加至多两件 | 只从当前分支可证明的记录选取。按模板 ID 映射到开局已点亮的宿主，点数同基础旧物。历史快照按已存 ID 还原，候选排序变化也能重开 |
| 静湾回水、暖灯浅滩水、深井培养液、远海潮汐样 | 依次给 `boundary / attachment / self / horizon` 加 0.22，色温为灰青、浅琥珀、冰薄荷、深靛蓝 | 只编译最终选中项，换选和退回均覆盖草稿 |
| 贴掌、双敲、暖灯、静观 | 只记初见动作 | 四种手势编译出的属性完全一致。暖灯的临时演出与旋钮提交值独立 |

`deriveConstitution(flow, lumen)` 同时检查高侧阈值 0.65 和差值 0.20。流度占优取 `dense`，照度占优取 `delicate`，其余取 `balanced`。按旋钮百分档测试浮点临界值，包括 `0.70/0.50`、`0.65/0.45`、反向组合和刚差一档的组合。两端最终以同一函数判断。

### 1B　提交边界与起点恢复

| 路径 | 载荷与写入 |
| --- | --- |
| 完整塑形 | 草稿只含四个选项 ID 和两个有限的单位区间数值。校验目录与可选资格后由 `compileNurseryConfig(draft)` 生成快照、体质、土壤和伴星 |
| 默认塑形 | 只接受精确的 `{ skipped: true }`，统一调用 `defaultSkippedNursery()`。拒绝夹带属性或部分选择 |
| 首周目 | Standalone 用 `game.update` 调用 `applyNursery(state, config)`；Hosted 用 `command('completeNursery', draft)`，加入 `stateOnlyActions`，严格 Zod 校验后在服务端编译、应用 |
| 下一局 | Standalone 调用 `startNextRun(state, coreIds, config)`；Hosted 用 `command('nextRun', { coreIds, nursery: draft })`。继续兼容旧的 `{ coreIds }`，保留已封存、柜内真实 ID、互异、至多三枚以及 `runStart` 语义 |

1. **一次性生效。** 严格检查 `history.length === 0 && slice === DEMO_START_SLICE && phase === 'brief' && !run.nurseryTank`。任一失败由引擎返回原对象。首次应用须有快照，复用 `newWeb` 与 `rebase`，保持已抽取的事件、研究资格、晶核和 Profile。服务端拦截越权、重复及过期提交，避免生成空检查点。
2. **开局一致。** `newRun` 与 `applyNursery` 共用体质及快照写入规则。Standalone 首次塑形视为关键持久化，同时更新当前局与 `folio.opening`，即使关闭自动记录也能恢复。写盘失败保留旧起点和草稿。Hosted 重开同一局时从已验证快照重建配置，再按现有规则恢复入缸顺序、研究资格与事件。已封存后另起一局沿用原入口语义。
3. **读取兼容。** [save-v3.ts](../../src/game/save-v3.ts) 校验可选枚举、ID、有限数值、跳过形状和新快照的一致性。历史无字段、旧起点和旧手动槽保持可读，缺省倍率 1.00。存档校验只核对历史 ID 合法性，当前候选资格在新提交时检查。维持 `saveLine: "0.5"` 与 V3 结构。
4. **双端投影。** [readGame](../../src/game/view-v3.ts) 与 [project](../../src/koma-app/server-entry.ts) 同步输出。测试 `hud`、`chamber`、本地预估和实际结算。服务端拒收客户端自报的体质、土壤、伴星、未知字段及跨档信物。

### 1C　倍率与体感

| 体质 | 干区耗水 | 认知刺激 | 体感追加 |
| --- | ---: | ---: | --- |
| 均衡或缺省 | 1.00 | 1.00 | 沿用原文 |
| 致密 | 0.85 | 1.08 | 体表凝胶比寻常稍厚实，离水更从容，但遇强刺激回神慢半拍。 |
| 柔敏 | 1.15 | 0.90 | 凝胶轻薄清透，情绪随光水变化得快，离水也比寻常更易发干。 |

- [entryDelta](../../src/game/action-cost.ts) 在干区房间的原有气候、季节和设备系数合并后，取整前乘一次。按房间分支覆盖办公室等干区，保留池内、湿台回复和外出独立结算。
- [loadPlan](../../src/game/cognitive-load.ts) 只调整 `stimulus`。通用 `multiplier` 还会作用于选项、交互和 GM 调整，须保留原公式。覆盖房间与外出刺激、零刺激、消化、底压、存量负荷、旧在途回合及预估一致性。
- [context.ts](../../src/llm/context.ts) 和实际体感读取路径共用上述短句。仅致密、柔敏追加，验证玩家可见文本与 Writer 体感中无倍率、内部键或机制提示。保留事件概率、灵感节奏、体力上限和 C7～C8 固定十潮。前世晶核只承载记忆与重逢。

### 1D　Koma Sound

沿用 [配方](../../src/audio/recipes/lutie.v1.json)、[纯模态合成](../../src/audio/dsp/fluidic-ui.ts) 与 [音频桥](../../src/audio/lutie-bridge.ts)。Dmaj9 和声、短包络、低增益，禁用宽带白噪。利用现有声像、变体、冷却和复音预算。

| cue 与总线 | 调用与时点 |
| --- | --- |
| `nursery.dial.tick` · `sfx_ui` | `nurseryDial(x, value)` 在刻度实际改变时触发。阻尼黄铜微响，约 40 ms 冷却，随值轻微升调，初始化与恢复静音 |
| `nursery.drop` · `sfx_world` | `nurseryDrop(x)` 在水滴触水帧发声，Minnaert 水珠接轻短扩散尾音 |
| `nursery.submerge` · `sfx_world` | `nurserySubmerge(x, variant)` 按 `sand / core / decor` 区分落砂、晶核触底和旧物就位，闷触后跟两三颗小泡 |
| `nursery.orb.bloop` · `sfx_world` | `nurseryKnock(x, alive)` 先响既有玻璃声，活体约 150 ms 后轻啵。`nurseryStroke(x)` 按实际受压轻划触发，独立冷却，避免一次手势重复计声 |
| `nursery.hatch` · `sfx_world` | `nurseryHatch()` 对准伞缘初现，只响一次柔和水下和声 |

音频桥监听 `data-nursery`。`sculpt` 沿用 `opening` 声场，`dormant` 沿用末潮安静底声，保留旋钮与玻璃。生态缸专用方法按激活状态放行，避开观察窗专用的 `window` 判断。切到回望、隐藏、退场或换会话时取消延迟声，触发前复核活体状态。真实手势解锁音频，遵守主音量、音效音量和静音。独立模式预览用内存数据接音频桥。

**阶段一验收与汇报**

- 先补 `tests/nursery.test.mjs`，覆盖目录与边界、伴星实值、同轴相加、跳过、四项闸门逐一失败、重复提交、重开与写盘失败、存档往返、两端相同输入、非法载荷、三体质预估与结算、五组注册和静默约束。
- 顺序执行 `npm run build && npm test`，确认共享模块哈希、旧测试和新增测试。另跑 `node tests/koma-sound-audit.mjs`，检查每个 cue 的 PCM、峰值、直流、尾音和 UI 疲劳度。按现有审计要求，峰值大于 −70 且至多 −1 dBFS，尾音低于 −65 dBFS，坏样本为零。[审计实现](../../src/audio/index.ts)
- 汇报现有用例通过数、新增用例、拒绝路径、两端同稿对照及五条音效实测值。

## 三、阶段二 · 四步玩法与三种预览

新增 `prototype/js/nursery-flow.js` 管理步骤、草稿、选择、提交和退出。沿用 [舞台挂载](../../prototype/js/nursery-motion.js)、[旋钮](../../prototype/js/nursery-dials.js)、[水流](../../prototype/js/nursery-current.js)、[幼体](../../prototype/js/nursery-orb.js) 和 [外膜](../../prototype/js/nursery-bell.js)。每次进入只挂载一套舞台，切步更新局部状态，复用 `L.loop`、UV、命中变换与现有水面事件。

| 步骤 | 操作和演出 | 完成条件 |
| --- | --- | --- |
| Ⅰ 铺底与埋核 | 首周目标题「铺底」，默认细白海砂，收起晶核架。二周目按静置柜实际内容每架五枚，支持上一架、下一架、埋入、点击缸底取回。顺序决定落点，跨页保留选择 | 满额时只提示「砂里已经放满了」。空柜、旧晶核和长名称可用 |
| Ⅱ 置入旧物 | 当前候选单选，缸侧随近景显现 `L.Icons.forItem()` 或 `sense()` 单线印记、细环和轻涟漪。切换沿用同一位置柔和替换 | 选定一件，回退重进只恢复印记 |
| Ⅲ 滴入水样 | 点选立即滴入对应色温，复用 `pour` 的触水时点，约 1.8 秒散清后留下轻微色偏。快切时让旧云退去，最终色调跟随最后一次选择 | 选定一支。旋钮四步均可调。此步按当前体质只显示一句，如「它随水轻轻起伏。」「水流推过来，它把身子收紧了些。」「细须顺着光，慢慢舒展开了。」 |
| Ⅳ 破壳与初见 | 「把掌心贴在缸壁外」映出暖晕，「隔玻璃轻敲两下」触发双波纹，「把桌灯拧暖一格」短暂提暖，「什么也不做，静静看着」留一拍静默。随后星心轻脉，展开半透明伞缘 | 确认时锁定草稿，约 1.6～2.2 秒完成演出并回调一次。减弱动效用短溶切，仍完成提交 |

**跨步骤行为**　上一步保留选择和旋钮值。退回归档、退出、会话更换时销毁草稿，清理指针捕获、计时器、音频延迟、循环和订阅。提交中锁定重复操作。失败后保留当前选择并用短句提示重试；重试复用同一份选择，避免重复破壳和落档。

**回望**　从 `nurseryTank` 和 `cradle` 直接布置终态，按已存顺序查柜子，旋钮及水体从记录值起步。暗球使用独立静态姿态，冻结呼吸、星芒、细须、内部微粒、指针偏移和吐泡。水流、环境气泡、光照、涟漪、刻度和玻璃声独立工作。旋钮只改这一屏，退出后存档逐字段相同。右栏只留题字和「继续归档」。

**界面**　沿用无框右栏和现有字体层级。罗马步骤标记、中文选项和一句状态反馈，分页使用方向与中文。检查可见文本、悬停提示及读屏反馈，旋钮以中文 `aria-valuetext` 描述手感。动态归档名称若含内部键或数字，使用中文展示别名，原始 ID 只用于命中。

**阶段二验收与汇报**

| 调试入口 | 验收内容 |
| --- | --- |
| `?preview=nursery&view=cores` | 保留现有美术对照、构图切换、海光和鱼群快捷键 |
| `?preview=nursery&mode=first` | 首周目四步完成、回退、跳过、手势与减弱动效 |
| `?preview=nursery&mode=ngplus` | 内存样本覆盖多架、无色谱晶核、旧物扩展、埋入取回与返回归档 |
| `?preview=nursery&mode=dormant` | 按压、轻敲、双旋钮、静态暗球、零啵声及继续归档 |

浏览器抽查鼠标、触屏和键盘，核对换选、快速操作、退出重进、隐藏恢复、首帧及声画时点。固定机位对照已定版水色与构图，复测连续探身的帧间隔。输出三种模式入口、关键帧和动作与声音观测结果。若本阶段改动 `src/`，再次完整构建并跑全量单测。

## 四、阶段三 · 正式入口与双端验收

### 首次进入与恢复

1. [title.js](../../prototype/js/title.js) 与 [shell.js](../../prototype/js/shell.js) 区分新开、读档、续玩与主动重播。检查 `runIndex`、起始切面、空历史、`brief`、快照和进入意图。旧档即使停在起始页也走恢复路径。已读序章标记只表示播放进度。
2. [opening.js](../../prototype/js/opening.js) 在第二句 `infant` 完成、首句 `blueprint` 出现前挂载 `first`。经 [v3-play.js](../../prototype/js/v3-play.js) 注入实际 game 端口。激活时让序章捕获监听让出输入，暂停舱内快捷键、主动问候和 HUD，屏蔽穿透并管理焦点。
3. 破壳或跳过后，待本地写入成功或 Hosted 收到对应回执再切幕。将 `completeNursery` 与现有 `prologueSeen` 串行处理。若塑形已写入、序章尚未结束，恢复时从图鉴接续。主动重播只读，提交后刷新、重看序章、读旧档和换分支均验证零重复提交。

### 终局与下一次观察

1. [finale-folio.js](../../prototype/js/finale-folio.js) 统一处理直接封存、在线落幕与 Hosted 完成回执。只在本次首次尾声退出且有快照时进入 `dormant → record`。旧档、已封存读档、重温尾声直达原归档路径。回望不产生新检查点。
2. 「开启下一次观察」先关闭归档对话框并释放焦点，再进入 `ngplus`。返回时还原同一张归档卡。完成或跳过后只发一次 `nextRun`，成功后进入新一轮观察舱。核对旧摇篮样例及「静水」结局原有闪回，避免与新破壳转场叠播。
3. 通过 `sessionEpoch`、当前局和 Hosted 检查点识别失效回调。超时先核对权威快照和周目，已成功则继续，仍未提交再允许重试。正常换周目也会改变会话，须专门验证成功回执与旧会话清理的先后。

### 最终验收表

| 范围 | 必跑场景 | 通过依据 |
| --- | --- | --- |
| 构建 | `npm run build && npm test` | 原有 365 条与新增用例全绿，生成 runtime、Vite 发行页、安装包共享字节和哈希一致 |
| 双端实机 | Standalone 发行构建及真实 Koma Stage 加载本地构建的作品，使用独立测试数据 | 两端各走首次、两个跳过入口、重看、刷新、旧档、重开、C8、归档返回和完整下一局；比对快照、点数、落点、预估和结算 |
| 可靠性 | 连击、写盘失败、断线重试、换分支、提交时退出、按压时切页 | 无半写入、重复周目、旧回调或残留音效。失败可恢复 |
| 音频 | `node tests/koma-sound-audit.mjs` 与 `node tests/koma-sound-game.mjs`，补正式路径监听 | 五组音效注册且可听。敲玻璃、压膜、旋钮各按事件触发。C8 连续操作的 `nursery.orb.bloop` 触发次数为零 |
| 视口与输入 | 1280×720、1440×900、1920×1080、2560×1440、超宽屏，常规与大字体、系统及游戏减弱动效 | 四步与回望可达、长文案完整、旋钮对位、无数值或系统键泄漏，Chrome 控制台零报错 |

每阶段报告实际改动、执行命令与结果、可验收入口和遗留项。最终附双端路径记录与关键截图，区分预览样本和正式存档验证。

## 五、施工保护与基线

- 本次评审在现有工作区和既有构建产物上运行 `node --test --test-reporter=spec tests/*.test.mjs`，365 通过、0 失败、0 跳过。此结果作为施工前基线，后续每次修改 `src/` 都须按完整构建顺序重新验证。
- 开工前记录已有修改与未跟踪文件，重点保护已修改的引擎、投影、服务端入口、生成的 runtime、地图、档案和字体适配。逐段合并，构建前后核对差异。生成文件由对应源文件同步，发现手工差异先在隔离副本核对。
- 锁定 `../koma-stage/packages/`、`characters/lutie/lutie-rig.psd`、`prototype/js/agent-presence*.js`、`prototype/js/presence-orb.js`、`prototype/css/agent-presence.css`、`tests/agent-presence-smoke.mjs`。Hosted 验收只读现有 Stage 构建，用临时数据目录运行。
- 固定六层素材、已定版水体与镜头。增量效果使用现有 2D Canvas、单线 SVG、归一化 UV 和运行时图幅。保持现有显示缩放、景深与视差参数。
