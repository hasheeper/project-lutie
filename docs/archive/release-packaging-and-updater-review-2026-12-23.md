# Lutie 便携发布与更新机制二审

2026-12-23 · Lutie `a9b5eee` · Koma Stage `1ec5d15` · `@koma/protocol 0.5.21` · 作品 `0.5.0` · macOS arm64、Node 26.8.2、pnpm 11.25.0

二审实验基于以上提交，记录修订计划前的实际行为。以下决定已同步到[打包计划](release-packaging-plan.md)和[更新规范](versioning-and-updater-spec.md)，实现与首发演练待完成。

## 发布判断

**`0.5.0` 首发自带作品热更新。** 现有 Stage 只认创建存档时的作品版本，必须把兼容判断、补丁接收和回退能力一起放进首份整合包。玩家反馈用于确定修复顺序。开发者在发包前即可完成更新机制验收。

| 时间 | 要交付的结果 |
| --- | --- |
| `0.5.0` 出包前 | 在同一个候选安装包上做 `0.5.0 → 模拟 0.5.1 → 0.5.0`。从大厅安装带可见改动的补丁，续玩、写槽后回退，核对存档和模型配置 |
| `0.5.0` 发布当天 | 内置正式源指向 `0.5.0`。大厅可立即检查更新。保存两仓提交号、产物摘要和脱敏旧档样本 |
| 正式 `0.5.1` | 修复验证通过即发布作品 ZIP 和签名清单。已安装玩家直接在大厅接收，启动器负责自动重启 |
| 需要升级宿主、运行时或跨兼容线时 | 展示匹配目标的完整包入口和迁移说明 |

## 首发基础一 · 启动与装配

### 1. 默认启动会关掉模型设置，无 Key 试玩应使用默认 Mock

