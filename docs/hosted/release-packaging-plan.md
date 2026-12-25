# 《光与水的孩子 · Lutie》初版打包与发布计划

> **2026-12-23 · 首发验收**　`0.5.0` 正式更新源已上线，双平台候选包均通过线上清单验签。macOS arm64 已完成模拟 `0.5.1` 更新、续玩、回退和同版本修复演练，以及正式源自动和手动检查。带隔离标记的副本已复现首次启动拦截，仍待确认放行后的启动流程和 Windows 实机体验。
> [二审实测](../archive/release-packaging-and-updater-review-2026-12-23.md) · [版本管理与更新机制需求文档](versioning-and-updater-spec.md) · [双仓集成现状与路线图](integration-roadmap.md) · [项目文档索引](../README.md) · [提示词结构与调优边界](../design/lutie-prompt-craft.md)

---

## 一、首发交付范围

**第一批玩家拿到的 `0.5.0` 就能接收热修。** 大厅后台检查更新，玩家确认下载后点击「应用并重启」，启动器自动替换作品、重启本地服务并回到大厅。玩家可以从原会话继续，无需手动搬文件。

首发前开发组自己发布一份测试补丁，验证更新、续玩和回退。玩家反馈用于确定正式 `0.5.1` 优先修哪些问题。

| 形态 | 定位 | 是否随初版发布 | 说明 |
| :--- | :--- | :--- | :--- |
| **便携式本地 Hosted 整合包** | 类脑首发**完全体** | **✅ 主推** | 内置免安装 Node `26.x` + `koma-stage` 服务端产物 + `lutie.koma-app`（完整包约 130–145 MB，作品热修补丁约 78 MB），解压双击即玩，存档与模型配置保存在本机，大厅可直接安装修复。 |
| **Standalone 静态网页版（`dist/`）** | 轻体验预览 / 公开链接 | **⭕ 可选同步** | 可直接部署至 Cloudflare Pages（已配 `base: './'` 与 `.nojekyll`），适合不想下载百兆包的路人、B 站简介及作品集外链。注意其缺少 SQLite 分支/大厅、完整记忆微内核及部分 Hosted 专属调优，需注明“轻量预览版”。 |
| **Electron / Tauri 桌面 App** | 后续正式版形态 | **❌ 初版暂缓** | 避免在首发窗口陷入 Windows SmartScreen / 杀软误报、macOS 公证签名与原生运行时打包问题。 |

---

## 二、便携包目录与启动契约

首版发布 Windows x64 和 macOS arm64 两份 ZIP。解压后，玩家只看到一个启动文件和一个 `Koma Stage` 目录。两个平台共用作品补丁和 [Stage 启动器](../../../koma-stage/scripts/launch.mjs)。[装配脚本](../../scripts/pack-release.ts)

```text
Lutie · 光与水的孩子/
├─ Lutie.exe                 # macOS 包为 Lutie.command
└─ Koma Stage/
   ├─ 开始必读.txt
   ├─ runtime/                   # 对应平台的 Node 26.x 及许可
   ├─ stage/
   │  ├─ release.json            # 版本、存档线、更新源及验签公钥
   │  ├─ scripts/launch.mjs
   │  └─ packages/
   │     ├─ server/              # dist、生产依赖与包清单
   │     └─ workbench/dist/
   ├─ app/lutie.koma-app/        # 作品热更新的唯一替换目标
   └─ data/                      # 初始为空，首次运行写入
```

版本号和平台写在 ZIP 文件名里。解压目录使用游戏标题。启动文件采用水母剪影，`Koma Stage` 文件夹沿用工作台的 `mk-stage` 舞台标志。Windows 将多尺寸图标编入 EXE，通过 `desktop.ini` 指向 `runtime/KomaStage.ico`。macOS 的图标由系统归档实用工具读取 ZIP 中的 `__MACOSX/` 元数据还原。[图标源文件](../../scripts/release-icons/)

