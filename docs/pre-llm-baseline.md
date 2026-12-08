# Pre-LLM 项目基线

2026-12-08。冻结当前可运行的 V3 单机版本，作为下一轮在线 LLM 接入的起点。玩法、存档、离线叙事、开场和 MAP 都由当前仓库运行。游戏内的在线叙事调度尚未接入。[游戏全案设计总纲 v3.0](游戏全案设计总纲（v3.0）.md) · [历史方案](archive/README.md)

## 当前实现

| 模块 | 基线行为 | 代码入口 |
| --- | --- | --- |
| 应用入口 | `#/title` 与 `#/play` 共用应用壳。主菜单按需加载设置或留影，进入游戏时加载观察舱。 | [应用壳](../prototype/js/shell.js) · [主菜单](../prototype/js/title.js) |
| 开场与声音 | 首次进入新观测可播放幼体、设施蓝图和观察窗三个段落的序章。序章配乐独立，观察窗曲目可轮替，HUD 音乐气泡显示曲名并按场景开放下一首。 | [序章](../prototype/js/opening.js) · [音乐气泡](../prototype/js/music-gel.js) · [音频路由](../src/audio/lutie-bridge.ts) · [配乐署名](../references/audio/CREDITS.md) |
| 设置与留影 | 设置包含音频、显示、文本和 AI 接入四页。独立的留影水膜包含存入、读取和维护，支持自动档、六个手动槽、备注和备份。主菜单「读取存档」打开读取页。 | [设置页](../src/ui/system/pages.ts) · [留影簿](../src/ui/system/SaveFolio.vue) · [本地记录](../src/browser/store-v3.ts) |
| 剧场和季度 | 本地剧本覆盖行动与选项，剧场支持自动推进、隐屏和本场回看。季度状态变更由 V3 引擎提交，前端展示季末过渡和下一季简报。 | [剧场](../prototype/js/theatre.js) · [季末演出](../prototype/js/season.js) · [V3 引擎](../src/game/engine-v3.ts) |
| 场景与渲染 | 背景地址集中在场景资源表。观察舱按视图与可见性启停动态层，场景图和九层运行素材使用 WebP。 | [场景资源表](../prototype/js/scene-backgrounds.js) · [构建入口](../vite.config.js) · [背景原稿与图层映射](archive/scene-background-handoff.md) |

## MAP 定案

`style: 'map'` 启用新版游戏地图布局。独立空间工作台使用默认的 `workbench` 布局，两者共享四区数据、旧版材质表、灯光和合成。底板、地面和墙体对齐到 `1d9b2be`，地面倒影已恢复，生态合成饱和度为 `1.0`。[游戏 MAP 入口](../prototype/js/map-model.js) · [共享总览](../design-studio/overview.js) · [材质](../design-studio/finishes.js) · [合成](../design-studio/rendering.js)

| 部位 | 定案 |
| --- | --- |
| 底座与围护 | 底座 `#2f6c8c`，不透明度 `0.80`。生活区地面 `#1b4560`，不透明度 `0.78`，粗糙度 `0.20`，清漆 `0.30`。墙体 `#6ca0b5`，不透明度 `0.26`。 |
| 04 人类生活区 | 东、南侧外墙厚 13 cm，卧室与卫浴隔墙厚 7 cm，内墙剖切高 84 cm。卧室以 90 cm 门洞朝生活区过道开，厨房侧封闭，卫浴独立进出。家具轮廓以扶手、椅架和床架等主要构件表达。 |
| 03 维生与培育区 | 下沉井保留两根培育柱，双联滤筒靠东墙，循环罐在井端，带凹槽的短取样台横置在前侧。回水管走台面下，接到井内柱底。标注引线落在外缘。 |

布局的权威入口是 [MAP 构件](../design-studio/map-details.js) 和 [设施模型](../design-studio/model.js)。早期蓝图方案中的灰蓝哑光地面、实体隔墙和撤销倒影已被最终定案取代。[首轮计划与咨询原文](archive/map-blueprint-plan.md) · [第二轮参考规格](archive/map-blueprint-refactor-spec.md)

![MAP 同机位对照，左为旧版，右为新布局与旧材质](../refs/in-game/pre-llm-map-comparison.jpg)

## LLM 接手点

先读在线引擎规格，再以运行时代码核对接口。`src/game/` 负责本地规则和状态变更。设置页已有模式、供应商和三角色绑定，连通性测试由设置页单独触发。正常游玩仍以本地内容为默认来源。[LLM 引擎规格](<LLM 引擎架构与实施规格（v2.0 定稿）.md>) · [配置与默认值](../src/browser/preferences.ts) · [连通性测试](../src/ui/system/probe.ts)

| 接入点 | 现有入口 |
| --- | --- |
| Turn 1 · 进场 | `playScene(state, customScript?)` 可接收外部剧本。默认由 `prepareScene` 提供本地底本。[引擎](../src/game/engine-v3.ts) · [离线剧本](../src/game/scenes-v3.ts) |
| Turn 2 · 对白回应 | `applyChoice(state, pick, resolution?)` 接收可选分支结果。剧场等待与模拟回调已有预览接线。[剧场](../prototype/js/theatre.js) · [Agent 模拟](../prototype/js/agent-presence-preview.js) |
| Turn 3 · 季末结算 | `settleSlice(state, growth?)` 和 `advanceSlice(state, input?)` 接收结构化提案与结算输入，由本地引擎校验并应用。[引擎](../src/game/engine-v3.ts) · [季末演出](../prototype/js/season.js) |
| 观察窗低语 | `WhisperProvider` 提供回复接口，当前挂载 `LocalWhisperProvider`。[类型与本地实现](../src/game/whisper.ts) · [观察窗接线](../prototype/js/whisper.js) |
| 请求期间的界面 | `Lutie.AgentPresence` 提供全屏过渡、对白内等待和错误冻结。独立预览用于观察交接与动效。[当前控制器](../prototype/js/agent-presence.js) · [预览入口](agent-presence-art-direction.md) |

## 运行与核验

- `npm ci` 后运行 `npm run dev`。`/prototype/` 是游戏，`/design-studio/` 是空间工作台，`/design-studio/sound/` 是调音台。
- `npm run build` 已通过，会生成 `dist/`，并同步 Git 中用于直接 HTTP 托管的 `prototype/js/runtime/`。Vite 报告共享渲染块约 586 kB，超过 500 kB 的提示阈值。
- MAP 收口时已检查 1600、1280 宽度的生态图和 03、04 聚焦画面。基线整理轮核验了构建和文档引用，回归套件未运行。后续验证入口为 `npm test` 和构建后的 `npm run smoke`。[脚本定义](../package.json)
