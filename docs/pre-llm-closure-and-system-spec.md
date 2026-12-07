# LUTIE · Pre-LLM 收口与系统基建施工规格（交接文档）

> **定位**：本文档界定在正式开发 `src/llm/` 与填充大量正式剧本内容**之前**，需要完成的所有「非音频、非 LLM 生成内容」的收口缺陷、完整存档系统、液膜设置页 v2（含 AI 接入配置 UI）、常规游玩体验补件，以及为 `src/llm/` 预开的底座接缝。
>
> **权威参考**：规则与体验对齐 `docs/游戏全案设计总纲（v3.0）.md`；批次 E（Phase 0 接缝）与 AI 接入页结构对齐 `docs/LLM 引擎架构与实施规格（v2.0 定稿）.md`。
>
> **当前工作区基线**：在提交 `99d2dba` 之上已完成 **批次 A（A1–A8）+ 动态深海标题画面 v1**（当前验证基线：`npm test` **108/108 PASS**、`npm run build` **PASS**、`npm run smoke` **18/18 PASS**）。执行前先用 `git status` 确认当前工作区是否已提交，建议从 **批次 B** 独立起手。

---

## 0. 全局红线与边界约束（执行前必读）

1. **严禁触碰已锁定模块**：不得修改 `prototype/js/agent-presence*.js`、`prototype/js/presence-orb.js`、`prototype/css/agent-presence.css`、`tests/agent-presence-smoke.mjs` 中已确认的视觉与文案细节（仅允许在后续真实异步链路中调用其公开 API）。
2. **音频明确延后**：本批次**不做** Koma Sound v0.1，且**撤除设置页中无功能的 5 个音频假滑块**，等音频模块开工再恢复第 5 颗泡。
3. **保留初版液膜设置页布局**：**严禁推翻 `#sheet` 的有机液膜外壳与右侧露缇实时陪伴构图**；通过「保持 4 颗弧线悬泡 + `.sheet__pages` 内部柔和羽化滚动 + 轻量细线控件」实现功能扩容。
4. **UI 材质与性能铁律**：
   - Console 与系统层新增控件**严禁添加运行时 `backdrop-filter: blur()`**；
   - 保持深海印刷字 + 极细发丝线 + 暗光学凹槽语言，严禁出现纯白边框塑料卡片或低对比灰字；
   - 保持全界面去数值化（除 `?numbers=1` 调试开关外，常规游戏界面不得出现 `/ 08`、`/ 42`、`X 颗`、`峰值 X` 等硬数值泄漏）。
5. **保持 `?preview=*` 路由与既有测试零回归**：任何首启覆层（包括已落地的 `#titleScreen`）在 URL 含 `?preview=`、`?skipTitle=1`（及调试参数）时必须自动跳过并保持懒挂载，不得干扰 `agent-presence-smoke.mjs` 与 `passage-smoke.mjs`。
6. **双轨构建与运行时产物同步**：
   - `tsconfig.runtime.json` 已包含 `src/game/**/*.ts` 与 `src/browser/**/*.ts`，输出到 `prototype/js/runtime/`（Vite 开发/构建通过 `vite.config.js` 别名 `./runtime/(.+).js → src/$1.ts` 直连源码）；
   - `src/ui/system/` 会被 `vite build --mode static-panel` 编译为独立产物 `prototype/js/runtime/system-panel.js`，再由 `vite build` 打包 `dist/`。任何对 `src/game/`、`src/browser/`、`src/ui/system/` 的修改都必须执行 `npm run build` 同步运行时文件。

---

## 批次 A · 现存缺陷与规则收口（✅ 已完成并验收）

