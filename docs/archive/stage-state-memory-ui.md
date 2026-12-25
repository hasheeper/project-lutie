# Koma Stage 本场装配台 · 变量与记忆

2026-12-15 · 前端设计提案，基于 Lutie 0.5.0 与 `@koma/protocol` 0.5.12。首版为工作台只读视图。

「记忆」沿用分幕列表与展开卡片，「变量」沿用带缩进线的检查点树。页签切换浏览对象，页内展开内容，跨页跳转直接对准目标。原始数据来自同一份账本，展开状态由工作台保存。

## 装配台的信息层级

| 层级 | 记忆 | 变量 |
| --- | --- | --- |
| 装配台 | 场地和「预设序列 / 世界书 / 变量 / 记忆 / GM 场记」 | 共用同一页头和页签 |
| 当前范围 | 分支、周目、切面和所选演出轮次 | 分支、周目及所选检查点的切面 |
| 页内工具 | 本轮召回 / 本周目，右侧给出本轮召回用量 | 全部变量 / 仅看变化 / 本幕关联，右侧切换检查点 |
| 主体 | 分幕原句、短摘和关联变量 | 选中路径、关联记忆和完整树形层级 |
| 核对信息 | 原对白、召回依据、原始记录就地展开 | 节点旧值、新值和高光 |
| 底栏 | 目录、现场、历史的估算用量 | 本幕关联数或父检查点差异总数，右侧一键收起 |

## 记忆页 · 一幕一张展开卡片

**收起时**显示幕名、发生时的切面、场地、轮次和关联变量数。「本轮召回」按请求记录的顺序显示，「本周目」按时间倒序。

**展开时**直接读取 `episodes.title`、`quote`、`digest`。原句和短摘相同时只展示一次。下方「关联变量」默认显示前三条，逐行给出账本操作、原始树路径与可核对的标量差异。点路径定位一项，点「在树中查看」同时查看整幕的关联路径。

底部的「原对白」「召回依据」「原始记录」就地展开，一次只打开一组。原始字段按返回对象的键遍历。新增字段自动出现在原始记录中。

**前端只保存选择状态**。分幕内容取自 `episodes`，操作及前后值取自 `episode_mutations`，召回依据取自本次请求的 `reasons[]`。关联数按解析出的不同路径计算。名称、变更说明、召回文案、去向和实发正文都无需另行录入。

## 现有数据与界面

| 位置 | 保存或提供的内容 | 在工作台中已有的入口 |
| --- | --- | --- |
| 作品检查点 | `game.run` 保存本周目的生理、工况、星图、物件、经历和退潮等状态。`game.profile` 保存晶核柜、科研事实、结局和跨周目事件记录 | 游戏读数、部分场后结算结果 |
| 作品状态目录 State VFS | 作品按路径给出当时可查的值、持久性、可见性和不同粒度的描述 | GM 查阅工具记录、部分预设和世界书条目 |
| 场内状态 `zone` | 当前轮次、场记、导演点亮的世界书、调焦选择 `lens` | GM 场记、世界书、工具记录 |
| 宿主账本 | `episodes` 保存分幕摘要、短摘、留影原句及首尾轮次。`episode_mutations` 保存持久事实的实际变动和高光 | 场后回顾、定位原轮、GM 工具记录 |
| 当次 Writer 请求 | `historyRecall` 保存入选的幕 ID、命中理由和召回估算。`memoryUsage` 保存目录、现场、历史三个分区的投影估算 | 调试详情、预设序列、世界书、当轮上下文 |
| GM 长期上下文 | 检查点锚点、增量状态和对白、压缩交接摘要 | 调试详情中的压缩事件 |

现有装配台提供「预设序列、世界书、GM 场记」。场后回顾卡读取 `presentation.recapView ?? presentation.recap` 下的 `episodes`，按 `title`、`highlight`、`summary`、`deltas` 等字段排版。这里已经有一套面向阅读的展示结构。原型早期手填的关联说明、去向、召回解释也会形成第二份数据，现改为直接查看宿主记录。回顾卡可以作为入口，详情从账本取。

