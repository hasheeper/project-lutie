# 《光与水的孩子 · Lutie》面向 Koma Stage 的 Hosted 适配方案（v2.1 · 0.5.0 基线）

> **当前基线**（2026-12-11，`6ac4270`）：Lutie Manifest `release` **0.5.0**，共享协议 `@koma/protocol` **0.5.7**。餐厨单房间主代理、单激活子区、原生 `sequence[]` 预设、三本 Markdown 世界书、休止建议权双模型共振与事后分幕结算均已落码；剩余工程（启动器大厅、独立发行包、FIFO 低语前端解锁、Cycle 7–8 晚年与终局、分幕检索与真折叠）统一追踪在 [双仓集成路线图](integration-roadmap.md)。  
> **通用上游规范（隔壁 `koma-stage` 仓库）**：[设计哲学与交互宪章](../../../koma-stage/docs/design-philosophy.md) · [核心架构总纲](../../../koma-stage/docs/architecture.md) · [工作台前端规范](../../../koma-stage/docs/workbench-ui-spec.md)  
> **本作配套设计**：[游戏全案总纲 v3.0](../design/游戏全案设计总纲（v3.0）.md) · [叙事驱动概念生态](../design/llm-narrative-concept-ecology.md) · [提示词结构与方法论](../design/lutie-prompt-craft.md) · [世界书编辑说明](../../lorebooks/README.md)

> [!IMPORTANT]
> **在露缇身上，宪章四纲与工程红线：**
> 1. **引擎守物理，导演交作业，写手只写戏**：`src/game/` 守住星图、灵感、信物与退潮定律；主区 GM 按 [SKILL.md](../../src/koma-app/SKILL.md) 翻星辰记忆、点亮世界书并追加场记；Writer 只在洗净的感官切片与三本世界书里写水、光和她。
> 2. **弹性串行 + 玩家握死落槌权**：进餐厨开场与自由回应走 `agent`，预选项与低语走 `direct_writer`；废除后台异步抢拍与强行关门，由休止建议权（经 GM 的轮次须 `gmSuggestClose && suggestClose` 双模型共振）浮起微光书签，玩家点击离场才杀青。
> 3. **一整场戏 = 唯一连贯子区，散场事后分幕**：推门进餐厨开启唯一 `zone`，离场后由主区 GM 俯瞰整场楼层提交 `episodes[]` 分幕结算，总量经 `cognition-guard` 守门钳位。
> 4. **零破坏红线**：零重写深海观察舱前端、零回归纯离线 0 网络基线、**严禁触碰 5 个锁定文件**（`agent-presence.js`、`agent-presence-preview.js`、`presence-orb.js`、`agent-presence.css`、`agent-presence-smoke.mjs`）、运行时零 `backdrop-filter: blur()`。

---

## 一、宿主启动二分、资产映射与焦点契约

### 1. Standalone vs Hosted 启动二分