> **实施记录**：已完成 A1–A8 全部代码收口，并顺带修正 `prototype/js/system.js` 存档页重置按钮文案（`CYCLE 02`）与 `prototype/css/shore.css` 岸上独白行基线一致性；同步已落地**动态深海标题画面 v1**（`prototype/js/title.js`、`prototype/css/title.css`、`references/game-hud/title/` 循环视频与透明 Logo，自动跳过 `?preview=*` / `?skipTitle=1`）。后续批次直接从 **批次 B** 开工，并在批次 B/C 中顺手把多槽「读取存档」入口与 `OFFLINE / ONLINE AI` 底栏状态接入 `prototype/js/title.js`（以及给 `L.System.open(tabIndex)` 支持指定页签直达）。

| 编号 | 位置 | 现状问题 | 目标修复 |
| :---: | --- | --- | --- |
| **A1** | `src/game/studies.ts:330` | `if ((ctx.slice <= 2 && !seed) \|\| !candidates.length)` 仍按 Cycle 01 起跑判定；DEMO 从 `slice = 5` 起跑导致 `src/game/scripts.ts` 中 5 篇精修房间开篇剧本（带 `glassTouch`/`pulse`/`glow`）永远不会触发 | 改为按开局前 2 个切面或「该房间本局首次造访且无催化种子」触发 `firstScenes(ctx, original)`（兼顾 Cycle 01 正式版与 Cycle 02 DEMO `slice = 5..6`），并补单测验证 5 房间开篇剧本在 DEMO 可触发 |
| **A2** | `src/game/endings.ts:52-104` | ① `keep`（箱庭私藏）未校验研究所曾隐瞒；② `release`（放归迷雾海）只认 `freedom` 不认 `identity`；③ `UNCLASSIFIED` 无条件盖过玩家显式选中的正史意向（含双心智逆转） | 对齐《总纲 v3.0》§六.3：① `keep` 要求 `home` 成熟存活且至少有一次 `'hide'`（或无 `'report'`）；② `release` 支持 `freedom` 或 `identity` 成熟存活 + 曾提箱至迷雾浅滩；③ 明确并固化 `UNCLASSIFIED` 与显式意向（特别是 `reverse`）的仲裁优先级，更新对应单测 |
| **A3** | `src/game/engine-v3.ts`、`src/game/loops.ts` | 工况 `air === 'tide'`（以太潮汐）与简报 `ether-surge` 的 `budChargeBonus` 在 V3 全程未读取，但 MAP 与简报 UI 仍写着「涌现催化加速 / 星蕾更易充能」 | 在 V3 闭环审查（`loops.ts`）中真实接入催化加成：当季 `air === 'tide'` 或简报含 `budChargeBonus` 时，闭环审查门槛小幅放宽（如均值 `4.0 → 3.4`、复审增长阈值 `1.35× → 1.20×` 或本季审查名额 `Top-3 → Top-4`），并补单测验证 |
| **A4** | `src/game/whisper.ts`、`prototype/js/whisper.js:112-113` | `WhisperContext` 只传 ID，`LocalWhisperProvider` 仅查静态 `catalog.ts`，无法识别本局动态升职/涌现出的新星（如「余温」「晚潮」） | 扩展 `WhisperContext` 传入 `{ liveStars: { id, name }[]; extinguishedStars: { id, name }[] }`（保留旧字段向后兼容），离线低语先匹配动态活星/失词，再回退静态词典 |
| **A5** | `prototype/js/console-archive.js:497-498` | 研究所记录空态卡片仍输出 `pad2(run.cycle) + ' / 08'`、`run.web.litNodes.length + ' 颗'`、`'峰值 ' + run.peakNodes` | 全部改为去数值化定性表述（如 `CYCLE 02 · 拟态期`、当前星图定性体量词），严禁在常规视图出现 `/ 08`、`颗`、`峰值` |
| **A6** | `prototype/js/feedback-notes.js`、`prototype/js/v3-play.js:270-280` | `feedback-notes.js` 监听的是旧 V2 事件名（`nodeLit`/`link`/`item`/`promote`），与 V3 `view-v3.ts` 发的 `graph_changed`/`decay_applied`/`ending_ready` 脱节，导致多数气泡提示静默丢失；`v3-play.js:270` 写死 `hasResonance: false` | 在 `feedback-notes.js` 兼容 V3 事件类型（新星点亮、伴星升职、连线建立、退潮失星、终局就绪），并按实际摇篮重逢/归档未读态驱动 `hasResonance` |
| **A7** | `prototype/css/shore.css:24-47` | 仅定义了默认（`living`）、`dining`、`support` 光色变量，`office / street / shoal / institute` 错误套用客厅暖木光色 | 为 `office`（冷青终端光）、`street`（港湾暖黄铜）、`shoal`（清亮海风天光）、`institute`（浅石午后斜光）补齐专属光照/边框 CSS 变量 |
| **A8** | `tests/v3-run.test.mjs:45`、`tests/v3-decay.test.mjs:7` | 旧测试断言仍残留 `'自由'` 及 V2 `cycleOf` | 修正为 `'远方'` 与 `cycleOfV3` |