[状态定义](../../src/game/core-types.ts) · [作品状态目录](../../src/llm/state-vfs.ts) · [记忆制度](../design/memory-and-context-architecture.md) · [现有装配台](../../../koma-stage/packages/workbench/src/StageDeck.vue) · [回顾卡](../../../koma-stage/packages/workbench/src/StageRecapBody.vue)

## 入口与布局

沿用场景子区的「更多 → 本场装配台」，在世界书之后加入「变量」「记忆」。从一轮演出进入时，变量页默认定位到该楼层提交后的检查点。记忆页优先打开指定分幕，其次选本轮采用的 Writer 请求中入选的第一幕。检查点和请求各自标明时点。

- **448 px 抽屉**。五个页签固定在顶部。窄屏缩短页签文字，检查点切换器可换行。左右布局和树的层级在同一抽屉内呈现。
- **原始记录**。按原始键值展示分幕、变更、召回与对白记录。「标识与定位」收纳分幕的 7 个 ID。长值按键单独展开。
- **关联记录**。选中一幕后切到「变量」，默认显示该幕结算检查点的「本幕关联」。点路径栏下方的幕名，返回「记忆」并高亮对应变量。左上角返回箭头恢复进入前的位置。
- **场外**。从主区打开同一棵树时默认选中当前检查点，调整工况、外出、季末结算等没有 Writer 请求的行动也能查看。

## 变量页 · 通用 JSON 树

默认显示 `checkpoints.stateJson` 经 [Ledger.readCheckpoint](../../../koma-stage/packages/server/src/ledger.ts) 校验并解析的作品状态。对 Lutie，根对象包含 `game`、`prologueSeen` 和可选的 `zone`。`game.run` 下的星图、物品、当季低语等都按原始嵌套关系展示。这个例子里的键名只来自 [作品数据](../../src/koma-app/server-entry.ts)，组件按 JSON 类型渲染。

| 输入 | 自动生成的行 |
| --- | --- |
| 对象 | 展开箭头、原始键、直接子项数，如 `vitals {7}` |
| 数组 | 长度、按索引展开的子项，如 `items [1]` → `[0]` → `name` |
| 字符串、数值、布尔、空值 | 同行显示带引号的字符串、数字、`true`、`false`、`null`，保留空字符串和零 |
| 空对象、空数组 | 显示 `{}`、`[]`，省去展开箭头 |
| 长对象、长数组 | 只挂载展开的分支，先显示前几项、变化项和当前选中路径，其余用「展开其余 N 项」在原位补齐 |

**全部变量**保留层级，选中任意行可读完整路径，例如 `game.run.items[0].name`。内部用键与数组索引组成的路径段定位，含点号或斜线的键用方括号加引号显示。切换检查点保留展开状态。旧存档实际缺失的键与值为 `null` 的键分开处理。

**仅看变化**对比选中检查点和它在同一周目内的直接父节点，只展开通向差异的分支。对象按键、数组按索引比较。新增或移除整个子树计一处，展开可读其内容。键值或类型变化显示旧值 → 新值。对象键顺序不影响差异。首个检查点只提供全量浏览。数组重排按各位置的实际变化显示。

**验收样例**。用 Lutie 作品包新建观察并依次执行 `prologueSeen`、`selectAir`、`departOuting`、`enterScene`。调整工况时 `game.run.air` 从 `"still"` 变为 `"mist"`。独行归来后展开 `game.run.items[0].name` 能看到「法叶街的焦糖布丁」。前往餐厨后 `game.run.vitals.hyd` 从 100 变为 91，`press` 从 14 变为 24，`zone` 从空值变为对象。新增任意嵌套键应能直接显示，作品侧字段配置量为零。

**本幕关联**只展示该幕关联的节点及其祖先。树行按 `episode_mutations.op` 标注新增、更新、移除或高光。「仅看变化」展示整个检查点相对父节点的差异。多幕共享一个检查点时，两种范围各自计数。切到其他检查点后收起「本幕关联」。

**关联记忆**随选中的路径刷新。直接命中时显示分幕标题，选中父节点时以「下级关联记忆」列出去重结果。点幕名跳回对应卡片并标亮原路径。缺少依据的瞬时节点显示「暂无关联分幕」。