原稿要求默认保留大厅，两份示例脚本却都传了 `--play`。临时包实测如下。[参数和装配](../../../koma-stage/packages/server/src/main.ts#L29) · [大厅路由](../../../koma-stage/packages/server/src/site.ts#L65) · [模型入口](../../../koma-stage/packages/workbench/src/Launcher.vue#L218)

| 参数 | 根页面和模型设置 | 新档实测 |
| --- | --- | --- |
| 默认 | 根页面 200，`GET /api/settings/models` 200，初始为 Mock | 餐厨 `enterScene` 200，可从大厅配置 Live |
| `--play` | 根页面 302 到 `/?view=play`，设置 404，`modelsEnabled=false` | 可挂载已有档，首次玩家缺少模型配置入口 |
| `--demo` | 设置 404 | 同一餐厨动作返回 500 `UNAVAILABLE`。Lutie 将 `enterScene` 列入 `requiresModels` |

修订版两端脚本统一调用 `stage/scripts/launch.mjs`，默认以大厅模式启动。必读写清「无 Key 直接使用 Mock。接入自己的模型时，添加供应商、绑定 GM 和 Writer、选择 Live 并保存」。把 `--demo` 限于特定排查场景。[作品声明](../../src/koma-app/server-entry.ts#L149) · [执行条件](../../../koma-stage/packages/server/src/ledger.ts#L1010) · [绑定校验](../../../koma-stage/packages/server/src/model-settings.ts#L105)

### 2. 第二次启动会干扰第一实例，端口冲突提示来得太晚

Stage 在监听端口前打开数据库并构造 `Journal`。我在临时 SQLite 中暂停一次 Mock 低语，用第二个数据库连接初始化 `Journal`，原任务立即从 `running` 变成 `cancelled`。放行后首实例返回成功回执，执行表仍显示取消。即使第二实例随后因端口冲突退出，账本也已发生变化。[初始化顺序](../../../koma-stage/packages/server/src/main.ts#L26) · [启动恢复](../../../koma-stage/packages/server/src/journal.ts#L27)

启动器在换包及打开数据库前取得按真实数据目录区分的单实例锁，覆盖服务全生命周期及重启交接。重复双击指向已确认的本实例或提示已运行。原稿 Windows 示例先开浏览器，macOS 固定等两秒，两端都应等本次进程确认两个端口、目标作品和工作台可用，再打开实际端口。验收要覆盖慢启动、任一端口占用、不同端口共用同一数据目录及异常退出后再启动。[修订后的脚本](release-packaging-plan.md#四双平台启动脚本参考) · [服务注册](../../../koma-stage/packages/server/src/site.ts#L108)

### 3. 文档的 deploy 命令会改变被测试的生产依赖

原稿中的 `pnpm deploy` 命令缺少导出目标。补上临时目标使用 pnpm 11.25.0 执行后，`--legacy` 提示跳过共享锁文件。实际导出以下 5 项差异，另有 `node_modules/.bin/yaml` 软链、12 个服务端测试文件，以及包含开发机绝对路径的 `.modules.yaml` 和 `.package-map.json`。按文档裁剪时应检查最终目录。[生产依赖](../../../koma-stage/packages/server/package.json) · [锁文件](../../../koma-stage/pnpm-lock.yaml#L49)

| 依赖 | 仓库锁定 | 本次导出 |
| --- | --- | --- |
| ai | 6.0.343 | 6.0.352 |
| @ai-sdk/anthropic | 3.0.146 | 3.0.150 |
| @ai-sdk/gateway | 3.0.248 | 3.0.257 |
| @ai-sdk/google | 3.0.152 | 3.0.156 |
| @ai-sdk/openai | 3.0.147 | 3.0.150 |

本次验证可用的装配方式是在独立的打包工作区保留工作区描述、各包清单和锁文件，执行 `pnpm --filter @koma/server... --prod --frozen-lockfile --config.node-linker=hoisted install`。按服务端实际生产依赖复制所需包，把工作区的协议包实体放到 `server/node_modules/@koma/protocol`，带上它的 `package.json` 和 `dist/`。成品复核依赖版本、软链、绝对路径、Node 版本与授权文件，再解压启动。仅在旁边放一份 `packages/protocol/dist` 无法满足包名导入。

## 首发基础二 · 存档和回退

### 4. 「直接覆盖 app 即可零丢档」与实测冲突

用真实打包产物新建会话，提交序章和低语，保存到 `slot-1`，每次停止进程后复用同一临时数据目录。实验仅替换清单元数据，作品代码和存档格式完全相同。[热修发布方式](release-packaging-plan.md#八以后每次修复怎么发) · [存档契约](versioning-and-updater-spec.md#三版本与存档契约)

| 启动时的作品清单 | 大厅 / 会话目录 | 直接挂载旧会话 | 手动槽 |
| --- | --- | --- | --- |
| 原版 `0.5.0` | 1 / 1 | 200 | 1 |
| 仅改 `release=0.5.1` | 0 / 0 | 409 `MOUNT_STALE` | 409 |
| 再加 `saveLine=0.5`、`minStageVersion=9.0.0` | 0 / 0，作品仍被注册 | 409 `MOUNT_STALE` | 409 |
| 换回原清单 | 1 / 1 | 200，检查点 ID 相同 | 1 |

数据库仍有原会话、3 个检查点和 1 个槽。首发将会话兼容规则放进 Stage，启动器在服务退出后替换整个 `.koma-app` 目录，避免留下旧脚本和已删世界书。作品 ZIP 实测约 77.7 MB，界面直接展示下载大小。

### 5. 先改协议，再改构建和存档判定

1. 两仓根 `package.json` 都缺 `version`。分别作为作品和宿主版本源，发布时记录构建提交。统一字段名 `saveLine`，用 `minStageVersion` 表达最低宿主能力。当前 `@koma/protocol` 是 0.5.21，通信和视图版本都是整数 1。实测 `manifest.parse` 会丢弃两个新增字段，构建端和加载端各解析一次。先发布允许旧包省略新字段的协议包，再更新 Lutie 的 vendor、依赖锁及两端读写。规范中的版本字段为清单片段，完整产物还需 `entries`。[协议定义](../../../koma-stage/packages/protocol/src/index.ts#L263) · [构建](../../scripts/build-koma.ts#L108) · [加载](../../../koma-stage/packages/server/src/app-package.ts#L18)
2. 把兼容规则用在大厅最近记录、会话目录和直接挂载三处。保留创建时的 `release`，新档持久化明确的兼容线，历史 `lutie@0.5.0` 显式映射到 `0.5`。只有缺字段的已知旧包可用兜底，显式异线必须优先。其他作品仍可使用非 SemVer 标识，例如法庭夹具的 `"1"`。异线档只显示基本信息和处理方式。同作品多版本同时注册时，明确每个兼容线的唯一写入者。[大厅](../../../koma-stage/packages/server/src/site.ts#L69) · [挂载](../../../koma-stage/packages/server/src/ledger.ts#L187) · [目录](../../../koma-stage/packages/server/src/ledger.ts#L361) · [法庭夹具](../../../koma-stage/tests/hearing-fixture.ts#L27)
3. 旧档能否继续取决于 `stateVersion`、数据校验与 Lutie 的 `parseGame`。我用两个内存会话模拟新版校验器只拒绝其中一档，另一档直接挂载成功，整份 `directory()` 却抛出 `SNAPSHOT_INVALID`。应按分支或槽位隔离读取错误，保留原始检查点并给出旧版入口。用发布过的真实样本覆盖历史分支、六槽、晚年、手记和第二周目。[检查点](../../../koma-stage/packages/server/src/ledger.ts#L211) · [目录摘要](../../../koma-stage/packages/server/src/ledger.ts#L374) · [作品解析](../../src/game/save-v3.ts#L665)
4. 用仅改版本的包重跑 Stage 双周目测试，实测在第 20 行因固定期望 `0.5.0` 失败。将当前包测试改为核对构建输入，另保留确切的旧版夹具。同步检查 `zone-ui.ts` 的相同断言，以及用 `release` 作键的会话排序偏好。[双周目](../../../koma-stage/tests/next-run.test.ts#L20) · [子区 UI](../../../koma-stage/tests/zone-ui.ts#L11) · [侧栏](../../../koma-stage/packages/workbench/src/SessionSidebar.vue#L12)

### 6. 中断任务、回滚和迁移需要分别验收

**中断任务。** 用 Mock 让餐厨 `openScene` 在 Writer 中断。同版重挂后 `resume` 成功。另一组仅在内存库中改会话版本以模拟已通过挂载，换成 `0.5.1` 后 `resume` 返回 `UNAVAILABLE`，旧恢复点被删除，检查点未前进。签名包含 release、代码修订、状态和世界书等。保留签名检查，更新前等待在途任务结束。遇到不兼容断点，提示从上个已提交检查点重新执行，避免自动重复调用模型。测试还应覆盖玩家已确认、GM 尚未结算的状态。[恢复签名](../../../koma-stage/packages/server/src/ledger.ts#L1032) · [失败处理](../../../koma-stage/packages/server/src/ledger.ts#L936)

**回滚。** 首发演练增加「新版先推进一轮、覆盖一个槽、再新建一个会话，然后回退」。只有旧代码读得懂这些新状态才提供无损回滚。其余情形应保留新数据并提示使用升级前副本，注明可恢复到哪个时点。只保留创建版本无法判断最后一次写入的格式。

**整包迁移。** 先退出旧服务并保留旧目录，首次启动新版前复制一致的数据副本。SQLite 使用 WAL，保留数据库及尚存的配套文件、`settings/models.json` 和 `lorebooks/` 等用户数据，排除更新事务、锁和缓存。修订版将 `.updates/` 留在安装根，与 `data/` 平级。必读应说明模型配置位于独立文件，Live 会将请求发送到玩家选定的供应商，浏览器偏好随站点和端口保存。[数据库](../../../koma-stage/packages/server/src/database.ts#L84) · [配置](../../../koma-stage/packages/server/src/model-settings.ts#L154) · [外挂世界书](../../../koma-stage/packages/server/src/app-package.ts#L45) · [界面偏好](../../src/hosted/bridge-client.ts#L25)

## 首发基础三 · 在线更新

| 二审发现 | 首发处理方式 |
| --- | --- |
| 整包和补丁判定原有重叠 | 先验证清单格式和版本。协议、视图须在支持集合内，最低宿主版本满足，存档线兼容且作品更新才允许补丁。异线单独提示迁移要求。仅宿主有新版时独立提示可选升级。整包链接须指向能安装目标作品的版本。自动检查统一 3 秒，离线显示上次成功时间，手动检查失败可重试。 |
| 作品包含可执行代码，需确认补丁来源和内容 | 当前 `verifyApp` 对 558 个文件中的 47 个做摘要校验，覆盖服务端入口及 46 个共享模块。用内置发布公钥验证签名清单，再核对 ZIP 大小和摘要。校验远端条目与包内身份、版本、兼容要求一致。限定解压根、资源上限和文件类型。统一压缩包内 `app/lutie.koma-app/manifest.json` 到实际待安装根的映射。启动前二次验证待装内容。 |
| 两次改名之间可能中断 | 先验证安装身份、源版本和目标内容，再在同一文件系统切换。以可恢复的事务记录区分「已准备、旧目录已备份、新目录已就位、启动已确认」。每一步中断后均能继续或恢复旧版。更新与回滚互斥，清理旧备份放在新包通过启动检查之后。 |
| 宿主监听成功时作品仍可能加载失败 | `site.ts` 会记录损坏作品并继续监听，部分加载延迟到第一次 API 调用。确认 `/api/apps` 里目标版本正确且无 `problem`，再检查目标作品 `/api/bootstrap`、Surface 入口和关键资源。失败时自动恢复一次，避免反复重启。更新接口在作品通配路由之前注册，避免作品故障连带关闭修复入口。[注册与懒加载](../../../koma-stage/packages/server/src/site.ts#L118) |

自动化回归覆盖下载中断或空间不足、清单与实包不符、重复点击、两次改名之间退出、Windows 文件占用、切换后启动失败、迁移数据时忽略旧版 `pending`。每项都要验证下一次正常启动的实际版本和旧档可读性。

## 复验记录与边界

| 范围 | 本次结果 |
| --- | --- |
| 两仓干净副本 | Lutie `npm ci`、构建、单测 363/363、smoke 19/19、独立包 1/1 通过。Stage 冻结安装、构建、类型检查、单测 153/153、`verify:release` 4,446 文件及本地模拟供应商的模型 UI 测试通过。干净构建的作品包 558 个文件与工作区产物逐字节一致。 |
| 临时便携包 | 使用本机 Node 26.8.2 副本，冻结生产依赖，压缩后解到含中文和空格的路径。仅用包内 Node 拉起服务，从大厅进模型设置、新建会话，再走离线低语、手动存读、地图和餐厨互动，浏览器测试通过。 |
| 仍待实机验收 | Windows x64 资源管理器解压和双击、macOS 从下载渠道取得带隔离标记的 ZIP 后双击、正式 Live 供应商调用、实际发布版间升级与故障回滚。上文 `0.5.1` 为控制变量实验。 |

修订版将双仓构建安排在联调前。当前 `npm run verify:package` 需要相邻 Stage 已构建，使用开发机 Node、`--play` 和 `?view=play`。应保留该独立包测试，另对最终 ZIP 验证大厅、模型绑定和进程重启。[独立包测试](../../tests/koma-standalone-pack.mjs#L12) · [Stage 发布检查](../../../koma-stage/tests/release.ts#L20)