---

## 批次 B · 完整存档与偏好持久化系统（`src/browser/`）

> 目标：将当前无类型、无单测、仅 1 条隐形键的 `prototype/js/game-v3.js` 升级为正式的 TypeScript 持久化与多槽 SL 模块，并与跨周目档案、设置偏好、LLM 配置清晰解耦。

### B1. 四组独立存储键（职责彻底解耦）

| Storage Key | 存储内容 | 说明 |
| --- | --- | --- |
| `lutie.settings.v1` | 显示与文本偏好（焦散、微粒、视差、光栅、感官滤镜、减弱动效、文字速度、自动推进开关与时长、字号、季度过场精简） | 独立于存档，换档/清档不重置玩家偏好 |
| `lutie.llm.config.v1` | LLM 接入配置（运行模式 `offline \| online`、供应商池 `providers[]`、三槽绑定 `slots: { fast, gm, writer }`、可选文风补充 `stylePrompt`、后处理正则 `regexRules[]`） | 独立于存档；密钥仅存本机浏览器；导出游戏存档时**默认不包含 API Key** |
| `lutie.game.core.v3` | 当前活跃自动存档（向后兼容现有 `GameV3` + `savedAt` + `folio.opening`） | 保持既有旧 V3 玩家存档无损平滑升级 |
| `lutie.game.slots.v3` | **6 个手动存档槽**（`slot-1` .. `slot-6`），每槽存 `{ id, savedAt, meta, state }` | `meta` 含 `runIndex, cycle, slice, seasonTitle, locationKey, snapshotCount, mode: 'offline' \| 'online'` |

### B2. 核心行为契约

1. **旧键平滑迁移**：当前 `prototype/js/game-v3.js:5` 使用了独立键 `lutie.game.autoRecord`（`'on' | 'off'`），升级到 `src/browser/store-v3.ts` 时需兼容读取该旧键（避免覆盖老玩家的自动记录偏好），并由 `prototype/js/v3-play.js` 通过 `./runtime/browser/store-v3.js` 接入。
2. **Profile（跨周目永久库）与单局槽解耦规则**：
   - `profile`（`cabinet` 液态以太静置柜、`canon` 6 席正史、`wild` 观测逸闻、`researchFacts` 研究事实）属于跨周目永久记忆库。
   - 读取任意旧手动槽时：**合并保留**当前更高进度的永久档案（`cabinet`/`canon`/`wild`/`researchFacts` 按 ID 去重并集，绝不因读回一周目槽位而误删二周目已封存的晶核），单局 `run` 精确恢复至目标槽状态。
   - 仅当玩家在设置页点击 **「清空全部记录」** 并通过强二次确认，才彻底清空 `core.v3`、`slots.v3` 与 `profile`。