**状态目录**。由宿主对同一个检查点调用 `projectState(nodes, { perspective: 'gm', lod: 2 })`，结果用于匹配引用。保留 `path`、`tier`、`visibility`、`lod`、`value` 的原始含义。界面直接使用原始变量路径，状态目录作为后台关联依据。

[State VFS 协议](../../../koma-stage/packages/protocol/src/state-vfs.ts) · [作品入口](../../src/koma-app/director.ts) · [作品投影](../../src/llm/state-vfs.ts)

## 详情中的原始记录

详情沿用变量页的树组件。以下是现有数据的核对清单。渲染时遍历返回对象的实际键，分幕的定位字段按键名后缀 `Id` 分组，其他记录中的长 UUID 单独折叠。新增键自动进入详情。展示分组只影响可见性，读取和跳转保留原始路径段。

| 数据源 | 实际结构 |
| --- | --- |
| `episodes` | `episodeId`、`sourceEpisodeId`、`checkpointId`、`zoneId`、`gmFloorId`、`startFloorId`、`endFloorId`、`startTurn`、`endTurn`、`title`、`summary`、`digest`、`quote` |
| `episode_mutations` | `checkpointId`、`ordinal`、`source`、`sourceId`、`path`、`op`、`payload`。宿主查询时解析 `payload` 的 JSON，按 `(checkpointId, ordinal)` 定位一条记录 |
| `readEpisode(...).turns` | 原轮次数组，逐项展开 `floorId`、`input`、可选的 `playerText` 和 `outputs`。对白由宿主按场地实例和轮次范围查询，核验首尾楼层及轮数 |
| `writer_request.data` | 直接查看 `historyRecall` 下的 `tokens`、`episodes[].episodeId`、`episodes[].reasons[]`，以及 `memoryUsage` 下的 `directory`、`scene`、`history` |

**变更**。列表按 `ordinal` 排序。`update` 比较 `payload.before` 与 `payload.after`，优先定位发生变化的子对象或叶子。完整前后值收进「原始记录 → 变更记录 → 对应项 → payload」。`add`、`remove` 分别保留 `after`、`before`，`touch` 保留 `value` 并标为「高光」。多幕共享一个场后检查点，逐幕的前后值以该条记录为准。

**召回**。展开「召回依据」，按 `historyRecall.episodes[].reasons[]` 中的路径精确匹配 `episode_mutations.path`，将 `origin`、`latest`、`touch` 等原始理由放到对应变量下方。`recent` 这类整幕理由单列。原数组及顺序可在「原始记录 → 本轮召回」核对。记录缺失与空数组分别处理。

**实发匹配**。只在展开「召回依据」时查找。若同一行同时含该幕 `digest` 和 `quote`，且能在本轮 `messages` 和唯一启用的世界书条目中核对，通过 `bookId` 和 `entryId` 跳转并高亮。变量与分幕的关联始终由账本确定。

[账本表定义](../../../koma-stage/packages/server/src/database.ts) · [分幕与变更](../../../koma-stage/packages/server/src/causality.ts) · [召回](../../../koma-stage/packages/server/src/working-memory.ts) · [请求记录](../../../koma-stage/packages/server/src/agent.ts)

## 变量与记忆如何互查

Stage 只需理解以下几条宿主关系。作品新增状态键、分幕属性或变更内容时，树随对象展开，跳转以实际匹配结果为准。

| 从哪里出发 | 匹配条件和跳转 |
| --- | --- |
| 状态目录 ↔ 变更 | `StateFact.path === episode_mutations.path`。用 `blame(head, path)` 查选中检查点沿父链到本周目起点的记录，包含行动、整场结算和高光 |
| 变更 ↔ 分幕 | `source === 'episode'`，`sourceId === episodes.episodeId` 且 `checkpointId` 相同。模型提供的 `sourceEpisodeId` 只在该检查点内唯一 |
| 分幕 ↔ 召回 | 用 `episodes.episodeId` 匹配本次请求的 `historyRecall.episodes[].episodeId`，回跳保留该数组下标及理由 |
| 分幕 ↔ 对白 | 通过 `readEpisode(head, episodeId)` 读取原轮次。当前场的分幕随结算提交，提交前可查看当轮对白 |
| 分幕或变更 ↔ 结算快照 | `checkpointId === checkpoints.id`。同一检查点的 `source = 'scene'` 单列在「同场结算」，点开可看共享该检查点的所有分幕。`scene`、`action`、`season`、`run` 的 `sourceId` 指向执行记录 |