下文的安装根指 `Koma Stage/`。更新器按需创建 `.updates/`，保存下载、待应用记录及一个可回退版本。完整包迁移时，退出旧服务，把旧版 `data/` 复制到新包的 `Koma Stage/data/`。早期测试包的 `data/` 与启动文件同级。

### 启动参数

启动器以自身所在位置解析真实路径，调用包内 Node 执行 `stage/packages/server/dist/main.js`，传入以下参数。[Stage 入口](../../../koma-stage/packages/server/src/main.ts)

- `--app <path>` 指向包内 `app/lutie.koma-app`。
- `--data <dir>` 指向安装根的 `data/`。
- 大厅默认使用 `127.0.0.1:28637`，作品页面默认使用 `127.0.0.1:28638`。可用 `--port` 和 `--surface-port` 分别覆盖。打开浏览器、检查就绪及重启共用一份端口设置。
- 默认进入大厅，保留「模型与供应商」和「版本与更新」。新玩家用 Mock 即可进房。`--play` 会隐藏设置，`--demo` 会使当前作品的进房动作失败，二者都从发行脚本移除。
- `--models` 和 `--lorebooks` 沿用宿主的可选覆盖参数。`--update-url` 由首发启动器支持测试源和 `off`，正式包内置公开更新源。

### 模型密钥与迁移

`data/settings/models.json` 保存供应商、模型绑定与加密后的 API Key。首次读取旧版明文设置时，宿主验证配置并原子替换为加密版本。外部 `--models` 文件由玩家自行保管。Mock 和免密的本地兼容接口可直接使用。

每条密钥使用 AES-256-GCM 加密，绑定供应商 ID、协议和规范化后的地址。macOS 钥匙串保管账户加密密钥。Windows 通过系统自带的 Windows PowerShell 调用 DPAPI（CurrentUser），将受保护的账户密钥保存在 `%LOCALAPPDATA%\Koma Stage\model-key.v1`。加密不可用时保存失败并保留原设置。[本机密钥存储](../../../koma-stage/packages/server/src/model-keys.ts)

同机同账户更新、回退或迁入完整包时沿用原配置。换机或换账户后，所绑定的密钥无法读取时以 Mock 启动，大厅提示重新输入。供应商、绑定、存档及尚未替换的密文保留。重新输入后选择 Live 并保存。更换协议或基础地址时也需要重新输入原连接的 Key。

## 三、干净构建与装配

### 1. 从锁文件构建双仓

完整装配需要 Node 26、pnpm 11 和 Go 1.21+，Windows 入口只使用 Go 标准库。发布记录包含两仓提交号与工具版本。作品热修只需 Node 和 pnpm。先在 `project-lutie` 执行以下命令。

```bash
npm ci
npm run build
npm test
npm run smoke
```

