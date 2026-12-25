# 《光与水的孩子 · Lutie》× Koma Stage 版本管理与更新机制

> **2026-12-23 · `0.5.0` 首发实现已接通，macOS 本地往返演练通过，待双平台正式分发验收**
>
> [初版打包与发布计划](release-packaging-plan.md) · [二审实测](../archive/release-packaging-and-updater-review-2026-12-23.md) · [双仓集成路线图](integration-roadmap.md)

## 一、首发要能修复首发版本

**第一份公开的 `0.5.0` 安装包就能接收作品热更新。** 玩家在大厅看到修复说明，下载补丁，点击「应用并重启」，服务自动重启并回到大厅，原进度可继续。更新器与打包脚本在首发前用模拟 `0.5.1` 完成往返演练。正式 `0.5.1` 只需交付已验证的修复内容。开发组自测发现的问题可以立即发布补丁，玩家反馈用于排列修复优先级。

### 本次实现的边界

- **首发内置**　后台检查、手动检查、双版本展示、修复说明、下载进度、来源与内容校验、重启生效、同线续档、失败恢复及上一版回退。
- **热修单位**　一个完整的 `.koma-app` 目录，包含服务端入口、共享模块、Prompt、世界书、UI 与资源。运行中可以下载和校验，切换由启动器在旧进程退出后执行。这样能同时刷新 Node ESM 与浏览器资源。
- **完整包入口**　升级宿主、Node 或启动器时提供下载链接。兼容线变化时展示相应的存档迁移说明。
- **后续优化**　差分下载、断点续传、多渠道及桌面外壳独立排期。首版共用一个跨平台作品 ZIP、一套服务端逻辑和一个启动器。

### 二审时的实际起点