### 从原始变量树定位到路径

`stateJson` 是作品的对象树，State VFS 是作品定义的事实目录。一条事实可以组合多个对象，例如物件事实同时引用 `items[0]` 和 `recognitions[0]`。建议在 Stage 只读查询时临时计算以下索引，作品侧无需编写字段清单。

1. 服务端读取一次检查点，遍历对象和数组，用 `WeakMap` 记下对象引用及唯一的原始路径段。
2. 对同一份状态调用 `agent.stateVfs(state)`。遍历持久节点的 `persist()` 结果及其子对象，命中同一个对象引用时建立双向定位。持久值是拷贝时，可从同路径的 GM `StateFact.value` 查找直接引用，界面标明引用来源。
3. 仅把已核对的路径段随只读查询返回。一个对象可以列出多条命中的事实路径。子字段展示所属对象的路径历史，具体哪个键变化由 `payload` 的前后值判断。序列化后浏览器里的对象引用已丢失，定位在序列化前完成。
4. 对于标量、计算结果、无法唯一定位的引用或已删除的节点，保留可查的路径历史、原始变更和检查点入口。相似键名、相同文本、相等的标量值都不足以推断关系。瞬时工况 `/vitals/air` 的 `tier` 为 `ephemeral`，可从检查点树对比 `game.run.air`。

## 餐厨样例与验收

样例使用 Lutie 作品包、模拟 GM 和 Writer 在 Koma Stage 内存账本执行三轮餐厨对白、场后结算、季末及下次开场。原型读取连续 13 个检查点，使用下一次餐厨开场的召回记录。预设和世界书的长文本采用节选。

- **从分幕看变量**。「布丁的名字」列出三条路径。点 `game.run.recognitions[0]` 后，变量树选中认知记录，并展示同幕新增的星图节点和连线。
- **从变量追溯分幕**。选中认知记录，点「关联记忆 → 布丁的名字」，卡片高亮 `game.run.recognitions[0]`。展开「召回依据」可继续核对「世界书 · 共同经历」。
- **从分幕查整场留影**。「原始记录 → 同场结算」里的 `/memories/memory-1-5` 来自 `scene / add`。GM 的 `value.entry` 和 `value.memory` 分别引用 `game.run.history[0]` 与 `game.run.snapshots[0]`。认知记录的 `memoryId` 指向作品留影，分幕关联使用宿主 `episodeId`。
- **边界情况**。「杯沿的光」中 `/graph/nodes/light` 的 `repeatCount` 由 0 变成 1，`/graph/nodes/water` 是 `touch`。「留到明天」有零条分幕变更，仍以 `recent` 入选下一场。

## 正式接入

1. 在 [工作台接口](../../../koma-stage/packages/server/src/http.ts) 为 Inspector 增加只读查询。按当前会话、分支、挂载和所选楼层校验可达性，读取检查点、同周目父状态、状态目录与临时引用索引。[账本](../../../koma-stage/packages/server/src/ledger.ts) 现有游戏视图返回的是 `projectView(state)`。
2. 在 [StageDeck](../../../koma-stage/packages/workbench/src/StageDeck.vue) 接入共用树和关联区，按需读取 `blame`、`episodeDetail`、`readEpisode` 及当前谱系下的分幕。跨分支、跨周目和重挂时清理失效选择与请求，长历史分页读取。
3. 复用 [writerRequests](../../../koma-stage/packages/workbench/src/writer-evidence.ts) 按执行、`toolCallId` 和 `contextSeq` 选中演出采用的请求。旧记录缺少序号时沿用现有回退逻辑。核验重试、修复、同轮多次演出、无请求的场外行动和缺失旧字段。浏览前后核对检查点数量和调焦状态。
