# Koma Stage × Lutie 职责边界收口评估与验收方案

2026-12-18 · 实施与验收记录 · 依据 [12 月 17 日职责边界调查第七节](koma-stage-lutie-boundary-audit-2026-12-17.md#七建议的收口顺序) 与 [双仓集成路线图](integration-roadmap.md)

## 0.5.16 汇合校验与复验

2026-12-18 复验基线已推送到两仓 `main`。Stage 为 `133cb13`，Lutie 为 `2893339`。这组提交已包含 0.5.15 的协议、独立法庭和客户端抽取，通过构建、类型检查、Stage 119 项、Lutie 295 项及默认浏览器全链。

法庭复现了两种错误。作品漏交整个 `facts` 时，入场后只有活动子区，楼层缺失轮次。GM 先交稿且同时误报 `pending: false` 和 `sceneJoined: true` 时，未签署的笔录就能出现在复盘中。Stage `399ef51` 增加了 `sceneFactsVersion: 1` 声明，Lutie 与法庭均已启用。Server 在同一事务内核对入场、进轮、离场与两步汇合。玩家先确认时查本周目当前分支谱系的回执，GM 先提交时查同一谱系的来源楼层。缺失或相互矛盾时整笔回滚。[账本](../../../koma-stage/packages/server/src/ledger.ts) · [提交校验](../../../koma-stage/packages/server/src/scene-facts.ts) · [复现用例](../../../koma-stage/tests/hearing.test.ts)

| 0.5.16 验收范围 | 结果 |
| --- | --- |
| 独立法庭 | 单独复制 Stage，离线冻结安装、构建与类型检查通过。独立 15 文件 77/77，省略及自定义词典的浏览器流程通过。法庭发行检查 3,895 个文件。 |
| 双仓 | Stage 全量 27 文件 122/122，含现行 Lutie 联调 12 文件 45/45。Lutie 构建、295/295、断网独立包 1/1 通过。重打 `dist-koma`，Stage 发行检查 4,431 个文件。 |
| 旧档 | 另用 `508e4cf` 的原版 13 个测试文件与 `b64daf9` 的 0.5.14 作品包，在 0.5.16 宿主上通过 54/54。分别用旧包写入玩家先确认、GM 先提交的未完成存档，换新包恢复，均只发布一张复盘，两个分幕均指向相同的 GM 楼层。 |
| 浏览器 | 默认 Mock 全链通过，含七房、六条外出、十潮、四种终局和下一周目。子区和复盘专项通过 1440/390 宽度、原文与含预填稿、提案与生效差分。Lutie 冒烟 19/19，公开活动、切挂、原生低语与携物专项 4/4。 |
| 文件核验 | 报告列出的 13 个测试文件与本轮起点 `133cb13` 逐字节一致。五个外观文件与 `e63395b` 一致，10 个 Live 文件与发行包一致，PSD 留在包外。 |

**旧测试的适用范围**　0.5.15 接入时已拆分报告中的 8 个文件。额外将 0.5.14 原版测试直接套在 0.5.15 新包上时为 52/54。两项旧档模拟只替换了 `result.recap`，保留了新版 `facts.recap`，因此仍读到新复盘。现行测试会一并移除新版字段，另以上述真实旧包核验兼容性。

| 0.5.16 交付物 | SHA-256 |
| --- | --- |
| 协议包 | `e8823dbf8e2bff162b3949f0a62d6e8580acb1beb323cdd0f7ac0cdd97d0a2da` |
| Lutie Manifest | `b6b9188947970dabc8bcb581d0d93c421782c7d37811bba0106860d3abcf6ea5` |
| 作品服务入口 | `dddb6feae8e0dc1a03db144172d8432f2aa777f5bbc2798f7ca3d1d7e48d7ea6` |

## 0.5.15 交付记录

双仓绿灯基线已推送并复核远端 `main`。Stage 为 `508e4cf232ee11becb1af65b3037efc484233890`，Lutie 为 `b64daf992a4f818a55d1dfead7ba91f622917d04`。基线通过 Stage 109 项、Lutie 295 项、两仓构建、类型、包检查与浏览器全链。随后 Stage `895caa7` 发布本地协议包 `0.5.15`。Lutie 在本次记录所在提交接入该包，Manifest 保留作品版本 `0.5.0`。

**本次实际边界**。Server 根据动作声明分配楼层、校验子区转移、绑定决定和汇合来源。新记录使用结构化事实，旧记录由读取器适配。工作台消费冻结的玩家描述、事件来源、旁白角色和服务端操作能力。Lutie 使用通用端口与子区辅助，保留六槽存档的交互、演出、回复队列、视角投影和认知守门。[Server](../../../koma-stage/packages/server/src/scene-facts.ts) · [Surface](../../../koma-stage/packages/protocol/src/surface.ts) · [子区操作](../../../koma-stage/packages/protocol/src/zone.ts) · [作品适配](lutie-adapter.md)

**Koma Live**。源仓本地提交 `9835851`。多层同时从密集网格切回四边形并切换着色时，Pixi 对同组部分网格沿用旧批处理状态，导致 `updateElement` 访问空批次。修复在顶点或索引数量改变时刷新主网格和共享几何的代理。独立最小复现覆盖切换帧和恢复帧，`npm run test:live` 通过 8/8。Lutie 在运行时暂停后保留画面，正常巡游把 Live 异常记为失败。最终巡游经凝润 100、77、44、11 回池，继续走完卧室、湿甲板、客厅、支援室和办公室。源码运行时、作品内置目录、重打包目录的 10 个文件逐一匹配。[渲染源码](../../../layer-rig/packages/rig-renderer/src/character.ts) · [回归场景](../../../layer-rig/tests/koma-live.browser.mjs) · [巡游](../../../koma-stage/tests/rooms-ui.ts)

### 最终门禁

环境为 Node 26.8.2、pnpm 11.25.0、Playwright 1.62.1、Chromium 151.0.7922.34。子区专项使用 Edge。浏览器链采用项目默认 Mock。实配供应商 `test:dining-live` 属独立专项，本轮未执行。

| 项目 | 实际结果 |
| --- | --- |
| Stage 独立目录 | 仅复制 Stage 源文件，离线冻结安装依赖。构建、类型、`pnpm test:core` 15 文件 74/74、`pnpm test:browser:core` 两次大厅启动、显式包路径发行扫描 3,895 文件通过。 |
| Stage 真实作品与全量 | `pnpm test:integration` 12 文件 45/45，`pnpm test` 27 文件 119/119。检查点、归因、场内分叉、重演、撤回、Lens、旧记录和确认顺序通过。 |
| Lutie 本体与发行包 | `npm run build` 重打 `dist-koma/lutie.koma-app`。`npm test` 295/295，`npm run verify:package` 断外网 1/1，Stage `pnpm verify:release` 4,431 文件通过。 |
| 浏览器全链 | `pnpm test:browser` 通过法庭、观察舱、星图、模型设置、餐厨、七房、六条外出路线、退潮、四种终局及下一周目。注入离线和陈旧请求的场景按预期恢复。 |
| 工作台与 Lutie 专项 | `zone-ui`、`scene-recap-ui` 通过，覆盖检查点键盘焦点、原文与采用稿复制、归档差分和窄屏。`npm run smoke` 19/19，公开活动与切挂 2/2，原生低语 1/1，携物 1/1。 |

原 13 份联调测试按第四节逐项审查。世界书挂载改用法庭。SSE 重连、配置与探测、阅读投影、复盘规则等转入独立套件。场次、汇合、Lens、因果与隐藏展示由同一法庭补充契约验证，保留真实作品专属断言。退潮、终局、下一周目继续跑完整作品。独立入口及复现命令见 [Stage README](../../../koma-stage/README.md)。

重打协议包与 Lutie 本地依赖逐字节一致。五个外观锁定文件相对 `e63395b` 的内容逐字节一致。PSD 留在工作区，发行包无 PSD。以下为 SHA-256。

| 文件 | 摘要 |
| --- | --- |
| 协议包 `0.5.15` | `b989be6b3e2275043537785e39381a5757822def0b59f9105bf655a20ac6b765` |
| Lutie Manifest | `5f28b9448f9eb3857a484b1f2e681dcc93f92b9f2a905b9d72089595497f6960` |
| 作品服务入口 | `e6525e1c7d0b641f81d2a7f530800779bfababfde5808875aed408efaa9f4707` |
| Live `player.js` | `0b737f9a89caeedc17943e3e8e6cd647458081913bbe88e4a3c23edfec9b928a` |

## 实施前的评估与分工

以下六节记录动工之前的工作区、故障和计划。最终状态见上方门禁。

**建议在 Stage 增加 1 个独立小作品，逐项审查 13 个依赖 Lutie 的测试文件。** 其中 1 个文件整体换夹具，9 个文件按断言拆分，3 个文件保留真实作品长流程。Stage 可以独立证明通用契约，Lutie 继续用真实作品包证明旧档、演出与结算能衔接。文件归属按断言依赖决定，现有跨仓联调可继续由 Stage 发起。

**评估时的基线缺浏览器通过记录。** 上次七房巡游从餐厨回池时，Koma Live 抛出渲染异常，露缇持续隐藏。优先用当前准备推送的源码重验这一段。若故障重现，先单独修复并复验，再锁定双仓基线，随后依次完成事实边界、第二作品和通用抽取。

## 一、基线能否推送

| 仓库 | 12 月 18 日工作区快照 | 锁基线时的处理 |
| --- | --- | --- |
| `koma-stage` | `main` 与本地跟踪的 `origin/main` 均为 `0fa2cd7`。32 个文件有工作区差异，包含协议 `0.5.14`、Server、工作台及用例。 | 将已验收的协议及配套实现一起归档，记录提交与协议包内容。 |
| `project-lutie` | 本地 `e63395b` 已接入 `0.5.14`，跟踪的远端为 `f2d45b1`。另有事件卡删除与改写、外出、生成目录和测试等 9 处跟踪差异，另有未跟踪 PSD。 | 先核对候选文件，分清已有提交、在途内容和构建带来的差异。以实际要推送的候选树重打包和验收，把在途工作留在原工作区。 |
| `layer-rig`（Koma Live 源仓） | `7f2ac23`。Lutie 使用其浏览器运行时。 | 独立追踪渲染故障。若修复落在此仓，记录上游源码修订和运行时产物指纹，再同步给 Lutie。 |

`characters/lutie/lutie-rig.psd` 为 23,019,439 字节，排除在提交和发行包之外。构建目录、截图、临时数据库与日志也按产物处理。Lutie 的 `vendor/koma-protocol-0.5.14.tgz` 是 `package.json` 直接引用的本地依赖，须与锁文件及 Stage 构建内容配套。已跟踪的运行时文件按构建脚本核对来源。五个锁定文件与 `e63395b` 逐字节一致，后续在构建前后及提交清单上复核，范围包含 `presence-orb.js` 和冒烟脚本。[依赖声明](../../package.json) · [打包脚本](../../scripts/build-koma.ts) · [锁定清单](../systems/agent-presence-spec.md)

### 上轮证据的适用范围

| 12 月 17 日留存记录 | 结果 | 证据位置 |
| --- | --- | --- |
| Stage 类型、Vitest、发行检查 | 类型检查完成，23 文件 109/109，发行扫描 4,426 文件。日志含 Node 24.24.0 与项目要求 26.x 的版本告警。 | `/tmp/koma-slice-final-{types,tests,release}.log` |
| Lutie 单测、冒烟、独立包 | 分别为 294/294、19/19、1/1。此后本地提交及事件内容已有变化。 | `/tmp/lutie-slice-{final-tests,smoke,package}.log` |
| Stage 工作台专项 | 子区和复盘专项各有通过记录。 | `/tmp/koma-slice-{zone,recap}.log` |
| Stage 浏览器联调 | 餐厨脚本进入七房后中断。单独再跑七房捕获 Koma Live 异常。该次串行调用后续的外出、退潮、终局、下一周目均待验收。 | `/tmp/koma-slice-{dining,tour}.log` |

这些是本机临时证据。正式记录应附两仓提交、包摘要、Node 与浏览器版本、命令及各段结果。候选基线验收使用 Node 26.x 和 Stage 声明的 pnpm 11，保证测试进程、构建进程和子进程使用同一版本。推送前刷新远端引用，先确认两仓候选组合通过，再按 Stage → Lutie 顺序推送，逐仓核对远端提交。若第二仓推送中断，保留已推送的第一仓提交并明确待同步版本。[Stage 验收入口](../../../koma-stage/README.md#验收) · [发行检查](../../../koma-stage/tests/release.ts)

## 二、独立故障 · Koma Live 回池后角色消失

### 复现线索与责任

上次单跑巡游从切面 5 开始，连续三次餐厨，凝润依次为 100、77、44，到切面 8 回池时为 11。餐厨串联那次到池边为 0。两次都走到低凝润回池，只有单跑日志记录了下列异常。凝润是路线条件，具体触发因素待定位。[巡游路线与断言](../../../koma-stage/tests/rooms-ui.ts#L16) · [浏览器调用顺序](../../../koma-stage/tests/dining-ui.ts#L509)

```text
Koma Live TypeError: Cannot read properties of null (reading 'updateElement')
  gg.updateRenderable  prototype/vendor/koma-live/player.js:10900:67
  Gt.updateRenderable  prototype/vendor/koma-live/CanvasPool-BnuWjjeG.js:2454:81
room 8 pool hyd 11
locator.waitFor: Timeout 20000ms exceeded
43 × locator resolved to hidden <div class="lutie" ...>
```

- **首次异常**落在 Pixi Mesh 的 `t._batcher.updateElement(t)`。哪个网格在什么帧丢失批处理关联仍待捕获。源码中可观察网格显隐、裁切、阴影代理和离屏渲染次序。[渲染源码](../../../layer-rig/packages/rig-renderer/src/character.ts#L359)
- **持续消失**有明确的宿主路径。Lutie 配置 `errorPolicy: 'pause'`，但 `onError` 随即调用 `dispose()`，移除 `lutie--live`、销毁实例并清空槽位。巡游已取得开场选项、正确房间和首轮楼层，最终卡在角色可见性检查。上次截图位于 `/tmp/koma-slice-shots-dining/rooms-failure.png`。[错误回调](../../prototype/js/rig-host.js#L441) · [清理路径](../../prototype/js/rig-host.js#L399) · [可见样式](../../prototype/css/stage.css#L173) · [失败点](../../../koma-stage/tests/rooms-ui.ts#L175)
- **运行时来源**已核对。当前 `layer-rig/packages/rig-renderer/dist/runtime`、Lutie 的 `prototype/vendor/koma-live` 与现存 `dist-koma/lutie.koma-app` 内对应目录各 10 个文件，文件名及 SHA-256 逐项一致。这只能证明现有构建副本一致，源码与构建的对应关系仍需通过重建确认。[运行时构建配置](../../../layer-rig/packages/rig-renderer/vite.runtime.config.mjs)

### 建议的定位与验收顺序

1. 先用同一候选包单跑 `verifyRooms`，保存异常前后的场地、姿态、显隐、暂停与恢复事件、画布和帧序号。保留原来的角色可见性与房间断言，记录每次成功和失败。
2. 在独立的 `mountPerformance` 页面回放相同姿态和场地切换，逐一缩减遮罩、阴影、可见性和暂停恢复条件。独立复现时由 `layer-rig` 修渲染生命周期。仅游戏挂载下复现时追踪 Lutie 的调用顺序及实例代际。Stage 负责提供真实 iframe 路径和回归证据。
3. 分别验收正常切换和错误恢复。正常切换要求无渲染异常、角色可见、画布有有效内容、后续动作能刷新。错误恢复须能记录首个异常，避免旧回调销毁新实例或反复重挂。即使恢复成功，正常巡游出现异常仍算失败。
4. 涉及源仓时用 `npm run test:live` 加最小复现覆盖，刷新完整运行时及作品包，核对三份哈希。再跑单独七房、餐厨串联与完整浏览器链。记录实际重复次数与结果。[Live 测试入口](../../../layer-rig/package.json) · [独立播放器用例](../../../layer-rig/tests/koma-live.browser.mjs#L166)

**后续还有一处待实测的断言差异。** 退潮脚本匹配“我已在池边提起水箱回望”，当前上下文写“Yuma 已在池边提起水箱回望”。跑到该段时核对实际发出的 Writer 消息、`caseRecalled` 和按钮消失，按事实和说话人验收。上次中断早于此段。[退潮脚本](../../../koma-stage/tests/tides-ui.ts#L152) · [上下文](../../src/llm/context.ts#L44)

## 三、第一步 · 玩家意图、在场事实和执行协议

最新清单写了三项产品裁定，正文列出问候、信物两项。第三项沿用此前已明确的离场口径。下表按当前工作区记录已有实现及还需验证的行为。[宪章的玩家终审与事后分幕](../../../koma-stage/docs/design-philosophy.md#L65)

| 裁定 | 当前落点 | 收口证据 |
| --- | --- | --- |
| 玩家决定合书 | 自由输入走 GM，GM 可建议合书。合书按钮和旧档中已确认的离场动作才强制 `close`。已有独立 `closeScene` Mock 样例。 | 以“收拾东西，但不要送她回池边”、转述、肯定告别分别验证可续演。忽略建议可继续，玩家确认才收尾。弹性、全量串行、重试与本地失败恢复遵循同一意图。[导演](../../src/koma-app/director.ts#L298) · [现有用例](../../tests/koma-step3.test.mjs#L281) |
| 角色主动问候 | `greetWhisper` 落楼层、低语记忆及检查点。开季、独行归来、场后余韵走 `eventOrigin`，贴窗用 `gesture`，手输用 `free_text`。陪伴读取显式 `source`，旧档缺字段时在读取阶段迁移。 | 四种原因逐项核对历史、GM、Writer、陪伴与机会消耗。玩家手输相同文案仍算玩家行为。同一挂载打开输入框打断后，宿主若已提交，客户端采纳新状态，迟到或重复回执均不得抢播。切挂、分叉和重试另验。[归因](../../src/koma-app/inspector.ts#L26) · [计分](../../src/game/engine-v3.ts#L651) · [旧档](../../src/game/save-v3.ts#L498) · [回执处理](../../src/hosted/bridge-client.ts#L145) |
| 随身信物强制在场 | Lutie 对亲手携入的实例给出 `focusable: false`。Stage 依据候选集拒绝调焦，作品保留 `yuma-presented-item` 和双视角。 | 用具体实例 ID 强送 `suppress`，须得到 `accepted: false` 和不可用目标。再查实际 Writer 报文。Yuma 知道名字，露缇未认识时只凭感官，内部 ID 遮蔽。同房另一件可调信物可被屏蔽。并验旧档残留 Lens、场内分叉及离场后作用域。[候选](../../src/llm/state-vfs.ts#L292) · [准入](../../../koma-stage/packages/server/src/working-memory.ts#L62) · [双视角](../../src/koma-app/text-pipeline.ts#L142) |

自动问候是作品允许的独立记忆事件。它占用规定机会，经同一分支队列提交，世界切面由原有玩法动作推进。把例外和计分条件写入作品适配案。设置中“导演调度”建议明确为“场内对话调度”，说明全量串行覆盖场内固定选项，观察窗低语仍由作品选择直达 Writer。[设置](../../src/ui/system/pages.ts#L118) · [现有调度](../../src/koma-app/director.ts#L294)

### 展示、执行与证据

| 边界 | 当前工作区 | 尚需收口 |
| --- | --- | --- |
| 楼层和权限 | 加载器已拆出 `InspectorStyle`。Ledger 从 `floorActions` 预分配 ID，`stateOnlyActions` 仅写检查点，常规提交写楼层，`read` 只读。汇合与操作读取 `settlement` 和 `actionPolicies`。 | 对照无词典、自定义词典、逐项隐藏、全隐藏。核对状态、检查点推进、楼层归属、重演、撤回入场、GM 事实、汇合与分幕。比较业务值与引用关系，允许随机 ID 有别。冲突声明在挂载前报明原因。[协议](../../../koma-stage/packages/protocol/src/index.ts#L306) · [Ledger](../../../koma-stage/packages/server/src/ledger.ts#L801) · [现有反例回归](../../../koma-stage/tests/state-vfs.test.ts#L16) |
| 作品入口 | Manifest 已有 `entries.publicDirs`，Lutie 显式声明三个目录。 | 第二作品从大厅进入 `web/index.html`，加载相对 ESM 和声明资源并发出首条命令。校验注册与实际取用一致，旧布局可读。[静态服务](../../../koma-stage/packages/server/src/site.ts#L83) |
| Writer 调用 | GM 工具目录使用作品 Schema，执行路径沿用已校验参数。直达 Writer 路径仍用基础 `writerCall.parse`。 | 用同一作品分别验证原生工具、文本工具与直达调用。通用外层与作品扩展要有明确约定，若允许顶层 `speakerId`，各声明支持的入口都须交付给 `projectWriter`。直达兼容现有基础调用，普通扩展优先放 `brief`。[目录](../../../koma-stage/packages/server/src/gm-catalog.ts) · [执行](../../../koma-stage/packages/server/src/agent.ts#L185) · [扩展示例](../../../koma-stage/packages/server/src/ledger.test.ts#L360) |
| GM 与模型 | 宪法已改用通用事实和交付规则。Fast 通过显式逻辑档配置。 | 第二作品以审讯语气生成，检查两条 GM 装配路径。把普通预设命名为 `whisper` 时仍走 Writer，显式指定 Fast 才切档，验收既有配置迁移和执行中途换绑。[宪法](../../../koma-stage/packages/server/src/gm-constitution.ts) · [模型设置](../../../koma-stage/packages/server/src/model-settings.ts#L115) |
| 复盘与原文 | 卡片已分列 GM 提案和守门后生效差分，翻面可查看模型返回与含预填采用稿。 | 提交被守门拒绝的认识提案，实际差分显示零变化。旧档缺证据须区别于零变化。检查 `rawText`、`fullRaw`、初稿与修复稿的查看和复制，展示规则变化后原始证据与检查点一致。[复盘](../../../koma-stage/packages/workbench/src/StageRecapBody.vue#L58) · [翻面](../../../koma-stage/packages/workbench/src/StageTurnDetails.vue#L13) |

## 四、第二步 · 让 Stage 独立证明通用能力

### 一个小作品需要覆盖什么

建议用**一场法庭质询**。Stage 仓内只放一个可独立加载的测试作品，`web/index.html`、普通 ESM、极小服务入口、确定性 Mock 和一项事实“证词是否采纳”。角色为法官与证人，旁白显示名叫“庭审记录”。采用自定义动作、收尾模式与载荷结构。用同一份作品跑不同参数，保持作品只有一个场景、两轮对话、一次分叉、一次完整结算。

1. 从真实包校验、大厅注册、资源加载走到 iframe 与 MessagePort 握手。用无词典和自定义词典各跑一次。隐藏动作的对照可在账本层参数化，减少重复浏览器流程。
2. 一轮开场、一轮答复。从第一轮存档并分叉，核对原支和子支的场记、Lens、档位、重演及回执归属。收尾复用最后一轮或独立确认动作。用自定义旁白名查工作台样式和摘句，用预填区分模型原文与采用稿。
3. 分两次独立运行覆盖 GM 先交与玩家先确认。确认前控制复盘可见性，确认后只结算一次。核对生效事实、楼层来源、分幕覆盖和读档重挂。再用重复确认、迟到回执与旧挂载验证幂等和隔离。
4. 在仅有 Stage 源码、依赖和该作品的环境中完成构建、独立单测、独立浏览器与指向夹具包的发行检查。现有发行脚本可接收显式包路径。跨仓套件则显式要求真实 Lutie 包，缺包时提示构建步骤。[已有独立活动用例](../../../koma-stage/packages/server/src/surface-activity.test.ts#L73) · [发行脚本](../../../koma-stage/tests/release.ts#L20)

### 13 个文件的处理建议

12 月 17 日 Vitest 记录共 23 文件、109 项。按加载关系，7 个文件直接定位 Lutie，6 个经 `zone-fixture` 或 `next-run-fixture` 间接依赖，共 54 项。其余 10 个文件共 55 项。**54 是受影响文件内的用例总数**，其中包含可独立运行的测试，例如模型设置文件的前四项。统计单位也不含浏览器脚本。[场景夹具](../../../koma-stage/tests/zone-fixture.ts#L46) · [周目夹具](../../../koma-stage/tests/next-run-fixture.ts#L29)

| Stage 文件 | 依赖 / 项数 | 建议 | 断言归属 |
| --- | --- | --- | --- |
| [lore-mounts.test.ts](../../../koma-stage/packages/server/src/lore-mounts.test.ts) | 间接 1 | 整体换夹具 | 用法庭场景验证 Markdown 增删、移动、禁用、执行中冻结与历史回读。首作书目条件归 Lutie 既有世界书测试。 |
| [agent.test.ts](../../../koma-stage/packages/server/src/agent.test.ts) | 直接 19 | 拆分 | Stage 验双传输、SSE、工具修复、停止与单次提交。查星、自由输入、合书和实际选项归联调。 |
| [model-settings.test.ts](../../../koma-stage/packages/server/src/model-settings.test.ts) | 直接 6 | 拆分 | 独立运行配置、探测、热切及受理时冻结。用真实作品确认低语和温习路由。 |
| [zone.test.ts](../../../koma-stage/packages/server/src/zone.test.ts) | 间接 4 | 拆分 | Stage 验子区恢复、挂载、预填、原文和修复证据。联调验实际场记、书目及首作装配。 |
| [reader.test.ts](../../../koma-stage/tests/reader.test.ts) | 间接 6 | 拆分 | 纯投影可直接构造记录，移出全文件共享的 Lutie 初始化。实际预设名称、版面和旧楼层样本保留联调。 |
| [recap-display.test.ts](../../../koma-stage/tests/recap-display.test.ts) | 间接 2 | 拆分 | 独立验展示规则与出错回退。真实复盘规则文件、字段投影和提案留证保留联调。 |
| [scene-recap.test.ts](../../../koma-stage/tests/scene-recap.test.ts) | 间接 6 | 拆分 | Stage 验两种先后、挂载恢复和幂等。餐厨重演、本地手记、撤回入场及资源扣费归联调。 |
| [state-vfs.test.ts](../../../koma-stage/tests/state-vfs.test.ts) | 直接 2 | 拆分 | 独立验隐藏动作后的账本等价。保留问候归因、当季投影与星图实际报文。 |
| [working-memory.test.ts](../../../koma-stage/tests/working-memory.test.ts) | 直接 2 | 拆分 | Stage 验四种 Lens、候选准入、双传输与作用域。携带信物及认知视角用真实作品验。 |
| [causality.test.ts](../../../koma-stage/tests/causality.test.ts) | 直接 1 | 拆分 | 补独立的区间、来源、回滚与分叉断言。原 17 轮三幕、第 5 轮分叉和认知守门整条保留。 |
| [tides.test.ts](../../../koma-stage/tests/tides.test.ts) | 直接 2 | 保留联调 | 十潮、晚年场地、Fast 失败及静默回退依赖真实切面和计费。 |
| [ending.test.ts](../../../koma-stage/tests/ending.test.ts) | 直接 2 | 保留联调 | 终局与普通房并发时的工具隔离、两种确认顺序和唯一归档。 |
| [next-run.test.ts](../../../koma-stage/tests/next-run.test.ts) | 间接 1 | 保留联调 | 同一分支的 76 切面、20 潮、双归档、重逢与共享存档。 |

只加一条端到端用例仍会让宿主的回归定位依赖首作环境。把 13 个文件全部换成法庭作品又会丢失真实包、跨季和旧楼层组合。按断言拆分时先建立对照，再迁移重复的通用断言。每项原有行为应能指向保留或替代用例，按覆盖行为核对，避免用测试总数代替覆盖。建议为 Stage 提供独立和联调两个可选择的入口，现有全量命令继续覆盖两组。新增脚本名称在实施时确定。

## 五、第三步 · 先结构化关联，再抽通用客户端与子区辅助

用法庭作品暴露的重复代码决定接口。建议给 `@koma/protocol` 增加可选导出，分别提供浏览器客户端和纯状态函数，让只使用协议类型的服务端与独立版游戏按需引入。具体包布局以两部作品都能构建为准。

### 先把隐含字段改成显式契约

| 当前依赖 | 建议的写入和读取规则 |
| --- | --- |
| 账本与因果查询通过 `presentation.display.zone` 确认子区和轮次 | 作品交付结构化子区引用、阶段和轮次，宿主在提交时绑定真实楼层并校验单激活、入场、递增和离场。展示标题另存。分幕查询读取同一份事实。[因果查询](../../../koma-stage/packages/server/src/causality.ts#L113) |
| 汇合查找读取 `payload.decisionId`、`result.awaitingConfirmation`、`settlementFloorId`、`closingDecisionId` | 把关闭决定、当前提交方、待确认状态、汇合来源楼层与复盘引用写入可校验的协议元数据。作品决定何时收场，宿主按当前谱系和决定 ID 配对、去重、原子发布。两种确认顺序、本地手记、失败恢复和分叉都应指向同一套证据。[账本](../../../koma-stage/packages/server/src/ledger.ts#L455) · [作品交付](../../src/koma-app/server-entry.ts#L255) |
| 工作台从 `mode === 'close'`、请求 ID、`payload.pick.text` 和中文“旁白”猜测 | 从正式关闭关联、冻结的玩家描述、作品事件来源和说话人角色类型取值。改名只改变显示。重演与撤回按钮读取与 Server 一致的操作能力，工作台只选择显示哪些项。[流投影](../../../koma-stage/packages/workbench/src/stream.ts#L122) · [正文](../../../koma-stage/packages/workbench/src/StageWriterPage.vue#L6) · [摘句](../../../koma-stage/packages/workbench/src/StageZoneCard.vue#L25) |
| 旧包和旧楼层仍带首作名字或缺少元数据 | 在包加载和历史读取边界集中做版本兼容。旧包缺少静默与汇合声明时，依据已知版本适配或提示升级。保留旧 `newObservation`、旧复盘和缺来源低语的读取，迁移时验证旧档、未汇合场次、中途分叉、回放及再次存档。新提交始终写结构化证据。[旧分支迁移](../../../koma-stage/packages/server/src/database.ts#L60) |

### 抽取责任与验收

| 能力 | Stage 提供 | Lutie 保留 |
| --- | --- | --- |
| Surface 客户端 | 端口握手、挂载代际、检查点与版本、命令封装、回执去重、重试、活动订阅、留影簿请求与焦点恢复。区分调用方停止等待、宿主取消、宿主已提交。 | 视图解码、动作超时策略、低语 FIFO、打断后的播放选择、HUD、立绘、等待幕、本地偏好与独立版存档。[现有桥接](../../src/hosted/bridge-client.ts#L60) |
| 子区与调焦 | 可选的入场、进轮、离场状态函数。场记合并、世界书激活、Lens 更新提供通用操作，作品通过显式接口接收。让 `curate_scene_context` 的可用性与接收能力一致，消除手写同名内部动作的隐含要求。 | 作品 `apply` 决定能否接受，定义注入限制、角色视角、书目、强制在场物、重逢措辞和事件卡。[工作记忆](../../../koma-stage/packages/server/src/working-memory.ts#L72) · [作品入口](../../src/koma-app/server-entry.ts#L148) |
| 休止与分幕 | 按实际车道提供可选的休止建议判断，支持 Writer 建议和 GM 联合建议。提供可选区间整理，宿主独立校验无断档、无重叠、真实轮次与来源楼层齐全。 | 玩家确认方式、场景收尾规则、露缇原句、认知上限、压力、退潮、继承和终局。重度作品继续使用自身 reducer。[场结算](../../src/koma-app/scene-settlement.ts#L68) · [记忆微内核](../../../koma-stage/docs/memory-microkernel-rfc.md#L98) |

验收时让法庭作品和 Lutie 同时消费抽取结果，还要保留旧客户端握手与关闭公开活动流的路径。用同挂载迟到回执、A → B → A 切挂、抽屉重试、撤回和读档检查订阅解绑、焦点恢复、检查点同步与播放次数。协议包更新后同步本地依赖、锁文件、生成的浏览器模块和作品包，验证独立版仍可单独启动。

### 规范同步

- Stage 对齐宪章和工作台细则中原生控件的适用范围。现有检查点选择使用透明 `select`，原始字段使用 `details`。建议正文与主流程沿用既有组件，检查器的可访问控件在规范中写清允许条件，验证键盘、焦点和阅读层级。RP 与 ASK 的视觉一致性仍需实机比对。[宪章](../../../koma-stage/docs/design-philosophy.md#L134) · [界面规范](../../../koma-stage/docs/workbench-ui-spec.md#L142) · [检查点](../../../koma-stage/packages/workbench/src/StageVariables.vue#L100) · [原始字段](../../../koma-stage/packages/workbench/src/StageRawFields.vue#L13)
- Stage 更新总纲、README 和接入示例，标明实际协议版本、当前账本、静态目录、来源与调度、可选工具和测试入口。标清轻量标准 Mutator 的 RFC 设计状态，已实现能力以独立作品可调用的接口为准。Lutie 同步适配案与路线图中的六槽存档、低语模型档、离场、信物双视角及全量串行 Mock 口径。[架构总纲](../../../koma-stage/docs/architecture.md) · [Lutie 适配案](lutie-adapter.md) · [路线图](integration-roadmap.md)

## 六、实施时的全量验收清单

以下为后续执行顺序。第一次用于锁定当前候选基线，第二次用于验收完成抽取后的双仓组合。独立作品和通用客户端相关门禁从相应能力交付起加入。

| 顺序 | 环境与入口 | 通过条件 |
| --- | --- | --- |
| 1 | 候选源码与依赖 | 记录候选提交、工具版本、锁文件、协议包与运行时来源。先处理第二节的实机阻塞。按清单排除 PSD 和临时产物，核对五个锁定文件。 |
| 2 | Stage 执行 `pnpm build`、`pnpm typecheck`，同步协议依赖后 Lutie 执行 `npm run build` | Stage 三包构建和测试类型检查通过。Lutie 全量构建内含 `build:koma`，重打 `dist-koma/lutie.koma-app`，核对 Manifest、服务入口、共享 ESM 和运行时。 |
| 3 | Stage 独立验收与真实作品联调，双仓分别执行 `pnpm test`、`npm test` | 分列独立、跨仓、Lutie 本体测试结果及跳过项。现有全量命令覆盖所有原有行为。两种确认时序、旧档、同挂载取消及隐藏展示均有证据。 |
| 4 | Stage 执行 `pnpm verify:release`，Lutie 执行 `npm run verify:package` | 校验真实发行包与生产依赖。临时目录仅传 `--app`，断外网，检查入口、字体、音频、地图、Live、连续低语、读档和切挂。新夹具另用显式路径跑发行检查。[独立包用例](../../tests/koma-standalone-pack.mjs) |
| 5 | Stage 执行 `pnpm test:browser`，新增独立作品的浏览器链另列 | 观察舱、星图、模型设置、餐厨全部通过。餐厨还须走完七房、外出、十潮、终局、下周目。逐段记录结果，分辨故意注入的失败与意外异常。[脚本入口](../../../koma-stage/package.json) |
| 6 | Stage 工作台专项 | 用隔离数据目录启动 `tests/zone-preview.ts` 对应 `tests/zone-ui.ts`，再以 `--settled` 启动结算后的实例对应 `tests/scene-recap-ui.ts`。指定临时截图目录，检查宽窄屏、原文、采用稿、提案、生效差分和定位。[预览](../../../koma-stage/tests/zone-preview.ts) · [子区](../../../koma-stage/tests/zone-ui.ts) · [复盘](../../../koma-stage/tests/scene-recap-ui.ts) |
| 7 | Lutie 执行 `npm run smoke`，用 `node --test` 分别运行下列专项 | 覆盖等待幕、公开活动、切场、打断与重试、原生低语及信物双视角。[活动与转场](../../tests/koma-surface-activity.mjs) · [原生低语](../../tests/llm-whisper-ui.mjs) · [携物](../../tests/koma-items-ui.mjs) |
| 8 | 结果与交付 | 逐项列通过、失败、未执行及其证据。记录首个失败位置与受阻的后续场景。修复后以同一组合跑完整链，核对最终差异、锁定文件和双仓版本。基线推送另记两个远端 SHA。 |

完整浏览器门禁沿用项目默认的可重复 Mock 流程。`test:dining-live` 是实配供应商专项，Koma Live 是角色渲染运行时，两者分别报告。历史回归记录供对照，最终结论对应本次实际受验的源码与作品包。
