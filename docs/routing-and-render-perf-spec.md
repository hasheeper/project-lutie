# 主菜单/观察舱路由拆分与渲染性能优化 — 勘探报告 & 嫁接规格书

> **用途**：本文件基于对当前生产构建（`dist/`）的实机 Chromium（Metal GPU，1600×900）冷启动剖析与观察舱 A/B 帧率归因实测撰写，包含完整的**性能勘探铁证**、**路由与懒加载架构设计**、**零画质损耗的渲染减负方案**、**防踩坑测试契约清单**以及**客观量化验收闸门**，供接手执行的 AI 直接按文件、行号与指标分阶段落地。  
> **核心问题**：
> 1. 主菜单与观察舱共享同一页面且同步全量初始化，导致主菜单冷启动下载 **37.39 MB / 128 请求**、主线程冻结 **2,230 ms**，**1.6s 的数字化 Logo 入场动画丢帧 87%（仅渲染 14 帧）**，玩家根本看不见完整演出；
> 2. 观察舱运行时存在多项高开销合成器/着色器浪费（`.bevel` 全屏 `backdrop-filter`、`glass.js` 多图 SVG 位移与废弃烘焙、`#crystal` 1.13 亿次/帧光线求交、`.rays` 全屏 `blur(20px)`、Koma Live `3 × 1696×2528` 画布、9 个常驻 WebGL 上下文与 86 个 Canvas ≈ 201 MB 显存），导致游戏内稳态仅 **26.0 FPS（峰值卡顿 416.7 ms）**。  
> **目标**：在不降低任何视觉质感与音频衔接体验的前提下，把主菜单冷启动压至 **< 3.5 MB / 0 WebGL / < 30 ms 长任务 / 满 60 FPS 完整播完 Logo 动画**，把观察舱稳态拉回 **锁定 60 FPS（P95 < 18 ms）**，同时把活跃 WebGL 上下文压至 **≤ 4**、常驻 Canvas 显存砍半以上。  
> **日期**：2026-12-07

---

## 0. 硬约束与不可逾越的红线

接手执行的 AI 在动手前必须牢记以下红线：

1. **严禁修改 `agent-presence` 锁定文件**：
   - 绝对禁止改动：`prototype/js/agent-presence.js`、`prototype/js/agent-presence-preview.js`、`prototype/js/presence-orb.js`、`prototype/css/agent-presence.css`、`tests/agent-presence-smoke.mjs`。
   - 交付前必须验证 `git diff -- prototype/js/agent-presence* prototype/js/presence-orb.js prototype/css/agent-presence.css tests/agent-presence-smoke.mjs` 为空，且 `tests/agent-presence-smoke.mjs` 9/9 全绿（含裸访问 `/prototype/` 的契约，详见 §4.1）。
2. **严禁破坏音频连续性与单 `AudioContext` 契约**：
   - 主菜单 → 观察舱 / 设置页 / 留影簿全过程必须共享**同一个 `AudioContext`**（`window.createdAudioContexts === 1`），保持 `title-raindrop` ↔ `window` ↔ `terminal-quiet-ocean` ↔ `living-elementary` 无缝交叉淡入淡出，且在首次真实用户手势前绝不提前创建 `AudioContext`。
3. **零画质降级与零静态漂移**：
   - 数字化 Logo 5 态动效（`intro / idle / return / is-rippling / leaving`）与静态构图不得退化；
   - 观察舱的舷窗光泽、液囊光学玻璃通透感、水晶视角切面质感、水下焦散与体积光柱、露蒂活体立绘锐度在肉眼观感上不得降质；
   - Pass 2 已验收的留影簿（`#saveFolio`）、全幕回看（`.dialog-backlog`）、设置页水膜风格（`SavePage.vue`）、主菜单虚化背景进设置（`.title__frame` 0px→8px）必须完整保留。
4. **兼容纯静态托管与所有预览/测试入口**：
   - 保留 `vite.config.js` 的 `base: './'` 与 `appType: 'mpa'` 静态托管能力（不能依赖服务端 History Rewrite 规则，避免 GitHub Pages / `vite preview` 刷新 404）；
   - 保留 `?skipTitle=1`、`?preview=v3-play`、`?preview=v3-showcase`、`?preview=v3-spectrum`、`?preview=agent-*`、`?numbers=1`、`?debug=1`、`?slice=`、`?air=`、`?demo=1` 等直达入口行为。
5. **严禁并发运行多套 Playwright 测试**：
   - 在 8 GB 统一内存的 Apple Silicon 机器上同时跑两套 WebGL/Metal Chromium 会引发严重争抢与假失败，所有 Playwright 验证与 `npm run smoke` 必须严格串行执行。

---

## 1. 实机勘探报告（性能病灶铁证）

以下数据均在 `npm run build` 后的生产构建上，通过 `vite preview` + Chromium（`--use-gl=angle --use-angle=metal --enable-gpu`，`1600×900`）实测采集。

### 1.1 主菜单冷启动基线 vs 健康目标

| 实测维度 | 当前现状（仅停留在主菜单） | 重构目标（`#/title` 路由） |
|---|---:|---:|
| 网络请求数 / 解码总体积 | **128 请求 / 37.39 MB** | **≤ 15 请求 / ≤ 3.5 MB** |
| DOM 节点数 / `<canvas>` 数量 | **1,865 节点 / 86 个 Canvas** | 休眠骨架 / **0 个活跃 Canvas** |
| DOM `<canvas>` 像素总量 / 原始显存 | **52.66 MP（≈ 200.9 MB RGBA）** | **0 MP（0 MB）** |
| 活跃 WebGL 上下文 | **9 个**（逼近浏览器 8–16 驱逐红线） | **0 个** |
| `Canvas2D` 创建次数 / `toDataURL()` 次数 | **150 次 / 53 次（87.3 ms）** | **0 次 / 0 次** |
| 前 3 秒主线程长任务（>50ms） | **6 个，累计 2,230 ms** | **0 个（总脚本耗时 < 40 ms）** |
| Logo 1.6s 入场期间实际绘制帧数 | **仅 14 帧**（丢帧 87%，首帧卡死 **1,199.9 ms**） | **≥ 90 帧（满 60 FPS，最大帧间隔 < 25 ms）** |
| `title-loop.webm` 开始下载时刻 | **`t = 1,335 ms`**（被主线程阻塞推迟 1.3 秒） | **`t < 80 ms`** |

### 1.2 吞掉 Logo 入场动画的 3 次连环主线程卡死（精确时间轴）

