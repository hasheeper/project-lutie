# Koma Stage × Lutie 双仓集成现状与剩余路线图

**2026-12-26 · 0.5.0 现行基线**　作品包 `0.5.0`（`saveLine: "0.5"`）、`@koma/protocol` **`0.5.22`**。双平台便携包、签名热更新、C1 桌面生态缸五阶段（二周目起）、48 张三层事件卡、18 件独行固定信物与动态纪念信物、24 态 2D Rig、十潮霜封/护持/心结、5 条平权尾声、主笔顶层赋权提示词以及等待就绪/报错提示音均已落盘验收。全量 `npm run build`、`npm test`（**403 / 403**）与 `npm run verify:package`（**1 / 1**）全绿通过。

**历史里程碑（已归档）**：[多场地到二周目切片](../archive/rooms-to-next-run-plan.md) · [公开活动接口 0.5.13](../archive/surface-activity-plan.md) · [职责边界调查与收口 0.5.15–0.5.16](../archive/koma-stage-lutie-boundary-closure-plan-2026-12-18.md) · [记忆增强与上行求证 0.5.18](../archive/memory-recall-and-writer-ask-gm-plan.md) · [性能勘探 0.5.20](../archive/koma-stage-lutie-performance-audit-2026-12-20.md) · [第三阶段批次 0–6 实施台账](../archive/stage3-implementation-adjustments.md) · [打包二审](../archive/release-packaging-and-updater-review-2026-12-23.md)

[4312 手测入口](http://127.0.0.1:4312/?inspector=open) · [Lutie 适配总案](lutie-adapter.md) · [打包与发布计划](release-packaging-plan.md) · [版本与更新机制](versioning-and-updater-spec.md) · [记忆微内核架构](../design/memory-and-context-architecture.md) · [事件导演系统](../design/event-director-system.md) · [宿主架构](../../../koma-stage/docs/architecture.md)

## 一、当前已接通能力（0.5.0 基线）

| 入口 | 已接通 | 已知边界 / 下一步 |
| --- | --- | --- |
| 独立版与便携包 | 本地存档、离线规则与 Hosted 共用 V3 引擎；双平台便携整合包内置 Node `26.x` + Koma Stage + `lutie.koma-app`，支持大厅热更新、签名校验、同线续档与回退。[打包计划](release-packaging-plan.md) · [更新规范](versioning-and-updater-spec.md) | 跨 `saveLine` 存档迁移待 0.6 演进时补充；Windows 真机首次放行与实机体验持续复验。 |
| 观察舱与空间调度 | 标题、序章、24 态 2D Live Rig、果冻低语入口与连续低语队列、4 类主动问候、三档工况与空间调度光学表盘、四区七房、三地独行采买（18 件精品固定信物确定性洗牌，含「水下耐水记号笔」）与跨房携物、普通场动态纪念信物（113 枚单线图标）、48 张三层事件卡（41 固定 + 7 突发）；档案页统一为「感官信物（正反双面卡）/ 相处手记（单条合并与回放）/ 研究所记录（暂未开放占位）」。提箱同行与 3 件科研器具已停用（仅保旧档只读兼容）。[引擎](../../src/game/engine-v3.ts) · [外出与信物](../../src/game/outings.ts) · [终端规范](../systems/console-ui-design-system.md) | `0.5.0` 聚焦独行 + 房间日常 + 5 条结尾触发结局。 |
| 房间剧场与提示词 | 进场转场、等待演算（含后台切页可穿透的完成/报错提示音）、弹性串行 / 全量串行切换、自由输入与休止建议共振、主笔顶层赋权宪章、3 步 `<planning>`、反八股护栏、ACGN 官中口语感与 24 态中日英表情矩阵。[导演](../../src/koma-app/director.ts) · [提示词方法论](../design/lutie-prompt-craft.md) · [声音规格](../systems/koma-sound-architecture-spec.md) | 可随真机反馈微调长对话节奏与模型渠道适配。 |
| 星图、退潮、尾声与多周目 | 双轨灵感连线（含在途 `pending` 上限）、主星/星蕾 1～3 字与长伴星 2～5 字分轨守门、四大果实专属倾听顿悟；C7–8 十潮霜封、双操作权常驻护持栏、驻留温习与 2～3 次 `waning_knot` 心结三拍周旋；5 条 DEMO 平权尾声（《如初》《道别》《留灯》《放归》+ 野生词）与前世纪事 `RunChronicle`；二周目起进入 **C1 桌面生态缸五阶段塑形**，支持 17 件旧物传承、一次感官初始化、补液结算、三档水温、C2 观察窗与主池接续，C8 重现造景和手势留下的环境反馈。[C1 统一计划](../design/cycle1-nursery-plan.md) · [全案总纲](../design/游戏全案设计总纲（v3.0）.md) | C1 水温和水样的行为辨识待体验验收。正式版双中途结局（《定格》《托付》）与五张正式结局 CG 排期后续。 |
| 记忆、世界书与独立包 | State VFS 单一投影、持久化分幕账本、按需 BM25 召回、Writer `<ask_gm>` 单轮上行求证、`/promises/*` 约定账本、Lens 四档调焦与持久 GM 线压缩。4 本世界书（`habitat` / `norrens` / `nova` / `memory`）共 42 条支持外挂启停。`dist-koma/lutie.koma-app` 自包含全套前端、3D 地图、本地字体、2D Rig 与音频，断外网单参数可跑。[世界书说明](../../lorebooks/README.md) · [打包脚本](../../scripts/build-koma.ts) | macOS 向 `koma-stage --app` 传软链路径时需用 `realpath`。 |

## 二、剩余排期看板（DEMO 之后）

| 优先级 | 主题 | 参考文档 |
| --- | --- | --- |
| 近期 | C1 第三批 P1 体验验收，遮住右栏对照三档水温和四支水样，核对高流度的首果优势与过载代价 | [C1 统一计划](../design/cycle1-nursery-plan.md) |
| 近期 | 便携包首发后续热修（`0.5.1+`）与 Windows / macOS 真机分发复验 | [打包计划](release-packaging-plan.md) · [更新规范](versioning-and-updater-spec.md) |
| 正式版 | 中途触发双结局《定格（`REVERSAL`）》《托付（`NORLENS`）》、五条结局正式 CG、F5 视差背景 | [游戏全案总纲 v3.0](../design/游戏全案设计总纲（v3.0）.md#八-demo-阶段已落地范围-vs-正式版远期蓝图) |

## 三、现行校验命令

```bash
npm run build           # vue-tsc + build:koma（含事件/人设/图标同步）+ vite build
npm test                # 核心规则、认知守门、信物、音频、Hosted 协议全量单测（403 项）
npm run verify:package  # 断外网单参数启动 dist-koma/lutie.koma-app 端到端验证
npm run smoke           # 生产构建浏览器冒烟
```