3. **损坏档零静默销毁**：
   - 读取 `lutie.game.core.v3` 若 JSON 解析或 `parseGame` 校验失败，**不得直接覆盖清空**；将原始坏字符串暂存在内存/备用键 `lutie.game.core.v3.corrupt`，在 UI 提示并提供「导出原始损坏数据」与「忽略并开启新观测」。
4. **手动保存与写入失败提示**：
   - 关闭「自动记录」时仍可随时点击「立即保存至自动槽」或存入任意手动槽；
   - 任何写入抛出配额异常（`QuotaExceededError`）时，在当前界面通过 `L.Feedback.banner` / 弹窗明确提醒，不再只在终局提示。
5. **整包 JSON 导出 / 导入**：
   - 导出文件：`lutie-save-YYYYMMDD-HHmm.json`（含 schema version、导出时间、当前自动档 + 全部手动槽，**严格剥离 `lutie.llm.config.v1` 中的 API Key**）。
   - 导入前先做完整 `parseGame` 校验，非法文件拒绝写入并给出明确错误原因；合法文件经 `L.Confirm` 确认后导入并即时刷新当前状态。
6. **标题画面联动（`prototype/js/title.js`）**：
   - 存在任意有效自动档或手动槽时，标题菜单显示「继续观测」「读取存档」（调用 `L.System.open(2)` 直达设置页存档标签）、「新的观测」「观察舱设置」；
   - 标题左下角状态签 `.title__foot` 随 `lutie.llm.config.v1` 动态显示 `OFFLINE MODE` 或 `ONLINE AI`。
7. **单元测试**：在 `tests/save-slots.test.mjs` 补齐自动档读写、手动 6 槽 CRUD、跨槽读取保留永久档案、损坏档保留不覆盖、导入导出校验与设置持久化单测。

---

## 批次 C · 系统设置页 v2（保留原液膜布局 + 内部羽化滚动）

> 目标：在**100% 保留 `#sheet` 视觉美感、4 颗空气悬泡、`tongue(i)` 吐舌和右侧露缇实时陪伴**的前提下，将设置页改造为 100% 真持久化、零空壳、支持内部平滑滚动的完整系统页。

### C1. 布局、宿主接口与滚动改造（`prototype/css/system.css`、`prototype/js/system.js`、`src/ui/system/`）

1. **左轨 4 泡顺序重排**（暂隐无音频引擎的「音频」页，保持 `shapes.js` 原 `NAV` 4 泡黄金几何与 4 张 `sheet0..3` 液膜零改动；未来做音频再扩展为 5 泡）：
   - `0` · **显示 `DISPLAY`**（保留眼睛图标）
   - `1` · **文本 `TEXT`**（保留文本星芒图标）
   - `2` · **存档 `SAVE`**（保留晶核图标）
   - `3` · **AI 接入 `AI`**（新增极简星轨/节点线性图标，40×40 viewBox，延续现有 `PAGE_MARK` 1.6px 细线风格）
2. **清理旧版 DOM 覆写并扩展 `SystemHost`**：
   - `prototype/js/system.js:67-98` 目前存在旧版兼容补丁（隐藏 Vue 渲染的 `.row--record .row__note`、手动插入兄弟节点、捕获阶段拦截 `.row__restart` 并覆写文案）。批次 C 须将确认框、反馈提示、多槽存储、偏好存储与 LLM 配置通过 `src/ui/system/host.ts` 正式注入 `SystemPanel.vue`，并退役该段 DOM 补丁；
   - `SystemPanel.vue` 原 `savedRecord`（第 20 行）含 `/ 08` 与 `/ 42` 硬数值，改为原生去数值化文案；
   - 扩展 `SystemPanel.vue` 与 `L.System.open(tabIndex?: number)`，支持从标题页「读取存档」或未来调试抽屉直接定位到指定页签（`0..3`）。
