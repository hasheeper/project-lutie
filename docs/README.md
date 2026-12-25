# Lutie 项目文档

按职责分为三个现行专题目录与一个历史归档目录。**Koma Stage 通用引擎与工作台文档已独立迁至隔壁仓库 `../koma-stage/docs/`。**

## 游戏设计与叙事（`docs/design/`）

| 要查什么 | 文档 |
| --- | --- |
| 世界观、八年季度循环、认知概念网与多周目 | [游戏全案设计总纲 v3.0](design/游戏全案设计总纲（v3.0）.md) |
| C1 桌面生态缸五阶段、体质调谐、破壳与初生记忆 | [C1 统一计划 · 现状、开发顺序与验收](design/cycle1-nursery-plan.md) |
| 在线叙事驱动概念生态、双轨灵感连线与节点词规范 | [叙事驱动概念生态与双轨链接设计](design/llm-narrative-concept-ecology.md) |
| Lutie 提示词架构、Post-History 思维链、AVG 幕数尺度与调优边界 | [提示词结构、方法论与调优边界](design/lutie-prompt-craft.md) |
| 露缇常驻声纹、认知阶位、均衡基线与双偏向 | [人设与认知阶位](design/persona-emergence-and-cognitive-tier.md) · [演绎档案](../characters/lutie/profile.yaml) · [分阶台词](../src/llm/persona-tiers.ts) |
| 认知负荷、初次独行重逢与提箱同行 | [外出博弈设计](design/cognitive-load-and-outing-gambit.md) · [联合勘探报告](design/cognitive-load-and-outing-gambit-audit-2026-12-16.md) |
| 露缇记忆五维度、三类物理站位、State VFS 单一管线挂载、逐幕顺序结算与无包袱演进顺序 | [露缇记忆制度、State VFS 挂载与演进规范](design/memory-and-context-architecture.md) |
| 第一批记忆改造、Writer 上行求证与观测 7 验收 | [GM 上下文瘦身、旧事召回与 Writer 上行求证](design/memory-recall-and-writer-ask-gm-plan.md) |
| 第二批心智星图勘探、跨季截图与布局对照 | [观测 7 分支 2 的心智星图](design/late-game-star-map-audit.md) |
| 三层事件导演系统（涌现 · 跨周目唯一固定事件 · 轻度突发事件）与地图微预告 | [三层事件导演系统设计草案](design/event-director-system.md) |
| 提箱同行活演改造、15 件外带信物盘点与 8 张待审事件卡收尾计划 | [提箱同行活演、外带信物与事件卡库收尾 · 现状与计划](design/outing-items-and-events-plan.md) |
| 同行对标、叙事谱系、水基母题与避坑清单 | [同行参考、叙事谱系与设计借鉴](design/llm-narrative-benchmark.md) |

## Lutie 子系统规格（`docs/systems/`）

| 要查什么 | 文档 |
| --- | --- |
| 生态舱统一操作终端（LUTIE OS）设计语言 | [终端 UI 设计语言与组件规范](systems/console-ui-design-system.md) |
| 声学合成、信号路由与配乐架构 | [Koma Sound 架构与实施规格](systems/koma-sound-architecture-spec.md) |
| 在线等待态（液态意识球 / 对白轻加载 / 动效与文案） | [Agent 响应与等待界面规格](systems/agent-presence-spec.md) |
| 角色 2D Rig 接入、14 态语义表情白名单与美术验收 | [露缇 2D Rig 与语义表情规格](systems/lutie-rig-spec.md) |

## Koma Stage Hosted 适配与进度（`docs/hosted/`）

| 要查什么 | 文档 |
| --- | --- |
| 便携包构建、签名发布、首发热更新与带档回退 | [打包计划](hosted/release-packaging-plan.md) · [版本与更新机制](hosted/versioning-and-updater-spec.md) · [二审记录](hosted/release-packaging-and-updater-review-2026-12-23.md) |
| **双仓现行进度、已接通链路与剩余工程唯一看板** | [Koma Stage × Lutie 集成路线图](hosted/integration-roadmap.md) |
| 宪章落地、宿主与作品职责、第二部作品接入及隔离验证 | [Koma Stage × Lutie 职责边界调查（2026-12-17）](hosted/koma-stage-lutie-boundary-audit-2026-12-17.md) |
| 13 个联调文件取舍、独立作品、Koma Live 回池故障与双仓验收 | [Koma Stage × Lutie 职责边界收口评估与验收方案（2026-12-18）](hosted/koma-stage-lutie-boundary-closure-plan-2026-12-18.md) |
| 七个房间（含浅水平台、卧室）、六种外出、晚年十潮、终局与多周目 | [Hosted 现状勘探与分步接入计划](hosted/rooms-to-next-run-plan.md) |
| 《光与水的孩子》面向 Koma Stage 0.5.0 的适配定案与三本世界书规范 | [Lutie Hosted 适配总案（v2.1）](hosted/lutie-adapter.md) |
| 本作 Markdown 世界书编辑与宿主外挂指南 | [lorebooks/README.md](../lorebooks/README.md) |

## 外部配套：Koma Stage 通用引擎（`../koma-stage/docs/`）

| 要查什么 | 文档 |
| --- | --- |
| 最高设计哲学与交互宪章（双串行、小酒馆子区、休止建议权、事后分幕） | [设计哲学与交互宪章（v1.0 定稿）](../../koma-stage/docs/design-philosophy.md) |
| 引擎微内核、八表账本、原生预设、多世界书与启动器契约 | [立项与核心架构总纲（v2.1 · 0.5.7 基线）](../../koma-stage/docs/architecture.md) |
| 蓝宝石背透工作台、ASK 抽屉与 RP 启动器前端规范 | [工作台与 Agent 界面规范（v0.9）](../../koma-stage/docs/workbench-ui-spec.md) |

## 历史归档（`docs/archive/`）

早期全案、Pre-LLM 基线、Standalone M0–M4 施工计划与分批评审见 [归档索引](archive/README.md)。
