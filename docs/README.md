# Lutie 项目文档

按职责分为三个现行专题目录（共 17 篇现行文档）与一个历史归档目录。**Koma Stage 通用引擎与工作台文档已独立迁至隔壁仓库 `../koma-stage/docs/`。**

## 游戏设计与叙事（`docs/design/`）

| 要查什么 | 文档 |
| --- | --- |
| 世界观、八年季度循环、认知概念网、十潮守城、五结局与多周目 | [游戏全案设计总纲 v3.0](design/游戏全案设计总纲（v3.0）.md) |
| C1 桌面生态缸五阶段、体质调谐、破壳与初生记忆 | [C1 统一计划 · 现状、开发顺序与验收](design/cycle1-nursery-plan.md) |
| 在线叙事驱动概念生态、双轨灵感连线与主星/伴星命名分轨 | [叙事驱动概念生态与双轨链接设计](design/llm-narrative-concept-ecology.md) |
| 主笔顶层宪章、反 KPI 原则、反八股护栏、Post-History 思维链与调优边界 | [提示词结构、方法论与调优边界](design/lutie-prompt-craft.md) |
| 露缇常驻声纹、认知阶位、均衡基线与双偏向 | [人设与认知阶位](design/persona-emergence-and-cognitive-tier.md) · [演绎档案](../characters/lutie/profile.yaml) · [分阶台词](../src/llm/persona-tiers.ts) |
| 凝润与认知负荷压力、初次独行重逢与 18 件独行信物 | [凝润与认知负荷压力 · 外出博弈设计](design/cognitive-load-and-outing-gambit.md) |
| 露缇记忆五维度、State VFS、按需召回、`<ask_gm>` 上行求证与约定账本 | [露缇记忆制度、State VFS 挂载与演进规范](design/memory-and-context-architecture.md) |
| 三层事件导演系统（48 张事件卡：41 固定 + 7 突发）与创作铁律 | [三层事件导演系统与事件卡库总纲](design/event-director-system.md) |
| 同行对标、叙事谱系、水基母题与避坑清单 | [同行参考、叙事谱系与设计借鉴](design/llm-narrative-benchmark.md) |

## Lutie 子系统规格（`docs/systems/`）

| 要查什么 | 文档 |
| --- | --- |
| 生态舱统一操作终端（LUTIE OS）设计语言 | [终端 UI 设计语言与组件规范](systems/console-ui-design-system.md) |
| 声学合成、信号路由、响应提示音与后台切页唤醒旁路 | [Koma Sound 架构与实施规格](systems/koma-sound-architecture-spec.md) |
| 在线等待态（液态意识球 / 对白轻加载 / 5 个锁定文件规格） | [Agent 响应与等待界面规格](systems/agent-presence-spec.md) |
| 角色 2D Rig 接入、24 态语义表情契约与美术验收 | [露缇 2D Rig 与语义表情规格](systems/lutie-rig-spec.md) |

## Koma Stage Hosted 适配与发布（`docs/hosted/`）

| 要查什么 | 文档 |
| --- | --- |
| **双仓现行基线、已接通链路与剩余排期唯一看板** | [Koma Stage × Lutie 集成路线图](hosted/integration-roadmap.md) |
| 《光与水的孩子》面向 Koma Stage `0.5.0` 的适配定案与四本世界书规范 | [Lutie Hosted 适配总案（v2.1）](hosted/lutie-adapter.md) |
| 便携包构建、签名发布、首发热更新与带档回退 | [打包计划](hosted/release-packaging-plan.md) · [版本与更新机制](hosted/versioning-and-updater-spec.md) |
| 本作 4 本 Markdown 世界书（42 条）编辑与宿主外挂指南 | [lorebooks/README.md](../lorebooks/README.md) |

## 外部配套：Koma Stage 通用引擎（`../koma-stage/docs/`）

| 要查什么 | 文档 |
| --- | --- |
| 最高设计哲学与交互宪章（双串行、小酒馆子区、休止建议权、事后分幕） | [设计哲学与交互宪章（v1.0 定稿）](../../koma-stage/docs/design-philosophy.md) |
| 引擎微内核、八表账本、原生预设、多世界书与启动器契约 | [立项与核心架构总纲（v2.1）](../../koma-stage/docs/architecture.md) |
| 蓝宝石背透工作台、ASK 抽屉与 RP 启动器前端规范 | [工作台与 Agent 界面规范（v0.9）](../../koma-stage/docs/workbench-ui-spec.md) |

## 历史归档（`docs/archive/`）

早期全案、Pre-LLM 基线、阶段施工台账、历次实机复盘与边界/性能评审均收编在 [归档索引](archive/README.md)。