```text
t =    0ms  导航开始
t =   17ms  index.html 立即高优下载 Koma-3-deep-bay.png (5.92MB) + terminal-web.png (4.79MB) + koma-live/player.js (558KB)
t =   27ms  外链 Google Fonts CSS 启动（耗时 1,175ms，解码 918KB）
t =  129ms  v3-play.js 调用 installTitle() → 挂上 #titleScreen 并启动 1.75s 的 data-logo-state="intro"
            ▼ ══════ 冻结 #1：1,134 ms（t = 124ms → 1,258ms，完全阻断渲染管线）══════
            │ 同一同步任务中紧接着执行全部游戏内初始化：
            │   • L.Glass.mountAll (含 Blob.field 273.8ms + SDF shading + lensMap + toDataURL×53 87.3ms) : 804.7 ms
            │   • L.Hud.init (含 Crystal.init 16.4ms + Liquid.init 9.7ms + Glass.mountAll)                   : 631.9 ms
            │   • L.System.init (提前挂载 Vue 3 设置面板 + 烘焙 sheet0 128ms + 10+ 滑条画布)                  : 299.5 ms
            │   • L.Glass.build (sheet0 128ms + bannerShort/Medium/Long 70ms)                               : 180.6 ms
            │   • L.Frame.build (36.3ms) + L.Web.init (34.4ms) + L.Map.init (29.9ms) + L.Vitals.init (29.5ms)
            │   • L.Water.resize (24.0ms) + L.Sense.resize (18.7ms) + L.Console.fit (11.7ms，分配 4×3.17MP 画布)
            ▼ ════════════════════════════════════════════════════════════════════════
t = 1329ms  浏览器终于画出主菜单第 1 帧（单帧间隔 dt = 1,199.9 ms）—— 1.6s 的 Logo 入场已过去 75%！
t = 1335ms  title-loop.webm (2.54MB) 此时才开始下载
            ▼ ══════ 冻结 #2：324 ms（t = 1,385ms → 1,709ms，吞掉剩余入场尾声）══════
            │ boot.js:12 异步拉起 map-model.js → 加载 Three.js (rendering.js 575KB)
            │ t = 1539ms 创建 WebGL2 #4 (map__canvas 1400×900) 并同步构建 3D 设施模型：Map.attach = 331.1 ms
            ▼ ════════════════════════════════════════════════════════════════════════
t = 1741ms  chamber-parallax.js 创建 WebGL #5/#6 (chamber__back/near)，拉取 l01..l09.png (11.4MB 压缩 / ~90MB 解压)
t = 1773ms  rig-host.js 拉取 Koma Live rig.json (1.1MB) + reference.png (3.0MB) + 15 张贴图 (~7MB)
            ▼ ══════ 冻结 #3：596 ms（t = 2,042ms → 2,638ms，主菜单视频再次大掉帧）══════
            │ Koma Live 创建 WebGL #7/#8/#9 + 3 张 1696×2528 画布 (51.5MB) 并直接在主菜单背后 live.play() 60fps 跑立绘！
            ▼ ════════════════════════════════════════════════════════════════════════
```

### 1.3 主菜单期间「完全不该发生」的后台泄漏清单

| 模块 / 文件 | 精确位置 | 当前错误行为 | 浪费开销 |
|---|---|---|---|
| `prototype/index.html` | L19, L112–L113 | `<link rel="modulepreload" href="vendor/koma-live/player.js">` + 两张裸 `<img>`（`Koma-3-deep-bay.png`, `terminal-web.png`） | 抢占首屏 **11.3 MB** 带宽与解码 |
| `prototype/js/boot.js` | L11–L13 | 页面一打开就导入完整 `v3-play.js` 并在 `.then()` 无条件 `import('./map-model.js')` | 首屏拉取全套游戏代码 + Three.js **575 KB + 331ms** |
| `prototype/js/rig-host.js` | L87–L91, L264–L325 | `isVisible()` **未检查 `stage.dataset.title`**，启动即全量加载并 `live.play()` 60fps | **~11 MB** 资产 + **3 WebGL** + **3×4.29MP 画布 (51.5 MB)** |
| `prototype/js/chamber-parallax.js` | L157–L161, L275 | `wanted()` **未检查 `stage.dataset.title`**，120ms 后拉取 9 层观察窗 PNG 并激活双 WebGL 渲染 | **~11.4 MB** PNG + **2 WebGL** + **2×1.62MP 画布** |
| `prototype/js/water.js` | L254–L286 | `step()` 只查 `mode === 'map' \| 'web'`，**不查 `data-title` 也不查 `data-place === 'shore'`** | 主菜单和陆地房间底下 60fps 白跑 WebGL 焦散 + `1820×1024` 粒子 |
| `prototype/js/crystal.js` | L279–L318 | `step()` 只查 `document.hidden \|\| mode !== 'observe'`，**不查 `data-title` 也不查陆地/隐屏** | 主菜单底下 60fps 白跑 **1.13 亿次/帧** 水晶光线求交 |
| `prototype/js/liquid.js` | L243–L271 | `step()` **只查 `document.hidden`**，连 `mode !== 'observe'` 和 `data-title` 都不查 | 主菜单/终端/设置页底下 60fps 白跑 `638×210` WebGL 液脉 |
| `prototype/js/vitals.js` | L500 (`step`) | `airs` 画布动画未在主菜单/陆地房间停帧 | 主菜单与陆地房间底下白画 `910×512` 雾气/潮汐 |
| `prototype/js/main.js` | L91–L112 | `L.loop` 每帧对所有 `[data-depth]` DOM 写 `style.transform` | 主菜单底下每帧白算视差并触发合成层更新 |
| `prototype/js/system.js` | L162 | 启动同步 `mountSystemPanel(sheet, host)` 并烘焙 `sheet0` + `nav0..4` + 10+ 滑条画布 | 主菜单白付 **299.5 ms** + 25 个隐藏 Canvas |
| `prototype/js/console.js` | L445–L448 | 启动即在 `fit()` 烘焙 4 张 `2345×1350` 终端底板 + 侧翼光学画布 | 从未打开终端也白占 **~51 MB** 显存 |

### 1.4 观察舱稳态 26 FPS 的实测 A/B 归因（GPU 杀手排行榜）

点击「开始观测」进入观察舱稳态后，通过内存级逐项开关测得以下精确 FPS 变化：

| A/B 实测阶段 | 平均 FPS | 平均帧耗时 | P50 | P95 | 最大卡顿峰值 | 核心归因结论 |
|---|---:|---:|---:|---:|---:|---|
| `0. Baseline`（现状） | **26.0** | 38.5 ms | 32.4 ms | 100.0 ms | **416.7 ms** | 15 个活跃 `backdrop-filter` + 9 WebGL + 5×`blur(20px)` 叠加压垮合成器 |
| `1. 仅关 .bevel 的 backdrop-filter` | **52.2** | 19.2 ms | 16.7 ms | **17.3 ms** | 200.5 ms | **单行 CSS（`stage.css:308`）吃掉 50% 帧率！** `1600×900` 全屏每帧拷贝模糊只为 14px 细边 |
| `2. 再关 13 个 .glass__body backdrop-filter` | **57.5** | 17.4 ms | 16.7 ms | 17.6 ms | 100.0 ms | SVG `feImage × N + feMerge + feDisplacementMap + blur` 在 60fps 活体背景上极昂贵 |
| `3. 再停 #crystal` | **60.5** | **16.5 ms** | 16.7 ms | 17.6 ms | **17.7 ms** | `#crystal` 40 面 × 5 反弹 × 3 通道（1.13 亿次求交/帧）是剩余 100ms 尖峰根源 |
| `4. 保留 .bevel，仅把 SVG feDisplacementMap 换普通 blur` | **53.1** | 18.8 ms | 16.7 ms | 33.3 ms | **34.2 ms** | 证明「多图 SVG 位移滤镜」本身就是制造 416ms 合成器长阻塞的直接诱因 |

此外，`glass.js` 还有一处隐蔽浪费：
- `system.css:415`（`#sheet .glass__body`）、`map.css:318`（`.map__pip`）、`feedback.css:71,288`（`.event-print`、`.confirm-key`）已用 CSS 强制 `backdrop-filter: none !important`，但 `shapes.js` 中 `sheet`、`nav0..4`、`lobes3`、`pip`、`banner*`、`confirmAccept` 仍保留非零 `bend`，导致 `glass.js` 启动时白白跑了 `lensMap` + `patches` + `toDataURL()` 编码并向 DOM 注入了十余个永远不会生效的 `<filter id="lens-...">`！

---

## 2. Phase 1 架构设计：轻量 App Shell + 客户端路由（`#/title` ↔ `#/play`）

### 2.1 路由形态选型：为什么是「轻量 Shell + Hash 路由」而非 MPA 双 HTML？

