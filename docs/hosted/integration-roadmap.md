# Koma Stage × Lutie 双仓集成现状与剩余路线图

更新于 2026-12-12。核对基线为 Lutie `5c9d8e2+`（作品包 **0.5.0**）、Koma Stage `f0ef772+`（`@koma/protocol` **0.5.8**），已完成正式启动器大厅、六槽共享留影簿与「多场地到第二周目」切片 1（四区七房）。

**当前可从正式大厅进入多会话存档，在 4312 观察舱连续游玩全部四个分区、七个房间（Cycle 02–06）、星图换季与六槽共享存档。下一项交付是独立作品包与多场地计划切片 2（外出与信物回流）。** [4312 手测入口](http://127.0.0.1:4312/?inspector=open) · [Lutie 适配总案](lutie-adapter.md) · [多场地接入计划](rooms-to-next-run-plan.md) · [宿主架构](../../../koma-stage/docs/architecture.md) · [工作台规范](../../../koma-stage/docs/workbench-ui-spec.md)

## 一、当前能玩到哪里

| 入口 | 已接通 | 还缺什么 |
| --- | --- | --- |
| 独立版 | 本地存档、离线规则和在线演出共用 V3 引擎。引擎已包含房间、外出、信物、概念网、退潮、终局与下周目规则。[引擎](../../src/game/engine-v3.ts) · [外出](../../src/game/outings.ts) | 这些规则需要逐项接入 Hosted 的命令、只读投影与游戏界面。 |
| 4312 观察舱 | 标题、序章、观察窗低语、工况、空间调度、四区七个房间（主水池、浅水平台、错层观察室同室、维生与培育区、客厅、餐厨、卧室）与跨房携物。新局从 Cycle 02、第 5 切面开始。[时间表](../../src/game/season-v3.ts) · [游戏入口](../../prototype/js/v3-play.js) | 三地外出、Cycle 07–08 晚年十潮/驻留温习/星蕾重逢与第 42 切面终局封存尚未在 Hosted 开放（见切片 2～5）。 |
| 房间剧场 | 进场转场、等待演算、多轮选项与自由输入、独立休止建议、手动合书和明确离场输入。选项最多 3 个。开场与自由输入经 GM，固定选项和低语直达 Writer。经 GM 的轮次需要 GM 与 Writer 同时建议才显示休止气泡。[导演](../../src/koma-app/director.ts) · [剧场](../../prototype/js/theatre.js) | 目前采用弹性串行。观察窗发送后仍等待回复，全量串行开关和连续低语队列待接。 |
| 散场与换季 | 末页确认与 GM 场结算允许任意先后。分幕归档、回放定位、星图牵线、季末演化与下一季低语已贯通。[结算](../../src/koma-app/game-actions.ts) · [归档](../../../koma-stage/packages/workbench/src/StageZoneCard.vue) | 分幕可阅读、定位，留影与 GM 检索仍以整场为单位。 |
| 存档与恢复 | SQLite 保存不可变检查点。正式大厅支持多会话目录、选档直达、安全回大厅、分支谱系、重演与游戏内/大厅共享 6 槽留影簿。快速重挂时，旧执行退出后由最新挂载接手同一笔待结算。[账本](../../../koma-stage/packages/server/src/ledger.ts) · [游戏内恢复](../../prototype/js/hosted-flow.js) | 待凝晶、尾声中与已归档状态的存档摘要待切片 4～5 补齐。 |

## 二、已有的宿主与创作能力

- **宿主与模型。** Manifest、服务端入口和 36 个共享 ESM 经过校验，游戏页通过专用 MessagePort 接收只读视图。模型中心支持 OpenAI、OpenAI-Compatible、Anthropic、Google，提供 GM / Writer / Fast 绑定、推理档位、工具探测和热切换。在途执行使用受理时的配置。[加载器](../../../koma-stage/packages/server/src/app-package.ts) · [模型设置](../../../koma-stage/packages/server/src/model-settings.ts)
- **预设与审计。** 原生 `sequence[]` 支持历史前后排序、深度注入、当轮尾锚、四种合并策略、预填重组和双轨正则。当前餐厨将两步规划段放在当轮输入之后，第 4 轮起尾锚包含休止提醒。低语使用独立短序列。抽屉可对照阅读稿、完整原文、送模消息和工具结果。[作品组装器](../../src/koma-app/text-pipeline.ts) · [装配台](../../../koma-stage/packages/workbench/src/StageDeck.vue)
- **世界书。** 主书《观察舱与异种生态设定》17 条（含浅水平台、卧室），辅书《诺伦斯风物与信物志》6 条、《实时记忆与认知边界》5 条，共 28 条。Markdown 目录映射为树，支持条件、常驻、GM 点亮与外挂启停。未触发的静态正文按需回读。[书目与编辑](../../lorebooks/README.md) · [宿主挂载](../../../koma-stage/packages/server/src/lore-library.ts)

## 三、餐厨版四阶段收官

| 阶段 | 状态与目标 | 验收条件 |
| --- | --- | --- |
| 一 · 4312 与进场回归 | **主链通过。** 实配手测已有换季记录。Mock 已走完进场、分支、两种结算时序和异常恢复。 | 复验见第四节。真实供应商的长聊、分支和首段延迟可继续手测记录。 |
| 二 · 作品库与存档目录 | **已落地。** 正式启动器大厅、多会话目录、分支谱系与游戏内/大厅共享 6 槽留影簿已接通。[大厅](../../../koma-stage/packages/workbench/src/Launcher.vue) · [作品库](../../../koma-stage/packages/workbench/src/LibraryHome.vue) | 已接入 `/api/folio` 与多会话账本，旧 `local` 可读，会话与六槽共享回归通过。 |
| 三 · 选档直达与安全退出 | **已落地。** `entryIntent`（`title \| resume`）、`ui.launcher` 与安全切出重挂已接入宿主与桥接。[挂载接口](../../../koma-stage/packages/server/src/http.ts) · [桥接](../../src/hosted/bridge-client.ts) | 新档进标题、进度档直达原现场，读取历史点自动分叉，返回大厅回收挂载。 |
| 四 · 独立作品包 | **待收官。** 包内已有服务端、共享模块、世界书与展示规则，缺少入口页及完整前端资源。4312 仍依赖 `--surface ../project-lutie`。[构建脚本](../../scripts/build-koma.ts) | 在干净目录仅传 `--app` 启动，断外网用 Mock 验证页面、切景、字体、Rig、音频与 AudioWorklet，纳入发布检查。 |

### 完整 Hosted 作品还需三项

| 项目 | 通过条件 |
| --- | --- |
| 全量串行与连续低语 | 可切换每轮经 GM。连续三条低语按出队时最新检查点依次提交，刷新可读，切换挂载后旧队列失效。[低语](../../prototype/js/whisper.js) |
| 多场地与完整周目 | **切片 1（四区七房）已落码**；剩余切片 2～5（六种外出、Cycle 07–08 退潮/温习/星蕾/重逢、第 42 切面终局、选晶核与两周目回归）按计划推进。[分步接入计划](rooms-to-next-run-plan.md) · [全案与 Demo 范围](../design/游戏全案设计总纲（v3.0）.md) |
| 分幕记忆与长聊折叠 | 分幕可独立检索。让 GM 和 Writer 按分支与视角消费摘要，在 17 轮长聊和跨季请求中核对已覆盖明细确实退出上下文。目前 `summaries` 仅有表结构。[记忆检索](../../src/llm/gm-tools.ts) · [数据库](../../../koma-stage/packages/server/src/database.ts) |

## 四、2026-12-12 复验记录

- **双仓单测与类型检查。** Lutie **213/213** 单测通过；Koma Stage 全部包与测试 `typecheck` 通过，Vitest **12 文件 / 65/65** 全绿（已同步七房通用 `Scene` 命令与同室清零贴窗断言）。
- **浏览器与七房链路。** 已有观察舱、星图、餐厨（[dining-ui.ts](../../../koma-stage/tests/dining-ui.ts)）与七房端到端用例（[rooms-ui.ts](../../../koma-stage/tests/rooms-ui.ts)，覆盖 3 次餐厨耗干凝润 → 回池补水 → 卧室/浅水平台跨房携物与存读回放 → 错层观察室同室相处）。
- **结算恢复。** 隔离库复现末页确认后立即重挂与重启恢复均已通过。[回归用例](../../../koma-stage/tests/scene-recap.test.ts)
- **实配记录。** 只读核对已有「开局 10」执行记录，餐厨分幕结算已提交，季末一次 503 后成功换季，随后完成低语。本轮自动化全部使用本地替身。
