# Koma Stage × Lutie 双仓集成现状与剩余路线图

**2026-12-19 · 记忆与星图基线**　协议 0.5.18。GM 增量目录、同源旧事召回、Writer 按需求证、约定账本和中断恢复已接通。星图已验收稳定星位、分层总览、曲线追踪与星蕾点选。观测 7 分支 2 的 S8、15、19、26、27 和 44 星压力场景均已走查。双仓类型检查通过，Stage 146 项、Lutie 304 项测试通过。[记忆验收](../design/memory-recall-and-writer-ask-gm-plan.md#十落地与实档验收) · [星图调查与改造前对照](../design/late-game-star-map-audit.md)

**2026-12-18 · 汇合校验**　Stage `133cb13` 与 Lutie `2893339` 已推送为复验基线。协议 `0.5.16` 增加 `sceneFactsVersion: 1`。Lutie 和独立法庭都声明了此版本。子区转移缺少凭据时回滚，发布复盘前按当前周目的分支谱系核对双方回执。[双仓验收](koma-stage-lutie-boundary-closure-plan-2026-12-18.md)

**2026-12-18 · 职责边界收口**　基线为 Stage `508e4cf`、Lutie `b64daf9`。协议 `0.5.15` 接通结构化子区与汇合事实、共享 Surface 客户端和纯子区函数。大厅与留影簿共享六槽。自动问候和贴窗手势分开归因，携入信物固定在场。独立法庭验收与真实作品联调均由 Stage 启动。[验收记录](koma-stage-lutie-boundary-closure-plan-2026-12-18.md) · [作品适配](lutie-adapter.md)

**2026-12-16 已收官** · [公开活动接口与 Hosted 转场交接计划](surface-activity-plan.md)（`@koma/protocol` **0.5.13**）已完成 A–D 实施与双仓实机逐帧验收（进房立绘提前显现 0 帧、季末星图回闪 0 帧、切季主线程长任务 0 条、工作台与 `--play` 均接通真实公开活动流）。

2026-12-14 的阶段记录。核对基线为 Lutie `3a5774c+`（作品包 **0.5.0**）、Koma Stage `34e6a03`（`@koma/protocol` **0.5.12**），已完成餐厨版四阶段收官（含独立自包含作品包）、记忆微内核切片 0–4、三层事件导演 v1 首批 13 张卡、全量串行开关与连续低语队列。

**Hosted 已在同一分支走完两周目，且独立作品包可断外网单参数运行。** 新档通过正式命令与 Mock 连续完成 76 个常规切面、20 次退潮与 2 次归档；干净临时目录仅传 `--app` 启动已通过断外网端到端验收。[4312 手测入口](http://127.0.0.1:4312/?inspector=open) · [Lutie 适配总案](lutie-adapter.md) · [多场地接入计划](rooms-to-next-run-plan.md) · [记忆微内核架构](../design/memory-and-context-architecture.md) · [事件导演系统](../design/event-director-system.md) · [宿主架构](../../../koma-stage/docs/architecture.md)

## 一、当前能玩到哪里

| 入口 | 已接通 | 剩余事项 / 已知边界 |
| --- | --- | --- |
| 独立版 | 本地存档、离线规则和在线演出共用 V3 引擎。房间、外出、信物、概念网、退潮、终局与下周目规则均已在 Hosted 接通。[引擎](../../src/game/engine-v3.ts) · [外出](../../src/game/outings.ts) | 独立版读档合并永久档案，Hosted 读档按检查点恢复。 |
| 4312 观察舱 | 标题、序章、果冻低语入口与连续低语队列、主动问候（开季、贴窗、独行归来、场后）、工况、空间调度、四区七个房间、三地独行与提箱同行、跨房携物、三层事件导演 v1（29 张卡与地图入口提示）。星图支持驻留温习、倾听星蕾与晶核重逢。Cycle 07–08 按十潮封区，第 42 切面可回望、凝晶、互动及重温尾声。摇篮继承后回到 Cycle 02、第 5 切面，可在 02 错层观察室申领仪器。[时间表](../../src/game/season-v3.ts) · [游戏入口](../../prototype/js/v3-play.js) | 两周目回归使用场景感知 Mock；内置静态 Mock 的尾声批注可用本地手记完成。 |
| 房间剧场 | 进场转场、等待演算、多轮选项与自由输入、独立休止建议、玩家手动合书。自由输入中的告别、转述和否定交给 GM 判断，可继续演出。设置「文本 → 场内对话调度」支持在 **弹性串行**（默认：开场与自由输入经 GM，固定选项直达 Writer）与 **全量串行**（固定选项亦走 GM `sceneTask` 并遵守双门控 `gmSuggestClose`）之间切换。[导演](../../src/koma-app/director.ts) · [剧场](../../prototype/js/theatre.js) · [设置页](../../src/ui/system/pages.ts) | 内置 Mock 对普通回应采用 `respondScene`，显式合书采用 `closeScene`。低语直达 Writer，温习使用 Fast 档。 |
| 散场、记忆与换季 | 末页确认与 GM 场结算允许任意先后。记忆微内核切片 0–4（State VFS、持久化分幕账本、三级 LOD / `curate_scene_context`、`read_episode`、持久 GM 线与阈值 Compaction 交接）已接入。[结算](../../src/koma-app/game-actions.ts) · [状态 VFS](../../src/llm/state-vfs.ts) · [引擎 RFC](../../../koma-stage/docs/memory-microkernel-rfc.md) | 真实供应商下的长程 17 轮长聊与跨季压缩体验可持续手测调优。 |
| 存档与独立包 | SQLite 保存不可变检查点；正式大厅支持多会话目录、选档直达、安全回大厅、分支谱系、重演与游戏内/大厅共享 6 槽留影簿。`dist-koma/lutie.koma-app`（90 MB）已自包含前端入口、静态设置面板、3D 地图、本地字体、2D Rig、音频与 `AudioWorklet`。[账本](../../../koma-stage/packages/server/src/ledger.ts) · [打包脚本](../../scripts/build-koma.ts) | 已验证 0.5.0 同版本存档；跨版本迁移待 0.6 演进时补充。macOS 下若向 `koma-stage --app` 传入软链路径（如 `/var/folders`），需传 `realpath` 解析后的真实路径。 |

## 二、已有的宿主与创作能力

- **宿主与模型。** Manifest、服务端入口和 **38** 个共享 ESM 经过 SHA-256 校验（项目根、`dist/`、`dist-koma/lutie.koma-app/` 三处字节一致），游戏页通过专用 MessagePort 接收只读视图。模型中心支持 OpenAI、OpenAI-Compatible、Anthropic、Google，提供 GM / Writer / Fast 绑定、推理档位、工具探测和热切换。[加载器](../../../koma-stage/packages/server/src/app-package.ts) · [模型设置](../../../koma-stage/packages/server/src/model-settings.ts)
- **预设、世界书与导演。** 原生 `sequence[]` 支持历史前后排序、深度注入、当轮尾锚、四种合并策略、预填重组与双轨正则。世界书含主书《观察舱与异种生态设定》17 条、辅书《诺伦斯风物与信物志》6 条、《实时记忆与认知边界》5 条，共 28 条，支持条件触发、GM 点亮与外挂启停。事件导演 v1 已编译 22 张固定事件和 7 张突发事件并接通地图提示与场内融合。[作品组装器](../../src/koma-app/text-pipeline.ts) · [书目与编辑](../../lorebooks/README.md) · [事件编译](../../scripts/build-events.ts)
- **观察窗互动与表现。** 2D Live Rig 支持生长体型、呼吸与多轴眨眼/瞳孔追视、主动招手、中区玻璃悬停贴掌与低语水纹联动；观察窗静置收起为果冻低语入口，发送/聆听/回应期间支持通过 `.whisper-key` 或热键 `T` 连续排队（FIFO 上限 6 条，出队瞬间再绑定最新 `checkpointId`，切挂/重置/切季/离场立即清空并中止在途请求）。[低语模块](../../prototype/js/whisper.js) · [Rig 规范](../systems/lutie-rig-spec.md)

## 三、餐厨版四阶段与工程收官状态

| 阶段 / 项目 | 状态与落地 | 验收方式与证据 |
| --- | --- | --- |
| 一 · 4312 与进场回归 | **已完成。** 实配与 Mock 均已走完进场、分支、两种结算时序与异常恢复。 | 历次手测与 `koma-step3.test.mjs` / `koma-stage` Vitest 覆盖。 |
| 二 · 作品库与存档目录 | **已完成。** 正式启动器大厅、多会话目录、分支谱系与 6 槽共享留影簿已接通。[大厅](../../../koma-stage/packages/workbench/src/Launcher.vue) | 已接入 `/api/folio` 与多会话账本，旧 `local` 可读。 |
| 三 · 选档直达与安全退出 | **已完成。** `entryIntent`（`title \| resume`）、`ui.launcher` 与安全切出重挂已接入。[挂载接口](../../../koma-stage/packages/server/src/http.ts) · [桥接](../../src/hosted/bridge-client.ts) | 新档进标题、进度档直达原现场，读取历史点自动分叉。 |
| 四 · 独立作品包 | **已收官。** `npm run build:koma` 自包含打入 `prototype/`、10 个 3D 地图运行时模块、`references/audio/` 与运行时 WebP/WebM 视觉资产（含迁入宿主白名单的 `portrait-transparent.webp`），排除草稿 PNG/PSD 与编辑器缓存。[打包脚本](../../scripts/build-koma.ts) | `npm run verify:package`（[koma-standalone-pack.mjs](../../tests/koma-standalone-pack.mjs)）在干净临时目录仅传 `--app` 启动并断外网全绿通过。 |
| 全量串行与连续低语 | **已收官。** 「场内对话调度：弹性串行 / 全量串行」落盘持久化并接入 `respondScene`；连续低语队列支持在途排队、出队取最新检查点、刷新持久化与切挂清空。[低语](../../prototype/js/whisper.js) · [导演](../../src/koma-app/director.ts) | `koma-step3.test.mjs` 单测 + `llm-whisper-ui.mjs` + `verify:package` 连续三条低语、刷新读回与读档切挂清空全绿通过。 |
| 记忆微内核（切片 0–4） | **已接入。** State VFS、分幕账本、Lens 调焦与阈值 Compaction 已在协议 `0.5.12` 对齐落地。[架构说明](../design/memory-and-context-architecture.md) | `koma-lorebook.test.mjs`、`koma-step3.test.mjs` 与 `koma-stage` `34e6a03` 回归通过。 |
| 公开活动流与 Hosted 转场收口 | **已收官。** Koma Stage 新增通用 `Surface Activity`（`@koma/protocol` `0.5.13`），Lutie 统一托管全屏等待幕、季末交接与真实活动流，5 个 Agent Presence 锁定文件零变更。[实施与验收记录](surface-activity-plan.md) | Stage `vitest` 108/108 + `verify:release`；Lutie `build` + `test` 285/285 + `smoke` 19/19 + `verify:package` + [koma-surface-activity.mjs](../../tests/koma-surface-activity.mjs) 2/2 全绿。 |

## 四、2026-12-14 工程收官复验记录

- **全量构建与类型检查。** `npm run build`（`vue-tsc` + `build:koma` + `vite build`）**0 错误通过**；生成独立作品包 `dist-koma/lutie.koma-app`（90 MB，38 个共享 ESM 与项目根及 `dist/` 三处 SHA-256 完全一致）。
- **核心与协议单测。** `npm test` **250 / 250 通过**（含 `koma-step2` 独立包完整性校验与 `koma-step3` 全量串行双门控校验）。
- **原生低语 UI 回归。** `node --test tests/llm-whisper-ui.mjs` **1 / 1 通过**（15.5s，验证既有错误冻结、设置恢复、读档/回标题取消与离线 28 字边界零回归）。
- **独立作品包断外网验收。** `npm run verify:package` **1 / 1 通过**（12.1s）：干净临时目录仅传 `--app` 启动 `koma-stage` 并硬拦截全部非本机外网请求；实测标题入场、本地 `LXGW WenKai Screen` 字体 `.woff2` 加载、2D Rig 渲染、LUTIE 感官视角透明立绘 `200 OK`、Web Audio 与 `AudioWorklet`（`dattorro-reverb.js`）及本地 BGM 加载、连续 3 条低语按 3 个递进 `checkpointId` 依次落库（零 `HEAD_STALE`）与刷新持久可读、读档切挂立即清空队列并拒绝陈旧在途请求（`409 MOUNT_STALE`）、切换「全量串行」后打开 WebGL2 3D 地图进入餐厅并提交 `{ pick: 0, fullSerial: true }` 均通过，全程零意外 404 与 `pageerror`。
- **浏览器冒烟测试。** `npm run smoke`（`passage-smoke.mjs` + `agent-presence-smoke.mjs`）**19 / 19 通过**（1m46s）。