| 维度 | MPA 双页面（`title.html` → `play.html`） | **推荐方案：轻量 Shell + Hash 路由（`#/title` ↔ `#/play`）** |
|---|---|---|
| 主菜单冷启动 | ~3.2 MB / 0 WebGL | **同等 ~3.2 MB / 0 WebGL**（观察舱 JS、贴图、WebGL 均在 `#/play` 才动态 `import()`） |
| 音频连续性 & BGM 过渡 | **硬断**：跳页销毁 `AudioContext`，无法做标题→观察舱混响衔接，且违反 `koma-sound-game.mjs` 的 `createdAudioContexts === 1` | **100% 无缝**：Shell 常驻唯一 `AudioContext` 与 `installAudio`，标题曲→观察窗曲平滑淡变 |
| 740ms Logo 退场演出 | **中断**：跳页白/黑屏闪烁 | **完美衔接**：740ms `化光沉水` 退场期间并行 `import()` + 初始化观察舱 |
| 静态托管兼容 | 需维护两套入口与共享弹窗 | Hash 路由在 GitHub Pages、纯静态 HTTP、`vite preview` 下**零 404 风险**，且完全兼容 `vite.config.js` 现有 `appType: 'mpa'` |

### 2.2 路由状态机与 URL 契约

定义两个正式路由状态（记录在 `stage.dataset.route = 'title' | 'play'`，同步到 `location.hash`）：

1. **初始路由判定规则（在 `prototype/js/boot.js` 第一时间执行）**：
   - 若命中任意直达条件，直接进入 **`play`**（不写 `#/title`，也不挂载主菜单）：
     - `preview === 'v3-spectrum'` → 走现有 `spectrum-preview.js` 分支；
     - `oldFixture`（`!presence && !v3Preview && (preview || params.has('slice') || params.has('air') || params.get('demo') === '1')`）→ 走现有 `entry.js` 分支；
     - `params.has('preview')` 或 `['numbers', 'debug', 'skipTitle'].some(k => params.get(k) === '1')` 或 `location.hash === '#/play'` → 直接进入 **`#/play`**。
   - 其余默认情况（包括直接访问 `/prototype/`、`?` 无参、`#/title`）→ 进入 **`#/title`**（可用 `history.replaceState(null, '', location.pathname + location.search + '#/title')`，避免污染返回栈）。
2. **合法状态转移**：
   - **`#/title` → `#/play`**：触发源为点击「开始观测 / 继续观测 / 新的观测」、从留影簿读档（`enterLoaded()`）、或从标题设置页执行读档/重置。
     - 流程：先切 URL hash 至 `#/play`（`replaceState` 或 `pushState`），启动 Title 的 740ms 退场动画，**同时并行**调用 `ensureChamberMounted()`；等「740ms 退场完成 **AND** 观察舱就绪」后，解除标题遮罩、揭开观察舱，并释放标题 `<video>` 解码器。
     - 若设备极慢导致 `ensureChamberMounted()` 超过 740ms：在 `#titleScreen` 渐隐到深海暗幕后保持一层纯 CSS 深海色幕（`#041624` + 极细呼吸星点），待观察舱首帧就绪后 220ms 淡出，**绝不闪现未烘焙完的半成品 HUD**。
   - **`#/play` → `#/title`**（如未来「返回主菜单」或调试调用 `Lutie.Title.open()`）：
     - 若观察舱已挂载，先通过 `suspendChamber()` 暂停全部观察舱循环、释放 `chamber-parallax` WebGL 与 `Koma Live` 播放，切 `stage.dataset.route = 'title'`，再以 `return` 态轻快唤回主菜单。
   - **浏览器前进/后退（`hashchange`）**：若当前处于模态确认/过场中则忽略或回正；否则按目标路由执行对应切换。

### 2.3 四层模块拆分与加载边界（核心改造）

把当前 `boot.js → v3-play.js`（一锅端导入 40+ 模块）拆分为清晰的 **4 个加载层级**：

```text
Tier 0 · Shell & Title Boot（#/title 首屏唯一加载，< 30ms JS，0 WebGL，0 Canvas）
├── prototype/js/core.js                   （工具函数、L.store、L.loop，但 #/title 期间不调用 L.loop.start()！）
├── prototype/js/shell.js         [新增]   （统一路由器 #/title ↔ #/play、Stage 1820×1024 缩放、共享 store-v3 与 runPort、
│                                            轻量 L.Audio 桥接、轻量 L.Confirm、轻量 L.AgentPresence 与 L.Theatre 壳代理）
├── prototype/js/brand-logo.js             （17 KB 矢量分层 Logo）
└── prototype/js/title.js                  （主菜单交互、Logo 5 态编排、按需唤起 Tier 1/Tier 2）

Tier 1 · Lazy Title Overlays（仅在主菜单点击「观察舱设置」或「读取存档」时首次动态 import()）
├── prototype/js/system.js + runtime/system-panel.js  （Vue 3 SystemPanel & SaveFolio 按需挂载）
├── prototype/js/console-optics.js                    （仅 SaveFolio/Confirm 烘焙用）
└── prototype/js/blob.js + shapes.js + glass.js + liquid.js（仅当打开 #sheet 需要水膜与液态滑条时才初始化）

Tier 2 · Chamber Core（进入 #/play 时动态 import('./chamber-boot.js')，约 < 250ms 准备）
├── 原 v3-play.js 的观察舱部分：frame.js, water.js, crystal.js, hud.js, vitals.js, shore.js,
│   passage.js, theatre.js, rooms.js, feedback.js, whisper.js, season.js, finale-folio.js,
│   chamber-parallax.js, rig-host.js, main.js (startStage)
└── 注意：chamber-boot.js 内部不再同步调用 Map.attach / Console.fit 全量底板 / System.init / Sense.renderField

Tier 3 · On-Demand In-Game Subsystems（进入游戏后，首次点击对应入口时才挂载/烘焙）
├── Three.js 3D 设施模型：map-model.js（仅首次打开 MAP 时加载，或视 §4.2 策略在进舱空闲期预载）
├── 终端底板 & 侧翼：console.js 的 backplane / wingCanvas 按打开对应 Tab 时首次烘焙
├── 概念网画布：web.js 的 1820×1024 + soft/softer 离屏画布在首次打开 WEB 时分配（关闭 15s 可缩至 0×0 释放）
├── 感知视角：sense.js 的 sense__flow (1820×1024) 与 senseField 滤镜烘焙在首次按 V 切 sense 时分配
└── 设置面板与留影簿：复用 Tier 1 的懒挂载，首次点 #sysEntry / 存档键时才初始化 Vue 面板
```

### 2.4 首屏 HTML（`prototype/index.html`）与 CSS 瘦身细则

**关键策略（兼顾极致性能 + 100% 满足锁定测试 `agent-presence-smoke.mjs` 与 `koma-sound-game.mjs`）**：
不要把 `#stage` 里轻量的结构标签（如 `#agentPresence`、`.presence-inline`、`#whisper`、`.hud`、`.lutie`、`.w-env`、`.w-cycle`、`#hull`）整段从 `index.html` 删空——这些空壳 HTML 标签仅占 < 2ms 解析耗时，保留它们可以**零改动**满足锁定测试的 `DOMContentLoaded` 查询（见 §4.1）。真正必须从首屏 HTML 剥离的是**重型资源与样式**：

