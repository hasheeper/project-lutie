# 《光与水的孩子 · Lutie》Pre-LLM 最终前端收口嫁接规格（Logo 数字矢量复刻 / AVG 对话控制栏 / 观测留影存档簿）

> **定位与时机**：本文档为正式启动 `src/llm/` 在线大模型接入与大规模剧本填充**之前**的**最后一批前端视觉与交互收口嫁接规格**。文档基于当前代码库实勘编写，面向下一阶段实施者（工程师 / AI）直接按图施工，实现零返工、零测试回归、零风格割裂。
>
> **当前工作区基线**：
> - 已完成 Pre-LLM 批次 A–E、动态深海标题页、UI 光学与字重校准、以及 **Koma Sound v0.1 锁定 6 首官方 CC-BY 4.0 混搭配乐收口**；
> - 当前全绿验证基线：`npm test` **143/143 PASS**、`npm run build` **PASS**、`node tests/koma-sound-audit.mjs` **23/23 PASS**、`node tests/koma-sound-game.mjs` **PASS**（`1600×900` & `1280×720`）、`npm run smoke` **18/18 PASS**。
> - **权威美学基准**：[`docs/ui-material-typography-calibration-spec.md`](ui-material-typography-calibration-spec.md)（冷海青四阶墨色、去塑料白边、无模糊光学承托）与 [`docs/pre-llm-closure-and-system-spec.md`](pre-llm-closure-and-system-spec.md)。

---

## 0. 全局红线与嫁接约束（动工前必读）

1. **严禁触碰已锁定模块**：
   - 不得修改 `prototype/js/agent-presence*.js`、`prototype/js/presence-orb.js`、`prototype/css/agent-presence.css`、`tests/agent-presence-smoke.mjs`。
   - 特别保护 `tests/agent-presence-smoke.mjs:193-208` 对 `#dialog` 的刚性基线断言：**岸上剧场 `#dialog` 外框宽高（`856×164px`）与 `#whisper` / `.presence-inline` 坐标（`left: 59px; top: 55px`）严禁漂移 1px**。
2. **零运行时 `backdrop-filter: blur()` 铁律**：
   - 标题矢量 Logo、AVG 对话工具栏、回看卷浮层、全新「观测留影簿（Save/Load Folio）」以及 `#sheet` 内部控件，**一律禁止使用运行时 `backdrop-filter: blur()`**（`tests/koma-sound-game.mjs:197` 会显式断言 `#sheet .glass__body` 为 `none`）；统一采用低对比深海吸光渐变 + `ConsoleOptics.bakePlate` 静态烘焙光学板 + 发丝高光语言。
3. **去数值化与冷海青墨阶红线**：
   - 常规界面（非 `?numbers=1`）严禁出现「快照 3 段」「12 颗星」「02 / 08」「42 切面」等终端硬数值；
   - 禁用刺眼纯白 `#ffffff` 塑料边框或 `0 0 12px` 廉价霓虹外发光，主色遵循校准表（主聚焦墨 `#dceef2`、大字文楷 `#d4e7ec`、标准阅读墨 `#b8d4dc`、辅助标签墨 `#88aebc`、暖纸引言墨 `#d8d0be`）。
4. **双轨构建与静态资源零重复红线（关键架构陷阱）**：
   - 查阅 [`vite.config.js`](../../vite.config.js)：`src/ui/system/` 会通过 `vite build --mode static-panel` 单独打包进 `prototype/js/runtime/system-panel.js`。
   - **严禁在 `src/ui/system/*.vue` 中直接 `import` `references/game-hud/*.png`**（否则会把 5–6 MB 的大背景图二次复制到 `prototype/js/runtime/` 导致包体爆炸）；所有场景缩略图必须经 `SystemHost` 桥接主入口已预热的 WebP 缩略图缓存（详见 §3.4）。
   - 任何涉及 `src/browser/`、`src/ui/system/` 的修改必须执行 `npm run build` 同步 `prototype/js/runtime/` 产物。
5. **Koma Sound 音效自然衔接**：
   - 所有新增按钮、卡片、模式切换与关闭操作需自然纳入 [`src/audio/lutie-bridge.ts`](../../src/audio/lutie-bridge.ts) 现有轻量交互音效路由（水膜微按 `ui.gel.down` / 柔和焦点切换），不引入刺耳新合成，也不留静音死按钮。
6. **既有测试与 `?preview=*` 路由零回归**：
   - 标题页矢量 Logo 在 `?preview=*` / `?skipTitle=1` 模式下继续保持懒挂载跳过；
   - 需同步更新的两处既有测试断言已在对应章节显式标出（`tests/passage-smoke.mjs:69-74` 与 `tests/koma-sound-game.mjs:206-207`）。

---

## 一、 标题 Logo 数字矢量复刻化（`title-logo.png` → 光学动态矢量组件）

### 1.1 现状勘探与痛点

