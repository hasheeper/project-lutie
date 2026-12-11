# Koma Stage × Lutie 双仓集成现状与剩余路线图

> **唯一进度单一事实源** · 更新于 **2026-12-11 22:50**  
> **双仓代码基线**：`project-lutie` `6ac4270`（Lutie **0.5.0** Hosted 基线 + 提示词原稿恢复） · `koma-stage` `1da6d1b`（0.5 工作台基线） · `@koma/protocol` **0.5.7**  
> **配套规范**：[Lutie 适配总案](lutie-adapter.md) · [Koma Stage 宪章](../../../koma-stage/docs/design-philosophy.md) · [Koma Stage 架构总纲](../../../koma-stage/docs/architecture.md) · [工作台前端规范](../../../koma-stage/docs/workbench-ui-spec.md)

---

## 一、 当前已经接通的链路

**已经接通的是开发宿主里的单会话餐厨纵切与 0.5.x 核心架构能力**：Lutie 的真实标题、观察舱和剧场运行在 Koma Stage 的全视口 `iframe` 内，状态和存档由 SQLite WAL 独占管理，餐厨多轮、装配台、分幕复盘与分支回放均读真实楼层与执行证据。

| 模块 | 0.5.7 实码现状 |
| --- | --- |
| **作品包校验与桥接** | 宿主核验 Manifest、服务端入口及 36 个共享 ESM 的 SHA-256；专用 `MessagePort` 下发只读视图，Hosted 屏蔽单机存档与 AI 设置页。[加载器](../../../koma-stage/packages/server/src/app-package.ts) · [Hosted 桥](../../src/hosted/bridge-client.ts) |
| **全局模型中心** | 四协议（OpenAI / Anthropic / Google / OpenAI-Compatible）+ GM / Writer / Fast 绑定，密钥仅存服务端（脱敏尾号、留空保原值），支持目录发现、单次探测与抽屉热切换（在途轮次锁定受理时绑定）。[配置仓](../../../koma-stage/packages/server/src/model-settings.ts) |
| **餐厨子区与休止共振** | `openDining` 建立唯一激活子区，开场与自由回应交 GM（查星/连线/留影、点亮世界书、追加场记、`run_writer`），预选项与低语走 `direct_writer`。已落地 `gmSuggestClose && suggestClose` 共振判定，玩家常驻掌握「合上手记」终审权。[导演与车道](../../src/koma-app/director.ts#L314) · [SKILL.md](../../src/koma-app/SKILL.md) |
| **原生预设、三本世界书与证据** | 落地原生 `sequence[]`、四种合并策略、预填重组与 SDK 前最终 `messages[]` 留证；落地 [lorebooks/](../../lorebooks/README.md) 三本 Markdown 世界书、宿主目录外挂与 `mounts.json` 启停；落地 StageDeck 三页签、Obsidian 书树、采用稿 `rawText` 翻面与左缘 [StageTimeline.vue](../../../koma-stage/packages/workbench/src/StageTimeline.vue)。 |
| **事后分幕与分支隔离** | 玩家离场后，末页确认与后台场结算可任意先到；`commit_scene_settlement` 产出 `episodes[]` 并确定性缝合起止轮次，主区 [StageRecapCard.vue](../../../koma-stage/packages/workbench/src/StageRecapCard.vue) 支持逐幕展开与定位轮次；`fork / switch / resetRun` 严格隔离激活子区、场记、点亮词条、待印证星线与信物认识。[账本](../../../koma-stage/packages/server/src/ledger.ts) |

---

## 二、 剩余工程与闭环断点

### A. 可安装、可读档的餐厨版（3 项工程 + 1 轮整链交验）

| 优先级 | 工程项 | 现状断点 | 完成与通过条件 |
| --- | --- | --- | --- |
| **1** | **启动器大厅与多会话目录**（原切片③） | 正式 [App.vue](../../../koma-stage/packages/workbench/src/App.vue) 取 bootstrap 即挂 iframe，生产路由仍写死 `sessionId = 'local'`，大厅停在 [design/v07](../../../koma-stage/packages/workbench/design/v07/Preview.vue)。 | 新增作品注册校验、`/api/apps`、多会话与分支 CRUD 及轻量摘要（Cycle/切面/地点）；复用 RP 目录与唯一分支谱系挂现有模型中心；增量迁移 WAL 库保留 `local` 原字节与旧版本状态。大厅 0 iframe、0 游戏提交。 |
| **2** | **读档直达、安全退出与待结算自愈**（原切片④） | `/api/mount` 尚无 `init.entryIntent` 原子绑定，退出未做服务端卸载撤销；已复现**待结算重挂竞态**（挂起 GM 结算后立即重挂撞同请求 ID 留 `pendingError`，需手动 `retryDiningNotes`）。 | 选定 `sessionId + branchId + head` 与 `entryIntent` 原子绑定：初始档入标题，进度档直达舱内/剧场/星图；读 head 沿原支，读非 head 才分叉；空闲一键回大厅，忙时原位确认并先收束旧执行再接力，覆盖快速重挂与重启只落盘一次。 |
| **3** | **自给自足的 `.koma-app` 发行包** | `dist-koma/lutie.koma-app` 尚缺 `prototype/index.html`、样式、Rig、字体与音频，仅传 `--app` 启动报 `ENOENT`（目前靠 `--surface ../project-lutie` 补足）。 | 将游戏页面、桥接、本地字体、Rig、贴图、音频与 AudioWorklet 收入包内可服务根；复制到干净目录仅传 `--app` 启动，**断外网**实测切景、表情与音频全过，纳入 `verify:release`。 |
| **4** | **双仓整链 Mock 复绿与 4312 实配手测** | [dining-ui.ts](../../../koma-stage/tests/dining-ui.ts#L139) 从标题进空间调度等待 `.callout[data-zone="3"]` 超时；当前 0.5.7 组合尚未做真实模型手测。 | 先修绿从标题进餐厨的浏览器用例并重跑全量 Mock（双结算顺序、A→B→A、取消、重启）；配对启动 4312 完成真实模型自由对话、长聊、分叉与首段延迟手测。 |

### B. 完整 Hosted Lutie 作品版（3 项后续能力）

| 顺序 | 能力 | 当前状态 | 还需完成 |
| --- | --- | --- | --- |
| **5** | **全量串行开关 & 连续低语 FIFO** | 弹性串行与双模型共振判定已入 [director.ts](../../src/koma-app/director.ts#L314)；服务端已有分支串行队列，但 [whisper.js](../../prototype/js/whisper.js#L27) 发送后仍锁输入框。 | 补全量串行切换开关；解锁 Hosted 观察窗连续录入，出队时再取最新 head、切挂载作废旧队列；用三条真实低语验收 `+1/+2/+3`、刷新恢复与幂等。 |
| **6** | **Hosted 全程玩法（多场地、退潮与终局）** | Hosted 目前仅放行 Cycle 1–6 餐厨，其他房间、外出、星蕾、温习、重逢、仪器领取及第 42 切面终局多落到 `observeOnly`（[v3-play.js](../../prototype/js/v3-play.js#L106)）。 | 先打通一条直达 Cycle 7–8 退潮与终局批注/下周目选晶核的 Hosted 主路径，再逐项放开其余房间与特殊交互。 |
| **7** | **分幕平权记忆与上下文真折叠** | 主区已可展示 `episodes[]`，但游戏留影与 `recall_snapshots` 仍按整场写入/检索，`summaries` 仅有表未接入实际上下文编译。 | 建立分事件检索索引使分幕与独立短场 100% 平权；让后续 GM/Writer 真正消费已折叠摘要，在 42 切面与十七轮标杆长聊中从执行证据验证请求体不再全量携带已覆盖明细。 |

---

## 三、 最近一次隔离复验基线

- **Koma Stage**：Node 26 严格类型检查通过；Vitest 12 文件 **54/54** 通过（`--maxWorkers=2`）；发布扫描 **3,948** 个文件第三方原生二进制为 0；归档专项 [scene-recap-ui.ts](../../../koma-stage/tests/scene-recap-ui.ts) 通过。
- **Project Lutie**：Node 单测 **207/207**、smoke **19/19** 通过；5 个锁定文件哈希零变更；Standalone 纯离线 0 网络回归通过。
- **已知待修**：[dining-ui.ts](../../../koma-stage/tests/dining-ui.ts) 标题进餐厨路径超时、当前 0.5.7 实配模型手测待执行。
