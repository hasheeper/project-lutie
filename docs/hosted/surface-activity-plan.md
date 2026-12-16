# Koma Stage 公开活动接口与 Lutie 转场交接计划

2026-12-16 · **已收官（A–D 全部验收通过）**。实施基线为 Koma Stage `b23c29b+`、`@koma/protocol 0.5.13`、Lutie `e3bc67e+`。通用协议正式契约已同步维护至 [Koma Stage 核心架构总纲](../../../koma-stage/docs/architecture.md#56-iframe-桥接协议与跨文档热键)。

**Koma Stage 告知作品当前请求实际走到了哪一步，作品决定玩家看到什么、何时揭幕。** 活动流丢失时，已有的命令、回执、场景演出仍能独立完成。

## 1. 已复现的两处交接问题

用现有作品包、隔离存档和模拟模型进入客厅并完成切季。延迟开场与切季请求以观察等待状态。以下是 Hosted 路径的采样结果。

| 位置 | 实测 | 对应调用 |
| --- | --- | --- |
| MAP → 客厅 | 地图淡出与房间淡入重叠。两次采样中，露缇在球幕出现前已显现约 0.31 秒，等待期间又消失。 | [入场](../../prototype/js/v3-play.js#L193)先等 [Passage](../../prototype/js/passage.js#L47) 完成 380ms 揭幕，再调用 [Theatre.begin](../../prototype/js/theatre.js#L584)。 |
| 概念网 → 切季 | 等待期间仍处于 `mode=web`，星图底图仍在。撤幕后旧概念网回闪，再进入切季。 | [Hosted 等待](../../prototype/js/hosted-flow.js#L18)立即撤幕后，[剧场](../../prototype/js/theatre.js#L867)才关闭概念网。[切季](../../prototype/js/season.js#L168)经 [Feedback](../../prototype/js/feedback.js#L136) 排队接管。 |
| 等待文字 | 标题与第一行重复，之后没有新行。预览的滚动来自独立展示流程。 | [Hosted 固定标题](../../prototype/js/hosted-flow.js#L3) · [展示流程](../../prototype/js/v3-showcase.js#L55) · [已有三行控制器](../../prototype/js/agent-presence.js#L53) |

切季采样另见 77ms、64ms 两个主线程长任务，耗时来源待定位。验收时分别记录画面串帧和帧耗。

## 2. 通用接口提案

沿用现有 `Journal → /api/events → Workbench → MessagePort`。服务器从执行事件中挑出作品声明可公开的步骤，同一条 SSE 连接增加 `activity` 事件。工作台将其交给当前游戏页。原始 `execution` 沿用 Inspector 权限，公开活动在工作台与 `--play` 都可用。

### 作品声明与消费者

在 [KomaApp](../../../koma-stage/packages/protocol/src/index.ts#L272) 增加可选的静态声明。作品选择允许发活动的命令，以及每种操作的公开键。宿主只识别通用调度阶段、工具生命周期和声明结构。

```ts
type PublicActivitySpec = {
  actions: readonly string[]
  agent?: string
  tools?: Readonly<Record<string, string>>
}

// Lutie 在 server-entry.ts 的 defineKomaApp 中声明，其他作品自选映射。
const publicActivity: PublicActivitySpec = {
  actions: ['openScene', 'openEnding', 'finishSceneSeason'],
  agent: 'prepare',
  tools: {
    inspect_stars: 'stars',
    trace_links: 'links',
    recall_snapshots: 'memories',
    read_episode: 'episodes',
    run_writer: 'perform',
    advance_season: 'season',
  },
}
```

游戏页用当前命令和公开键查本作词表。例如开场的 `prepare` 是「正在整理这一幕的开场」，`memories` 是「正在翻阅留影」。查阅动作只有在实际调用时出现。季末可以直接执行 `advance_season`，直达 Writer 的作品也可以仅声明 `run_writer`。标题独立提供目的地或操作名称。

### 下行消息

```ts
type SurfaceActivity = Identity & {
  type: 'ui.surface.activity'
  clientRequestId: string
  executionId: string
  seq: number
  stepId: number
  key: string
  phase: 'start' | 'response' | 'complete'
}
```

- `Identity` 沿用 `sessionId / branchId / mountId / mountEpoch`。服务器只向对应作品、会话的连接发送，工作台校验当前挂载与转发中的请求，游戏桥再校验挂载和请求归属。
- `seq` 沿用执行日志序号，允许间断。用 `executionId + seq` 去重。`stepId` 取这次操作开始事件的序号，同名工具可多次或并发调用。服务器内部用 `toolCallId` 配对。
- `key` 只能来自作品预声明的公开键。服务端逐字段新建消息并严格校验。工具输入输出、模型文本、原始错误、内部推理、未公开剧情和任意 `data` 均留在原有执行链。未知键静默跳过。
- `bootstrap → init.capabilities.activity?: boolean` 宣告支持，游戏在 `ready` 可选回传 `activity: true` 订阅。仅双方支持时向端口转发。沿用握手版本 1。旧作品沿用原有等待逻辑。新版 Lutie 遇到旧宿主或断线时显示单行标题和本地真实准备状态。

### 真实事件如何转换

| 执行事件 | 公开活动 |
| --- | --- |
| 首次 `model_start(role=gm)` → 对应成功的 `model_response` | `agent` 键开始、完成。首轮只展示一次准备，底层重试沿用该步骤。 |
| 已登记的 `tool_call` → 同一调用的 `tool_result` | 相应公开键开始、完成。重复查阅各自配对。 |
| `run_writer` 中的 `writer_result` | 对已有步骤可发一次 `response`，表示生成结果已通过解析。Writer 的模型请求和格式修复合并在这个步骤内。 |
| `running / done / failed / cancelled` | 建立或清理临时配对。工具失败不能标记成功，最终失败和取消由原命令结果处理。 |

活动只用于展示，既有 [Journal](../../../koma-stage/packages/server/src/journal.ts#L59) 是事件来源。直接 Writer 和 GM 委派都经过 [invoke](../../../koma-stage/packages/server/src/agent.ts#L175)，可共用配对逻辑。沿用现有数据库、执行预算和调用次数。后续若要显示某颗星的名字，先约定可公开的对象引用和已见性校验，首版只发活动键。

**步骤完成、命令提交、画面就绪是三个不同的时点。** [Ledger](../../../koma-stage/packages/server/src/ledger.ts#L877) 先发布 `done` 再通知视图订阅者。活动消息无权更改存档、确认成功或撤幕。界面以当前命令成功、已应用的目标视图和目标首帧共同决定交接。

## 3. 实施顺序

### A · Lutie 先收口转场，适配现有宿主

1. 由 [hosted-flow.js](../../prototype/js/hosted-flow.js) 管理一次完整的全屏等待。命令可以分两次提交，等待幕由整个转场持有。取消、重试、切档和成功各有明确的交还目标。移除与标题相同的首行。
2. 地图确认后合幕，遮满时收起地图并接管等待。保持 `enterScene → openScene` 的检查点顺序，第二条命令在第一条成功并应用新视图后创建。由唯一入口发起，避开 `prelude()` 自动开场与 `theatreBlocked()` 对转场的互锁。读档停在 `prelude` 时只补开场。房间背景、立绘首帧或既有降级路径、首句都就绪后一次揭幕，首句打字从揭幕时开始。快响应直接揭向实景。
3. 季末在遮满时收起概念网及其底图，再显示等待。将现有 [beforeReveal](../../prototype/js/season.js#L67) 交接扩展到 Hosted，并把切季首帧准备移到释放球幕之前。检查 HUD 的 `inert` 和焦点归属。最终切面走汇总就绪分支，避免等待不存在的切季动画。
4. 核对星图特殊入场、[尾声预约与续播](../../prototype/js/finale-folio.js#L97) 和失败返回。全屏等待中错误先交给原有恢复弹窗，取消回到有效画面。场内回应保留原位 180ms 轻等待，低语和温习保留局部反馈。减动效模式同样保证交接，快路径零人为等待。

### B · Stage 提供可选活动接口

1. 在 [协议包](../../../koma-stage/packages/protocol/src/index.ts#L48) 定义声明、可选握手字段和严格下行结构。以一个无 Lutie 依赖的示例作品验证通用性。
2. 在 [Server 的事件发布处](../../../koma-stage/packages/server/src/http.ts#L193) 增加公开投影。仅在声明的命令执行期间维护配对，执行终结、切挂或连接关闭后回收。重连从当前可确认的活动继续，允许缺行；历史回填只服务工作台。
3. [Workbench](../../../koma-stage/packages/workbench/src/surface.ts#L357) 在既有 SSE 上接收并校验，按 `sameMount`、当前握手、订阅状态和 `forwarded` 转发。背景结算与其他窗口的活动不能占用当前请求。单独验证 `--play` 可以收到公开活动且原始执行流仍关闭。

### C · Lutie 接入真实活动

1. 同步新版 `@koma/protocol` 本地压缩包、依赖与锁文件。在 [作品入口](../../src/koma-app/server-entry.ts#L114) 声明映射，在 [bridge-client.ts](../../src/hosted/bridge-client.ts#L205) 为 `prepareCommand` 增加可选的请求级活动回调，在发送前绑定到实际 `clientRequestId`。
2. 将消息映射到已有 `session.activity({ id, type, label, eventId })`。`id` 由执行号与步骤号组成，`eventId` 由执行号与序号组成。完成事件复用原行，响应文案只有提供新信息时才追加。按真实到达顺序显示，最多三行。
3. 游戏内新尝试跟随新请求号，回执恢复复用原请求号。抽屉重试以 [ui.surface.retry.requestId](../../../koma-stage/packages/workbench/src/surface.ts#L241) 关联新命令，原失败的 `executionId` 仅用于定位旧尝试。重复请求合并时只保留一个等待会话。回执、错误、中止、超时、切挂时解除绑定，忽略迟到消息。

### D · 验收

| 范围 | 通过条件 |
| --- | --- |
| 协议与 Server | 原生工具和文本兼容路径均覆盖。旧作品、新旧宿主组合、未声明工具、同名并发、重试、失败、取消、断线均有用例。公开消息严格限定字段，活动开关两侧的提交结果与检查点数一致。 |
| Workbench 与游戏桥 | 工作台和 `--play` 各跑一次。真实查询才出现对应行，直达 Writer 无虚构前置步骤。重放回执、后台结算、切档 A → B → A 与迟到事件均无串场。 |
| Hosted 实机 | 在隔离作品包用 Mock 覆盖快慢响应、慢背景、立绘延后、取消重试、减动效、普通切季及最终汇总。按帧核对地图和立绘提前露出 0 帧、撤幕后旧概念网回闪 0 帧。失败恢复后可操作，首句和命令各执行一次。 |
| 回归与耗时 | 增加独立 Hosted 用例，复用现有 [作品包测试](../../tests/koma-standalone-pack.mjs) 的隔离启动方式。比较同条件帧耗和长任务归因。沿用 [等待界面规格](../systems/agent-presence-spec.md) 的五个锁定文件和现有组件 API。 |

## 4. A–D 收官验收记录（2026-12-16）

| 验收项 | 实测结果 | 证据 / 入口 |
| --- | --- | --- |
| 协议与 Server | `@koma/protocol` 升级 `0.5.13`；覆盖无 Lutie 依赖独立作品（`direct_writer` 无虚构前置步、失败后抽屉重放、`/stop` 取消零泄漏、旧作品缺省关闭）以及 `--play` 下 `native` / `text_compat` 双路径、SSE 断线重连与回执重放。Stage 23 文件 **108 / 108** 全绿，`pnpm -r typecheck` + `tsc -p tsconfig.tests.json` + `verify:release`（4393 文件）全通过。 | [surface-activity.test.ts](../../../koma-stage/packages/server/src/surface-activity.test.ts) · [agent.test.ts](../../../koma-stage/packages/server/src/agent.test.ts) |
| Lutie 构建与核心回归 | `npm run build`（含 `dist-koma/lutie.koma-app`）0 错误；`npm test` **285 / 285**；`npm run smoke` **19 / 19**；`npm run verify:package` **1 / 1**（断外网独立包）；5 个 Agent Presence 锁定文件 `git diff` 零变更。 | [koma-standalone-pack.mjs](../../tests/koma-standalone-pack.mjs) |
| Hosted 实机逐帧与错误恢复 | 新增隔离回归 **2 / 2** 通过：覆盖工作台与 `--play`（原始 `execution` 0 条）、真实工具活动流（不重复标题、未调用工具不出现、最多 3 行）、慢背景 + `L.rigReady` 延后、快/中速（150ms）/慢响应、减动效、取消入场（`returnBeforeEntry`）、弹窗重试、抽屉重试（`ui.surface.retry` 唤醒冻结球幕）、重放回执、后台结算隔离及切支 `A → B → A` 串场隔离。逐帧核对：**进房前露缇提前露出 0 帧、等待幕下首句打字 0 帧、中速响应半透硬切 0 次、季末撤幕后旧概念网回闪 0 帧**，切季后 `.hud.inert === false`。 | [koma-surface-activity.mjs](../../tests/koma-surface-activity.mjs) |
| 第 42 切面与尾声 | 实机验证第 42 切面收季直接释放球幕进入汇总弹窗（不等待不存在的切季动画），`openEnding` 完整呈现「准备画面 → 回望走过的时光 → 准备这一幕的对白 → 已收到尾声回应」；`observation.ts` 与 `ending-ui.ts` 全部 4 套尾声主题通过。 | [tides-ui.ts](../../../koma-stage/tests/tides-ui.ts) · [ending-ui.ts](../../../koma-stage/tests/ending-ui.ts) |
| 主线程帧耗与长任务归因 | 季末转场全窗口（收起概念网 → 等待幕 → 切季仪式结束，306 帧）实测 **>50ms 长任务 0 条**、**≥34ms 帧间隔 0 次**（`Console.close` 10.5ms、`showTransition` 7.3ms）。早先采到的单帧峰值（52–128ms）已归因为：(1) 首次冷启动等待幕时锁定文件 `presence-orb.js` 创建 WebGL 上下文与编译 40 面体着色器（热切换回落至 7.3ms）；(2) 点击收季前首次打开中心确认弹窗的静板烘焙（发生在 `finishSceneSeason` 之前）；`season.js` 的 `bakeSheet()` 已通过 `requestIdleCallback` 预烘焙，切季实测 0ms。 | CDP Profiler & `PerformanceObserver('longtask')` 采样 |

> 注：Koma Stage 既有浏览器脚本中 `dining-ui.ts`（低语路由替身）、`tides-ui.ts`（`instinct` 旧提示词文案正则）与 `rooms-ui.ts`（餐厨凝润消耗曲线）存在早先 `97866cf` / `e3bc67e` 作品规则演进带来的基线断言漂移，与本次 Surface Activity 接入及转场改动无关。