3. **内部羽化滚动视口**：
   - `.sheet__pages` 固定安全视口高度 `height: 436px`（位于 `.sheet__head` 下方至液膜下缘内缩安全区，避免压迫底部弯曲边缘）；
   - 每个 `.page` 支持 `max-height: 436px; overflow-y: auto; overscroll-behavior: contain; padding: 4px 10px 28px 0;`；
   - 动态上下渐隐羽化（根据 `scrollTop` / `scrollHeight` 切换 `.is-scroll-top` / `.is-scroll-bot`，仅在有溢出的边缘施加 `16px / 26px` `mask-image` 柔边溶解，无溢出时零裁切）；
   - 极细自定义滚动条（`width: 3px`，轨透明，滑块 `rgba(176, 232, 246, 0.24)`，悬停 `0.48`）。
4. **新增轻量控件语言（严守 `system.css` 无厚重白边原则）**：
   - **细线条目行**（用于存档槽与供应商列表）：透明底 + 上下 `1px` `rgba(170, 224, 242, 0.12)` 发丝线分隔，悬停 `rgba(160, 226, 246, 0.055)` 微亮；
   - **暗凹槽输入框 / 下拉框**（用于 AI 表单）：`background: rgba(2, 16, 28, 0.42); border: 1px solid rgba(164, 222, 240, 0.22); border-radius: 10px;`，聚焦态为柔和薄荷光丝（与 `#whisperInput` 同源）；
   - **紧凑动作按钮**：复用 `.row__restart` 细线胶囊语言，区分主操作（冰青柔亮）、常规（半透明细线）、危险操作（低饱和暗琥珀/柔红，绝不高饱和报警红）。

### C2. 四页逐项内容规格（`src/ui/system/pages.ts`）

#### Page 0 · 显示 `DISPLAY`（全部实时预览 + 持久化到 `lutie.settings.v1`）
- **光与水 `LIGHT & WATER`**
  - `水面焦散`（`SystemLevel`，默认 `0.7`）
  - `浮游微粒`（`SystemLevel`，默认 `1.0`）
  - `镜头视差`（`SystemLevel`，默认 `0.5`）
- **画面 `GRAPHICS`**
  - `画面模式`：`窗口 / 全屏`（`SystemChoice`，接真 `document.documentElement.requestFullscreen()` / `exitFullscreen()`，监听 `fullscreenchange` 反向同步）
  - `感官滤镜`：`柔和 / 拟真`（`SystemChoice`，驱动 `stage.dataset.senseStyle = 'soft' | 'vivid'`，在 `sense.css` 真实控制对比与噪波强度）
  - `扫描光栅`：`开启 / 关闭`（`SystemChoice`，持久化 `stage.dataset.raster`）
  - `动效减弱`：`跟随 / 开启`（`SystemChoice`，开启时强制启用低动效模式 `L.reducedMotion = true`，兼容视差/波动/立绘敏感用户）

#### Page 1 · 文本 `TEXT`（全部真实接入 + 持久化）
- **对话与演出 `DIALOGUE`**
  - `文字速度`（`SystemLevel`，默认 `0.5`，驱动 `L.store.set('pace', ...)`）
  - `自动推进`：`关闭 / 开启`（`SystemChoice`，控制剧场默认 AUTO 态，亦可于剧场内即时切换）
  - `停留时长`（`SystemLevel`，`1.0–6.0 S`，真实作为剧场 AUTO 模式逐句停留毫秒数）
  - `界面字号`：`标准 / 放大`（`SystemChoice`，驱动 `stage.dataset.fontScale = 'normal' | 'large'`，在 `tokens.css` 温和放大正文字号与微字号，改善 `1280×720` 可读性）
  - `季度过场`：`完整 / 精简`（`SystemChoice`，精简态缩短切季仪式时长，利于多周目游玩）
  - *(移除空挂的「语言 中文/EN」假开关)*