- **Standalone（独立模式）**：无 `?hosted=1` 时走原 [shell.js](../../prototype/js/shell.js#L43) 与本地 [store-v3.ts](../../src/browser/store-v3.ts)，保持 `localStorage` 存档、独立 AI 设置与纯离线 0 网络请求零回归。
- **Hosted（Koma Stage 宿主模式）**：
  1. 启动时检测 `?hosted=1`，跳过预览参数分流，在创建本地 `GameStore` 前经 [bridge-client.ts](../../src/hosted/bridge-client.ts) 完成 `hello → init → ready` 握手并绑定唯一 `MessagePort`；
  2. 宿主独占完整 `GameV3`（`run + profile`）与检查点恢复，禁用带 `mergeProfile` 的本地 `restore()`；`iframe` 仅接收版本化只读投影视图；
  3. `init.capabilities` 关闭游戏内留影簿与 AI 设置页（`manualSaves: false`、`aiSettings: false`），音量、字体与视觉偏好留在界面；序章状态与低语均改走宿主命令端口；
  4. 标题与周期生命周期动作映射为 `continue`、`newObservation`、`resetRun`（工作台触发，分叉回本轮起点）、`nextRun`（携带 `coreIds` 进入下周目）。

### 2. 工作台快捷键与焦点恢复

`init.capabilities.inspector === true` 且握手到 `ready` 后启用（Standalone 关闭）：
- **游戏 → 宿主（`ui.inspector.toggle`）**：焦点在 iframe 时由 Hosted 桥捕获 macOS `Cmd + \` / Win `Ctrl + \`（跳过重复长按、IME 组合态 229 及输入框/可编辑区），记住当前游戏控件焦点并经专用 `MessagePort` 通知宿主；游戏自身 `T / Enter / Esc` 不受影响。
- **宿主 → 游戏（`ui.surface.restoreFocus`）**：抽屉打开聚焦阅读区，Esc 逐层关菜单后收起并先聚焦 iframe，再发 `restoreFocus` 归还原控件（失效则聚焦舞台）；切支或重挂载作废旧焦点引用。两条消息均不产生数据库提交。

### 3. 核心源码与 `.koma-app` 资产映射

| 资产分类 | 源码入口 | `.koma-app` 角色与处置 |
| --- | --- | --- |
| **作品扩展入口** | [server-entry.ts](../../src/koma-app/server-entry.ts)、[director.ts](../../src/koma-app/director.ts)、[game-actions.ts](../../src/koma-app/game-actions.ts)、[inspector.ts](../../src/koma-app/inspector.ts)、[SKILL.md](../../src/koma-app/SKILL.md) | 导出 `extension = defineKomaApp(...)`，构建为包内 `server/index.mjs` 并写 SHA-256 至 Manifest；全量推进仅由 `dispatch` 选车道 |
| **共享确定性引擎** | `src/game/**` + 纯解析 [codec.ts](../../src/llm/codec.ts)（共 36 个无 DOM ESM） | 静态页、Vite 发行页与包内服务端共享同一编译字节，列入 Manifest `entries.shared` 逐文件验哈希 |
| **守门与投影器** | [cognition-guard.ts](../../src/llm/cognition-guard.ts)、[gm-tools.ts](../../src/llm/gm-tools.ts)、[context.ts](../../src/llm/context.ts) | Tool 参数守门、查阅工具与 Writer 受限视角投影（禁 `fallback-rendered` 泄漏未脱敏原文） |
| **预设与世界书** | [text-pipeline.ts](../../src/koma-app/text-pipeline.ts)、[preset.ts](../../src/llm/preset.ts)、[prompts.ts](../../src/llm/prompts.ts)、[lorebooks.ts](../../src/koma-app/lorebooks.ts)、[lorebooks/](../../lorebooks/README.md) | 原生 `sequence[]`、双轨纯数据规则与三本 Markdown 世界书目录 |
| **前端桥与观察舱** | [bridge-client.ts](../../src/hosted/bridge-client.ts)、[hosted-flow.js](../../prototype/js/hosted-flow.js)、`prototype/**`、Koma Rig、音频与 5 个锁定文件 | Hosted 桥接与全视口实机 Surface（独立发行包全资源打包列入剩余工程） |
| **旧自研编排胶水** | `season-flow.js`、`star-words.js`、`gm-agent.ts`、`error-gate.ts` | 仅保留供 Standalone 运行，Hosted 彻底绕开，禁止将过程步骤搬入 `director.ts` |

---

## 二、Lutie 专项玩法与数据定案

### 1. 信物「取得 / 展示 / 认识」三态分离与模式冻结

1. **模式冻结**：`commitAction(game, action, 'narrative')` 冻结本场采用的在线/离线规则，防止出门途中切设置改变催化结果；纯离线模式保留原确定性 `seedCompanion` 零回归。
2. **取得（Acquired）**：外出沿用本地底本与固定信物表，在线规则下信物写入 `run.items`，**不再在取得瞬间自动挂载概念伴星**。
3. **展示（Presented）**：普通房间按物品实例记录 `presentedItemId`（与外出带回 `history.itemId` 独立；旧档缺证据标为 `unknown`，桌面未选旧物不算展示）。
4. **认识（Recognized）**：不从星名或伴星名反推，而是在本场结算通过 `recognizedItemId` 指向已展示实例，按本周目模板/概念键显式落盘首次认识，并记录产生认识的真实 `floorId`（Hosted 由 `floorActions` 事务预分配）或 `memoryId`（Standalone）。
5. **双视角投影**：GM 读取实例、展示证据、潜在概念、待印证边与近期焦点；Writer 统一走受限投影（未认识物品只暴露感官外观，如“琥珀色浅杯、微甜焦香”）；**本场对话中玩家亲口说出的“布丁”原样传给 Writer**，`lostWords` 失词过滤只在输入侧处理。

### 2. 双轨灵感连线与动画差分修复

- **字段约定**：玩家消耗 1 点灵感牵起的新边记 `createdSlice` 与 `status: 'pending'`（无词、无伴星、无点数/护盾，不进入布局拓扑与闭环扫描）；叙事结算按无向端点命中时复用原 `edgeId`、写 `bornSlice`、2～5 字短词（禁多逗号长句与末尾句号，仅校验新写入词）及 1 颗连接伴星（22 点预算，支持可选 P/K/M 权重最大余数法分配）；退潮端点熄灭时未兑现边转独立终态 **`expired`**（区别于生效后断裂的 `broken`）。
- **动画差分**：`diffAnimations` 按 `a.edges[edge.id]?.status !== 'live'` 识别新增实线，覆盖原 ID `pending → live` 的原地转实线动画，避免漏报或重播。

### 3. Lutie 三本 Markdown 世界书与送模规则

世界书源码位于 [lorebooks/](../../lorebooks/README.md)（可直接用 Obsidian 打开编辑，支持宿主数据目录外挂与 `mounts.json` 启停）。每条正文必须脱离标题也能独立成句，**空数组/空集合/脱敏后无事实的动态条目送模 0 字（不发空 JSON）**：

| 书目 | 角色与目录 | 激活与脱敏口径 |
| --- | --- | --- |
| **主书《观察舱与异种生态设定》**（`habitat`） | `核心生理／感知`、`观察舱分区／04 餐厨` 等、`成长周期`（第 1–8 年） | 核心感知常驻；分区与周期按 `place / cycle` 条件激活。把场地、年岁事实从预设迁入本书，演出指令留在预设。 |
| **辅书《诺伦斯风物与信物志》**（`norrens`） | `地域风物／诺伦斯沿岸`、`浅滩与午市`、`迷雾海`（`activation: gm`）、`身边的东西` | 地域通识常驻，具体风物按条件或 GM 调用 `activate_lore_entry` 点亮；在场物件未认识时只写感官外观，已认识后才可写名称与已知来历。 |
| **辅书《实时记忆与认知边界》**（`memory`） | `共同经历`、`这一季的低语`、`想起的词`、`相连的印象`、`退潮后的失词` | 通过 `sourceField` 绑定 Writer 公开投影字段；正向叙述遮蔽失词，失词边界仅在非空时输出明确回避句，为空时发送 0 字。 |

### 4. 餐厨车道、休止建议权与事后分幕结算

| 作品入口（[director.ts](../../src/koma-app/director.ts)） | 车道 | 职责与交付 |
| --- | --- | --- |
| 进餐厨入场 / 翻页 / 合书杀青 | `reducer` | 入场扣消耗并开启唯一 `zone`；翻页仅改内存游标不增检查点；合书杀青触发事后结算 |
| `openDining`（餐厨开场） | `agent` · `stopAfter: 'run_writer'` · `maxSteps: 4` | GM 查阅星图/留影、按需点亮世界书与加场记，交回首轮完整多幕 |
| `respondDining`（自由回应） | 同上 | GM 审阅玩家输入、按需追加场记/世界书并放行 Writer，可独立暗标 `gmSuggestClose`；与 Writer `suggestClose` 共振才亮书签 |
| `respondDining`（固定选项） / `whisper` | `direct_writer` | 0 推理往返直通 Writer（低语优先 `fast ?? writer`）；选项轮采用 Writer `suggestClose` 判定书签 |
| `commit_scene_settlement`（散场分幕） | `agent` · `stopAfter: 'commit_scene_settlement'` | 俯瞰整场楼层输出总览与 1～N 个分事件 `episodes[]`（起止轮次由 [inspector.ts](../../src/koma-app/inspector.ts) 确定性缝合）及整场守门结果，支持末页确认与后台结算任意先到 |
| `finishDiningSeason`（季末演化） | `agent` · `stopAfter: 'advance_season'` | 依据本季增量裁定升职、酝酿、备忘与 `inspirationDelta`，确认收季后执行 `advanceSlice()`（第 42 切面进 `summary`） |

---

## 三、历史里程碑锚点与反退化警示

- **Step 1（0.1.0，已验收）**：观察舱真页挂入三包宿主、`MessagePort` 握手、1440×900 抽屉零缩放与跨框焦点、A→B→A 代际隔离，模型请求为 0（[observation.ts](../../../koma-stage/tests/observation.ts)）。
- **Step 2（0.2.0，已验收）**：36 个共享 ESM 双端逐文件哈希一致、星图 `pending → live / expired` 原地兑现动画、布丁三态与真实楼层溯源、A→B→A 认知隔离（[ecology.ts](../../../koma-stage/tests/ecology.ts) · [koma-step2.test.mjs](../../tests/koma-step2.test.mjs)）。
- **Step 3（0.4.0 → 0.5.0 基线，已落码）**：餐厨单房间主代理闭环、单激活子区与唯一入口卡、原生 `sequence[]` 预设编译、三本 Markdown 世界书装配台、休止建议权共振、事后分幕归档卡与轮次时间轴（[scene-recap-ui.ts](../../../koma-stage/tests/scene-recap-ui.ts) · [zone-ui.ts](../../../koma-stage/tests/zone-ui.ts)）。

> [!WARNING]
> **0.3.x / 0.4.0 踩坑警示（不可再犯）：**
> 1. **禁止在作品仓写过程编排脚本**：验收必须证明工具由模型自主选择，且宿主在 `stopAfter` 命中时立即停止。
> 2. **禁止子区裸露内部解析 JSON 或截断多幕**：必须走 `Display-Only` 文学排版 + `[</> 原文]` 真实 `rawText` 翻面，并完整保留所有幕与 cue（详见 [前端五项否决条件](../../../koma-stage/docs/workbench-ui-spec.md#26-五项交付否决条件与宪章-六-一一对齐)）。
> 3. **禁止落库前吞掉异常现场**：每一步先写 `execution_events` 再推送；失败响应附 `executionId` 且真实 `error.message / stack` 持久化可查。
