# Lutie 项目文档

| 要查什么 | 从这里读 |
| --- | --- |
| 当前可运行的版本、MAP 定案与交接 | [Pre-LLM 项目基线](pre-llm-baseline.md) |
| 世界观、季度循环、认知概念网与多周目 | [游戏全案设计总纲 v3.0](游戏全案设计总纲（v3.0）.md) |
| 本版 LLM 接入范围、M0–M4 顺序与验收 | [LLM 基线实施计划 v0.5](llm-baseline-plan.md) |
| 在线 AI 的三模型分工、上下文与协议 | [LLM 引擎架构与实施规格 v2.0](<LLM 引擎架构与实施规格（v2.0 定稿）.md>) |
| Agent 等待态与动效参考 | [交互与视觉规格](agent-presence-ui-spec.md) · [程序动效与预览](agent-presence-art-direction.md) |
| 终端视觉与音频 | [LUTIE OS 设计语言](console-ui-design-system.md) · [Koma Sound 架构](koma-sound-architecture-spec.md) |
| 角色素材与运行时接入 | [2D Rig 与美术验收](lutie-2d-rig-plan.md) · [表情与接线](lutie-expression-rig-plan.md) |
| 历史版本、分批计划与原始评审 | [归档索引](archive/README.md) |

全案总纲记录设计目标，基线记录当前实现。M0–M4 在线 AI 引擎接入与全量回归已收口完成（保留纯离线 0 网络基线），后续可直接在 [prompts.ts](../src/llm/prompts.ts) 上进行真机语感精调。