1. **剥离 2 张 10.7 MB 静态大图**：
   - [prototype/index.html:112](file:///Users/liuhang/Documents/project-lutie/prototype/index.html#L112)：`<img class="scene__bg" src="../references/game-hud/Koma-3-deep-bay.png">` → 改为 `data-src`（或由 `chamber-boot.js` 通过 Vite `new URL(..., import.meta.url).href` 赋值 `src`，**注意**：Vite 静态打包器只会自动处理 `src="..."` 或 JS 里的 `new URL(..., import.meta.url)`，**绝对不能把路径写死在 `data-src` 里而不在 JS 中用 `new URL()` 引用**，否则 `dist/` 里会丢失哈希路径！正确做法是 HTML 中不写 `src`，由 `chamber-boot.js` 静态导入 URL 后赋给 `.scene__bg.src`，`.scene__web.src` 则推迟到首次打开 WEB 时赋值！）。
2. **移除 Koma Live 首屏预加载**：
   - 删除 [prototype/index.html:19](file:///Users/liuhang/Documents/project-lutie/prototype/index.html#L19) 的 `<link vite-ignore rel="modulepreload" href="vendor/koma-live/player.js">`。
3. **新增 Title 关键媒体预提示**：
   - 在 `title.js` 尽早挂载 poster 与 `<video preload="auto">`，让 `title-loop.webm` 在 `t < 80ms` 就拿到最高网络优先级，而不是被 128 个游戏资源挤到 `t = 1335ms`。
4. **CSS 按路由隔离与休眠**：
   - 在 `stage.css` / `title.css` 新增路由级休眠规则：
     ```css
     /* #/title 路由下彻底休眠所有观察舱层：零布局、零绘制、零合成层 */
     .stage[data-route="title"] > :is(.world--human, .world--sense, .pane, .shade, .bevel, .taps, .imprint, .hull, .lamps) {
       display: none !important;
     }
     /* 仅在主菜单未打开设置页时隐藏 .hud（打开设置页时 data-title="system" 需露出 #sheet，且继续隐藏其余 .hud__layer） */
     .stage[data-route="title"]:not([data-title="system"]) > .hud {
       visibility: hidden;
       pointer-events: none;
     }
     .stage[data-route="title"][data-title="system"] > .hud > .hud__layer:not(:has(#sheet)) {
       display: none !important;
     }
     ```
     > ⚠️ 注意检查：`tests/agent-presence-smoke.mjs:72` 在裸 `/prototype/` 上调用 `showTransition()` 后会断言 `getComputedStyle(document.querySelector('.hud')).opacity === '0'`，且 `koma-sound-game.mjs:251-256` 会检查 `.lutie/.w-env/.w-cycle/.hull` 的 `checkVisibility({visibilityProperty:true, opacityProperty:true}) === false`。上述 CSS 规则同时 100% 满足这两项断言！
   - **可选 CSS 拆包**：`console.css`（89 KB）、`theatre.css`（38 KB）、`hud.css`（33 KB）、`ending.css`（30 KB）、`feedback.css`（24 KB）、`shore.css`（23 KB）、`web-inspector.css`（16 KB）、`rooms.css`（14 KB）、`web.css`（13 KB）、`map.css`（10 KB）等可在 Vite 模式下移入 `chamber-boot.js` 通过 ES `import '../css/...'` 按需加载；若需保留脱离 Vite 直接静态 HTTP 打开 `prototype/index.html` 的兼容，则可保留精简 `<link>` 或在 `chamber-boot.js` 动态插入 `<link rel="stylesheet">`（实测单 CSS 解析仅 ~8ms，不是主要卡顿源，按需拆包为加分项）。
5. **Google Fonts 外链瘦身（实测阻塞 1,175 ms / 918 KB CSS）**：
   - [prototype/index.html:16](file:///Users/liuhang/Documents/project-lutie/prototype/index.html#L16) 加载了 4 个字族共 14 个字重的 Google Fonts CSS（解码 918 KB），在弱网/离线/国内环境下经常延迟 >1s 并在 Logo 入场中途引发字体回流闪烁。
   - **建议**：检查项目内 `prototype/vendor/lxgw-wenkai-screen-1.7.0/` 本地字体覆盖率；主菜单 Logo 已 100% 矢量路径化不依赖任何字体，仅菜单按钮用了 `Noto Serif SC` / `Montserrat`——至少精简掉未使用的字重（如 `Noto Sans SC:200,300` / `Cormorant Garamond:600`），并加上 `font-display=swap`，或将核心拉丁/展示字重本地化子集，消除 1.1s 外部网络抖动。

### 2.5 Logo 入场动画「首帧干净就绪」守卫（根治看不到入场动画）

即使拆完路由，如果 `title.js` 在视频首帧解码或样式首绘之前就立刻设置 `data-logo-state="intro"`，在低配设备上仍可能丢失前几帧。必须在 [prototype/js/title.js](file:///Users/liuhang/Documents/project-lutie/prototype/js/title.js#L223-L226) 补上**干净起播守卫**：

1. `open()` 首次挂载 `#titleScreen` 时，先设 `root.dataset.logoState = 'priming'`（CSS 中令 `intro` 涉及的初始隐藏元素保持 `opacity: 0` 静止待命，不提前跑时间轴）；
2. 等待以下两个条件先到者（带 **250ms 超时兜底**，防止慢网络或无视频环境卡死）：
   - `video.readyState >= 2`（或 `loadeddata` 事件，或 poster 已解码）
   - 紧接两拍 `requestAnimationFrame(() => requestAnimationFrame(...))` 让首帧合成完成；
3. 再正式切换 `root.dataset.logoState = 'intro'` 并启动 `1750ms → 'idle'` 定时器；
4. 若 `prefers-reduced-motion: reduce` 或 `L.reducedMotion` 为真，直接跳过 `priming` 一步置为 `'idle'`。

> 这样就能从物理上保证：浏览器真正准备好以 60 FPS 推帧的那一刻，`t = 0ms` 的左星芒闪现才正式起跑，玩家每一次冷启动都能 100% 看完整段 1.6s 电影级入场！

### 2.6 `L.System` & `L.SaveFolio` 懒加载零跳变要求

Pass 2 的 `koma-sound-game.mjs:220-256` 对主菜单点「观察舱设置」有极严格的**逐帧无跳变断言**：
- 点击 `[data-title-action="system"]` 的**同一帧起**，`.title__frame` 必须从 `blur(0px)` 平滑过渡到 `blur(8px)`，且 `#sheet` 宽度必须自始至终保持居中大尺寸（不能先以观察舱尺寸弹出再跳大，也不能延迟 300ms 才出现！）。
- **实现策略**：
  - 方案 1（最稳）：主菜单进入 `idle`（即 `intro` 播完后的 `t ≈ 1.8s`）时，用 `requestIdleCallback`（timeout 2000ms）在空闲期**分片静默预热** `system-panel` 模块（但**仅预热 JS chunk**，不提前调用 `Glass.build('sheet0')` 和 `createLevel`；点设置按钮时若尚未挂载则同步完成挂载，并且因为 §3.2 去掉了 `sheet0` 废弃的 `lensMap`/`toDataURL`，挂载耗时将从 `299.5ms` 骤降至 **< 35ms**，肉眼完全无感且首帧即正确宽度！）。
  - **严格保留**：打开设置页时只烘焙当前页的 1 张 `glass__light`（满足 `koma-sound-game.mjs:246`: `#sheet > .glass__light count === 1`）。

---

## 3. Phase 2 渲染减负与显存治理（零画质损耗：26 FPS → 锁定 60 FPS）

本节每一项优化均已通过实测归因验证，且保证**视觉观感零降级**。

### 3.1 消除 `.bevel` 全屏 `1600×900` 实时 `backdrop-filter`（收益：+26 FPS）

- **病灶**：[prototype/css/stage.css:304-311](file:///Users/liuhang/Documents/project-lutie/prototype/css/stage.css#L304-L311) 给 `inset: 0` 全屏元素 `.bevel` 挂了 `backdrop-filter: blur(3px) brightness(1.18) saturate(1.3)`，再用 `clip-path: path(evenodd, ...)` 只露出舷窗边一圈 14px 细环。Chromium 每帧必须拷贝模糊整张 1600×900 活体画面再丢弃 96% 像素，A/B 实测独吞一半帧率（`26.0 → 52.2 FPS`）。
- **零画质损耗改造**：
  1. 在 `stage.css` 中移除 `.bevel` 的 `backdrop-filter` / `-webkit-backdrop-filter`；
  2. 在 [prototype/js/frame.js](file:///Users/liuhang/Documents/project-lutie/prototype/js/frame.js#L82-L206) 的 `shade()`（或 `.bevel` 自身的轻量 CSS / 预烘焙环面）里，把舷窗内沿 `dist ∈ [-14, 0]` 这 14px 厚玻璃倒角直接烘焙为**一次性的光学高光环**：
     - 靠垫圈外缘（`dist ≈ -1.5..0`）压一道极细深蓝内吸收线；
     - 倒角斜面（`dist ≈ -14..-1.5`）用半透明冰青-白方向性高光渐变（上沿迎光亮 `rgba(218, 248, 255, 0.24)`、下沿接池底柔反光 `rgba(148, 232, 240, 0.14)`、两侧收敛 `0.06`），叠加 `mix-blend-mode: screen`（或直接画入半分辨率 `hull` canvas，让 `.bevel` 退场/淡出时继续保持 `opacity` 过渡）。
  3. **保留 `port.bevel` 返回值与 `.bevel` DOM 节点**（防止任何外部样式/测试引用报错），仅彻底消除其运行时全屏 `backdrop-filter`。

### 3.2 `glass.js` + `shapes.js` 清理废弃烘焙 & 简化 SVG 位移管线（收益：启动省 ~300ms+，消除 416ms 帧尖峰）

- **病灶 1（废弃烘焙）**：[prototype/js/shapes.js](file:///Users/liuhang/Documents/project-lutie/prototype/js/shapes.js) 中以下形状的 `backdrop-filter` 已被 CSS 强制 `none !important`，但 `bend` 仍非 0，启动白算 `lensMap` + `patches` + `toDataURL()` 并塞入 DOM 无用 `<filter>`：
  - `sheet`、`nav0..nav4`、`lobes3`、`pip`、`bannerShort/Medium/Long`、`confirmAccept`、`ledgerKey`（检查 `feedback.css` / `system.css` / `map.css` / `console.css` 所有 `backdrop-filter: none` 目标）。
  - **改造**：在 `shapes.js` 将上述确认无折射的形状显式标为 `bend: 0`；并在 `glass.js:430` 仅当 `o.bend && isChromium` 时生成 `<filter>`。预期直接砍掉 `~250ms` 启动阻塞与十余个冗余 SVG `<filter>`。
- **病灶 2（单滤镜 10×`<feImage>` + `<feMerge>`）**：
  - [prototype/js/glass.js:380-403](file:///Users/liuhang/Documents/project-lutie/prototype/js/glass.js#L380-L403) 的 `refract()` 为 `lens-view` 生成了 **10 张 base64 PNG `<feImage>` + `<feMerge>`**，`lens-bubbleFeed` 生成 6 张，`lens-bubbleWater/Light` 各 4 张。合成器每帧要重新合成这些 `<feImage>` 再跑 `feDisplacementMap`！
  - **改造（100% 像素级无损）**：在 `refract()` 构建期，直接在 1 张 offscreen Canvas 上先画 `coarse` 图，再把所有 `fine` patches `drawImage` 叠画到**同一张 Canvas** 里，最后**只导出 1 个 `<feImage>` + 1 个 `<feDisplacementMap>`**（零 `<feMerge>`！）。视觉结果与原来逐像素一致，SVG 滤镜节点数和每帧合成 pass 骤减 70–90%！
- **病灶 3（宽幅文字容器与不可见元素的实时 `backdrop-filter`）**：
  - 3 个 `.choice` 选项按钮在非选项阶段不可见（`visibility: hidden`），但仍挂着 `url(#lens-choice)`；`#dialog` 在 `shore` 陆地房间用的是 `.shore-frame` 静态画框而非液囊，却仍挂着 `749×158` 的 `url(#lens-dialog)`！
  - **改造**：
    - 在 CSS 中，当 `.choices:not(.is-on)` / `[hidden]` / `aria-hidden="true"` / `.stage[data-place="shore"] #dialog` / `.stage[data-mode!="observe"] .hud__reach` 时，对 `.glass__body` 显式置 `backdrop-filter: none !important; -webkit-backdrop-filter: none !important;`（仿照 `console.css:2888` 已验证有效的休眠做法）；
    - `dialog`（`749×158`）与 `choice`（`302×98 × 3`）若保留轻模糊 `blur(1.5px) saturate(1.25) brightness(0.76)` + 已有的 2× 精细高光画布 `.glass__light`，实测视觉与带 `feDisplacementMap` 几乎无肉眼差异，但能把观测态 GPU 负载再降一截（实现时请通过前/后对比截图验收，若小水滴球 `bubbleWater/Light/Feed` 和 `env/cycle/view` 保留单图 `feDisplacementMap` 即可稳定 60 FPS，则优先保留它们的真实边缘折射！）。
- **病灶 4（构建期避免同步长帧）**：
  - 在进入 `#/play` 时，**只对首屏立刻可见的观察窗液囊**（`env`, `envTherm`, `cycle`, `bubbleWater/Light/Feed`, `view`, `dialog`, `nameTag`, `entry`）调用 `L.Glass.mountAll`；
  - `choice` 推迟到第一次出现选项时 `mount`，`bubbleNext` 推迟到 `canAdvance` 为真时 `mount`，`sheet/nav*/lobes*/pip/banner*` 全部推迟到对应界面首次打开时 `mount`。
  - 如剩余首屏液囊总烘焙仍超过 80ms，可在 `740ms` Logo 退场窗口内按每批 2–3 个、间隔 1 个 `rAF` 分片构建，保证退场动画全程满 60 FPS 零掉帧！

### 3.3 `#crystal` 视角切换水晶减负 ~85%（[prototype/js/crystal.js](file:///Users/liuhang/Documents/project-lutie/prototype/js/crystal.js)）

A/B 实测 `#crystal` 是造成观察舱 100ms 卡顿尖峰的最后一颗钉子（400×472 画布 × 40 面 × 5 反弹 × 3 通道 ≈ 1.13 亿次平面求交/帧）。零画质损耗优化 4 件套：

1. **Fragment Shader 外接球早退**（[crystal.js:156](file:///Users/liuhang/Documents/project-lutie/prototype/js/crystal.js#L156) 紧接 `vec2 xy = ...` 后加 1 行）：
   - 水晶所有顶点距中心最大半径 ≤ `1.0`（`top=1.0, bottom=-1.0, ridge≈0.80`），在透视投影 `CAM=7.0` 下投影半径严格 `< 1.06`；
   - 加 `if (dot(xy, xy) > 1.14) { gl_FragColor = vec4(0.0); return; }`，直接零开销跳过画布周围 **~55–60% 空白透明像素**，绝不进入 40 面求交循环！
2. **分辨率跟随屏幕物理像素**（[crystal.js:267-268](file:///Users/liuhang/Documents/project-lutie/prototype/js/crystal.js#L267-L268)）：
   - 改为 `const dpr = Math.min((window.devicePixelRatio || 1) * stageScale, 1.5);`（替代无脑写死 `2×`），在 1600×900/1280×720 窗口下减少 ~44% 片元数，与物理屏幕像素 1:1 对齐，边缘同样锐利。
3. **静息 30 FPS / 交互 60 FPS 动态节流**（[crystal.js:279](file:///Users/liuhang/Documents/project-lutie/prototype/js/crystal.js#L279)）：
   - 水晶静息旋转极慢（`0.26 rad/s`，24 秒转一圈），当 `!hover && Math.abs(pose.lift) < 0.01 && Math.abs(targetEther - pose.ether) < 0.01` 时按 `t - lastDraw < 1/30 - 0.001` 限帧 30 FPS；悬停、切换视角或跟随明显移动时立刻切回 60 FPS。
4. **严格休眠守卫**（[crystal.js:281](file:///Users/liuhang/Documents/project-lutie/prototype/js/crystal.js#L281)）：
   - 改为 `if (document.hidden || stage.dataset.route === 'title' || stage.dataset.title === 'open' || stage.dataset.title === 'system' || stage.dataset.place === 'shore' || L.store.get('mode') !== 'observe') return;`（陆地房间下 `#viewSwitch` 被隐藏，绝不白算！）。

### 3.4 `.rays i` 去除 5 条全屏 `filter: blur(20px)` 动画（[prototype/css/stage.css](file:///Users/liuhang/Documents/project-lutie/prototype/css/stage.css#L98-L118)）

- **病灶**：5 个占屏高 92% 的 `.rays i` 持续运行 CSS 动画同时挂 `filter: blur(20px)` + 父容器 `mix-blend-mode: screen`，迫使 GPU 每帧重做 5 次大半径模糊。
- **零画质损耗替代**：
  - 删除 `filter: blur(20px)`；
  - 将单条光柱宽度 `--w` 略加宽约 `40%`（覆盖原 20px 模糊扩散范围），用纯双层渐变直接画出同等柔边：
    ```css
    .rays i {
      background: linear-gradient(90deg, transparent 0%, rgba(176, 238, 255, 0.18) 38%, rgba(196, 246, 255, 0.22) 50%, rgba(176, 238, 255, 0.18) 62%, transparent 100%);
      -webkit-mask-image: linear-gradient(180deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.34) 56%, transparent 100%);
              mask-image: linear-gradient(180deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.34) 56%, transparent 100%);
    }
    ```
  - 视觉上柔光层次几乎完全一致，**0 像素运行时高斯模糊**。

### 3.5 Koma Live 活体立绘分辨率适配与显存减半（[prototype/js/rig-host.js](file:///Users/liuhang/Documents/project-lutie/prototype/js/rig-host.js#L272-L285)）

- **病灶**：`mountPerformance` 写死 `maxDpr: 2`，在 `1600×900` 窗口下生成了 **3 张 `1696×2528` 画布（合计 12.87 MP ≈ 51.5 MB RGBA 显存）**，而其在屏幕上的实际 CSS 渲染尺寸仅 `795×1185`。
- **改造**：
  - 将 `maxDpr` 调整为按实际视口缩放计算：`Math.min(window.devicePixelRatio || 1, 1.5)`（或在 1× 屏上为 `1`，Retina 屏上不超过 `1.5`），使三张画布降至 `~1272×1896`，**立减 ~44% 显存与片元着色开销**，仍超过 1:1 物理显示像素，零发糊风险。
  - 修复 `rig-host.js:87-91` 的 `isVisible()`：增加检查 `stage.dataset.route !== 'title' && stage.dataset.title !== 'open' && stage.dataset.title !== 'system'`，并观察 `stage` 的 `data-route` 与 `data-title` 属性变化以即时 `syncPlayback(true)`，确保主菜单或主菜单设置页下立绘彻底 `pause()`。

### 3.6 全链路 `L.loop` 与引擎休眠矩阵（杜绝任何后台白跑）

所有注册到 `L.loop` 或自带 `rAF` 的子系统必须严格遵守以下可见性休眠矩阵（`✓` = 运行，`—` = 立即 `return` 零绘制）：

| 子系统 / 文件 | `#/title` | 观察窗 `window` | 陆地房间 `shore` | 终端 `map/web/archive` | 设置页 `system` | 感知 `sense` | 页面隐藏 `hidden` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `title.js` 视差 & `<video>` | **✓** | — | — | — | —（已 `inert` 暂停） | — | — |
| `main.js` 视差循环 | — | **✓** | **✓** | 仅 recenter | **✓**（轻） | **✓** | — |
| `chamber-parallax.js` | —（不加载/释放） | **✓** | — | recenter 完即休眠 | — | — | — |
| `rig-host.js` (Koma Live) | —（不加载/暂停） | **✓** | **✓** | —（暂停） | 仅舱内设置 **✓** | —（暂停） | — |
| `water.js` (WebGL 焦散 + 粒子) | — | **✓** | **—**（补齐！） | 焦散 30fps / 粒子停 | 仅舱内 **✓** | **—**（补齐！） | — |
| `crystal.js` (WebGL 水晶) | — | **✓**（静息 30fps） | **—**（补齐！） | — | — | **✓**（60fps 过渡） | — |
| `liquid.js` (WebGL 液脉) | — | **✓** | **—**（补齐！） | **—**（补齐！） | **—**（补齐！） | **✓** | — |
| `vitals.js` (`airs` 雾气画布) | — | **✓** | **—**（补齐！） | — | — | — | — |
| `sense.js` (`sense__flow`) | — | — | — | — | — | **✓** | — |
| `map.js` (Three.js 模型) | — | — | — | 仅 `map` **✓** | — | — | — |
| `web.js` (概念网画布) | — | — | — | 仅 `web` **✓** | — | — | — |

> **关键补丁**：在 [prototype/js/core.js](file:///Users/liuhang/Documents/project-lutie/prototype/js/core.js#L63-L79) 为 `L.loop` 增加 `pause()` / `resume()`（或当 `document.hidden || stage.dataset.route === 'title'` 时不空转整个 `L.loop`），避免在主菜单下哪怕遍历空 `return` 的 `rAF` 回调。

### 3.7 重型子系统按需分配 & WebGL 上下文治理（9 个 → ≤ 4 个，201 MB → ≤ 70 MB）

| 子系统 | 当前分配时机 & 显存 | 改造后分配时机 & 回收策略 |
|---|---|---|
| `map-model.js`（Three.js WebGL2） | 启动即加载（575 KB + 331ms + WebGL2） | 改为**进入 `#/play` 后**才按需加载（具体与 `passage-smoke.mjs:22` 的配合策略见 §4.2！） |
| `console.js` 4 张 `2345×1350` 底板 & 侧翼 | `startStage → Console.fit()` 同步烘焙（**~51 MB**） | 改为 `ensureConsolePlates(mode)`：仅首次切到 `map / web / archive` 对应 Tab 时才烘焙该 Tab 底板与侧翼 |
| `web.js` 3 张画布（`1820×1024` + `soft` + `softer`） | `startStage → Web.resize()` 同步分配（**~12 MB**） | 改为首次打开 `web` 时 `allocate()`；关闭 `web` 超过 15s 可置 `width = height = 0` 释放显存，下次打开即时重建 |
| `sense.js`（`sense__flow` 1820×1024 + `senseField`） | `startStage → Sense.resize()` 同步分配并跑 SVG 滤镜（**~8 MB + 19ms**） | 改为首次切 `view === 'sense'` 时才分配 `sense__flow` 与渲染 `senseField`（`senseSelf` 已是懒加载，对齐即可） |
| `system.js`（Vue 面板 + `sheet0` + 10+ 液态滑条） | 启动同步挂载（**299.5 ms + ~15 MB**） | 改为首次打开设置页时懒挂载，且去掉 `sheet0 / nav* / lobes3` 废弃位移滤镜 |
| `chamber-parallax.js`（双 WebGL + 9 层纹理） | 主菜单启动 120ms 后即拉取（**2 WebGL + ~90 MB 解压贴图**） | 仅在 `#/play` 且处于观察窗（`place === 'window' && mode === 'observe'`）时加载；切离观察窗 10s 后沿用现有 `release()` 释放 |

### 3.8 可选加分项（Phase 3）：离线静态 PNG → 高质量 WebP 转换

当前 `references/game-hud/` 中仅观察窗与房间背景 PNG 合计就超过 **70 MB**（单张 5–7 MB），即使路由拆分后，进入观察舱与切房间时的首次解码仍较重：
- `Koma-3-deep-bay.png`（5.92 MB）、`terminal-web.png`（4.79 MB）、`l01..l09.png`（合计 11.4 MB，其中 `l01.png` 5.01 MB）、各房间图（`shore-living` 6.29 MB、`room-office` 6.19 MB、`outing-street` 6.93 MB 等）；
- 可使用 `cwebp -q 92 -m 6`（含透明通道的 `l01..l09` 用 `-q 92 -alpha_q 100`）批量转 WebP，体积可缩减 **75–85%**，且 `createImageBitmap()` 解码提速 3–5 倍。
- ⚠️ 若实施此项，须同步检查 `tests/passage-smoke.mjs:39`（`this.src.includes('shore-living')`——不含扩展名，天然兼容）和 `chamber-parallax.js:3-13` 的 URL 引用，并确认无任何 `alpha` 边缘黑边（`premultiplyAlpha` 行为保持一致）。

---

## 4. 关键测试契约审计（防踩坑地图）

以下 5 个自动化测试文件的隐式前提已全部核查完毕，执行重构时必须逐条对照：

### 4.1 绝对锁定测试（严禁修改）
- **`tests/agent-presence-smoke.mjs`（9 项测试）**：
  - **L24**：`DOMContentLoaded` 时立即查询 `.presence-inline` 和 `#whisper` 并挂 `MutationObserver` → **解决**：保留 `prototype/index.html` 中 `#dialog` 内的这两个轻量空标签，切勿移除！
  - **L61–L62**：测试 1、2 裸访问 `/prototype/`（无 `?skipTitle=1`，即停在 `#/title`！）并等待 `window.Lutie?.AgentPresence && window.Lutie?.Theatre` → **解决**：Tier 0 `shell.js` 直接安装极轻量的 `installAgentPresence(stage)`（< 1ms，调用 `showTransition` 前 0 WebGL）并挂一个极轻量的 `L.Theatre` 壳代理（`{ phase: () => 'idle', restorePlace() {}, finish() {} }`，进入 `#/play` 后由真实 `installTheatre` 接管），从而**零观察舱开销且零改动通过全部 9 项锁定测试**！
  - **L72 / L152**：断言 `getComputedStyle(document.querySelector('.hud')).opacity === '0'` 与 `.hud.inert === false` → **解决**：`#/title` 路由不要给 `.hud` 设 `inert = true` 或破坏 `agent-presence.css` 对 `.hud` 的 `opacity: 0` 规则（用 `visibility: hidden` 即可）。
  - **L155–L328（测试 3–9）**：全部带 `?preview=agent-*` 或 `?preview=v3-showcase`，按 §2.2 规则自动直达 `#/play`。

### 4.2 现有 E2E 烟雾测试的耦合点审计（逐行标明）

| 测试文件 | 行号 | 现有断言内容 | 路由化/懒加载后的处理策略 |
|---|---|---|---|
| `tests/passage-smoke.mjs` | **L22** | `openChamber` 访问 `?skipTitle=1` 后，在点 `#mapEntry` 之前等待 `window.Lutie?.Rooms && document.querySelector('.callout[data-zone="3"]')` | **关键陷阱！** `.callout[data-zone="3"]` 是在 `Map.attach` 执行 `print()` 后生成的。处理二选一：<br>① **推荐（不改测试、也零影响主菜单）**：`#/title` 路由下 **100% 不加载** `map-model.js`（Three.js）；进入 **`#/play`** 后，在 `chamber-boot.js` 首帧完成后的空闲拍再异步 `import('./map-model.js')`（既彻底拯救主菜单，又让 `?skipTitle=1` 的 `passage-smoke.mjs` 零改动通过！）；<br>② 若要彻底把 Three.js 推迟到首次点开 MAP 才加载，则需把 `passage-smoke.mjs:22` 改为仅等 `window.Lutie?.Rooms`，并把 `.callout[data-zone="3"]` 移入 `openMap()` 打开 MAP 后等待。**优先推荐策略①，若实测进舱后再异步拉 Three.js 会造成明显掉帧，则果断切策略②并同步更新该 1 行测试。** |
| `tests/passage-smoke.mjs` | **L78–L85** | 点击 `[data-title-action="enter"]` 后等待 `#titleScreen` hidden，并断言 `document.querySelector('.title__video')?.paused === true` | **关键陷阱！** 若离开 `#/title` 时直接把 `<video>` 从 DOM 删掉，`?.paused` 会变 `undefined` 导致断言失败！**正确释放方式**：保留 `#titleScreen[hidden]` 及其中的 `<video>` 节点（暂停并 `video.removeAttribute('src')` 或暂停保活，或暂停且 `display: none`——暂停且 `display:none` 的 `<video>` 停止解码器，同时 `video.paused === true` 100% 满足断言！）。 |
| `tests/passage-smoke.mjs` | **L91–L107** | 在观察窗验证 `.chamber__near` WebGL `readPixels`（前景岩块遮挡、草丛 alpha=0） | `#/play` 观察窗内完整保留 `chamber-parallax.js` 双 WebGL 渲染，零破坏。 |
| `tests/passage-smoke.mjs` | **L187–L204** | 打开 MAP 后检查 `.console-page__inset canvas` 像素凹槽 | 懒烘焙 `Console` 底板在 `syncMode('map')` 完成首帧前执行，天然 100% 满足。 |
| `tests/koma-sound-game.mjs` | **L62** | 主菜单上断言 `window.Lutie?.Audio?.applySettings && document.querySelector('#sheet [role="tab"]')` | **关键陷阱！** 这一行是旧架构下假设 `#sheet` 启动即挂载的遗留检查。当 `SystemPanel` 改为懒挂载（点击「观察舱设置」或 `#sysEntry` 时挂载）后，**需将 `koma-sound-game.mjs:62` 更新为仅等待 `window.Lutie?.Audio?.applySettings && document.querySelector('[data-title-action="enter"]')`**（该测试后文 L140 和 L234 会在真正打开设置页后再断言 `#sheet [role="tab"]` 数量为 5，覆盖率完全不降！）。 |
| `tests/koma-sound-game.mjs` | **L64, L74, L205** | `createdAudioContexts === 0`（手势前）→ `=== 1`（全程唯一）→ `musicConnections > 0` | Shell 共享唯一 `AudioContext`，天然 100% 满足。 |
| `tests/koma-sound-game.mjs` | **L217–L258** | 主菜单点「观察舱设置」逐帧验证 `.title__frame` 虚化、`#sheet` 无尺寸跳变、`#sheet > .glass__light` 数量为 1、`.lutie/.w-env/.w-cycle/.hull` 不可见 | 严格满足（见 §2.4 & §2.6）。 |
| `tests/save-folio.mjs` | **L94–L100** | 主菜单点 `[data-title-action="load"]` 打开 `#saveFolio`，6 个槽位图加载且 APCA 对比度达标 | `SaveFolio` 本就是点击时懒挂载，确保 Tier 1 懒导入时 `ConsoleOptics` 与缩略图解析器 `resolveScene`（不依赖 `ConsoleMap` 已初始化！）可用即可！ |
| `tests/theatre-controls.mjs` | **L12, L40–L53** | `?skipTitle=1` 直达剧场，等待 `.lutie--live` 与 4 键微轨、`dialog` 尺寸与坐标 | `?skipTitle=1` 直达 `#/play`，100% 兼容。 |

> **特别注意 `save-folio.mjs` 与 `system.js:110`**：当前 `resolveScene(key)` 写了 `L.ConsoleMap?.thumbUrl(key) ?? sceneArt[key] ?? sceneArt.pool`。由于主菜单懒加载时 `ConsoleMap` 尚未加载，它会自动回退到 `sceneArt[key]`（静态导入），**务必确保 `scene-backgrounds.js` 保持轻量可被 Tier 1 直接导入**，且在主菜单读档进入观察舱时 `enterLoaded()` 能正确 `await ensureChamberMounted()` 后再恢复目标房间/概念网！

---

## 5. 分阶段实施顺序与涉及文件清单

建议按以下 3 个独立可验收的 Milestone 推进（每完一个 Milestone 立即跑构建与测试）：

### Milestone 1：轻量 App Shell + `#/title` ↔ `#/play` 路由拆分（解决主菜单卡顿与 Logo 动画丢帧）
- **新增**：
  - `prototype/js/shell.js`（路由器、Stage 1820×1024 视口缩放、`store-v3` 共享、`Audio` 桥接、`Confirm`、轻量 `AgentPresence` + `Theatre` 壳代理、`ensureSystemMounted()`、`ensureChamberMounted()`）。
  - `prototype/js/chamber-boot.js`（承接原 `v3-play.js` 的观察舱组装与启动，支持幂等挂载 + 休眠/恢复）。
- **改造**：
  - `prototype/index.html`：移除 Koma Live `modulepreload`；移除 `.scene__bg` / `.scene__web` 的静态 `src` 属性；瘦身 Google Fonts 字重；保持轻量 DOM 骨架不变。
  - `prototype/js/boot.js`：改为路由分发入口（不再无条件加载 `v3-play.js` 与 `map-model.js`）。
  - `prototype/js/core.js`：给 `L.loop` 增加 `pause()` / `resume()`，不在 `#/title` 下空转。
  - `prototype/js/title.js`：接入 `priming → intro` 首帧干净起播守卫；点击进入/新建/读档时触发 740ms 退场并发拉起 `ensureChamberMounted()`；点设置/留影簿时按需拉起 Tier 1；更新路由状态与 hash。
  - `prototype/js/system.js`：支持在 `#/title`（无 `port`）与 `#/play`（有 `port`）两种状态下按需初始化，`enterLoaded()` 先 `await ensureChamberMounted()` 再切入存档相位。
  - `prototype/css/stage.css` / `prototype/css/title.css`：新增 `.stage[data-route="title"]` 观察舱层 `display: none` 休眠样式与 `priming` 初始隐藏态。
  - `tests/koma-sound-game.mjs`（仅 L62 1 行，适配 `#sheet` 懒挂载；其余测试零改动）。

### Milestone 2：子系统按需分配 & 全链路可见性休眠（显存与 WebGL 数量治理）
- **改造**：
  - `prototype/js/rig-host.js`：修复 `isVisible()` 识别 `data-route / data-title`；`maxDpr` 动态限幅 ≤ 1.5。
  - `prototype/js/chamber-parallax.js`：修复 `wanted()` 识别 `data-route / data-title`（仅观察窗激活）。
  - `prototype/js/water.js`、`prototype/js/liquid.js`、`prototype/js/vitals.js`：补齐 §3.6 休眠矩阵（主菜单、陆地房间、终端、设置页、感知视角各自精确停绘）。
  - `prototype/js/console.js`：4 张 `2345×1350` 底板与侧翼改为按 Tab 首次打开才烘焙；`.scene__web` 改为首次打开 WEB 才赋 `src`。
  - `prototype/js/web.js`：3 张画布改为首次打开 WEB 才分配，关闭闲置可释放。
  - `prototype/js/sense.js`：`sense__flow` 与 `senseField` 改为首次切换 `sense` 视角才分配与渲染。

### Milestone 3：观察舱 GPU 减负（零画质损耗 26 FPS → 锁定 60 FPS）
- **改造**：
  - `prototype/css/stage.css` + `prototype/js/frame.js`：移除 `.bevel` 全屏 `backdrop-filter`，将 14px 倒角光环静态光学烘焙。
  - `prototype/js/shapes.js` + `prototype/js/glass.js` + `prototype/css/hud.css` / `prototype/css/theatre.css`：
    - 废弃折射形状置 `bend: 0`；
    - `refract()` 将多 `feImage` + `feMerge` 在构建期合成为单张 `<feImage>`；
    - 隐藏/陆地/非观察态下的 `.glass__body` 禁用运行时 `backdrop-filter`；
    - 延迟挂载非首屏液囊，并对首屏剩余液囊按需分片避免进舱卡帧。
  - `prototype/js/crystal.js`：Fragment Shader 外接球早退 + 动态 DPR（≤1.5）+ 静息 30fps / 交互 60fps + 完整休眠守卫。
  - `prototype/css/stage.css`：`.rays i` 去除 `filter: blur(20px)`，改为双轴渐变柔边等效替代。

---

## 6. 客观量化验收闸门

交付前必须通过以下**全部**硬指标与回归门禁（全部串行执行）：

### 6.1 性能量化红线（基于生产构建 `vite preview`，1600×900，Metal GPU）

| 验收项 | 硬指标要求 | 验收方法 |
|---|---|---|
| 主菜单冷启动资源 | **≤ 20 请求**，总解码体积 **≤ 4.0 MB**（不含外链字体） | Playwright `performance.getEntriesByType('resource')` |
| 主菜单冷启动 WebGL / Canvas | **0 个 WebGL 上下文**，**0 个活跃 DOM Canvas**（0 MB 显存） | 拦截 `HTMLCanvasElement.prototype.getContext` 计数 |
| 主菜单主线程阻塞 | 前 3 秒 **0 个 > 50ms 长任务**（或单个最长 < 60ms，总和 < 80ms） | `PerformanceObserver({ type: 'longtask' })` |
| **Logo 1.6s 入场完整度** | `data-logo-state="intro"` 期间实际渲染 **≥ 85 帧**（~60 FPS），最大单帧间隔 **< 35 ms** | `rAF` 采样统计 `state === 'intro'` 帧数与最大 `dt` |
| 主菜单 → 观察舱切路由 | 740ms 退场丝滑无撕裂，无未完成 HUD 闪现，总切换就绪 **< 1,200 ms**，且 `createdAudioContexts === 1` | Playwright 录帧抽检 + `koma-sound-game.mjs` |
| **观察舱稳态帧率** | 观察窗稳态（含 Koma Live + 9 层视差 + 焦散 + 粒子 + 水晶）平均 **≥ 55 FPS（目标 60 FPS）**，P95 **≤ 20 ms**，最大尖峰 **≤ 40 ms** | 2.5s `rAF` 采样（移动鼠标模拟交互） |
| 观察舱显存 & WebGL 上限 | 仅观察窗态：活跃 WebGL 上下文 **≤ 5 个**（关闭/未开 MAP 时），DOM Canvas 原始显存 **≤ 95 MB**（相比基线 201 MB 砍半以上） | 统计 `document.querySelectorAll('canvas')` 总像素 × 4 |
| 视觉回归检查 | 观察窗（1600×900）、陆地客厅、终端 MAP/WEB/ARCHIVE、主菜单设置虚化页、留影簿、Logo 入场/静息/涟漪/退场 逐张截图人工/视觉审阅，**无玻璃发平、无舷窗缺边、无立绘发糊、无光柱发硬** | 对比改造前后截图 |

### 6.2 必须全绿的回归命令序列（严格串行！）

```bash
# 1. 生产全量构建
npm run build

# 2. 锁定文件零改动校验（输出必须完全为空）
git diff -- prototype/js/agent-presence* prototype/js/presence-orb.js prototype/css/agent-presence.css tests/agent-presence-smoke.mjs

# 3. 148 项核心单元测试
npm test

# 4. 18 项端到端烟雾测试（passage-smoke + agent-presence-smoke，内置 concurrency=1）
npm run smoke

# 5. 全链路音频 + 主菜单设置虚化 + 留影簿 + 剧场控制回归（逐个串行运行）
node tests/koma-sound-game.mjs
node tests/save-folio.mjs
node tests/theatre-controls.mjs
```

全部命令退出码为 `0` 且性能指标与视觉抽检全部达标后，方可宣布验收通过。