在相邻的 `koma-stage` 目录构建并验收宿主。

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
pnpm verify:release
```

回到 `project-lutie` 执行 `npm run verify:package`。这条用例需要相邻仓库已经生成 `packages/server/dist/main.js`。它覆盖独立作品资源和交互，最终 ZIP 另从大厅入口验收。

### 2. 一次构建作品，复用同一份产物

首发在 `project-lutie/scripts/pack-release.ts` 集中装配。版本来自两仓清单，作品来自 `dist-koma/lutie.koma-app/`。同一份产物用于两端整合包和跨平台补丁。`dist/` 留给可选的网页预览。

脚本首版提供两种用法。首次发行构建全部产物。日常热修用 `--patch-only` 复用已发布的宿主信息，只生成作品 ZIP、清单和签名。两种用法共用打包与校验代码，普通修复省去重打 Windows、macOS 环境的步骤。

1. 在独立装配目录放入 Stage 工作区描述、各包清单和锁文件，使用 `pnpm --filter @koma/server... --prod --frozen-lockfile --config.node-linker=hoisted install`。按服务端生产依赖复制所需包，实体化 `@koma/protocol` 的 `package.json` 和 `dist/`，并用包内 Node 实测 `import()` 验证 `hono`、`ai` 及 `@koma/protocol` 全部子入口可解。核对锁定版本，排除软链、原生二进制和带本机路径的包管理器元数据。[二审导出对比](../archive/release-packaging-and-updater-review-2026-12-23.md#3-文档的-deploy-命令会改变被测试的生产依赖)
2. 装入服务端、工作台、启动器、作品包及对应平台 Node。固定运行时精确版本并核对官方摘要，保留许可与音频署名。macOS 保留 `node` 和 `.command` 的执行位。Windows 使用 Go 交叉编译 x64 入口，附带 Go 许可。
3. 打包前检查 `data/` 为空，排除 `.updates/`、`.stage/`、开发配置、玩家模型设置、签名私钥、账户密钥、测试存档、日志、草稿及仓库外部路径。检查文本中的本机路径、私钥标记和常见令牌格式。以最终 ZIP 的解压目录复验。

### 3. 首版就能发布补丁

双仓构建完成后，在 Lutie 根目录执行以下命令。默认读取 `~/.config/koma-release/lutie-ed25519.pem`，也可以通过 `--sign-key` 或 `KOMA_UPDATE_PRIVATE_KEY_FILE` 指定已有 Ed25519 私钥。首轮下载并核对两个平台的 Node 26.8.2 官方归档，默认缓存到 `~/.cache/koma-release/`，支持 `--runtime-cache <目录>`。

```bash
npm run pack:release -- --note '首发版，支持在大厅更新作品并保留观测进度。'
npm run verify:update
```

候选产物输出到 `dist-koma/release/`，`release-record.json` 留作本地版本与文件摘要记录。完整包清单默认分别指向 [Lutie Releases](https://github.com/hasheeper/project-lutie/releases) 和 [Koma Stage Releases](https://github.com/hasheeper/koma-stage/releases)。可用 `--page` 指定作品发布页，用 `--stage-page` 单独指定宿主发布页。两者均须使用 HTTPS。仅发作品补丁时，宿主信息沿用已签名的 `--baseline` 清单。发布需要完整包的更新前，确认对应页面已有可下载的完整包与迁移说明。

演练脚本解压当前平台候选包，在临时目录使用一次性测试密钥与本机更新源，自动验证升级、写档回退、故障恢复、重装及离线续档，并通过临时 API Key 验证加密保存、重启沿用和重新录入。

| 产物 | 用途 |
| --- | --- |
| `Lutie-Local-v0.5.0-win-x64.zip`、`Lutie-Local-v0.5.0-mac-arm64.zip` | 新玩家安装，包含启动器、受信公钥和正式更新源 |
| `lutie-app-patch-v0.5.0.zip` | 首版作品基线。后续每个修复版本按同一结构发布一个作品 ZIP |
| `version.json` | 含 Ed25519 签名的单文件发布清单信封（版本、兼容条件、更新说明、完整包/迁移说明、下载地址、实测字节数和 SHA-256） |

正式更新源已绑定至 Cloudflare R2 存储桶 `lutie-releases`（亚太地区 · 标准）与自定义域名 **`https://updates.300501.top`**（已实测无代理直连有效，不开启 `r2.dev`）：
- 内置默认清单：`https://updates.300501.top/version.json`（上传设 `Cache-Control: no-cache, max-age=60`）
- 版本化补丁：`https://updates.300501.top/patches/lutie-app-patch-v<release>.zip`（上传设 `Cache-Control: public, max-age=31536000, immutable`）
- Ed25519 公钥写入便携包，私钥仅保存在发布机本地（`KOMA_UPDATE_PRIVATE_KEY_FILE` / `--sign-key`），绝不入库。