Lutie 的 `release` 固定为 `0.5.0`，两仓根清单均缺少 `version`。Stage 还没有更新接口、UI 和启动器。现有 `@koma/protocol 0.5.21` 解析器会丢弃新增字段。仅将作品版本改为 `0.5.1` 就会让大厅和目录隐藏旧会话，直接挂载返回 `409 MOUNT_STALE`。这些是二审时的基线。首版实现使用 `@koma/protocol 0.5.22`，实测入口见 [更新演练](../../tests/release-updater.mjs) 和 [宿主回归](../../../koma-stage/packages/server/src/updates.test.ts)。[作品构建](../../scripts/build-koma.ts#L8) · [协议定义](../../../koma-stage/packages/protocol/src/index.ts#L263) · [实测](../archive/release-packaging-and-updater-review-2026-12-23.md)

## 二、双仓职责与目录归属

| 负责人 | 首发交付 |
| --- | --- |
| Koma Protocol | 扩展现有 manifest schema，保留新字段，为旧包保留读取规则。先生成协议包并更新 Lutie 的 vendor 依赖与锁文件 |
| Lutie | `scripts/build-koma.ts` 生成作品清单。`scripts/pack-release.ts` 从同一作品产物生成平台整合包、作品 ZIP 与单文件签名 `version.json`。日常热修用 `--patch-only` 复用已发布宿主信息，跳过平台装配 |
| Stage Server | 统一会话兼容判断，暴露 `Ledger` 在途任务状态以支持安全重启；提供本机版本、检查、下载、预检、回退和重启接口，挂载在作品通配路由之前；对静态前端/封面响应统一加 `Cache-Control: no-cache` 并给 `surfaceURL` 附版本参数；作品清单损坏时仍凭安装配置与备份元数据保留目标 `appId` 供回退或重下 |
| Stage Workbench | 大厅检查和进度界面，重启后等待目标版本就绪并刷新页面；将 `SessionSidebar.vue` 会话排序偏好键由 `appId + release` 迁至 `appId + saveLine`（首次兼容读取旧键）。作品 iframe 只负责游戏 |
| Stage 启动器 | `stage/scripts/launch.mjs` 由包内 Node 执行，持有数据目录锁与安装目录锁，管理子进程、纯 JS 解压、停服备份、目录切换、健康检查和故障恢复。Windows 的 `Lutie.exe` 与 macOS 的 `Lutie.command` 设置环境后调用同一个入口 |

解压后的 `Lutie · 光与水的孩子/` 中只显示一个平台启动文件和 `Koma Stage/` 文件夹。下文以 `Koma Stage/` 为安装根，包含 `runtime/`、`stage/`、`app/`、`data/`。更新器只替换 `app/lutie.koma-app/`，临时文件和备份放在安装根的 `.updates/`。玩家数据由 Stage 管理，包括 `data/stage.sqlite`、`data/settings/models.json`、`data/lorebooks/`。补丁只带作品文件，发行 ZIP 从空目录生成。[目录与启动脚本](release-packaging-plan.md)

## 三、版本与存档契约

### 1. 唯一来源

| 字段 | 首版值 | 来源与判断 |
| --- | --- | --- |
| `stageVersion` | `"0.5.0"` | `koma-stage/package.json` 的 `version`，构建时注入服务端 |
| `release` | `"0.5.0"` | `project-lutie/package.json` 的 `version`。补丁和发布清单使用构建产物的值 |
| `saveLine` | `"0.5"` | 作品在 `package.json` 的 `koma.saveLine` 显式声明，写入 manifest 和新会话 |
| `minStageVersion` | `"0.5.0"` | `koma.minStageVersion`，按作品实际需要的最低宿主能力设置 |
| `protocolVersion`、`viewSchemaVersion` | `1`、`1` | 协议包声明通信与视图支持范围，Stage 按支持集合校验 |

宿主与 Lutie 发行版本用 SemVer 比较，覆盖 `0.5.9 → 0.5.10` 和预发布顺序。通用协议继续接受已有作品的版本标识，例如法庭夹具的 `"1"`。协议 npm 包版本单独记入发布记录。

以下为 `manifest.json` 版本字段片段，完整产物继续包含 `catalog`、`entries` 等现有字段。

```json
{
  "appId": "lutie",
  "release": "0.5.0",
  "saveLine": "0.5",
  "protocolVersion": 1,
  "viewSchemaVersion": 1,
  "minStageVersion": "0.5.0"
}
```

### 2. 同线补丁可向前续玩，也能退回上版

1. `sessions.release` 保存创建时的版本，Stage 通过现有数据库初始化逻辑增加可空的 `saveLine`。新档写明确的兼容线。旧 `lutie@0.5.0` 缺失字段时映射到 `0.5`，其他未声明兼容的历史作品沿用精确版本匹配。显式不同的兼容线始终分开。
2. `site.ts` 的最近记录、`Ledger.directory()`、`Ledger.session()` 共用一套判断。按 `appId + saveLine` 读取同线会话，保留原会话、分支、存档槽及不可变检查点。异线档显示旧版本和处理入口。单一分支或槽位解析失败时，其他可用记录照常显示。[大厅](../../../koma-stage/packages/server/src/site.ts#L69) · [目录](../../../koma-stage/packages/server/src/ledger.ts#L361) · [挂载](../../../koma-stage/packages/server/src/ledger.ts#L187)
3. 作品继续通过 `parseGame` 处理旧状态，同线补丁保持读写兼容；**同 `saveLine` 热修严禁向已存状态写入旧版 `validSave` 严格白名单不认的新枚举或模板 ID**（需要新增持久化枚举或单向迁移时必须升 `saveLine` 并附迁移说明）。发布前用旧版读新版实际写出的档案，覆盖新建会话、推进分支和更新手动槽；启动器切包停服后同步保留一份 `stage.sqlite` 升级前副本作为兜底。[状态解析](../../src/game/save-v3.ts#L665)
4. 已提交检查点与中断任务各自处理。重启前检查在途写入、推演和压缩任务，有任务运行则直接拒绝本次重启，不中断游玩。旧恢复点只在原签名仍匹配时续跑；签名已变时提示玩家从已提交检查点重新执行，避免静默重复模型调用。[恢复逻辑](../../../koma-stage/packages/server/src/ledger.ts#L1032)
5. 浏览器侧的会话排序偏好（`SessionSidebar.vue`）改按 `appId + saveLine` 读写，首次迁移时兼容读取历史 `appId + release` 键，避免小版本更新后丢失用户拖拽顺序。[侧栏](../../../koma-stage/packages/workbench/src/SessionSidebar.vue#L12)

## 四、发布清单与更新判定

### 1. 同一套流程用于首发演练和正式热修

正式更新源已落位并实测通畅（2026-12-23 Node 26 无代理直连实测 `489 ms` 命中 Cloudflare 边缘节点）：

| 配置项 | 正式值 | 说明 |
| --- | --- | --- |
| R2 存储桶 | `lutie-releases` | Cloudflare R2，亚太地区 · 标准存储类（免费出站流量，无 Pages 25 MiB 限制） |
| 公开基址 | `https://updates.300501.top` | R2 自定义域名（状态已启用，不开启 `r2.dev`） |
| 内置默认清单 URL | `https://updates.300501.top/version.json` | 写入便携包默认值，发包上传时设 `Cache-Control: no-cache, max-age=60` |
| 补丁对象键与 URL | `patches/lutie-app-patch-v<release>.zip` → `https://updates.300501.top/patches/lutie-app-patch-v<release>.zip` | 发包上传时设 `Cache-Control: public, max-age=31536000, immutable` |
| 宿主发布页 | [Koma Stage Releases](https://github.com/hasheeper/koma-stage/releases) | 装配完整包时用 `--stage-page` 覆盖 `stage.releasePageUrl`，仅发作品补丁时沿用基线 |
| 作品发布页 | [Lutie Releases](https://github.com/hasheeper/project-lutie/releases) | 用 `--page` 覆盖 `apps.lutie.releasePageUrl` |

测试与演练覆盖优先级：`--update-url` > `KOMA_UPDATE_URL` > 内置默认值 `https://updates.300501.top/version.json`，指定 `off` 关闭联网检查。启动脚本开启 `NODE_USE_ENV_PROXY=1` 兼容代理环境变量。安全约束：生产地址要求 `https://`，仅当显式覆盖的 `--update-url` / `KOMA_UPDATE_URL` 指向本机回环（`http://127.0.0.1` / `http://localhost`）时，允许 `patchUrl` 为本机 `http://` 用于本地演练。首发正式源发布 `0.5.0`；演练源独立提供模拟 `0.5.1`，只通过参数传给待测安装包。

作品补丁包含可执行的 `server/index.mjs`。为消除双文件发布在 CDN 切换期的签名错配并减少一次 RTT，**清单与 Ed25519 签名合并为单个原子文件 `version.json`**（Node 26 内置 `node:crypto` 零依赖验签）：
- 外层包含 `format: 1`、`payload`（原始 JSON 字符串）与 `signature`（对 `Buffer.from(payload, 'utf8')` 生成的 Ed25519 Base64 签名）。
- 验签顺序：先校验 `format === 1` 与字段类型 → 用内置 Ed25519 公钥执行 `crypto.verify(null, Buffer.from(payload, 'utf8'), publicKey, Buffer.from(signature, 'base64'))` → 验签通过后再 `JSON.parse(payload)` 并做 Zod 校验。
- 密钥托管：公钥写入便携包配置（支持测试时通过 `--update-public-key` / `KOMA_UPDATE_PUBLIC_KEY` 覆盖以便故障注入测试）；私钥**绝不提交进 Git**，由发布脚本通过 `KOMA_UPDATE_PRIVATE_KEY_FILE` 或 `--sign-key <path>` 从本机安全目录读取（如 `~/.config/koma-release/lutie-ed25519.pem`，权限 `0600`）。

发布顺序：先上传版本化 ZIP 并验证 `200 OK` 及摘要，再覆盖上传 `version.json`（Wrangler 上传务必带 `--remote`）：

```bash
npx wrangler r2 object put lutie-releases/patches/lutie-app-patch-v0.5.1.zip \
  --file dist-koma/release/lutie-app-patch-v0.5.1.zip \
  --content-type application/zip \
  --cache-control "public, max-age=31536000, immutable" \
  --remote

npx wrangler r2 object put lutie-releases/version.json \
  --file dist-koma/release/version.json \
  --content-type "application/json; charset=utf-8" \
  --cache-control "no-cache, max-age=60" \
  --remote
```

以下为 `version.json` 信封结构及解包后的 `payload` 示例（打包脚本从作品清单复制版本字段，用实际 ZIP 写入地址、SHA-256 和字节数）：

```json
{
  "format": 1,
  "payload": "{\"schemaVersion\":1,\"publishedAt\":\"2026-12-25T12:00:00Z\",\"stage\":{...},\"apps\":{...}}",
  "signature": "<ed25519-base64>"
}
```

`payload` 解析后的结构如下：

```json
{
  "schemaVersion": 1,
  "publishedAt": "2026-12-25T12:00:00Z",
  "stage": {
    "version": "0.5.0",
    "protocolVersion": 1,
    "viewSchemaVersion": 1,
    "releasePageUrl": "https://github.com/hasheeper/koma-stage/releases",
    "notes": ["支持大厅检查更新与作品补丁"]
  },
  "apps": {
    "lutie": {
      "release": "0.5.1",
      "saveLine": "0.5",
      "protocolVersion": 1,
      "viewSchemaVersion": 1,
      "minStageVersion": "0.5.0",
      "patchUrl": "https://updates.300501.top/patches/lutie-app-patch-v0.5.1.zip",
      "releasePageUrl": "https://github.com/hasheeper/project-lutie/releases",
      "migrationNotes": [],
      "sha256": "<64-char-hex>",
      "sizeBytes": 77670567,
      "notes": ["修复结局拍立得过渡节奏"]
    }
  }
}
```

`apps.<appId>` 独立携带 `releasePageUrl` 与 `migrationNotes`，即使宿主版本未变、仅作品跨 `saveLine` 升级时，`full_required` 界面也能准确打开对应完整包页面并展示迁移说明。

### 2. 判定顺序

| 条件 | 行为 |
| --- | --- |
| 查询超时、签名或清单无效 | 记录检查失败和上次成功时间。自动检查静默结束，手动检查显示重试 |
| 目标作品版本高于本地，通信或视图超出支持范围、宿主低于最低要求，或兼容线不同 | `full_required`，标明具体原因，打开与目标匹配的完整包页面。异线同时提供迁移说明 |
| 目标作品版本高于本地且上述条件均兼容 | `app_patch`，展示补丁大小与修复说明，允许直接更新到最新同线版 |
| 本机作品损坏，目标与安装记录同版本且兼容 | `repair`，用同版本作品包重新安装。即使本地 manifest 无法读取，仍能通过安装信息与独立更新路由修复 |
| 本机可用且目标同版本，或目标低于本地 | `up_to_date`，保留当前版本。主动回退使用本机上一版备份 |

远端 Stage 有更高版本时单独显示宿主升级提示。只要本机宿主满足目标作品要求，作品热修仍可用。主动回退后仍可手动检查和重新安装，后台检查只提示。

## 五、下载、应用与回退

### 1. 首版服务端接口

| 接口 | 作用 |
| --- | --- |
| `GET /api/updates/status` | 本机宿主和作品版本、更新说明、最近检查、下载进度、待重启及可回退版本（即使作品清单损坏，`appId` 仍从安装配置/备份元数据保留） |
| `POST /api/updates/check` | 异步获取并验证单文件签名 `version.json`，整次检查限时 3 秒。启动和游戏请求独立运行 |
| `POST /api/updates/download` | 按 `appId` 取已验证清单中的目标，返回任务状态。前端在下载时轮询 status，重复点击复用同一任务 |
| `POST /api/updates/restart` | 检查 `Ledger` 是否存在在途推演、后台结算或压缩任务；若有则立即返回 `409 BUSY` 不中断游玩，空闲时才拒收新写入、刷完 HTTP `200` 响应、关闭 SSE/HTTP 与 SQLite 并以约定退出码 `75` 交回启动器 |
| `POST /api/updates/rollback` | 确认回退至本机上一版，与更新共用同一套忙碌检查、切换和重启流程 |

### 2. 作品补丁只落到一个确定目录

全链路 ZIP 读取与解压均采用 **纯 JS + Node 内置 `node:zlib` 实现（零原生二进制）**，通过 `pnpm verify:release` 审计，不调用系统 `unzip` 或 PowerShell `Expand-Archive`。

1. 下载到 `.updates/staging/` 的临时 ZIP 文件，核对清单中的字节数与 SHA-256。
2. **内存预检（避免二次全量落盘）**：直接解析该 ZIP 的中央目录（Central Directory），校验全包只包含唯一根目录 `app/lutie.koma-app/`，拒绝路径穿越、软链（Unix mode `0o120000`）与超限解压总体积，确认 Surface、封面与必需资源条目存在；仅在内存中解出并校验 `manifest.json`、作品入口 `server/index.mjs` 与全部 `shared` 模块的 SHA-256（约 48 个小文件，复用 `verifyApp` 校验口径），不把 558 个资源文件落盘写两遍。整个 ZIP 的 SHA-256 覆盖其余静态资源。[现有校验范围](../../../koma-stage/packages/server/src/app-package.ts#L18)
3. 通过后将已验的 ZIP 与签名清单信封移入 `.updates/ready/`，原子写入 `.updates/pending.json`，记录操作、作品、来源版本、目标版本、摘要和阶段。启动器按本机安装根推导路径。失败时移除未完成下载，原作品照常运行。

### 3. 启动器管理一次可恢复的切换

- **取得双锁与死锁自愈**　启动器在换包及打开数据库前按真实数据目录取得数据锁 `<dataDir>/.stage.lock`（记录 `{ pid, childPid, port, surfacePort, token, startedAt }`），另按安装根取得换包锁 `<installRoot>/.updates/.install.lock` 串行化同目录更新与回退。若数据锁已存在，先向记录端口发起轻量健康探测核对实例 `token`：确认存活则直接打开已有实例页面并退出；若进程已死且探不通（如 Windows 玩家直接点黑框 `×` 强关导致未清理锁文件），自动回收死锁再继续。启动器不以 `detached` 派生子进程，并透传退出信号防止僵尸进程占端口。
- **安全停服与单次落盘切换**　玩家可以下载后继续游玩，点击「应用并重启」或下次正常启动时应用。旧进程确认空闲、关闭 SQLite 并以 `75` 退出后，启动器复验签名、ZIP 摘要与包内版本身份，在同一文件系统内将 ZIP 单次解压到临时目录并复检 `verifyApp`。切换前通过 `node:sqlite` 的 `backup()` 为 `data/stage.sqlite` 创建一致性副本 `.updates/backup-<oldRelease>/pre-update-stage.sqlite`，包括异常退出时 WAL 中已提交的记录。将旧作品移入备份、新作品移入 `app/lutie.koma-app/`；Windows 上对目录 `rename` 遇 `EBUSY`/`EPERM`（进程句柄释放延迟或 Defender 扫描）做 2～3 秒退避重试，仍被占用则中止换包并提示关闭占用程序。用持久化阶段和实际目录共同恢复，覆盖「已准备 → 旧版已备份 → 新版已就位 → 启动已确认」。
- **确认、防缓存和恢复**　轮询本次子进程的 `/api/apps`、目标 `/api/bootstrap` 与 Surface 入口，确认版本正确且无加载错误，再让大厅刷新并清理临时文件，保留上一版。Stage 对静态前端与封面响应统一返回 `Cache-Control: no-cache` 且 `surfaceURL` 附版本参数，避免在同一作品端口（默认 `28638`）复用旧缓存。若新作品启动失败，自动恢复备份并重启一次，记录失败原因，结束本次更新；即便作品损坏启动，更新接口仍凭配置与备份元数据保留 `appId` 供大厅回退或重下。主动回退沿用同一流程，保留玩家当前数据。

## 六、大厅入口与玩家体验

沿用 [工作台视觉规范](../../../koma-stage/docs/workbench-ui-spec.md)，优先复用现有大厅组件。

1. 大厅加载完成后后台检查一次。左下角「Koma Stage 更新」只显示宿主版本、日志和新版下载链接。宿主有新版时显示琥珀色状态点。
2. 点击作品库的版本号、作品详情的刷新图标或会话谱系的版本号，只查看该作品的更新。有补丁时版本列展示 `0.5.0 → 0.5.1`，详情页的刷新图标变为下载箭头并标出目标版本。
3. 两个面板各自显示版本、检查结果和最近检查时间。「更新日志」预览首条说明，点击展开签名清单中对应版本的全部条目。作品迁移提示始终在下载操作前可见。作品补丁显示实际下载大小，依次执行「下载补丁 → 校验 → 应用并重启」。可选择稍后重启，保留上一版本时提供「回退到上一版」。
4. 首次启动等本机服务就绪后打开浏览器。应用时大厅显示「正在重启」，等待新进程 `bootId` 变化且 `ready` 为真后刷新并展示实际版本。自动回退同样以这个信号结束等待。更新失败明确告知当前可用版本和重试方式。

## 七、首发实施顺序与验收

下列工作全部交付在 `0.5.0`。先跑通第一份安装包接收补丁的全过程，再打磨面板样式。

| 顺序 | 完成标准 |
| --- | --- |
| 1. 版本和存档 | 协议保留新增字段，Stage 能跨补丁读写。修正双周目与子区 UI 测试中写死的 `0.5.0`，旧版兼容测试使用固定夹具 |
| 2. 打包与启动器 | 产出两端整合包和同一个作品 ZIP，启动器能应用已验证的补丁、自动拉起并恢复上一版 |
| 3. 接通大厅和试发源 | 同一个候选 ZIP 从大厅发现测试补丁、下载、应用、续玩、回退。正式源只展示已公开版本 |

### 首发前的最小验收

在已构建的 Lutie 根目录执行 `npm run verify:update`，测试脚本会解压本机平台的候选 ZIP，检查顶层两项布局，并从 ZIP 内的 EXE 或 command 入口启动。长线存档另用两份已构建的作品仓库交叉验收。在 Stage 根目录依次指定写档版和读档版，交换路径再跑一次。用例会检查六个手动槽、分支和两周目生成的所有检查点。

```bash
LUTIE_ROOT=/path/to/lutie-0.5.0 LUTIE_COMPAT_ROOT=/path/to/lutie-0.5.1 pnpm exec vitest run tests/next-run.test.ts
LUTIE_ROOT=/path/to/lutie-0.5.1 LUTIE_COMPAT_ROOT=/path/to/lutie-0.5.0 pnpm exec vitest run tests/next-run.test.ts
```

- [x] **安装补丁（macOS arm64 本机）**　在 `0.5.0` 下建立会话、分支、手动槽、会话排序和模型绑定。用 `--patch-only` 构建同时含可见界面变更和作品服务端变更的模拟 `0.5.1`。开发组从大厅完成更新，确认两处变更生效且浏览器无旧资源缓存、既有档案/会话排序与模型配置可读、原会话可继续，并确认 `.updates/backup-0.5.0/pre-update-stage.sqlite` 已留存。
- [x] **模型密钥（macOS arm64 本机）**　用临时 API Key 从候选 ZIP 完成升级和回退，重启后原绑定及 Key 可用。确认设置接口仅返回脱敏尾号，`data/`、`.updates/`、浏览器存储和日志中均无完整测试 Key。模拟已绑定的密钥无法读取时，大厅提示重新录入，Mock 下保留进度和模型绑定，重新输入并切回 Live 后重启可用。[存储与迁移](release-packaging-plan.md#模型密钥与迁移)
- [ ] **Windows 账户验证**　在 Windows x64 用实际系统账户运行 `npm run verify:update`。将测试数据复制到另一账户，确认系统提示重新输入 Key，切回原账户后原配置能继续使用。
- [x] **带进度回退（macOS arm64，含双向长线存档复验）**　在新版推进一轮、覆盖一个槽、新建会话后回退，核对新旧进度、分支、手记和配置。以旧档样本另测六槽、晚年与多周目。
- [x] **可修故障（含模拟 Windows 文件占用）**　自动测试单文件签名异常、ZIP 越界/软链/摘要异常、下载中断、重复点击、在途任务触发重启返回 `409 BUSY`、目录改名中断、Windows `EBUSY` 重试、模拟异常退出遗留死锁自动回收、以及新版启动失败与损坏清单下仍可回退。确认旧版能继续启动，重复启动不会取消正在进行的任务。
- [ ] **正确分流**　覆盖宿主可选升级、最低版本不足、协议或视图不兼容、存档异线（验证 `apps.<id>.releasePageUrl` 与 `migrationNotes` 展示）、旧恢复点和断网。验证仅宿主可选升级时仍能收兼容补丁，离线启动和游玩正常。
- [ ] **正式入口**　Windows x64 和 macOS arm64 从待发 ZIP 双击完成主流程（含带隔离标记的下载包验证）。全新解压后用内置正式 Cloudflare R2 地址确认显示 `0.5.0`，没有测试补丁或测试档案。
