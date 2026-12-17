# Koma Stage × Lutie 职责边界调查

2026-12-17 · Koma Stage `0fa2cd7` · project-lutie `f2d45b1` · 作品 release `0.5.0` · `@koma/protocol` `0.5.13` · 握手版本 `1`

**影响最大的一处职责倒置发生在工作台与账本之间。** 在作品包提供给工作台的显示清单里去掉「场内回应」，玩家仍能对话和离场，最后却无法结算。另一部作品把网页入口放在 `web/`，通过大厅注册后，内置资源服务对入口返回 404。两个现象都已用本地隔离实例复现。

**直接影响玩家的一处原则冲突发生在 Lutie。** 输入「收拾东西，但不要送她回池边。」会被程序判为要求离场。即使 GM 读懂了否定句，提交继续演出也会被拒绝。这里已经越过了「玩家决定何时结束」的边界。

Stage 的模型执行、检查点、分支和因果差分已有独立复用能力。第二部作品要顺畅接入，协议须明确什么必须留证，作品须能声明自己的资源和语义，宿主还需要提供可选的通用交互实现。

| 优先级 | 调查结果 | 主要责任 |
| --- | --- | --- |
| 先处理 | 展示配置控制楼层、分幕来源和部分操作权限 | Stage 协议与 Server，Lutie 迁移声明 |
| 先处理 | 自由文本被强制判离场，自动问候以玩家动作进入历史 | Lutie 交互和输入归因，Stage 补齐来源表达 |
| 第二部作品接入前 | 静态目录、GM 口吻、模型路由和角色推断带有首作假设，Writer 自定义字段在执行时被拒 | Stage |
| 下一次记忆与工作台调整 | Lens 接受屏蔽后仍有同一信物进入提示，复盘提案易被当成实际变化，预填正文与模型原文混淆 | 双仓分别修正投影与展示 |
| 后续抽取 | 通用客户端握手、回执、撤销和子区辅助逻辑主要由 Lutie 实现，下一部作品要读首作源码才容易接对 | Stage 提供默认能力，作品保留规则 |

## 一、按什么原则判断