首发时正式源指向 `0.5.0`。测试源单独提供模拟 `0.5.1`，用 `--update-url`（及按需 `--update-public-key`）切换。测试使用同一份待发布安装包，测试地址和模拟版本留在验收环境。正式热修先用 `wrangler r2 object put --remote` 上传版本化 ZIP 并核对可下载及摘要，再覆盖发布 `version.json`。[发布与校验契约](versioning-and-updater-spec.md)

## 四、双平台启动入口

两个入口根据自身路径找到同级的 `Koma Stage/`，设置代理环境并将参数传给 `runtime/` 下的 Node。Stage 启动器取得实例锁、恢复中断的换包、启动服务并打开浏览器。重启与回退由同一套逻辑处理。

- **Windows x64**　`Lutie.exe` 直接调用包内 `runtime/node.exe` 运行 `stage/scripts/launch.mjs`，支持中文、空格目录和自定义端口。启动失败时保留控制台提示。Ed25519 签名用于更新清单，Windows 程序签名由 Authenticode 管理。[Go 入口](../../scripts/launch-windows.go)
- **macOS arm64**　`Lutie.command` 使用 POSIX shell 调用包内 `runtime/node`。Linux 后续可沿用同一份脚本，配套对应架构的 Linux Node、可执行权限和浏览器打开方式。首发只装配 Windows 和 macOS。[共用脚本](../../scripts/launch-posix.sh)

## 五、首发前用第一份安装包演练一次热修