- **交互按键 `CONTROLS`**（滚到底部，紧凑双列只读速览表）
  - `V` 切换感官视角 · `T` 观察窗自由低语 · `Space / →` 推进对白 · `1–3` 剧场选择 · `I` 查看星辰详情 · `Enter` 牵引星线 · `Esc` 关闭/返回

#### Page 2 · 存档 `SAVE`（内部滚动，彻底替换原假滑块与 `CYCLE 01` 错文案）
- **记录方式 `RECORDING`**
  - `自动记录`：`开启 / 关闭`（移除空挂的「记录间隔 MIN」假滑块）
  - `当前进度`：`第 X 次观察 · CYCLE 0X · 季候名 · 快照 N 段 · 保存时间` + 右侧紧凑按钮 **`[ 立即保存 ]`**
- **观测槽位 `SLOTS`**（1 个自动槽 + 6 个手动槽 `01–06`）
  - 自动槽置顶显示状态与 `[读取]`；
  - 手动槽空态显示 `01 · 空槽位` + `[存入当前]`；有档态显示 `01 · 第 X 轮 · CYCLE 0X · 季候名 · 快照 N 段 · MM/DD HH:mm` + `[覆盖] [读取] [删除]`（全部走 `L.Confirm` 二次确认）。
- **备份与重置 `BACKUP & RESET`**
  - `[ 导出全部备份 ]` / `[ 导入备份 ]`（JSON 文件下载与 `<input type="file" accept=".json">` 读取）
  - `[ 重置本轮 · 回到 CYCLE 02 ]`（彻底修正 `SystemPanel.vue:142` 的 `CYCLE 01` 文案，并按 `demoStart` 动态兼容正式版 Cycle 01）
  - `[ 清空全部记录 ]`（高危项，弱红细线 + 明确说明将清空静置柜与历代档案的二次确认）

#### Page 3 · AI 接入 `AI`（克制简洁，持久化到 `lutie.llm.config.v1`）
> 本页只负责**日常配置与连通性验证**，不塞入重型运行日志（报错与 `<think>` 原文排查归属独立的 Error-Gate 调试抽屉，在下一阶段接入 `src/llm/` 时共用本页配置）。

- **驱动模式 `ENGINE MODE`**
  - `运行模式`：`纯离线本地 / 在线 AI`（`SystemChoice`；无可用已配置供应商时默认离线，切在线前校验并温和提示添加供应商；离线模式零网络请求）
- **职责模型分配 `MODEL SLOTS`**
  - 3 行紧凑选择器（从已建供应商中选择 `供应商 · 模型`，或独立填模型覆盖）：
    - `快速模型`（副标：低语 · 拉线 · 温习）
    - `单季 GM`（副标：大纲 · 结算 · 涌现）
    - `文笔模型`（副标：剧场正文 · 终局）
  - 右侧轻量文字动作：`[ 全部同步为同一模型 ]`
- **供应商池 `PROVIDERS`**（细线折叠列表 + `[ + 添加供应商 ]`）
  - 折叠行显示：`名称 · OpenAI / Gemini · 模型名 · 状态圆点（未测试 / 正常 410ms / 失败摘要）` + `[测试] [编辑] [删除]`；
  - 点 `[编辑]` 或 `[ + 添加供应商 ]` 在液膜内**原地展开**表单：
    - 供应商名称
    - 通信协议：`OpenAI 兼容 / Gemini 原生`（`SystemChoice` 或双胶囊）
    - Base URL（带默认占位提示，如 `https://api.openai.com/v1` / `https://generativelanguage.googleapis.com`）
    - API Key（`type="password"` + 显隐切换按钮；附低对比小字「密钥仅保存在本机浏览器，不经第三方中转」）
    - 默认模型名
    - 底部按钮：`[ 测试连通性 ]` `[ 保存 ]` `[ 取消 ]`
  - **`[ 测试连通性 ]` 真实实现**：发起极小 `max_tokens: 1` / models 探针请求（带 `AbortController` 12s 超时），返回延迟与精确诊断，特别识别 `TypeError: Failed to fetch` 给出**「请求被浏览器跨域（CORS）或网络策略拦截，请确认中转站已开启 CORS」**提示。