| 项目 | 当前实现位置 | 现状问题 |
| :--- | :--- | :--- |
| 资产形式 | `references/game-hud/title/title-logo.png` (`1653×753`, `403.5 KB`) | 静态位图，4K/高分屏放大边缘微糊，且占用 403 KB 打包体积 |
| 挂载方式 | [`prototype/js/title.js:6,49`](../../prototype/js/title.js#L49) | `<img class="title__logo" src="${LOGO_URL}" alt="Lutie · 光与水的孩子">` |
| 动效表现 | [`prototype/css/title.css:131-158`](../../prototype/css/title.css#L131-L158) | 整张位图仅做整体 `opacity` 与 `drop-shadow` 呼吸，星芒、水珠、光环完全僵死，与背后活水循环视频形成质感断层 |
| 复用能力 | 无独立组件 | 无法在终局/载入/关于等处按尺寸或纯色变体复用 |
| 离线字体风险 | [`prototype/index.html:16`](../../prototype/index.html#L16) | `Cormorant Garamond` / `Noto Serif SC` 走 Google Fonts CDN，离线或国内网络会回退系统字体，**若用 `<text>` 渲染会直接破坏 Logo 字形与水珠/光环对位** |
| 测试耦合点 | [`tests/passage-smoke.mjs:69-74`](../../tests/passage-smoke.mjs#L69-L74) | 断言了 `logo?.complete && logo.naturalWidth > 0`（`HTMLImageElement` 专属属性），切换为 SVG 后必须同步更新 |

### 1.2 原图视觉解剖（1:1 像素级复刻清单）

对 `references/game-hud/title/title-logo.png`（`1653×753`，宽高比 `2.195:1`）及实机叠加态 `1600x900-title.png` 逐层拆解，矢量复刻须精确还原全部 **7 个视觉图层**（建议统一坐标系 `viewBox="0 0 1100 500"`，在 `.title__brand` 中保持 `width: 688px; aspect-ratio: 1100 / 500`）：

```
Layer 7 (Top)    ── 悬浮微泡与星尘（约 12 枚细碎高光微点 + 3 枚中号折射玻璃水珠）
Layer 6          ── 前景光丝环带（从左四芒星下方绕出，斜穿 u/t 交汇于 i 顶水珠，柔光混合）
Layer 5          ── 视觉焦点：i 顶悬浮折射水珠球（深青内透 + 左上月牙高光 + 右下焦散反光 + 上升微沫）
Layer 4          ── 左侧非对称四芒星芒（细长垂直/水平光学锐刺，与光环左端无缝衔接）
Layer 3          ── 主字标 `Lutie`（精密矢量路径：高对比现代纤细衬线，i 去点呈 `ı`）
Layer 2          ── 底部分隔细线 + 中央青白四芒菱星 + 副标 `光 与 水 的 孩 子`（精密矢量路径）
Layer 1 (Bottom) ── 背景光丝环带（绕行 L 顶与 e 外侧，形成包裹字母的 3D 空间穿插感）+ 柔和深海青光晕
```

#### 核心细节工艺要求
1. **双字标全路径化（严禁依赖在线 `<text>` 字体）**：
   - **`Lutie`** 与 **`光 与 水 的 孩 子`** 全部以精确三次贝塞尔 `<path>` 内联 authoring（总计仅 11 个固定字形，整份 SVG 未压缩约 `16–22 KB`、gzip 后约 `6 KB`，较原 PNG 体积缩减 **95%+**）。
   - **为什么必须路径化**：① 100% 免疫离线断网与跨 OS 字体差异（零 FOUT、零字距漂移）；② `i` 字母必须为精准定制的**无点 `ı`**，才能让悬浮折射水珠在 `x/y` 轴上严丝合缝充当 `i` 的点；③ 便于前/后两层光丝环带在精确坐标穿过 `L / u / t / e` 笔画，呈现真实的前后空间穿插。
2. **水玻璃字标材质栈（零卡顿 SVG `<defs>`）**：
   - **本体渐变**：三段冰海渐层（顶缘 `#ffffff` → 中段 `#dcf7ff` → 下段 `#97e4f8` → 基线微回弹 `#ccf6ff`）；
   - **蚀刻描边**：极细 `0.85px` 亮冰白边（`rgba(240, 253, 255, 0.78)`）叠加内侧微弱水膜高光；
   - **轻量化发光滤镜**：仅使用 1 组低半径 `feGaussianBlur`（`stdDeviation="3.5"` + 青色泛光合成，限定在 `<defs>` 的轻量 `filterUnits="userSpaceOnUse"` 区域，不叠加多层高耗时模糊）。
3. **非均匀宽度光丝环带（Calligraphic Tapered Ribbons）**：
   - 严禁使用等宽 `stroke` 画椭圆！两条穿插环带必须绘制为**闭合变宽路径**（最细处收尖至 `0.6px`，弧顶/右弯受光面展开至 `3.5–5px` 并附冰青至透明线性渐变），才能复现原图如液态水流在深海中划过的轻盈张力。
4. **`i` 顶折射水珠球（Hero Droplet）**：
   - 位于 dotless `ı` 上方精确焦位，由 5 个矢量图元复合而成：外层柔和青晕（`radialGradient`）+ 半透明球体暗核与亮青边缘（模拟菲涅耳折射）+ 左上锐利月牙主高光 + 1 颗纯白反光针点 + 右下暖青内焦散反光弧，上方配 3–4 颗向上飘散的极细微沫。
5. **克制生命感微动效（对齐标题页活水氛围）**：
   - **左四芒星**：`5.6s ease-in-out` 极缓亮度与细微尺度脉动（`scale(0.95 → 1.05)`，轴心锚定星核）；
   - **`i` 顶水珠**：`4.8s ease-in-out` 微弱折射晕呼吸 + 顶部微沫缓慢浮升循环；
   - **环带流光**：在前景光丝上叠加一条低透明度的纯白细扫光路径，以 `stroke-dasharray / stroke-dashoffset` 每 `9s` 极缓滑过一次（绝不变成跑马灯，速度需如水面缓慢掠过的焦散光斑）；
   - **周边玻璃泡**：3 枚中号水珠各自以错峰周期（`6.4s / 7.8s / 8.6s`）做 `±2.5px` 微浮；
   - **动效减弱模式**：在 `@media (prefers-reduced-motion: reduce)` 与 `.stage[data-reduced-motion]` 下，所有 SVG 内部动效全部暂停于构图最均衡的静止帧。

### 1.3 嫁接架构与文件清单

- **新增模块**：`prototype/js/brand-logo.js`
  - 导出 `renderBrandLogo({ idPrefix = 'lutie-logo', variant = 'hero', className = 'title__logo' } = {})`：
    - `idPrefix` 确保所有 `<linearGradient>` / `<radialGradient>` / `<filter>` ID 具备实例隔离（防止未来同时渲染多个 Logo 时 `url(#...)` 冲突）；
    - `variant: 'hero'`（完整动态标题版：含星芒、双光环、悬浮泡、副标）与 `variant: 'mark'`（精简徽标版：仅 `Lutie` + 水珠，预留给加载/终局/关于页复用）；
    - 根节点带 `role="img"` 与 `aria-label="Lutie · 光与水的孩子"`（并含 `<title>`）。
- **改造文件**：
  - [`prototype/js/title.js`](../../prototype/js/title.js#L6)：移除 `LOGO_URL` 图片常量与 `<img class="title__logo">`，改由 `renderBrandLogo()` 注入 `.title__brand`；
  - [`prototype/css/title.css`](../../prototype/css/title.css#L131-L158)：新增 SVG 分层微动效关键帧与 `.stage[data-reduced-motion]` / `prefers-reduced-motion` 降级规则；
  - [`tests/passage-smoke.mjs:69-74`](../../tests/passage-smoke.mjs#L69-L74)：将 Logo 就绪检测从 `logo?.complete && logo.naturalWidth > 0` 更新为 SVG 实测可见断言：
    ```js
    const rect = logo?.getBoundingClientRect();
    return Boolean(rect && rect.width > 200 && rect.height > 80 && logo.querySelectorAll('path').length >= 10)
      && video && video.readyState >= 2;
    ```
  - **资产清理**：验证通过后移除 `references/game-hud/title/title-logo.png` 的运行时引用（可将其移至 `docs/references/` 或删除，避免 `dist/assets/` 继续打包无用的 `403.5 KB` 位图）。
- **1:1 复刻验收硬标准**：
  - 验收阶段将矢量 Logo 渲染于 `1653×753` 透明画布，与原 `title-logo.png` 做叠图对比：`Lutie` 五字母外轮廓包围盒、`i` 顶水珠中心、左四芒星核、中线四芒星及 `光 与 水 的 孩 子` 基线位置误差须控制在 **≤ 3px（在 `688px` 展示宽度下 ≤ 1.5px）**，且在深海暗背景上清晰通透、无锯齿、无发灰。

---

## 二、 剧场对话控制栏与回看卷重构（按成熟 AVG 习惯重设）

### 2.1 现状勘探与病灶诊断

对照实机截图（客厅对话右上角 `回看` / `AUTO`）与源码勘探（[`prototype/index.html:405-440`](../../prototype/index.html#L405-L440)、[`prototype/css/theatre.css:929-940`](../../prototype/css/theatre.css#L929-L940)、[`prototype/css/shore.css:257-363`](../../prototype/css/shore.css#L257-L363)、[`prototype/js/theatre.js:33-68,694-756,801`](../../prototype/js/theatre.js#L740-L806)），暴露出 **5 项核心问题**：

1. **视觉简陋、脱离画风**：`.dialog-tools` 仅有 4 行应急样式——两个裸字 `回看` 与 `AUTO` 直接漂在对话框右上角（`right: 52px; top: 15px`），无图标、无底托、无精致分隔；在客厅暖木底色上仍写死冷青文字 `#c7dbdc` 与冷蓝投影 `#10232d`，格格不入。
2. **语言体系割裂**：左键中文 `回看`、右键全大写英文 `AUTO`，缺少统一的双语/图标语法。
3. **热区过小且极易误触跳句**：按钮仅 `padding: 3px 4px`，且位于 `#dialog` 内部点击推进区域之上；玩家稍偏 4px 点击即落入 `#dialog` 的捕获阶段推进监听器（`theatre.js:798-806`），直接误跳下一句。
4. **缺失关键 AVG 习惯功能**：
   - 缺少 **隐屏（Hide UI）**：玩家在客厅或水下想纯粹欣赏露缇动态立绘、光影或截图时无法收起对话框；
   - 缺少 **剧场内快捷存档入口**：想在关键选项（如第 3 幕分支选择）前存档，必须先抬头去找右上角设置齿轮 → 点开观察舱设置 → 再点第 4 颗泡「存档」，动线绕远；
   - 缺少快捷键（`L` 回看 / `A` 自动 / `H` 隐屏 / `S` 存档）与 `AUTO` 激活后的视觉节奏提示。
5. **回看浮层（`.dialog-backlog`）同样粗糙**：原生 `<dialog>` 仅套了一个 `rgba(5,27,39,.97)` 暗黑方框与带下划线的「关闭」文字，缺少说话人色标层次、羽化滚动与岸上/水下色温呼应。

### 2.2 AVG 功能矩阵与克制设计决策

严格遵循「成熟叙事 AVG 操作习惯 × *Lutie* 极简光学留白」原则，精简固化为 **4 枚高价值控制键**（横向排布，中间以 `1px × 10px` 极细竖线分隔）：

| 顺序 | 主标签 | 14px 纤细单线图标 | 快捷键 / 触发 | 行为与状态规格 |
| :---: | :---: | :--- | :--- | :--- |
| **1** | **回看** | 卷轴 / 对话历史线框 | `L` / 对话框滚轮上滚 | 打开精修版「本场回看卷」；打开期间自动暂停 `AUTO`；`Esc` / 点击遮罩 / 再按 `L` 关闭并归还焦点 |
| **2** | **自动** | 柔和双涟漪 / 播放圆环 | `A` | 切换 `auto` 状态；激活态呈现薄荷（水下）/ 暖金（岸上）微光 + **底沿极细停留进度条**（与设置页 `dwellMs` 实时同步）；手动翻页或进入选项自动让权暂停 |
| **3** | **隐屏** | 轻掩之眼（Eye-off） | `H` / 舞台右键（剧场态） | 切换 `stage.dataset.hudHidden = 'true'`；平滑隐去 `#dialog`、`#choices`、角标与右上入口泡，纯净展示露缇与房间；**任意点击 / 右键 / `H` / `Space` / `Esc` 仅恢复界面、绝不触发 `next()` 跳句** |
| **4** | **存档** | 留影相框 / 菱星胶囊 | `S` | 以 **`SAVE` 模式**直开全新「观测留影簿」（§3），期间自动暂停 `AUTO`；存完关闭后无损回到当前句继续阅读 |

> **刻意克制项（为什么不放独立 `SKIP / 快进` 按钮）**：
> 本作单季剧场仅 6–10 幕短切片，且下一阶段将接入实时 LLM 动态生成正文，几乎没有传统长篇 Galgame 数小时重复共通线的快进需求；显眼的 `SKIP` 按钮极易让玩家误点跳过一次性分支演出。当前点击对话框或按 `Space / →` 已支持即时显全当前句（`revealAll()`），已完全覆盖轻度加速阅读需求；若未来多周目重放需要快进，优先在「记忆回放（`data-memory-replay`）」头部提供，不污染正常演出对话框。

### 2.3 空间锚点与零回归视觉规范

#### 锚点决策：**对话框底沿右下外挂光学微轨（Bottom-Right Docked Micro-Rail）**

经精确核对舞台 `1820×1024` 坐标与既有测试约束：
- **水下观察窗 `#dialog`**：`top: 752px; height: 128px`（底边在 `y = 880px`，下方距底框仍有 **`144px`** 净空）；
- **岸上房间 `#dialog`**：`top: 750px; height: 164px`（底边在 `y = 914px`，下方距底沿仍有 **`110px`** 净空）。

将 `.dialog-tools` 从原本挤在对话框右上内角的 `top: 15px; right: 52px`，整体迁至**对话框正下方右侧紧贴外挂**：
- **岸上定位**：`position: absolute; right: 26px; bottom: -36px;`（与 `.shore-frame` 右下弧角齐平收束，下缘仅至 `y = 950px`，视觉稳重且底部留白充裕）；
- **水下定位**：`position: absolute; right: 44px; bottom: -34px;`（居中于对话框底沿与观察窗铜底框之间）；
- **四大硬收益**：
  1. **100% 保护 `agent-presence-smoke.mjs:193-208`**：`#dialog` 自身宽高与 `#whisper` / `.presence-inline`（`59px, 55px`）零改动；
  2. **100% 杜绝遮挡正文与续行菱形星（`.w-dialog__next`）**；
  3. **100% 杜绝误触推进**：工具轨位于正文区外部，且绑定 `stopPropagation`，玩家点击容错率大幅提升；
  4. **贴合 AVG 阅读视线终点**：人眼从左上名牌扫到右下句尾，目光自然下移 20px 即达控制轨，绝不干扰露缇立绘。

#### 双环境自适应材质（无 `backdrop-filter: blur()`）
- **外轨容器（`.dialog-tools`）**：
  - 圆润低矮胶囊微轨：`height: 30px; padding: 0 6px; border-radius: 999px; display: inline-flex; align-items: center; gap: 2px;`
  - **水下色温**：`background: linear-gradient(180deg, rgba(8, 22, 36, 0.72), rgba(4, 14, 24, 0.84)); border: 1px solid rgba(176, 228, 242, 0.20); box-shadow: inset 0 1px 0 rgba(216, 246, 255, 0.14), 0 4px 12px rgba(2, 10, 18, 0.42);`
  - **岸上色温（跟随 `shore.css` 房间光色变量）**：`background: linear-gradient(180deg, color-mix(in srgb, var(--room-ink) 78%, transparent), color-mix(in srgb, var(--room-deep) 88%, transparent)); border: 1px solid rgba(var(--room-light), 0.24); box-shadow: inset 0 1px 0 rgba(var(--room-light), 0.18), 0 4px 12px rgba(10, 7, 5, 0.44);`（客厅自动呈现温润暗胡桃木 + 暖杏微光，培育区/浅滩自动切为清冷海青！）
  - **静息退隐与悬停浮现**：平时 `opacity: 0.72` 温柔融于底缘；当鼠标悬停 `#dialog`、`.dialog-tools` 或 `AUTO` 处于开启态时，平滑提亮至 `opacity: 1`（`transition: opacity 0.28s var(--ease)`）。
- **单枚控制按钮（`.dialog-tools__btn`）**：
  - 舒适热区：`min-height: 24px; padding: 0 10px; border-radius: 999px; display: inline-flex; align-items: center; gap: 5px;`
  - 字体：`font: 400 12px/1 var(--font-label); letter-spacing: 0.14em;`（字重 `400`，彻底告别发虚细字）
  - 图标：`13×13px`，`stroke-width: 1.45`，圆头收笔，与 [`icons.js`](../../prototype/js/icons.js) 1.35–1.5px 单线视觉语汇一致；
  - 悬停态：柔和内浮填色（水下 `rgba(144, 226, 244, 0.12)` / 岸上 `rgba(var(--room-light), 0.14)`），文字提至 `#e8f6f8`（岸上 `#fff8ec`）；
  - **`AUTO` 激活态（`[data-dialog-auto][aria-pressed="true"]`）**：
    - 胶囊内嵌柔和光色背景（水下薄荷青 `rgba(126, 245, 220, 0.16)`、岸上暖金 `rgba(255, 206, 144, 0.18)`）与微亮指示圆点；
    - 底部内嵌 `1.5px` 极细进度光丝（`::after`），当对话进入 `is-ready` 且 `auto === true` 时以 `animation: auto-dwell var(--auto-dwell, 3000ms) linear 1 forwards` 匀速走满，直观呈现自动推进倒计时（低动效模式改为静稳亮条）。

### 2.4 隐屏模式（`HIDE`）与回看卷（`.dialog-backlog`）嫁接规格

1. **隐屏模式状态机（[`prototype/js/theatre.js`](../../prototype/js/theatre.js)）**：
   - 新增内部状态 `hudHidden = false` 与函数 `setHudHidden(on)`：
     - 仅在 `['act', 'choice'].includes(phase) && !replay && !backlog.open && L.store.get('mode') === 'observe'` 时允许置为 `true`；
     - 写入 `stage.dataset.hudHidden = on ? 'true' : ''`（或 `toggleAttribute('data-hud-hidden', on)`）；
     - 隐屏期间自动暂停 `AUTO` 计时（`scheduleAuto` 判断 `!hudHidden`）；
     - 离开 `observe`、进入 `settle` / `idle`、打开弹窗时自动复位 `hudHidden = false`。
   - **安全恢复拦截（防误跳句关键！）**：
     - 在 `stage` 上注册捕获阶段 `pointerdown` / `click` / `contextmenu` 及 `window` `keydown`：当 `hudHidden === true` 时，**立即 `e.preventDefault(); e.stopImmediatePropagation(); setHudHidden(false);`**，保证玩家轻点屏幕任何位置或按任意恢复键只会优雅亮回对话框，**绝对不会把未读完的台词推进跳过**！
   - **视觉隐藏清单（`theatre.css`）**：
     - `.stage[data-hud-hidden]` 同步将 `#dialog`、`#choices`、`.shore-head` / `.w-env` / `.w-cycle` / `#sysEntry` / `.entry` 平滑 `opacity: 0; pointer-events: none; transition: opacity 0.28s var(--ease);`（注意不改 `#dialog` 布局尺寸，且对 `.glass` 节点沿用子层淡出规范）。
2. **本场回看卷升级（`.dialog-backlog`）**：
   - 保留语义化 `<dialog class="dialog-backlog">` 与内部 `.dialog-backlog__lines`（保持既有 DOM 选择器兼容），视觉升级为**居中深海/暖室双态光学阅读卷**（`width: min(640px, 82vw); padding: 0; border-radius: 22px; overflow: hidden;`）：
     - 顶部卷首栏：左侧 `本场回看`（文楷 `19px`，色值 `#dceef2`）+ 英文微标 `DIALOGUE LOG` + 当前场景名（如 `客厅 · 第 02 年`）；右侧精致圆角关闭键（带 `×` 图标与 `Esc` 提示）；
     - 正文卷区：每条记录展示 **左侧色标竖线 + 说话人徽签**（`LUTIE` 冰青水滴、`YUMA` 暖杏、`YUMA · 独白` 淡灰青斜体、`已选回应` 柔金细框胶囊）+ `16.5px / 1.78` 宋体对白；
     - 顶部/底部随滚动动态添加羽化遮罩（复用 `system.css` 同款 `mask-image` 算法，极细 `3px` 滚动条）；
     - 支持点击 `::backdrop` 外部区域直接关闭（监听 `dialog` `click` 判断 `e.target === backlog`）。
3. **快捷键与冲突防护（[`prototype/js/theatre.js:694-709`](../../prototype/js/theatre.js#L694-L709)）**：
   - 在 `onKey`（已保证 `!backlog.open && stage.dataset.title !== 'open' && !stage.hasAttribute('data-modal') && phase !== 'idle' && mode === 'observe'` 且焦点不在输入控件内）新增：
     - `l` / `L` → 切换回看卷 `openBacklog()`（仅 `act` / `choice` 非重放态）；
     - `a` / `A` → 切换 `setAuto(!auto)`；
     - `h` / `H` → 切换 `setHudHidden(!hudHidden)`；
     - `s` / `S` → 唤起观测留影簿 `L.SaveFolio?.open('save')`（仅 `act` / `choice` 非重放态）；
   - 同步更新 [`src/ui/system/SystemPanel.vue:14`](../../src/ui/system/SystemPanel.vue#L14) 的 `交互按键 CONTROLS` 速览表，补入 `L 回看对话`、`A 自动推进`、`H 隐藏界面`、`S 快速存档`。
4. **Koma Sound 音效挂载（[`src/audio/lutie-bridge.ts`](../../src/audio/lutie-bridge.ts)）**：
   - 将 `.dialog-tools button` 与 `.dialog-backlog button` 加入 `gelControl`（或独立轻量点击触发 `ui.gel.down`），让每次切 `AUTO`、开回看、隐屏都有轻柔清透的水膜触感回馈。

---

## 三、 存档 / 读档界面彻底重构（告别“简陋终端” → 深湾观测留影簿）

### 3.1 现状勘探与病灶诊断

实勘 [`src/ui/system/SavePage.vue`](https://github.com/hasheeper/project-lutie/blob/dc29d47022a8e93999d02530aca47051ffba643a/src/ui/system/SavePage.vue)、[`prototype/css/system.css:436-455`](../../prototype/css/system.css#L436-L455)、[`src/browser/store-v3.ts`](../../src/browser/store-v3.ts) 与 [`prototype/js/title.js:85,203-211`](../../prototype/js/title.js#L203-L211)，现有存档界面呈现明显“半成品终端清单”感，原因有 5 点：

1. **视觉形态过于简陋**：7 条记录（当前进度 + 自动槽 + 6 个手动槽）全部堆叠为 45px 高的纯文本 `.sys-line` 行，和旁边的「AI 供应商列表」共用完全相同的表单样式，既无场景缩略画面、也无露缇记忆摘录，一眼就像调试终端输出。
2. **窄容器承载过载**：`#sheet` 的 `.sheet__pages` 有效内容区仅 `626×436px`，硬塞入自动记录开关 + 当前进度 + 自动槽 + 6 个手动槽 + 备份导入导出 + 重置/清空，被迫长距离滚动，视觉局促。
3. **缺少 AVG 必备的 `SAVE / LOAD` 模式隔离**：每行右侧并排挤着 `[覆盖] [读取] [删除]` 三个长得几乎一模一样的小胶囊，玩家想读档时极易误点覆盖，交互心智负担重。
4. **入口定位错位**：玩家在标题页点击「读取存档（`LOAD OBSERVATION`）」，弹出的竟然是标题写着「`SYSTEM 观察舱设置`」的液膜设置页，仪式感完全断裂。
5. **底层元数据两个隐性缺口**：
   - [`SavePage.vue:64,72`](https://github.com/hasheeper/project-lutie/blob/dc29d47022a8e93999d02530aca47051ffba643a/src/ui/system/SavePage.vue#L64-L72) 直接输出了「`快照 N 段`」硬数值，违背全站去数值化铁律；
   - [`store-v3.ts:14`](../../src/browser/store-v3.ts#L14) 的 `locationKey` 取 `run.turn?.outing?.dest ?? run.turn?.target ?? 'pool'`，当玩家在特殊剧情（`bud_insight` / `core_reunion`）保存时，该值无法命中 [`sceneArt`](../../prototype/js/scene-backgrounds.js#L1-L12)，直接用来配缩略图会出现裂图！

### 3.2 信息架构定案：**独立全幅「观测留影簿 `#saveFolio`」+ 设置页精炼桥接**

为兼顾 **AVG 视觉仪式感** 与 **既有 `#sheet` 5 泡结构零破坏**，采用「**独立留影画廊 + 设置页轻管理**」双入口统一数据源架构：

```
入口 1 · 标题页「读取存档」 ──────┐
入口 2 · 剧场底栏「存档 (S)」 ────┼──▶ 全幅居中「观测留影簿 #saveFolio」（Vue 组件，独立覆盖层）
入口 3 · 设置页「打开留影簿」 ────┘       · 专属 SAVE / LOAD 双模式切换
                                          · 1 张宽幅自动档横卡 + 6 张实景电影胶片槽位卡（2×3）
                                          · 实景缩略图 + 记忆原话摘录 + 玩家手写便签 + 去数值化生态印记

设置页 `#sheet` 第 4 泡「存档 SAVE」──▶ 精简清透、一屏完整显示、彻底告别 7 行终端列表：
                                          1. 顶部 1 张「当前观测留影预览卡」（实景缩略图 + 当前摘录 + [立即保存] + [打开留影簿] 主 CTA）
                                          2. `自动记录` 液态双叶开关（保持 100% 兼容 `smoke.mjs`）
                                          3. 紧凑底栏：`导出全部备份` / `导入备份` / `重置本轮` / `清空全部记录`
```

> **为什么不硬塞在 `#sheet` 的 `626×436px` 窄列里？**
> `#sheet` 的核心美学是「右侧让出半屏给露缇陪伴 + 左侧柔和液膜承载 5–7 行设置项」；一旦往 626px 宽的盒子里硬塞 6 张带缩略图、记忆金句与时间戳的 AVG 存档卡，要么缩略图小成邮票看不清房间，要么被迫长滚两屏失去总览感。拆为独立 `#saveFolio`（`1180×720px` 居中光学板）后：标题页「读取存档」不再冒出「观察舱设置」标题，剧场内按 `S` 也能一秒呼出真正体面的 AVG 存读档界面，而 `#sheet` 存档页瞬间恢复一屏舒朗的呼吸感！

### 3.3 全幅「观测留影簿（`#saveFolio`）」视觉与交互规格

#### 1. 整体画幅与材质语言（博物馆相册 × 深湾静置底片，绝非终端！）
- **画幅与定位**：挂载在 `#stage` 内独立层 `<section id="saveFolio" class="save-folio" role="dialog" aria-modal="true" aria-label="观测留影簿" hidden></section>`（`z-index: 12`，高于 `#titleScreen` 的 `11` 且低于 `#actionConfirm` 确认弹窗，确保标题页打开与二次确认弹窗层序完全正确！）。
- **背景压暗**：纯深海渐变遮罩 `radial-gradient(88% 82% at 50% 44%, rgba(3, 18, 30, 0.72), rgba(2, 10, 18, 0.88))`（**零 `backdrop-filter: blur()`**），隐约透出背后的深海窗口或客厅暖影。
- **主体光学板（`1180×716px` 居中）**：
  - 复用 [`ConsoleOptics.bakePlate`](../../prototype/js/confirm.js#L34-L54) 静态烘焙一层大圆角深海光学玻璃底板（柔和顶角反光 + 极细 1px 冰青内倒角，**严禁扫描线、严禁网格刻度、严禁终端直角框**），配色直接继承 [`ui-material-typography-calibration-spec.md`](ui-material-typography-calibration-spec.md) L1 吸光背板。

#### 2. 顶部栏（Header · 高度 `74px`）
- **左侧标题**：文楷 / 宋体主标 **`观测留影簿`**（`24px`, `#d8ecf0`）+ 英文副标 `OBSERVATION FOLIO`（`9.5px`, `letter-spacing: 0.32em`, `#88aebc`）。
- **中央模式切换（AVG 防误触核心！）**：
  - 精致双段光学凹槽胶囊（复用 L2 凹槽语言）：
    - **`存入留影 · SAVE`**（薄荷青指示点；从标题页进入时若无活跃游玩态则禁用或隐藏，仅保留 `LOAD` 聚焦态，避免玩家在主菜单误存空档）；
    - **`读取留影 · LOAD`**（冰青指示点；标题页「读取存档」默认直入此态）。
  - 切换模式时，下方所有卡片的动作语义与悬停光色实时平滑切换，**整张卡片只响应当前模式对应的唯一主动作**！
- **右侧**：一行低对比温和说明「`读取旧留影时，静置柜与历代档案自动合并保留`」+ 圆形纤细关闭键（`Esc`）。

#### 3. 自动记录精装横条（Featured Auto-Save Strip · 高度 `92px`）
- 置于 6 槽网格正上方，视觉上像夹在相册扉页的**「此刻自动留影」**：
  - 左侧：`128×72px`（16:9）当前实景缩略窗（嵌于极细暗凹槽框内，左下角压极小 `AUTO` 标）；
  - 中部：第 X 轮 · `CYCLE 0X` · 阶段名（如 `拟态期`）· 地点名（如 `客厅`）+ 季候名 + 暖纸墨摘录一句；
  - 右侧：自动记录状态指示（`自动记录 · 开启 / 已暂停`）+ 时间戳 + 唯一情境主按钮（`SAVE` 模式显示 **`[ 更新此刻自动档 ]`**；`LOAD` 模式显示 **`[ 读取自动档 ]`**）。
  - 若存在 `snapshot.corrupt !== null` 损坏自动档，此区域平滑切换为琥珀色提示条，提供「导出原始损坏数据」与「忽略并开启新观测」。

#### 4. 六槽实景胶片卡网格（2 列 × 3 行 · 每卡 `542×148px`，间距 `16px`）
```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ┌──────────────────────┐  01 · 第 1 轮 · 客厅                  [✎]  [×]    │
│ │                      │  低空雾季 · 觉知期                                 │
│ │   16:9 实景缩略窗     │  「玻璃那边，是你。这边，是……？」                  │
│ │   (192 × 114px)      │  [玩家可选手写便签，如有则浅青斜体显示]              │
│ │             CYCLE 04 │  ● 凝润充盈  ✦ 心智已启   OFFLINE    12/07 17:30   │
│ └──────────────────────┘                                                    │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **左侧实景缩略窗（`192×114px`，16:9 胶片窗）**：
  - 内嵌于微陷暗窗槽（`border-radius: 12px; border: 1px solid rgba(176, 228, 242, 0.16); overflow: hidden;`）；
  - 显示该槽保存时刻对应的**房间 / 观测窗 / 外出地实景缩略图**（复用已预热的 `~18 KB` WebP 缓存）；
  - 底部压一层极轻暗晕渐变，右下角印刷精致的 `CYCLE 04` 光学暗印，左上角以微弱半透胶片号标出 `01`..`06`。
- **右侧手账信息区**：
  1. **顶行（定位标）**：`第 1 轮 · 客厅`（`12px`, `#88aebc`）+ 右上角仅在悬停/聚焦时柔和浮现两枚极小无框微图标按钮：**便签编辑（铅笔）** 与 **删除（`×`，危险暖红，仍走二次确认）**——平时隐退，绝不喧宾夺主；
  2. **第二行（季候主标）**：文楷 `18px`（`#d8ecf0`）`低空雾季` + 低调阶段副标 `· 觉知期`（`12.5px`, `#94b9c6`）；
  3. **第三行（记忆原话摘录 — 卡片灵魂）**：`14px` 宋体暖纸墨 `#d8d0be`，单行优雅省略号，优先展示保存那一刻屏幕上的台词或最近一段快照金句（如 `「玻璃那边，是你。这边，是……？」`）；若玩家自定义了便签，则以柔和冰青标签展示便签，辨识分支一目了然！
  4. **底行（去数值化生态印记 + 时间戳）**：
     - 凝润定性微滴（`brim` 澄蓝 / `steady` 浅青 / `parched` 淡琥珀 / `critical` 柔红，仅用 1 枚 `6px` 色点 + 2 字词如 `充盈` / `干涩`，**严禁数字**）；
     - 认知里程微星（若已有觉醒心智，亮 1 枚纤细四芒星 `✦`；否则显示当前所处切片阶段词如 `相处中 / 观测窗 / 结算前`）；
     - 驱动模式微标（`OFFLINE` / `AI`）+ 等宽时间 `12/07 17:30`（`tabular-nums`）。
- **整卡交互与微反馈**：
  - **`SAVE` 模式下**：
    - 有档卡悬停：外沿亮起柔和薄荷青边（`rgba(148, 236, 218, 0.38)`），缩略图轻微放大 `scale(1.03)`，缩略图右下角浮出极克制的引导签「`覆盖此留影`」；点击整卡弹 `L.Confirm`（展示旧档与当前进度摘要对比）确认覆盖；
    - 空槽卡（**未曝光底片样式**）：深海暗凹槽底 + 四角极细光学取景角标 + 左侧暗银水滴菱星水印 + 右侧「`04 · 空白留影位` / `轻点将此刻画面封存至此`」；悬停亮起柔和薄荷青光丝，点击经 `L.Confirm` 一键写入。
  - **`LOAD` 模式下**：
    - 有档卡悬停：外沿亮起冰海青边（`rgba(166, 228, 248, 0.42)`），缩略图轻微放大 `scale(1.03)`，右下角浮出引导签「`回到这一刻`」；点击整卡经 `L.Confirm` 确认并无缝载入、关闭留影簿与标题页；
    - 空槽卡：静默低对比（`opacity: 0.46; cursor: default`），显示「`04 · 尚未封存`」，不可点击。
- **底部轻量工具栏（Footer · 高度 `48px`）**：
  - 左侧：单行实时状态回执（替代原 `.sys-message` 裸段落）；
  - 右侧：两枚低调细线胶囊 **`导出备份 (.json)`** 与 **`导入备份`**（保持与 `store-v3.ts` 完整校验和剥离 API Key 逻辑）。

### 3.4 数据层与静态构建零重复嫁接规格

#### 1. `src/browser/store-v3.ts` 向后兼容元数据升级
在 [`src/browser/store-v3.ts`](../../src/browser/store-v3.ts#L10-L34) 中增强 `Slot` 与 `metadata()`，**100% 保持旧存档与旧备份 JSON 无损读取**（`decodeSlots` 始终由 `slot.state` 动态重算 `meta`，并把 `note` 设为可选字段）：

```ts
// 安全解析实景画面键：避免 bud_insight / core_reunion 导致缩略图裂图
const VALID_ART_KEYS = new Set([
  'pool', 'bedroom', 'wetdeck', 'office', 'living', 'dining', 'support', 'street', 'shoal', 'institute',
]);

function resolveLocationKey(run: RunV3): string {
  const loc = run.turn?.script?.location;
  const fromLoc = loc?.kind === 'room' ? loc.room : loc?.kind === 'outing' ? loc.dest : loc?.kind === 'window' ? 'pool' : undefined;
  const raw = fromLoc ?? run.turn?.outing?.dest ?? run.turn?.target ?? 'pool';
  return VALID_ART_KEYS.has(raw) ? raw : 'pool';
}

function resolveExcerpt(run: RunV3): string {
  // 1) 若正在剧场台词中，优先摘录当前正在读的那一句
  const turn = run.turn;
  if (run.phase === 'theatre' && turn?.script) {
    const line = turn.script.beats?.[turn.beat]?.text;
    if (typeof line === 'string' && line.trim()) return line.trim().slice(0, 34);
  }
  // 2) 其次取最近一段记忆快照原话
  const lastQuote = run.snapshots.at(-1)?.quote;
  if (lastQuote?.trim()) return lastQuote.trim().slice(0, 34);
  // 3) 兜底取当前季候首句氛围短语（避免空档一片空白）
  return run.seasonBrief.summary.split('，', 1)[0].replace(/。?$/, '。');
}
```

- `metadata({ run }, mode)` 在保留既有 `runIndex / cycle / slice / seasonTitle / locationKey / snapshotCount / mode`（保证所有旧单测字段零破坏！）的基础上，新增派生字段：
  - `excerpt: string`（记忆原话 / 当前句摘录）
  - `phase: RunV3['phase']`（供 UI 映射自然中文状态词：`观测中 / 准备出行 / 房间相处 / 季末结算 / 认知连线 / 终局`）
  - `hydKind: 'critical' | 'parched' | 'steady' | 'brim'`（调用 `hydBand(run.vitals)`，驱动去数值化凝润色点）
  - `hasMind: boolean`（`Object.values(run.web.nodes).some(n => n.alive && n.isMind)`，驱动认知微星印记）
- `Slot` 类型新增可选 `note?: string`（最多 28 字，保存/导入时做字符串截断清理，缺失时视作 `''`），在 `createGame()` 暴露：
  - `setSlotNote(id: string, note: string): boolean`（仅更新该槽便签并持久化 `lutie.game.slots.v3`，不覆盖游戏进度与原 `savedAt`）。

#### 2. 场景缩略图零重复打包桥接（守住 `vite.config.js` `static-panel` 隔离！）
1. 在 [`prototype/js/console-map.js`](../../prototype/js/console-map.js#L558) 公开现有缓存读取方法 `thumbUrl(roomKey)`（复用已有的 `warmThumb` 540×310 WebP 缓存，未命中则回退 `sceneArt[roomKey] ?? sceneArt.pool`）；
2. 在 [`prototype/js/system.js`](../../prototype/js/system.js#L87-L95) 中向 `SystemHost` 注入轻接口：
   ```ts
   // src/ui/system/host.ts 新增：
   resolveScene(locationKey: string): { src: string; place: string };
   openSaveFolio(initialMode?: 'save' | 'load', options?: { fromTitle?: boolean }): void;
   ```
   其中 `src` 来自 `L.ConsoleMap?.thumbUrl?.(key) ?? sceneArt[key] ?? sceneArt.pool`，`place` 来自 [`placeNames`](../../prototype/js/scene-backgrounds.js#L13-L14)；
3. 这样 `src/ui/system/SaveFolio.vue` 与 `src/ui/system/SavePage.vue` **零静态图片 import**，`vite build --mode static-panel` 产物仍保持 `~150 KB` 极轻体积，零重复 PNG 拷贝！

#### 3. 挂载方式与跨入口联动
- **新增 Vue 组件**：`src/ui/system/SaveFolio.vue`（复用 `mount.ts` 同套 Vue 运行时，导出 `mountSaveFolio(el, host)`，与 `SystemPanel` 共享单一 `system-panel.js` 打包产物，零额外框架体积！）+ `prototype/css/save-folio.css`（并在 `prototype/index.html` 引入）。
- **全局服务接口**：在 `prototype/js/system.js` 挂载 `L.SaveFolio = { open(mode, opts), close(), isOpen() }`：
  - **标题页联动**（[`prototype/js/title.js:203-211`](../../prototype/js/title.js#L203-L211)）：
    - 点击「读取存档（`action === 'load'`）」改为直接调用 `L.SaveFolio.open('load', { fromTitle: true })`（标题页保持背后静默，关闭留影簿时直接回到标题页；成功读取某个槽位后调用 `L.Title.close({ instant: true })` 进入对应观察窗或陆上场景！）；
    - 点击「观察舱设置（`action === 'system'`）」保持打开 `#sheet`（默认音频/设置页）。
  - **剧场工具栏联动**（§2）：点击「存档」或按 `S` 调用 `L.SaveFolio.open('save')`（可切 `LOAD`）。
  - **设置页 `SavePage.vue` 精简重排**：
    - 彻底移除原本 7 行 `.sys-line` 槽位列表；
    - 保留顶部「自动记录」液态双叶开关（`pages.ts` 已定义，继续 100% 兼容 `tests/smoke.mjs:165-186`）；
    - 渲染 1 张精美的「当前进度留影横卡」（带 16:9 实景缩略窗、当前季候与记忆摘录、`[立即保存]` + 主按钮 **`[ 打开观测留影簿 ]`**）；
    - 下方紧凑两行收口：`导出全部备份 / 导入备份` 与 `重置本轮 / 清空全部记录`。
  - **同步更新测试契约**：
    - [`tests/koma-sound-game.mjs:206-207`](../../tests/koma-sound-game.mjs#L206-L207)：点击 `[data-title-action="load"]` 后，改为验证 `#saveFolio` 留影簿已以 `LOAD` 模式打开、6 槽位网格可见且无 `backdrop-filter: blur`，随后关闭留影簿再经 `[data-title-action="system"]` 验证音频设置持久化恢复；
    - 新增 `tests/save-slots.test.mjs` 单测：覆盖 `setSlotNote`、富元数据派生（`excerpt` / `hydKind` / `hasMind`）、`bud_insight`/`core_reunion` 安全回退 `'pool'`，以及旧版 v3 备份无 `note` 字段的无损导入。

---

## 四、 分批实施顺序与文件改动矩阵

建议按 **3 个独立可回滚提交**落地，每批单独构建并跑通全量验证，最后统一做双分辨率实机截图走查：

| 批次 | 主题 | 新增 / 修改文件 | 关键验证点 |
| :---: | :--- | :--- | :--- |
| **Batch 1** | **标题 Logo 数字矢量复刻化** | **新增**：`prototype/js/brand-logo.js`<br>**修改**：`prototype/js/title.js`、`prototype/css/title.css`、`tests/passage-smoke.mjs`<br>**清理**：移出/归档 `references/game-hud/title/title-logo.png` | ① 与原 PNG 叠图对比偏差 ≤ 3px；② `1600×900` & `1280×720` 清晰无锯齿、离线断网字形零变化；③ `prefers-reduced-motion` 静帧冻结；④ `npm run smoke` 18/18 PASS |
| **Batch 2** | **AVG 对话控制栏、隐屏模式与回看卷升级** | **修改**：`prototype/index.html`、`prototype/css/theatre.css`、`prototype/css/shore.css`、`prototype/js/theatre.js`、`src/audio/lutie-bridge.ts`、`src/ui/system/SystemPanel.vue` | ① 水下与客厅/培育区双色温适配；② `AUTO` 进度条、`HIDE` 隐屏防误跳句、`LOG` 精修回看卷与 `L/A/H/S` 快捷键全通；③ `agent-presence-smoke.mjs` 对 `#dialog` 与 `59px/55px` 基线 0 回归 |
| **Batch 3** | **全幅「观测留影簿 `#saveFolio`」与设置页存档区重构** | **新增**：`src/ui/system/SaveFolio.vue`、`prototype/css/save-folio.css`<br>**修改**：`src/browser/store-v3.ts`、`src/ui/system/host.ts`、`src/ui/system/mount.ts`、`src/ui/system/SavePage.vue`、`prototype/js/console-map.js`、`prototype/js/system.js`、`prototype/js/title.js`、`prototype/css/system.css`、`prototype/index.html`、`tests/save-slots.test.mjs`、`tests/koma-sound-game.mjs` | ① 标题页「读取存档」/ 剧场「存档」/ 设置页「打开留影簿」三入口闭环；② `SAVE / LOAD` 双模式隔离 + 实景缩略图 + 摘录 + 便签编辑 + 零硬数值泄漏；③ `static-panel` 产物无重复 PNG；④ `#sheet` 与 `#saveFolio` 零 `backdrop-filter: blur` |

---

## 五、 最终全量验收标准（进入 LLM 接入阶段前门禁）

1. **自动化测试全绿**：
   - `npm test`（既有 143 项 + 新增 `save-slots` 富元数据与便签单测全绿）；
   - `npm run build`（`vue-tsc` + `tsc -p tsconfig.runtime.json` + `vite build --mode static-panel` + `vite build` 0 错，检查 `prototype/js/runtime/` 无多余图片文件）；
   - `node tests/koma-sound-audit.mjs`（23/23 PASS）；
   - `node tests/koma-sound-game.mjs`（`1600×900` & `1280×720` 0 浏览器错误、0 `backdrop-filter: blur`）；
   - `npm run smoke`（18/18 PASS，锁定文件 `git diff` 为空）。
2. **Playwright 双分辨率（`1600×900` & `1280×720`）人工视觉走查清单**：
   - **标题画面**：矢量动态 Logo 与原图神韵一致，星芒/水珠/光丝微动效克制通透；
   - **水下与岸上（客厅/培育区）剧场**：对话框底沿右侧 4 键微轨（`回看 / 自动 / 隐屏 / 存档`）对齐优雅、色温融入场景、不压台词、不遮露缇、隐屏纯净无残留、回看卷排版考究；
   - **全幅观测留影簿（`LOAD` 态 & `SAVE` 态）**：6 张 16:9 实景电影胶片卡与空槽未曝光底片质感统一，记忆摘录可读性舒适，去数值化干净彻底，**与 `#console` 终端气质完全拉开差距**；
   - **设置页「存档 SAVE」**：一屏完整呈现当前留影卡 + 自动记录液态开关 + 备份/重置区，无截断、无冗长终端列表。