宪章把认知负担分给三层。确定性代码判断什么可以成立，GM 自主选工具并提交提议，Writer 在给定视角内演出。再沿仓库划一道边界，**作品定义事实的含义与合法变化，Stage 保证这些变化在正确分支恰好提交一次，工作台展示已经留下的证据**。是否值得抽成通用能力，取决于换成一部没有星图、季节、Yuma 和观察窗的推理剧后，这条规则是否仍成立。[宪章四纲](../../../koma-stage/docs/design-philosophy.md#L16) · [三层分工](../../../koma-stage/docs/architecture.md#L30) · [微内核职责](../../../koma-stage/docs/memory-microkernel-rfc.md#L47)

| 宪章要求 | 当前实码与判断 |
| --- | --- |
| 控制反转与三层分工 | 基本成立。作品用 `dispatch` 选择车道、工具与交付条件。Stage 执行工具、约束准入与终止，Writer 通过独立的无工具请求生成，作品负责解码、守门和应用。固定选项直达、确定性外出底本都符合这一分工。[导演](../../src/koma-app/director.ts#L293) · [宿主执行](../../../koma-stage/packages/server/src/agent.ts#L203) · [Writer 调用](../../../koma-stage/packages/server/src/agent.ts#L97) |
| 回合主权与双串行 | 前台命令按分支排队。确认离场后才启动场结算，与读末页并行，汇合后才允许常规压缩。这是 RFC 明定的两步提交。主动问候另有真实时间触发和归因问题，见第三节。[分支队列](../../../koma-stage/packages/server/src/ledger.ts#L665) · [汇合契约](../../../koma-stage/docs/memory-microkernel-rfc.md#L98) · [场间压缩](../../../koma-stage/packages/server/src/compaction.ts#L107) |
| 一场一个子区 | 正常路径成立。Lutie 以入场楼层为 `zoneId`，按演出递增 `zoneTurn`，Stage 按 ID 聚成一张卡。协议只投影一个活动引用，进出场约束和轮次连续性仍依赖作品，结算时宿主再校验覆盖。[作品](../../src/koma-app/server-entry.ts#L221) · [分组](../../../koma-stage/packages/workbench/src/zones.ts#L10) · [楼层核对](../../../koma-stage/packages/server/src/causality.ts#L106) |
| 休止建议与玩家终审 | 正常续演走单方或双门控，玩家有常驻离场按钮。自由输入的离场正则存在反例。三轮后更换提示尾锚在引导节奏，代码仍允许继续演出。[建议门控](../../src/koma-app/director.ts#L449) · [尾锚](../../src/koma-app/text-pipeline.ts#L120) · [按钮](../../prototype/js/theatre.js#L1134) |
| 透明装配、真实原文、事后分幕 | 装配条目、实发消息、采用稿和修复证据可查。17 轮三幕、回滚和分叉测试通过。预填原文及复盘显示还存在口径差异，见第五节。[装配](../../../koma-stage/packages/workbench/src/stage-deck.ts#L75) · [分幕实测用例](../../../koma-stage/tests/causality.test.ts#L25) |
| 工作台复用与前后台分离 | 游戏和抽屉分属 iframe 与外层工作台。检查点选择和原始字段仍使用原生控件，按宪章字面有偏差。工作台细则将否决范围收窄到正文上方常驻表单和折叠正文。两处均在检查器内，建议统一规范范围。此次未做 RP／ASK 逐像素比对。[宪章](../../../koma-stage/docs/design-philosophy.md#L134) · [工作台细则](../../../koma-stage/docs/workbench-ui-spec.md#L142) · [变量](../../../koma-stage/packages/workbench/src/StageVariables.vue#L100) · [字段](../../../koma-stage/packages/workbench/src/StageRawFields.vue#L13) |

## 二、显示配置怎样改变了游戏结果

Stage 的 `InspectorStyle` 标明仅供展示。加载器把其中的 `stream` 和 `actions` 合入执行扩展。随后账本用 `stream.actions` 决定是否预分配、写入和返回楼层，用 `stream.settlement` 找到先到的 GM 楼层，还从 `actions` 读取能否重演和撤回入场。协议对 `floorActions` 的承诺是成功必有楼层。这两套声明可以互相冲突。[展示定义](../../../koma-stage/packages/server/src/inspector.ts#L3) · [合入扩展](../../../koma-stage/packages/server/src/app-package.ts#L41) · [协议承诺](../../../koma-stage/packages/protocol/src/index.ts#L303) · [操作权限](../../../koma-stage/packages/server/src/ledger.ts#L596)

```mermaid
flowchart LR
  A["作品 floorActions"] --> C["预分配 floorId"]
  B["工作台 stream.actions"] --> C
  B --> D["是否写入 floors"]
  C --> E["作品 apply 建立子区"]
  E --> D
  D --> F["从 display.zone 重建分幕楼层"]
  G["工作台 stream.settlement"] --> H["查找先到的 GM 楼层"]
  F --> I["汇合与分幕提交"]
  H --> I
```

**对照实验**　最小作品 `postcard` 将 `stamp` 列为 `floorActions`。两次执行都让计数从 0 变为 1，检查点都前进。省略 `inspector` 时，`apply` 收到楼层 ID，数据库新增 1 行。仅增加 `inspector.stream.actions = []` 后，`apply` 收不到 ID，回执 `floorId` 为空，新增 0 行。[准入判断](../../../koma-stage/packages/server/src/ledger.ts#L399) · [预分配](../../../koma-stage/packages/server/src/ledger.ts#L788) · [落库](../../../koma-stage/packages/server/src/ledger.ts#L841)

**Lutie 对照实验**　在内存里复制加载后的扩展，逐次只改一处配置。走餐厨入场、开场、点合书、等 GM 先交付、玩家确认。同一套作品包、静态 Mock 和全新内存账本得到以下结果。

| 唯一变化 | 实际结果 |
| --- | --- |
| 使用当前配置 | 确认前隐藏复盘，确认后进入 `settle`，生成 1 幕 |
| 清单移除 `enterScene` | 已进入 `prelude`，活动子区为空，入场楼层为 0。此组在入场后停止 |
| 清单移除 `respondScene` | 确认时报「分幕轮次超出本场对白」，状态仍在 `theatre`，生成 0 幕 |
| 保留清单，仅移除 `stream.settlement` | 确认前复盘已可读，确认时报「分幕缺少场结算来源」，生成 0 幕 |

当前配置能走通，以上是**修改展示配置造成的反例**。Lutie 刻意让序章、末页确认等动作静默，且有些静默动作仍要推进检查点。迁移时应由执行协议明确“留叙事楼层、仅提交状态、只读”三种结果，保留原有静默语义。工作台只过滤已经保存的记录。先让旧包按现有规则映射，随后让新包显式声明，加载时报告互相矛盾的配置。[Lutie 清单](../../src/koma-app/inspector.ts#L55) · [入场依赖](../../src/koma-app/server-entry.ts#L222) · [查找 GM 楼层](../../../koma-stage/packages/server/src/ledger.ts#L440) · [静默动作测试](../../../koma-stage/tests/scene-recap.test.ts#L68)

更深一层，`Outcome.result` 允许任意 JSON，实际跨仓却依赖 `decisionId`、`awaitingConfirmation`、`settlementFloorId`、`closingDecisionId` 和 `mode === 'close'`。工作台还会从收尾请求 ID 推断关联，因果账本从 `display.zone` 推断事件归属。第二部作品很难仅靠类型实现。应将子区与轮次、收尾决定、汇合来源和复盘引用放进协议的可选结构化字段。GM 与玩家谁先到的处理属于宿主，哪些操作使本场结束属于作品。[协议](../../../koma-stage/packages/protocol/src/index.ts#L229) · [作品回执](../../src/koma-app/server-entry.ts#L250) · [账本读法](../../../koma-stage/packages/server/src/ledger.ts#L452) · [工作台推断](../../../koma-stage/packages/workbench/src/stream.ts#L162)

## 三、玩家主权在哪些入口失真

### 1. 程序先于玩家决定了是否离场

架构明文禁止以关键词表代替意图判断。Lutie 的 `requestsSceneClose` 允许「收拾」与「送她回池边」之间出现任意一段非句末文字。命中后导演只获准调 `run_writer`，任务要求交付 `close`。若 GM 返回 `continue`，作品会拒绝。游戏界面的本地失败恢复也复用这个判断。[架构红线](../../../koma-stage/docs/architecture.md#L108) · [匹配式](../../src/game/providers.ts#L157) · [决策](../../src/koma-app/director.ts#L305) · [交付校验](../../src/koma-app/director.ts#L449) · [恢复入口](../../prototype/js/hosted-flow.js#L242)

| 餐厨开场后的输入 | 实际调度 |
| --- | --- |
| 「今天就到这里吧。」 | GM 必须交付 `close` |
| 「我先送你回水里，再聊一会儿。」 | GM 交付 `continue` |
| 「收拾东西，但不要送她回池边。」 | GM 必须交付 `close`。用遵守任务的 Mock 交付后，活动子区清空，生成离场决定 |

建议保留合书按钮、明确的文本命令和旧档已选离场动作。普通叙事文本继续交 GM 理解，存在歧义时给玩家可忽略的离场建议。让同一个已确认的离场意图驱动调度、作品守门和失败恢复，避免不断扩写否定词表。[现有文本离场用例](../../tests/koma-step3.test.mjs#L280) · [应用动作](../../src/koma-app/game-actions.ts#L206)

### 2. 自动问候会变成玩家行为

开季、独行归来和场后余韵都可以由 Surface 定时发起 `greetWhisper`。贴窗驻留有明确手势来源。四种问候都直达 Writer，都会写入当季记录并占用机会，贴窗还会增加 4 点陪伴。协议要求自动续办省略玩家描述，当前四种问候都生成 `playerOrigin.method = action`。本地发出一条开季问候，新增 1 个楼层和 1 条低语，楼层将「新季来到观察窗前」记作玩家动作。随后 GM 历史投影也会读取这个标记。[触发](../../prototype/js/season.js#L167) · [定时与资格](../../prototype/js/whisper.js#L158) · [实际写入](../../src/game/engine-v3.ts#L743) · [来源契约](../../../koma-stage/packages/protocol/src/index.ts#L309) · [来源实现](../../src/koma-app/inspector.ts#L26) · [历史投影](../../../koma-stage/packages/server/src/timeline.ts#L138)

**归因错误已确认，主动问候能否独立提交需要产品定案。** 这条链没有后台 GM 抢跑，也没有推进季度，但玩家在窗口停多久可能改变检查点和记忆。建议保留露缇的主动感，将自动余韵归到触发它的动作或明确记作作品事件，贴窗只记实际手势。玩家本人输入、Yuma 的演出台词、露缇主动发起应分别留证。当前引擎用几句固定文案反推主动低语，改文案也可能改变后续陪伴计分，宜用来源字段兼容旧记录。[计分](../../src/game/engine-v3.ts#L651) · [导演归因要求](../../src/koma-app/SKILL.md#L5)

### 3. 取消播放、撤回执行和切换挂载有不同后果

用真实 `connectHosted`、Node MessageChannel、简化宿主转发和内存 Ledger 验证，发送开季问候后立即调用本地 `abort()`，调用方收到 `AbortError`。端口只发出 `ready` 和 `command`。同一挂载下宿主仍可提交，客户端接收新检查点并产生一次外部回执。界面允许时有播放迟到回复的路径，实际出现频率尚未测量。切挂另有代际失效和服务端中止机制。[本地取消](../../src/hosted/bridge-client.ts#L224) · [外部回执](../../src/hosted/bridge-client.ts#L143) · [播放条件](../../prototype/js/whisper.js#L633) · [切挂处理](../../../koma-stage/packages/server/src/ledger.ts#L705)

通用客户端应区分停止等待、请求取消、已提交回执。作品决定过时的台词是否播放。宿主依据执行状态答复是否已提交，保留已提交事实。最小验收是同一挂载下打开输入框打断主动问候，迟到回执不会抢占玩家的新对话。

## 四、哪些 Lutie 约定进入了通用宿主

### 1. 资源服务要求第二部作品模仿首作目录

Manifest 接受相对入口。内置静态服务却只接受 `prototype/`、`references/`、`design-studio/` 三个顶层目录，并单独放行 `design-studio/space.mjs`。这些路径与 Lutie 的打包脚本吻合。最小作品在同一个真实目录下放两份相同的 HTML，注册入口为 `web/index.html`，成功通过包加载和大厅注册。内置 Surface 端口请求入口返回 **404**，请求 `prototype/index.html` 返回 **200**。本实验用真实路径，排除了临时目录软链差异。[Manifest](../../../koma-stage/packages/protocol/src/index.ts#L214) · [服务规则](../../../koma-stage/packages/server/src/site.ts#L50) · [注册逻辑](../../../koma-stage/packages/server/src/site.ts#L83) · [首作打包](../../scripts/build-koma.ts#L59)

应由包声明公开目录或资源清单，宿主按声明提供入口、共享模块和资源，在注册时用同一规则验证入口可读。旧包沿用已有布局。第二作品验收用独立目录、普通 ESM、独立角色表，从大厅走到首条命令。

### 2. Writer 工具声明和执行接受的字段不同

用一个只在内存运行的法庭作品，给标准 `writerCall` 增加顶层必填字段 `speakerId`，声明本轮由法官发言。工具目录按作品的 `writerSchema` 生成，校验通过。进入 `runAgent` 后，宿主又按固定的四字段结构解析，报 `Unrecognized key: "speakerId"`，作品的 `projectWriter` 一次也没有执行。去掉该扩展字段的对照组成功进入 Writer。[声明类型](../../../koma-stage/packages/protocol/src/index.ts#L265) · [目录生成](../../../koma-stage/packages/server/src/gm-catalog.ts#L6) · [执行入口](../../../koma-stage/packages/server/src/agent.ts#L185)

Lutie 恰好使用 `presetId / mode / decision / brief`，还要求前三项同名。这是作品自己的交付约定。Stage 应明确允许扩展的位置。例如保留固定外层结构，让作品在 `brief` 内声明角色等自定义字段，工具目录和执行共用同一份校验。法官、Yuma 和露缇的语义都由各自作品解释。[标准结构](../../../koma-stage/packages/protocol/src/index.ts#L241) · [Lutie 校验](../../src/koma-app/director.ts#L393)

### 3. 用词、模型绑定和界面推断

| 宿主里的假设 | 实际影响与合理归属 |
| --- | --- |
| 通用 GM 宪法写入「星线脉络」「日常质感与克制分寸」 | 两种 GM 系统词组装路径都会带入。查证、事实归因、交付和玩家终审是共享原则。星线、温柔日常和靠环境细节破局应由 Lutie 导演手册提供。[宪法](../../../koma-stage/packages/server/src/gm-constitution.ts#L10) · [装配](../../../koma-stage/packages/server/src/agent.ts#L245) |
| 全局模型中心把 `whisper` 和 `fast` 都绑定到 Fast | Lutie 当前指定 `whisper_writer`，常规配置回落至 Writer，温习显式用 Fast。其他作品若恰好把预设命名为 `whisper`，未指定逻辑档也会走 Fast。应由作品选逻辑档，旧别名留给迁移。[绑定](../../../koma-stage/packages/server/src/model-settings.ts#L114) · [解析](../../../koma-stage/packages/server/src/models.ts#L122) · [低语](../../src/koma-app/text-pipeline.ts#L179) · [温习](../../src/koma-app/text-pipeline.ts#L68) |
| 工作台比较中文显示名「旁白」，兼容读取 `payload.pick.text`，用 `mode === 'close'` 推断收场 | 改名会改变旁白样式和卡片摘句。新作品的输入结构、模式名也要迁就首作。旁白角色、玩家来源、关闭关联宜有显式语义字段，旧楼层再用兼容推断。[正文](../../../koma-stage/packages/workbench/src/StageWriterPage.vue#L4) · [卡片](../../../koma-stage/packages/workbench/src/StageZoneCard.vue#L23) · [输入](../../../koma-stage/packages/workbench/src/stream.ts#L122) |
| 旧分支迁移识别 `newObservation`，历史复盘兼容旧字段 | 这是有存档依据的技术债。保留旧读法并集中在版本迁移层，新作品沿用 `kind: reset`、`runStart` 和正式复盘契约。[旧分支](../../../koma-stage/packages/server/src/database.ts#L50) · [旧复盘](../../../koma-stage/packages/server/src/ledger.ts#L54) |

## 五、哪些通用职责还压在 Lutie

### 1. 视角与调焦存在两条取材路径

以独行去法叶街、带回布丁、在餐厨递出为例。对 `/items/street-solo-5-1` 提交 `suppress`，宿主返回 `accepted: true`。应用该调焦后编译开场报文，`yuma-presented-item` 仍有 1 条，仍含展示名，内部模板 ID 仍被遮蔽。原因是 VFS 已跳过此路径，作品在拼装末端又从 `run` 读取递出物件。[调焦准入](../../../koma-stage/packages/server/src/working-memory.ts#L62) · [路径过滤](../../src/llm/state-vfs.ts#L363) · [额外取材](../../src/koma-app/text-pipeline.ts#L140)

Yuma 知道自己拿的东西，露缇只能从感官和对白学习，这是有意的双视角设计，已有专门测试。问题在于宿主向 GM 承诺「从本场 Writer 投影移出」，实际只作用于部分来源。建议由 Lutie 在投影阶段声明哪些是强制在场事实、哪些是可调记忆，并产出角色可见字段。Stage 给出可调候选及实际生效范围。若在场事实必须保留，工具应清楚说明屏蔽范围。这里没有证据表明模型实际让露缇提前喊出了名字。[Lens 契约](../../../koma-stage/docs/memory-microkernel-rfc.md#L141) · [双视角规则](../../src/llm/perception.ts#L33) · [现有测试](../../tests/koma-step3.test.mjs#L561)

### 2. 实际生效、GM 提案和界面文案容易混淆

向测试结算提交一个未展示的信物 ID，同时让 `deltas` 写「认识信物 · 测试信物」。守门日志明确拒绝，认识记录为 0，分幕的物品路径变更为 0，工作台读取的 `recap.episodes[].deltas` 仍有这句。界面把它列在「本幕推演」里。RFC 允许留存提案，账本确实按生效差分记账。建议主卡把提案标成导演推演，把实际所得链接到该幕生效差分。宿主维护关联，Lutie 提供「点亮星线」等可读名称。[结算投影](../../src/koma-app/scene-settlement.ts#L79) · [真实差分](../../../koma-stage/packages/server/src/causality.ts#L120) · [展示](../../../koma-stage/packages/workbench/src/StageRecapBody.vue#L55) · [RFC](../../../koma-stage/docs/memory-microkernel-rfc.md#L100)

原文翻面也有相邻问题。工作台要求看到真实 `rawText`，当前显示和复制优先取 `fullRaw`。有预填时它可能多出宿主补回的前缀。调用审计保存了两者，现有测试能证明两者不同。建议翻面明确显示模型返回和含预填采用稿。当前 Lutie 常规预设未配置预填，影响集中在使用预填的作品。[界面契约](../../../koma-stage/docs/workbench-ui-spec.md#L112) · [翻面](../../../koma-stage/packages/workbench/src/StageTurnDetails.vue#L12) · [审计](../../../koma-stage/packages/workbench/src/StageDebugDialog.vue#L161) · [差异测试](../../../koma-stage/packages/server/src/zone.test.ts#L22)

### 3. 第二部作品需要复写哪些代码

| 可由 Stage 提供的默认实现 | Lutie 应保留的选择 |
| --- | --- |
| Surface 客户端的握手、同挂载检查、回执去重、重试、活动订阅、存档请求和焦点恢复。现有协议包主要导出 Schema 与工具函数。[协议导出](../../../koma-stage/packages/protocol/package.json) · [首作客户端](../../src/hosted/bridge-client.ts#L60) | 视图解码、HUD 差分动画、立绘、贴窗、等待幕、输入框和本地偏好。Standalone 另有本地存档与在线演出需求，仍应能独立启动。[启动分流](lutie-adapter.md#L18) |
| 启用叙事子区时的基础状态变换、场记去重策略入口、点亮世界书、Lens 更新、实际车道对应的休止判断。当前宿主直接生成 `curateSceneContext`，首作须手写同名内部动作。[宿主](../../../koma-stage/packages/server/src/working-memory.ts#L76) · [作品](../../src/koma-app/server-entry.ts#L141) | 哪些镜头可注入、重逢时如何保护措辞、哪些书和物件可见、事件卡如何点亮、何种动作消耗切面。保留作品 `apply` 的最终决定权。[场记](../../src/koma-app/director.ts#L257) · [书目](../../src/koma-app/lorebooks.ts#L8) |
| 按轮次整理分幕区间、检查完整覆盖、绑定真实楼层，提供可选的区间整理函数。现有作品负责排序缝合，宿主负责拒绝断档，两层目的不同。[整理](../../src/koma-app/scene-settlement.ts#L54) · [验证](../../../koma-stage/packages/server/src/causality.ts#L160) | 从本幕实演中挑露缇原句、认识信物、累计认知限额、压力、退潮、继承和尾声规则。[认知守门](../../src/llm/cognition-guard.ts#L144) |

**可以沿用的样板是公开活动流。** 作品声明哪些动作和工具可公开，Stage 只转发约定的键、顺序和阶段，游戏决定文字与揭幕时机。已经有非 Lutie 作品验证订阅、重试和旧客户端退出路径。新机制也可以按这个方式验证。[作品声明](../../src/koma-app/server-entry.ts#L116) · [宿主投影](../../../koma-stage/packages/server/src/surface-activity.ts#L13) · [独立夹具](../../../koma-stage/packages/server/src/surface-activity.test.ts#L73)

## 六、基线差异和验证范围

- **全量串行的作用域。** 宪章写「每一轮互动」，实际开关通过剧场 `respondScene` 传递，低语和主动问候始终直达 Writer。建议将界面标成「场内对话调度」。静态 Mock 对 `respondScene` 固定交付 `continue`，实测全量串行点合书返回 `INVALID_ACTION`，同场切回弹性后合书成功。现有单测显式提供 `close`，所以能通过。这里应补齐作品样例，保留正式交付校验。[开关](../../src/ui/system/pages.ts#L118) · [调用](../../prototype/js/theatre.js#L753) · [样例](../../src/koma-app/model-samples.ts#L28) · [单测](../../tests/koma-step3.test.mjs#L396)
- **文档版本。** Stage 总纲仍以 0.5.7 和八表为基线，Lutie 适配案仍写关闭手动存档、低语优先 Fast、未知物品只发感官。现行实现支持作品声明槽位、独立低语逻辑档及递出物件双视角。RFC 的 `/notes/gm_memo` 是通用保留路径，已见读取。所查生产源码未见轻量作品的整套标准 Mutator，重度作品 Lutie 使用自身 reducer 符合设计。切片 0–4 的交付记录应按各片验收范围理解。[总纲](../../../koma-stage/docs/architecture.md#L176) · [适配案](lutie-adapter.md#L24) · [现行看板](integration-roadmap.md) · [RFC](../../../koma-stage/docs/memory-microkernel-rfc.md#L62)
- **验证依赖。** 对 Stage 的 `packages/` 和 `tests/` 统计，23 个 `*.test.ts` 文件中，7 个直接定位 Lutie，6 个经 `zone-fixture` 或 `next-run-fixture` 引用，合计 13 个文件。默认四个浏览器脚本也使用 Lutie。首作适合做跨仓集成样本，另需一部完全独立的极小作品验证宿主承诺。两个口径应分开报告。[测试入口](../../../koma-stage/package.json) · [场景夹具](../../../koma-stage/tests/zone-fixture.ts#L46) · [周目夹具](../../../koma-stage/tests/next-run-fixture.ts#L29) · [Lutie 反向接入](../../tests/koma-standalone-pack.mjs#L12)

本次使用 Node 26.8.2、现有本地作品包、Stage 源码、临时目录和内存 SQLite。最小作品验证经过 `loadApp`、`serveStage` 和实际本机 HTTP 请求。法庭样例通过 `runAgent` 调用 Mock。Lutie 实验使用 `Ledger.mount → execute → history`。调焦实验检查 `compileWriterPreset` 输出。否定句收尾和虚构信物实验仅在内存更换 Mock 交付，撤销实验用 MessageChannel 模拟宿主转发。真实供应商的文风、误判频率及浏览器播放竞态仍需另测。

| 本次复跑的现有测试 | 结果 |
| --- | --- |
| Stage 的 `ledger`、`zone`、`surface-activity`、`working-memory`、`causality`、`scene-recap` | 6 个文件，36 项通过 |
| Lutie 的 `koma-step3`、`koma-lorebook` | 2 个文件，32 项通过 |

## 七、建议的收口顺序

1. **先恢复玩家意图和事实边界。** 以否定句、自动问候、同挂载打断为反例。Stage 同步拆开展示与落库策略。验收要求对同一局隐藏任意一类工作台记录，检查点业务状态、楼层归属、汇合结果和 GM 可用事实一致。
2. **用第二部极小作品检验通用性。** 只要一个场景，两轮对话，一次分叉和一次结算。使用 `web/`、自定义旁白名、不同的动作名和非养成语气。在省略展示词典及自定义词典两种条件下，验证启动、原文、重演、两种确认顺序和读档。
3. **根据第二部作品实际重复的代码抽取客户端与子区辅助能力。** 先抽握手、回执和显式关联，随后核对调焦、休止、分幕的默认实现。保留 Lutie 的认知、感官、演出与美术决策。用现有首作测试守住旧档与历史楼层。