- **文风与清洗 `STYLE & CLEANUP`**
  - `文风补充`：2 行暗凹槽 `<textarea>`（可选留空，说明默认使用内置露缇语感预设）
  - `后处理清洗`：顶部只读说明「已内置 `<think>` 思考块剥离」，下方支持增删轻量正则规则（规则名、Pattern、替换值、启用开关）+ 可折叠单行「试跑预览」框。

---

## 批次 D · AVG 常规体验补件与轻量化清理（非音频）

1. **剧场对话回看（Backlog）**：
   - 在剧场演出态（`act` / `choice`），对话框右上/左下角增加极克制的印刷微键 `回看`（或滚轮上滚触发），呼出轻量半透明光学浮层列出本场已播放的所有台词（含说话人标签与已做选择），按 `Esc` 或点击关闭即回到当前句。
2. **剧场自动播放（AUTO）**：
   - 对话框微键 `AUTO`（或绑定设置页「自动推进」），每句打字完毕后等待设置页的「停留时长」自动推进；遇到选项、玩家手动点击或按 `Space` 时自然暂停/让权。
3. **WEB 顶部 `YUMA | LUTIE` 双视角切换**（对齐《总纲 v3.0》§三.5）：
   - 在 WEB 顶部或检视侧栏头部提供紧凑双切胶囊：`YUMA`（突出逻辑推导、闭环膜与钢笔批注） / `LUTIE`（突出感官光晕、光谱色调与拍立得留影金句），不破坏现有检查卡片布局。
4. **轻量工程减负（顺手做，低风险高收益）**：
   - 消除 `vite.config.js:46-49` 对 `shore-{living,dining,support}.png` 的双份重复打包（立减 **16.9 MB**）：**先**将 `prototype/js/shore.js:30-32`（该文件已 import `sceneArt`）与 `prototype/js/console-map.js:45,52,59` 的相对路径 `'../references/game-hud/shore-*.png'` 全部改为引用 `sceneArt.{living,dining,support}`，**再**删除 `vite.config.js:46-49` 的 `cpSync` 循环，并确认 `dist/` 下 `passage-smoke.mjs` 与 `agent-presence-smoke.mjs`（依赖 `src.includes('shore-living')`）全部通过；
   - 跳过已被 `console.css` 永久隐藏（`display: none`）的旧版 `#air`（`prototype/js/vitals.js:188-195`）与 `.rooms-rim`（`prototype/js/rooms.js:233-244`）的 SDF 玻璃烘焙（可在 `glass.js` 跳过不可见隐藏节点或按需门控），避免启动时浪费 CPU/内存烘焙看不见的离屏画布，同时保持旧 DOM 选择器与测试不报错。

---

## 批次 E · 引擎与前端 LLM 预备接缝（Phase 0，不写在线请求）

> 目标：在 `src/llm/` 开工前先把 `src/game/` 与前端接口口子开齐，让离线模式 100% 照旧运行，且后续 `src/llm/` 可以**零重写核心引擎**直接挂载。

1. **按需两轮剧本接口（`src/game/engine-v3.ts`、`src/game/core-types.ts`、`src/game/save-v3.ts`）**：
   - `playScene(state, customScript?)`：支持注入外部 Turn 1 半场剧本（不传时走现行 `prepareScene`）；
   - 放宽 `SliceScript` / `save-v3.ts` 校验：允许半场剧本在玩家未选择前不预填 `then / close / effects / snapshotQuote`；`Choice` 新增可选 `tendency?: 'gentle' | 'guide' | 'bold'`（供 `forecast-display.js` 悬停液泡预演）；
   - `applyChoice(state, pick, resolution?)`：`pick` 支持 `number | { kind: 'custom'; text: string }`；支持传入 Turn 2 现算的下半场 `then / close / snapshotQuote / journal`、剧情额外压力微调（代码硬钳位 `[-5, +5]`）、单条动态伴星（`P+K+M` 钳位 `[10, 15]`）及动态外出信物。