- [x] **macOS 首次打开提示**　为首发 ZIP 的测试副本添加 `com.apple.quarantine`，用系统归档实用工具解压。`Lutie.command` 与 `runtime/node` 均继承隔离标记。双击后系统提示「无法打开“Lutie.command”，因为它来自身份不明的开发者」。核对来源后可在「系统设置 → 隐私与安全性」中找到该启动文件，与包内《开始必读》的指引一致。
- [ ] **平台原生流程**　macOS 确认允许该启动文件后验证浏览器自动打开和 Mock 进场。Windows x64 核对 SmartScreen 提示、双击启动、Mock 进场，再切换 Live，用测试者自己的连接完成一次真实请求。
- [ ] **启动与游玩**　各平台从最终 ZIP 解压到含中文和空格的目录，确认水母启动图标和舞台文件夹图标，双击进入大厅，确认模型设置、标题、本地字体、音频、2D Rig 和地图。用 Mock 完成一轮互动，验证模型配置重启后可读。
- [x] **预演一次修复（macOS arm64 本机）**　在 `0.5.0` 建会话、分支和手动槽。测试源投放带可见改动的 `0.5.1`，用原安装包发现、下载、校验、应用并自动重启。确认改动生效，原会话能继续推进，模型绑定保留。
- [x] **预演一次回退（macOS arm64 本机）**　在新版推进、写槽并新开一档，回退后核对新旧进度。损坏下载保留原版，启动失败能恢复上版。断网可直接游玩，重复双击只运行一份服务。[自动化用例](versioning-and-updater-spec.md#七首发实施顺序与验收)
- [x] **切回正式源（2026-12-23）**　全新解压的 macOS arm64 副本连接内置正式源，大厅自动检查和点击「检查更新」均显示「光与水的孩子 v0.5.0 已是最新版本」。两端发行 ZIP 的数据目录为空，均无待应用记录。公网补丁实测 77,699,360 字节，SHA-256 与线上签名清单一致。

上传后从公开域名检查两类对象的 `Cache-Control` 响应头，并用首发包内的公钥验签。已发布的版本化 ZIP 固定内容，修改补丁时递增版本号并使用新路径。仅修正发布页时，保留原补丁地址、字节数及摘要，重新签署清单。

## 六、`Koma Stage/开始必读.txt` 内容要点

1. **启动**　完整解压到可写目录，保持启动文件和 `Koma Stage` 在同一层。Windows 双击 `Lutie.exe`，macOS 双击 `Lutie.command`。核对下载来源并按系统提示操作。运行期间保持终端窗口开启。
2. **模型**　可用默认 Mock 试玩。自备模型时打开「模型与供应商」，添加供应商，绑定 GM 和 Writer，选择 Live 并保存。Live 会将请求发给所选供应商。API Key 按本机系统账户加密保存，换机或换账户后需重新输入并切回 Live。
3. **更新**　点击作品库中露缇的版本号，展开「更新日志」查看修复说明，确认下载大小后点击「下载补丁」和「应用并重启」。更新后继续原来的观测。需要恢复时在同一面板选择「回退到上一版」。左下角的更新按钮用于查看 Koma Stage 更新。
4. **存档**　存档在 `Koma Stage/data/stage.sqlite`，模型配置在 `Koma Stage/data/settings/models.json`。作品补丁自动沿用它们。遇到完整包升级，先退出旧服务，保留原目录，将完整的 `data/` 副本迁入新包的 `Koma Stage/`，再按该版本说明启动。
5. **常见问题**　端口冲突时按启动器提示修改端口。若更新检查失败，仍可游玩并稍后手动重试。
6. **作品说明**　本作定位为非恋爱向、安静陪伴、跨物种观察（含退潮与离别）的原创互动体验。

## 七、发布节奏（类脑 + B 站）

| 阶段 | 时间 | 交付 |
| --- | --- | --- |
| 首发演练 | 首批玩家下载前 | 工程侧完成 `0.5.0 → 模拟 0.5.1 → 0.5.0`，保留首发包和脱敏存档样本 |
| 类脑核心内测 | 首发日 | 发自带更新器的 `0.5.0` 便携包。询问玩家哪个互动最有生命感，哪里最出戏或卡顿 |
| 第一次正式热修 | 修复验证通过即发 | 开发者自测或玩家报告的问题都可进入 `0.5.1`。已安装玩家在大厅接收作品补丁，原帖同步更新说明 |
| B 站与 GitHub 展示 | 计划第 3–5 天 | 发布 60–90 秒实机 PV，展示暖色客厅表情互动、水下观察舱和认知概念网，同步 README 截图、协议包版本与视频链接 |

网页预览可单独发布，上传前用 `npm run preview` 验证标题、进房、对话和读档。

## 八、以后每次修复怎么发

先保存已发布的签名 `version.json`。在 Lutie 更新根版本和锁文件、完成修复及构建与测试后，将已发布的清单作为宿主基线传入。补丁生成仍会调用相邻 Stage 的校验模块。测试源可用 `--base-url http://127.0.0.1:<端口>`，同时传入测试签名密钥和对应的测试基线。

```bash
npm run pack:release -- --patch-only --baseline /path/to/published/version.json --note '本次修复说明'
```

- **同线作品热修**　Prompt、世界书、事件卡、立绘、前端和 `server/index.mjs` 的兼容修复均可走作品补丁。ZIP 只含 `app/lutie.koma-app/`，首版按完整作品目录替换，支持跨过中间补丁直接更新。二审样包约 77.7 MB，界面显示实际下载大小。
- **宿主或运行时升级**　需要新版 Stage、Node 或启动器时提供完整包入口。协议、视图或存档格式跨越兼容范围时同时提供迁移说明。宿主有可选新版时，兼容的作品热修仍可安装。
- **发布步骤**　从已验收的首版安装包测试目标补丁，上传产物后更新正式清单。新玩家的整合包可复用同一作品包刷新，已有玩家直接收补丁。

## 九、首发之后的独立优化

1. 根据实际下载成本考虑资源差分、断点续传和多渠道分发。
2. 跨存档线（如 `0.5.x → 0.6.x`）时补充迁移工具及版本说明。
3. 核心体验稳定后评估 Electron / Tauri。待有第二部完整作品接入后再评估 Koma Stage 独立发行。