2. **Turn 3 季末统一后结算接口与持久化字段（对齐 `docs/LLM 引擎架构与实施规格（v2.0 定稿）.md` §五–§六）**：
   - 扩展 `advanceSlice(state, settlement?)`（或独立纯函数 `applySeasonSettlement`）支持在 `web_step → brief` 结算 Turn 3 产出：`<sat>` / `<reinforce>` / `<promote>`（支持自定义蒸馏词 `bridgeZh`、初始权重总和钳位 `[25, 40]` 与自定义伴生列表）、脱离几何环的 `addBud(state, bud)`、占位伴星重命名、摇篮重逢裁决；
   - 在结算入口守住关键硬不变量（活星校验、单切面配额 `≤2 伴星 / ≤1 升职 / ≤1 彩光星蕾`、字面重名升职降级固化、Cycle 7–8 退化期禁升职与新涌现、约 42 活主星软上限保护）；
   - `RunV3` 与 `save-v3.ts` 新增并严格校验可选持久化字段：`brewingPool?: BrewingEntry[]`、`nextSeasonMemo?: string`、`whispersThisSlice?: WhisperEntry[]`；`Star` 新增可选 `yumaNote?: string`（`web-topology.js` 优先渲染 `brewingPool` + 离线 `loops` 的呼吸水膜）。
3. **快速模型与流式钩子**：
   - `prototype/js/whisper.js` 改为依赖注入 `provider`（默认 `LocalWhisperProvider`），`WhisperProvider.reply(input, ctx, signal?)` 支持 `AbortSignal`；
   - `lingerReview(state, nodeId, customLabel?)` 支持传入自定义温习短词；
   - 新增 `updateEdgeBridge(state, edgeId, bridge)` 辅助纯函数，支持玩家先拉线立刻出视觉反馈、再由快速模型异步补写 `<edge_text>`；
   - `prototype/js/theatre.js`（`say()` 无重排字符淡入打字机）与 `prototype/js/hud.js` 预留 `appendStream(chunk)` / `finishStream()` 增量接口，保持离线一次性整句行为不变，且不得破坏 `tests/agent-presence-smoke.mjs` 对对话基线与打字机半程观测的断言。

---

## 推荐执行与验收顺序

建议按 **3 个独立提交**推进，每批均跑通全量验证：

1. **Commit 1 · 批次 B**：`src/browser/store-v3.ts` 多槽存档与偏好/LLM配置存储层 + 单测（批次 A 已收口完成）。
2. **Commit 2 · 批次 C + 批次 D**：保留液膜外壳的 4 页内部滚动设置页 v2（含 AI 接入表单与连通性测试）+ 剧场 Backlog / AUTO + WEB 双视角 + 重复素材去重。
3. **Commit 3 · 批次 E**：`src/game/` 与前端 LLM Phase 0 接缝（离线全兼容，为下一步直接写 `src/llm/` 的 7 个文件铺平道路）。

**统一验收门槛**：
- `npm test`（当前 108 项 + 新增存档/偏好/接缝单测全部 PASS）
- `npm run build`（`vue-tsc` + `tsc` + static-panel + Vite 产物 0 错）
- `npm run smoke`（18/18 PASS，含 `passage-smoke.mjs` 标题画面与过场测试 + `agent-presence-smoke.mjs`）
- Playwright `1600×900` & `1280×720` 实机截图核验：设置页 4 个标签（显示/文本/存档/AI 接入）在液膜内平滑滚动无裁切错位、右侧露缇保持陪伴、存档存取/导出/刷新持久化正常、全界面零新增数值泄漏与零 console 报错。
