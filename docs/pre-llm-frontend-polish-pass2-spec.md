# Pre-LLM 前端终局精修（Pass 2）嫁接规格书
> **用途**：本文件是基于 Pass 1 前端收口（[pre-llm-frontend-final-closure-spec.md](./pre-llm-frontend-final-closure-spec.md)）实机验收结果撰写的二次精修嫁接规格，供接手执行的 AI 直接按文件、行号、契约与验收闸门落地。  
> **核心目标**：彻底根除残余的「**廉价塑料盒感**」与「**通用 Web Modal / SaaS 后台味**」，回归本作「深海液态光学玻璃 × 无框书卷印刷 × 暗银盐实体相纸」的原生视觉语汇，并根治主菜单音频与设置页背景隔离问题。  
> **五大改造范围**：
> 1. 观测留影簿（`#saveFolio`）：去塑料化、去 Web 网格盒子与药丸按钮、信息大瘦身；
> 2. 本场回看（`.dialog-backlog`）：去居中 Web 弹窗与 Markdown 竖线，重构为全幕无框剧场台本层；
> 3. 设置页「存档 SAVE」分栏（`SavePage.vue`）：去 Web 卡片与散落按钮群，完全融入 `#sheet` 原生无框水膜印刷体系；
> 4. 彻底根治「终端 BGM 抢占主菜单 BGM」老 Bug；
> 5. 主菜单接入「观察舱设置」改为虚化当前主菜单背景（不暴露观察窗与露蒂）。  
> **日期**：2026-12-07

---

## 0. Pass 1 验收结论总览

已完成自动化与视觉抽检（`npm test` 147/147 PASS、`npm run build` PASS、`npm run smoke` 18/18 PASS、逐张审阅 `test-results/frontend-closure/` 全部截图）：

| 模块 | 状态 | 验收结论 |
|---|---|---|
| 标题页矢量 Logo（`prototype/js/brand-logo.js`） | ✅ **通过** | 17 KB 纯 Bézier SVG，离线零字体依赖，与原 403 KB PNG 叠图几乎 1:1 贴合；`title-logo.png` 已移出运行时构建。 |
| 标题页循环视频（`references/game-hud/title/title-loop.{webm,mp4}`） | ✅ **通过** | 已用 RIFE v4.26 递归二分补帧至原生 60.00fps（342 帧 / 5.70s），去除了 30 个停顿重复帧并将 `title.js` 锁为 `playbackRate = 1`。 |
| AVG 剧场右下控制微轨 + 隐屏（`theatre.js` / `theatre.css` / `shore.css`） | ✅ **通过** | 右下外挂 4 键微轨（回看/自动/隐屏/存档）、`L/A/H/S` 与右键隐屏、客厅/观察窗双套配色均达标，未破坏 `#dialog` 基线。 |
| **观测留影簿（`SaveFolio.vue` + `save-folio.css` + `system.js`）** | ❌ **需 Pass 2 重构** | 99% 不透明哑光塑料板 + PAD 裁切 bug + 6 个圆角 Web 盒子 + 药丸按钮 + 小字过密（见 §1）。 |
| **本场回看（`.dialog-backlog`）** | ❌ **需 Pass 2 重构** | 居中圆角 Web 弹窗糊在露蒂脸上 + `[× Esc]` 命令面板药丸 + Markdown 左竖线引用块 + 中文伪斜体 + 底部对话框叠罗汉（见 §2）。 |
| **设置页「存档 SAVE」分栏（`SavePage.vue` + `system.css`）** | ❌ **需 Pass 2 重构** | 水膜面板里硬塞圆角 Web 卡片 + 6 个散落 HTML 描边按钮，与 `#sheet` 原生无框水膜印刷风格严重割裂（见 §3）。 |
| **主菜单 BGM 优先级与 `web_step` 态冲突** | ❌ **需 Pass 2 根治** | 存档处于 `web_step` 或主菜单进设置时，终端曲或观察窗曲抢占主菜单曲 `title-raindrop`（见 §4）。 |
| **主菜单 → 观察舱设置背景隔离** | ❌ **需 Pass 2 改造** | 主菜单点「观察舱设置」直接隐藏 `#titleScreen` 并露出活着的观察窗、露蒂与舱内 HUD（见 §5）。 |

---

## 1. 调整项一：观测留影簿（`#saveFolio`）去塑料化 + 去 Web 盒化 + 信息大瘦身

### 1.1 现状问题与精确代码病灶

1. **底板烤成了 99% 不透明哑光塑料板（`prototype/js/system.js:114-121`）**：
   - `bakeFolio()` 用了 `ratio: 1`（Retina 屏发糊）、`tint: ['rgba(26,55,64,.98)', 'rgba(13,37,48,.98)', 'rgba(8,26,36,.99)']`（几乎完全不透明），缺失 `centerClear`、`grainAlpha`、`drawInterior` 7px 内切折射光墙与 `glow` 高光。
   - 标杆对照：`prototype/js/console.js:184-219`（`getWingCanvas`）证明真光学玻璃需要 `ratio: 2` + `0.58~0.78` 深海通透吸收 + 中心更透 + 内切光墙 + 石英细颗粒。
2. **致命 CSS 几何覆盖压扁了 `PAD = 28px` 光学散射边（`prototype/css/save-folio.css:14`）**：
   - `ConsoleOptics.bakePlate()` 写入内联 `left: -28px; top: -28px; width: 1236px; height: 772px`，但 `save-folio.css:14` 的 `.folio-glass canvas { inset: 0; width: 100%; height: 100%; }` 把 1236×772 强行压缩塞进 1180×716，吞掉外散射并让高光边内缩变糊；外加 `.folio-plate` 自身叠加的 `border-radius: 46px; box-shadow`，形成生硬塑料壳外影。
3. **Web 便当盒（Bento Grid）× 塑料套盒 × 网页药丸按钮**：
   - 顶栏 `.folio-modes` 是典型的 Web/iOS 凹槽黑底胶囊 Segmented Control；
   - 中间 6 个槽位是 6 个不透明灰青圆角大盒子（`border-radius: 16px; rgba(40,69,78,.73)`），空槽位里再套 6 个凹陷渐变塑料小块（`radial-gradient(#1b3943, #0c242e)`）；
   - 右上 `×` 圆圈按钮、自动档 `[更新此刻自动档]`、底栏 `[导出备份 (.json)]` `[导入备份]` 全是通用 Web `border: 1px solid; border-radius: 99px` 描边药丸。
4. **小字信息过载（`src/ui/system/SaveFolio.vue:146-218`）**：
   - 顶栏塞入 `OBSERVATION FOLIO` + 22 字长说明句；自动档塞入 7 组碎字；实槽位 148px 高里塞入 6 层碎字（`9px` 到 `21px` 碎成 6 档，含 `第 1 轮`、`拟态期`、`相处中`、`OFFLINE`、压图 `CYCLE 02`）；空槽位序号写两遍且重复 6 遍 `轻点将此刻画面封存至此`。

---

### 1.2 新视觉与材质方案：「深海光学观片台（Quartz Light-Table）× 无框画册留影」

> **核心去塑料 & 去 Web 法则**：外层是 2× 通透深海光学石英板；内部**零圆角卡片盒子、零凹槽 Segmented Control、零网页药丸按钮**。以**实体暗银盐微镶边相片 + 无框书卷印刷排版 + 渐隐水光丝线交互**承载全部功能。

#### (A) 光学底板重烤配方（`prototype/js/system.js` → `bakeFolio()`）

1. **修复 CSS 压扁 Bug（`prototype/css/save-folio.css`）**：
   - 删除 `.folio-glass canvas` 上的 `inset: 0; width: 100%; height: 100%;`！
   - `.folio-glass` 仅写 `position: absolute; inset: 0; pointer-events: none; z-index: -1;`（不设 `overflow: hidden`）；canvas 挂 `class="optics-canvas"`，完全尊重 `ConsoleOptics.makeCanvas` 生成的 `left: -28px; top: -28px; width: 1236px; height: 772px`。
   - 删除 `.folio-plate` 上的 CSS `border-radius` 与 `box-shadow`（完全交由 `bakePlate` 绘制）。
2. **`bakeFolio()` 2× 真·深海光学石英板配方（零 `backdrop-filter: blur()`）**：
   ```js
   bakeFolio: () => {
     const w = 1180, h = 716;
     const outer = 'M50 6 Q590 3 1130 6 Q1174 7 1174 50 L1174 666 Q1174 709 1130 710 Q590 713 50 710 Q6 709 6 666 L6 50 Q6 7 50 6Z';
     const canvas = L.ConsoleOptics.bakePlate({
       w, h, ratio: 2, outer,
       tint: ['rgba(9, 32, 46, 0.78)', 'rgba(5, 20, 32, 0.74)', 'rgba(4, 16, 26, 0.84)'],
       centerClear: 0.08,
       grainAlpha: 0.02,
       drawInterior(ctx, cut) {
         const wall = ctx.createLinearGradient(0, 0, w, h);
         wall.addColorStop(0, 'rgba(196, 242, 252, 0.22)');
         wall.addColorStop(0.20, 'rgba(176, 232, 246, 0.05)');
         wall.addColorStop(0.55, 'transparent');
         wall.addColorStop(1, 'rgba(2, 12, 22, 0.44)');
         ctx.strokeStyle = wall;
         ctx.lineWidth = 14;
         ctx.stroke(cut);
         const glint = ctx.createLinearGradient(w * 0.14, 0, w * 0.34, h * 0.28);
         glint.addColorStop(0, 'rgba(194, 240, 252, 0.048)');
         glint.addColorStop(0.6, 'rgba(154, 224, 244, 0.014)');
         glint.addColorStop(1, 'rgba(154, 224, 244, 0)');
         ctx.fillStyle = glint;
         ctx.fill(cut);
       },
       uniformBevel: { inset: 7, thickness: 0.85, alphaTop: 0.26, alphaMid: 0.05, alphaBot: 0.15 },
       edgeAbsorb: 0.44, edgeWidth: 26, innerEdgeLight: 0.06, sheenAlpha: 0.055,
       shadow: [26, 0, 14, 0.48],
       rimWidth: 1.1, rimStops: [0.62, 0.30, 0.12, 0.22, 0.40], darkRimAlpha: 0.28,
       scatterWidth: 3.4, scatterStrength: 0.42,
       hotspots: [
         { x: 148, y: 6, r: 220, width: 1.5, alpha: 0.68, glow: 0.14 },
         { x: 1060, y: 710, r: 150, width: 1.15, alpha: 0.38, glow: 0.07, color: '188, 244, 255' },
       ],
     });
     canvas.className = 'optics-canvas';
     return canvas;
   }
   ```
   - 背景幕布 `.save-folio` 改为通透深海暗幕：`radial-gradient(82% 76% at 50% 46%, rgba(2, 14, 24, 0.54), rgba(1, 8, 15, 0.80))`，让后方活水/客厅光影隐约透过光学玻璃，同时保证文字区 APCA Lc ≥ 75。

#### (B) 去 Web 盒化 & 去药丸化控件语言

1. **模式切换（`.folio-modes`）告别 Web 凹槽胶囊**：
   - 删除凹槽黑底圆角外框（`background: rgba(2,19,30,.6); border-radius: 100px`）；
   - 改为**无框排印双页签**（呼应 `console-archive` 的 `.cslot-subtab` 与标题页星芒菜单）：两个轻盈文字页签 **`存入留影`** 与 **`读取留影`**（中间一根 `1px × 14px` 淡竖丝），选中态文字泛冰白微光 + 左侧一颗 `6px` 四芒微星 + 底部一条 `1px` 渐隐水光下划线（`linear-gradient(90deg, transparent, rgb(var(--folio-accent)), transparent)`）。
2. **6 枚留影位（`.folio-card`）告别 Web Bento 6 宫格圆角大盒**：
   - **完全去掉每个槽位的满圈 `1px` 边框、圆角塑料底色与 `inset 0 1px` 塑料高光**！
   - 6 枚留影直接安放在通透的深海光学玻璃板上，仅用**极细的画册分栏渐隐发丝**（行间 `linear-gradient(90deg, transparent, rgba(176,228,242,.13) 14%, rgba(176,228,242,.13) 86%, transparent)`）自然分隔；
   - **悬停/聚焦态**：绝不画生硬圆角方框！而是用极柔和的局部径向光晕（`radial-gradient(85% 90% at 32% 50%, rgba(var(--folio-accent), .09), transparent 76%)`）照亮当前留影位，同时相片微浮 `translateY(-1px)`、画面微缩放 `scale(1.035)`、暗银盐相纸边泛起冰青折光！
3. **实槽位 16:9 画面升级为「暗银盐留影底片」（`.folio-photo`）**：
   - 尺寸加大至 **`204px × 115px`**（`aspect-ratio: 16/9`），真正以画面为主角；
   - 暗银盐微镶边：`padding: 3px; border-radius: 7px;` + `background: linear-gradient(152deg, rgba(214,232,232,.28), rgba(118,154,164,.12) 55%, rgba(186,216,220,.20))` + 精致暗投影 `0 8px 18px rgba(1, 9, 16, .48)`，内层 `<img>` 圆角 `4px`；
   - 去掉压在照片上的 `CYCLE 02` 与 `AUTO` 大号角标！
4. **空槽位彻底删除凹陷塑料块**：
   - 删除 `.is-unexposed` 的实心渐变底与 `inset` 凹槽阴影；
   - 左侧 `204×115px` 区域为**全透明玻璃取景位**：仅 4 枚纤细 L 形光学角标（`rgba(148,202,218,.28)`）+ 极淡刻线水滴暗纹（`opacity: .32`，hover 升至 `.68`）+ 左上极轻序号 `04`。
5. **自动留影区与全部按钮告别 Web 药丸**：
   - 自动留影 `.folio-auto`：去掉实底圆角塑料横框，改为无框横幅带（仅底部 1 条极淡渐隐发丝分隔线，左侧 `140×79px` 同款暗银盐微镶边相片）；
   - 关闭按钮、自动档动作按钮、底栏 `导出备份` / `导入备份`：**全部移除 `border-radius: 99px` 网页描边药丸壳**，统一为**无框水光文字动作**（静息态温润清晰冰蓝文字，悬停时亮起冰白 + 底部渐隐光丝；右上关闭为无圈纤细 `×` 线标）。

---

### 1.3 信息密度大瘦身规格（砍掉 ~55% 碎字，收束为 3 档字号）

**严格 3 档字号**（彻底消灭 `9px / 10px / 11px / 11.5px / 12.5px` 蚂蚁碎字）：
- **档位 1 · 标题（霞鹜文楷）**：顶栏主标 `24px`；卡片主标（地点 · 季节）`18.5px`
- **档位 2 · 记忆摘录/便签（宋体/霞鹜文楷）**：`14px`（温纸白 `#ded7c6` / 便签青瓷 `#bfe4e2`）
- **档位 3 · 轻印记与动作（无衬线）**：统一 `12.5px`

| 区域 | Pass 1 现状（过密） | Pass 2 精简后 | 具体删改 |
|---|---|---|---|
| **顶栏 `.folio-head`** | `观测留影簿` + `OBSERVATION FOLIO` + 胶囊 `• 存入留影 SAVE / 读取留影 LOAD` + 22 字长说明 + 圈叉 | `观测留影簿` + 无框页签 `存入留影` \| `读取留影` + 纤细 `×` | ❌ 删 `OBSERVATION FOLIO`、删 22 字说明（确认框中已有说明）、删 `SAVE`/`LOAD` 尾缀。 |
| **自动留影 `.folio-auto`** | `AUTO` 角标 + 4 连串小字 + 季节 + 台词 + `自动记录 · 开启` + 时间 + 药丸按钮 | 无压字相片 + **2 行**：① `自动留影` 轻印 + `客厅 · 低空雾季`；② `「……台词」`；右侧 `12/07 19:05` + 无框动作 `更新自动档` / `读取自动档` | ❌ 删 `AUTO` 压图字、`第 1 轮`（仅 `runIndex > 1` 显示）、`CYCLE`、`拟态期`、`自动记录 · 开启` 文字（改为一颗 `6px` 呼吸状态微点 `title` 提示）。 |
| **实槽位（有档）** | 6 层碎字（含图内 `CYCLE 02`、`第 1 轮`、`拟态期`、引文+便签双挤、`• 充盈 / 相处中 / OFFLINE / 时间`） | `204×115px` 暗银盐相片（仅左上极轻 `01`）+ **严格 3 行**：<br>① **主标（18.5px）**：`客厅 · 低空雾季`（`runIndex > 1` 附轻字 `第N轮`）<br>② **记忆（14px，1 行）**：**有便签则展示便签（`.folio-hand`），无便签则展示台词 `「……」`**（完整台词置 `title`）<br>③ **底缘（12.5px，仅 2 项）**：左 `第 02 年`（附无文字 6px 凝润水色微点，若有心智附极轻 `✦`），右 `12/07 19:05` | ❌ 删压图 `CYCLE`、删 `拟态期`、删 `充盈`/`平稳` 文字、删 `相处中`、删 `OFFLINE`/`AI` 技术标、删单轮 `第 1 轮`、不再硬塞“引文+便签”双行。右上 hover 保留编辑便签与删除线标。 |
| **空槽位** | 图内 `04` + 右侧 `04 · 空白留影位` + `轻点将此刻画面封存至此` × 6 | 透明取景角标 + 刻线水滴暗纹 + 左上 `04`；右侧**仅 1 行**：`空白留影`（读档态 `尚未封存`），hover 存档态柔亮为 `封存此刻` | ❌ 删重复编号 `04 ·`、删 6 遍重复提示句。 |
| **底栏 `.folio-foot`** | 状态 + `导出备份 (.json)` + `导入备份` 药丸 | 状态 + 无框文字动作 `导出备份` \| `导入备份` | ❌ 删 `.json` 后缀与药丸边框。 |

---

## 2. 调整项二：本场回看（`.dialog-backlog`）去 Web 弹窗化 → 全幕剧场台本回溯层

### 2.1 为什么现在一股浓浓的 Web 味（`1600x900-pool-log.png` & `living-log.png`）

1. **居中浮一个标准 640px 圆角 Web Modal（`border-radius: 22px; border: 1px solid`）**：生硬糊在露蒂脸正中央，同时下方原本的 `#dialog` 对话框还在底下叠罗汉抢焦点；
2. **SaaS 命令面板式顶栏**：`DIALOGUE LOG` 9px 英文小帽 + `本场回看` + 水平 `border-bottom` + 右上角带 `<kbd>Esc</kbd>` 的圆角药丸关闭按钮 `[× Esc]`——100% 是网页后台/Notion 弹窗模板；
3. **Markdown 引用块式条目（`theatre.css:1085-1102`）**：每段对话左侧画 `border-left: 1px solid` 竖线，上方挂极小 10px 灰字，尤马独白还打了 `font-style: italic`（中文字体被浏览器强拉成丑陋锯齿伪斜体）。

### 2.2 重构方案：「全幕无框剧场台本幕纱（Theatre Script Veil）」

> **AVG 标杆法则**：打开回看不是“弹出一个网页对话框”，而是**剧场灯光温柔暗下，对话窗隐退，整个舞台化作一片无框的剧本回溯空间**。

1. **消除圆角盒子与叠罗汉**：
   - `openBacklog()` 时给 `#stage` 设置 `stage.dataset.backlog = 'open'`，`closeBacklog()` 时删除；
   - CSS 规则 `.stage[data-backlog="open"] :is(#dialog, #choices, .dialog-tools) { opacity: 0; pointer-events: none; transition: opacity .26s var(--ease); }` —— 打开回看时底部对话框与选项柔退，绝不叠罗汉！
   - **删除** `prototype/js/theatre.js:846-861` 中给 `.dialog-backlog` 烤圆角玻璃框的 `ResizeObserver` + `ConsoleOptics.bakePlate` 代码（不再需要任何居中盒子底板！）。
   - `<dialog class="dialog-backlog">` 改为**全屏无边框透明顶层幕纱**（`position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; border-radius: 0;`），零 `backdrop-filter: blur()`，背景为**居中渐深的无框剧场墨纱**：
     - 观察窗（深海冷青墨纱）：`linear-gradient(90deg, rgba(2,12,20,.64) 0%, rgba(3,16,26,.88) 22%, rgba(3,16,26,.88) 78%, rgba(2,12,20,.64) 100%)`
     - 陆上场景（复用房间 `--room-ink` 暖褐/深墨纱）：`linear-gradient(90deg, rgba(var(--room-ink), .62) 0%, rgba(var(--room-ink), .88) 22%, rgba(var(--room-ink), .88) 78%, rgba(var(--room-ink), .62) 100%)`
     - 左右边缘透出微弱的场景氛围与露蒂光晕，中央阅读柱深沉静谧、零边框压迫感！
2. **去 SaaS 顶栏 & `<kbd>` 药丸（`prototype/index.html:406-415`）**：
   - 在 `.dialog-backlog` 内包裹居中的无框剧场阅读列 `.dialog-backlog__stage`（`width: min(760px, 84vw); height: min(78vh, 720px); margin: auto; display: grid; grid-template-rows: auto minmax(0, 1fr);`）；
   - 顶栏 `.dialog-backlog__head`：**彻底删除 `DIALOGUE LOG` 蚂蚁字、删除圆角 `[× Esc]` 药丸与 `<kbd>`**！
   - 改为极轻的**书卷章眉**：左侧 `<h2>本场回看</h2>`（`22px` 霞鹜文楷）＋ 轻点间隔 `<span class="dialog-backlog__scene">`（如 `客厅 · 第 02 年`，`13px`），中间是一条向两侧渐隐的极细水光线，右侧是一枚**无框无圆角的轻盈回退按钮** `.dialog-backlog__close`（仅纤细返回箭头/淡叉 + 汉字 `返回`，悬停泛冰白光丝，无框无药丸！）。
3. **双栏剧本台本排版（彻底消灭 Markdown `border-left` 与中文伪斜体！）**：
   - 每条 `[data-speaker]` 改为**经典视觉小说双栏剧本行**（`display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 24px; align-items: baseline;`），条目间仅以充裕呼吸留白（`padding: 16px 0`）和极淡发丝（`rgba(var(--reading-light), .08)`）分隔，**零 `border-left` 竖线**！
   - **左栏（说话人列，右对齐，12.5px）**：
     - `lutie`：`LUTIE`（左侧一枚 `5px` 冰青微光水滴，无背景框）；
     - `yuma`：`YUMA`（温纸沙金色）；
     - `inner`：留空或极淡的 `—` 短横破折号（不再打印生硬技术标签 `YUMA · 独白`！）；
     - `choice`：`抉择`（暖琥珀星芒 `✦ 抉择`，**删除原来的 `border-radius: 999px` 椭圆徽章框**！）。
   - **右栏（正文列，`17px/1.85 var(--font-dialog)`）**：
     - `lutie`：清亮冰白/温白正体，最显眼；
     - `inner`：**彻底取消 `font-style: italic` 中文伪斜体！** 改用优雅平实的正体 + 略柔和的 76% 透明度温灰白区分内心叙述与出口对白；
     - `choice`：柔和暖金色正体（`#e2cca2`），视觉如剧本批注般高雅。
4. **空白幕纱点击关闭契约（必保 `tests/theatre-controls.mjs:85` 一次通过！）**：
   - 原 `theatre.js:832-837` 通过判断 `e.clientX < box.left` 来判定点在居中弹窗外；
   - 改为全屏无框幕纱后，`.dialog-backlog` 占据整个视口，点击关闭判断更新为：
     ```js
     backlog.addEventListener('click', e => {
       e.stopPropagation();
       if (!e.target.closest('.dialog-backlog__stage')) closeKey.click();
     });
     ```
   - 这样点幕纱左右/上下任意空白处（包括测试中的 `(12, 12)`）都会立刻柔和关闭回看，点阅读列文字本身不会误触，且 `Esc` / `L` / 焦点回归 `[data-dialog-log]` 保持 100% 一致。

---

## 3. 调整项三：设置页「存档 SAVE」分栏（`SavePage.vue` + `system.css`）去 Web 后台化

### 3.1 为什么现在一股浓浓的 Web 味（`1600x900-settings.png`）

对照 `#sheet` 的原生美学契约（`prototype/css/system.css:1-15`：“*Printed: type and hairlines, **no surface of their own***”——音频、显示、文本页全部是直接印刷在有机液膜上的透明行、微光图标与液滴滑块）：
- 当前 `SavePage.vue` 在水膜内硬塞了 **1 个 `border-radius: 18px` 实底 Web 卡片（`.save-preview`）**，并在卡片内和下方堆砌了 **6 个灰底描边 HTML 药丸按钮**（`[立即保存]`、`[打开观测留影簿]`、`[导出全部备份]`、`[导入备份]`、`[重置本轮 · 回到 CYCLE 02]`、`[清空全部记录]`），活脱脱一个 Web Admin 后台数据页，与上方晶莹的液囊双瓣开关格格不入！

### 3.2 重构方案：100% 融入 `#sheet` 原生无框水膜印刷体系

**总则**：废除 `.save-preview` 实底圆角卡片盒，废除全部 6 个灰底圆角 Web 描边按钮！整页严格对齐 `#sheet` 的 `.sect`（分组标题 + 渐隐细线）与 `.row`（`22px` 纤细线标 + 行名 + 右侧控件/无框水光文字动作）骨架：

1. **分组 1 · `记录方式 RECORDING`**（保留不动，已与液膜浑然一体）：
   - 原生 `.row--choice`：`[水滴线标] 自动记录` + 液囊双瓣开关 `开启 / 关闭`。
2. **分组 2 · `观测留影 FOLIO`**（无卡片外壳，直接印刷在水膜上！）：
   - **当前留影预览条（`.save-preview` 改为全透明无框排版）**：
     - **删除** `border: 1px solid`、`border-radius: 18px`、`background: linear-gradient(...)`、`box-shadow` 卡片盒！
     - 保留 `.save-preview` 类名（兼容 `tests/save-folio.mjs:123`），改为干净的无框两栏（`padding: 10px 0 14px; border-bottom: 1px solid rgba(170,224,242,.12);`）：
       - 左侧：**一枚轻盈的暗银盐微镶边小相片（`132×74px`）**直接浮在水膜玻璃上（去掉照片上压图的 `CYCLE 02` 黑色渐变遮罩条！）；
       - 右侧：地点与季节主标 **`客厅 · 低空雾季`**（`18px` 霞鹜文楷）＋ 下方 1 行温纸白摘录 `「……光，碎成了，好多颜色。」`（`13.5px`）＋ 下方极简**无框水光动作对**：
         - 主动作按钮（保留可访问名 `打开观测留影簿`）：无实底、无灰框，冰青微亮文字 + 右侧纤细星芒箭头 `打开观测留影簿 ›`，悬停底部亮起渐隐光丝；
         - 辅动作按钮（保留可访问名 `立即保存`）：同排轻隔一道极细竖丝，无框冰蓝文字 `立即保存`（主菜单态下自动 `disabled` 淡隐）。
3. **分组 3 · `档案维护 ARCHIVE`**（把原来两排 4 个散落按钮，彻底收编为 **2 条标准 `.row` 无框印刷行**，与音频/显示页完美左对齐！）：
   - **行 1（标准 `.row` 网格）**：
     - 图标（`22px` 纤细线标，复用 `pages.ts` 风格）＋ 行名 **`本机备份`** ＋ 右侧对齐的无框文字动作对（极细竖丝分隔，**零背景色、零边框药丸**）：
       - `<button>导出全部备份</button>` `|` `<button>导入备份</button>`（文案可简为 `导出备份` / `导入备份`，视觉上悬停仅亮起文字与下缘一缕水光细线！）
   - **行 2（标准 `.row` 网格）**：
     - 图标（`22px` 纤细线标）＋ 行名 **`观测重置`** ＋ 右侧对齐的无框文字动作对：
       - `<button class="row__restart">重置本轮 · 回到 CYCLE {{ ... }}</button>`（精简显示为 `重置本轮` 或保留周期提示但绝不画灰底药丸框！）`|` `<button class="danger">清空全部记录</button>`（仅用柔和暖陶红 `#e4bca9` 文字区分危险操作，悬停亮起暖陶光丝，点击照旧弹 `#actionConfirm`）。
   - **底部状态反馈（`.sys-message`）**：无消息时不占多余高度，有消息时轻柔淡入。
   - **视觉自检红线**：改造后整个「存档 SAVE」页里 **0 个矩形卡片框、0 个灰底描边 `<button>` 药丸**，100% 呈现「液膜承载透明印刷文字 + 1 枚轻浮相片 + 1 枚液囊开关」的纯净水生美感，且高度轻松一屏容纳（无滚动条）！

---

## 4. 调整项四：彻底根治「终端 BGM 抢占主菜单 BGM」老 Bug

### 4.1 三重叠加根因（代码级铁证）

用户在主菜单界面反复听到终端 BGM（`terminal-quiet-ocean`）而非主菜单 BGM（`title-raindrop`），由以下 **3 处相互叠加的状态机缺陷**共同引发：

1. **缺陷 A（直接优先级倒置）—— `src/audio/dsp/music-deck.ts:16-22`**：
   ```ts
   export function resolveMusicSlot({ base, overlay, cycle }: MusicContext): SlotPlan {
     if (overlay === 'terminal') { // ❌ 错误：排在 base === 'title' 前面！
       return { slotKey: 'terminal', tracks: ['terminal-quiet-ocean'], breathSec: 3 };
     }
     if (base === 'title') {
       return { slotKey: 'title', tracks: ['title-raindrop'], breathSec: 4 };
     }
   ```
2. **缺陷 B（启动阶段在主菜单背后偷偷打开星图终端）—— `prototype/js/theatre.js:702-705, 995`**：
   - 启动流程为 `installTitle`（设 `stage.dataset.title = 'open'`）→ `installAudio` → `L.Theatre.init(stage)` → `render(true)`。
   - 若玩家的自动存档停留在季末认知连线（`run.phase === 'web_step'`），`theatre.js:702` 会无视主菜单正在打开，直接调用 `openWeb(true)` → `L.Web.open()` → **`L.store.set('mode', 'web')`**！
   - 瞬间组成 `{ base: 'title', overlay: 'terminal' }`：触发缺陷 A 直接播 `terminal-quiet-ocean`，并给主菜单套上 `0.22` 终端低通滤镜与终端音效拦截；且若玩家进设置再返回主菜单，`mode` 会被改回 `'observe'`，导致之后点「继续观测」反而进不去 `web_step`。
3. **缺陷 C（主菜单进设置时丢失 `title` 基底）—— `prototype/js/title.js:207-215` + `src/audio/lutie-bridge.ts:42-47`**：
   - 主菜单点「观察舱设置」时，`title.js:209` 先调 `close({ instant: true })` 把 `stage.dataset.title` 改成 `'dismissed'`，再打开 `L.System.open('audio')`，导致 `lutie-bridge.ts` 立刻丢掉 `base = 'title'` 而切去播观察窗/客厅曲。

---

### 4.2 四层铁桶式根治方案

1. **第 1 层（`src/audio/dsp/music-deck.ts:16-34`）—— `base === 'title'` 绝对第 1 顺位**：
   ```ts
   export function resolveMusicSlot({ base, overlay, cycle }: MusicContext): SlotPlan {
     if (base === 'title') {
       return { slotKey: 'title', tracks: ['title-raindrop'], breathSec: 4 };
     }
     if (overlay === 'terminal') {
       return { slotKey: 'terminal', tracks: ['terminal-quiet-ocean'], breathSec: 3 };
     }
     if (base === 'shore_living' || base === 'shore_other') {
       return { slotKey: 'living', tracks: ['living-elementary'], breathSec: 8 };
     }
     if (cycle >= 7) {
       return { slotKey: 'waning', tracks: ['waning-hiraeth'], breathSec: 10 };
     }
     return { slotKey: 'window', tracks: ['window-sleep', 'window-reverie'], breathSec: 12 };
   }
   ```
2. **第 2 层（`src/audio/lutie-bridge.ts:42-47, 345` + `src/audio/core/snapshots.ts:47`）—— 主菜单态屏蔽 `terminal` 叠加层与过度低通**：
   - `soundSpace(title, room, mode, view)`：
     ```ts
     export function soundSpace(title: string | undefined, room: string, mode: string, view: string) {
       const inTitle = title === 'open' || title === 'leaving' || title === 'system';
       const base = inTitle
         ? 'title' : room === 'living' ? 'shore_living' : room ? 'shore_other' : 'window';
       const overlay = inTitle
         ? (mode === 'system' ? 'system_sheet' : 'none')
         : mode === 'system' ? 'system_sheet' : terminalModes.has(mode) ? 'terminal' : 'none';
       return { base, overlay, sense: !inTitle && view === 'sense' };
     }
     ```
   - `SnapshotStack.compose()`（`src/audio/core/snapshots.ts:47`）：令 `bgmLpfHz: this.base === 'title' ? base.bgmLpfHz : base.bgmLpfHz * focus.bgmLpfScale`，保证主菜单设置页试听拖动音量滑块时 `title-raindrop` 全频清澈不被压闷，同时保持 `snapshots.overlay === 'system_sheet'` 与既有单测契约兼容。
   - `lutie-bridge.ts:345`：放行主菜单设置页内 `#sheet` 按钮的水膜按压音效：
     `if ((space.base === 'title' && space.overlay !== 'system_sheet' && !control(event.target, folioControl)) || !control(event.target, gelControl)) return;`
3. **第 3 层（`prototype/js/theatre.js:702-705, 899-905`）—— 主菜单开启期间禁止后台抢开星图终端**：
   - `render(instant)` 中，若 `run.phase === 'web_step'` 且 `L.Title?.inMenu()` 为 `true`，置 `frame = null; return;`（绝不在主菜单背后偷偷调 `L.Web.open()`）；
   - 在 `theatre.js:899` 已监听 `data-title` 的 `MutationObserver` 中补充：当 `stage.dataset.title === 'dismissed'` 且 `game.get().phase === 'web_step'` 且 `L.store.get('mode') === 'observe'` 时，调用 `render(true)` 打开星图终端，音乐随之自然从 `title-raindrop` 2.1s 淡入 `terminal-quiet-ocean`。
4. **第 4 层（`prototype/js/title.js:147`）—— 主菜单打开时兜底复位残留终端 `mode`**：
   - `open()` 时若 `L.store.get('mode')` 处于 `'map' | 'web' | 'archive'`，先复位为 `L.store.set('mode', 'observe')`。

### 4.3 音频路由最终真值表

| 玩家所在界面 | `stage.dataset.title` | `store.mode` | `soundSpace` 输出 | 播放曲目 (`currentBgm`) |
|---|---|---|---|---|
| 主菜单（普通存档 / 新开） | `'open'` | `'observe'` | `{ base:'title', overlay:'none', sense:false }` | **`title-raindrop`** |
| 主菜单（上次存档停在 `web_step`） | `'open'` | `'observe'`（不提前污染） | `{ base:'title', overlay:'none', sense:false }` | **`title-raindrop`** |
| 主菜单（即使异常存在 `mode='web'`） | `'open'` | `'web'` | `{ base:'title', overlay:'none', sense:false }` | **`title-raindrop`** |
| 主菜单 → 读取留影簿（`#saveFolio`） | `'open'` | `'observe'` | `{ base:'title', overlay:'none', sense:false }` | **`title-raindrop`** |
| 主菜单 → 观察舱设置（虚化主菜单） | `'system'` | `'system'` | `{ base:'title', overlay:'system_sheet', sense:false }` | **`title-raindrop`**（全频清澈不断音） |
| 点「继续观测」进入 `web_step` | `'dismissed'` | `'web'` | `{ base:'window', overlay:'terminal', sense:false }` | **`terminal-quiet-ocean`** |
| 游戏内观察窗 / 退潮 / 客厅 / 终端 / 游戏内设置 | `'dismissed'` | 各自状态 | 原逻辑不变 | 原逻辑 100% 不变 |

---

## 5. 调整项五：主菜单接入「观察舱设置」虚化主菜单背景（不进观察窗）

### 5.1 目标与反向保护

- **主菜单进入设置（`stage.dataset.title === 'system'`）**：暂停标题视频并虚化当前主菜单画面（含标题、菜单与海景），由清晰的居中 `#sheet` 承载设置，**彻底隐藏**观察窗水域、露蒂立绘、金属舷框（`.hull`/`.lamps`/`.bevel`）、以及舱内/陆上 HUD（`.w-env`/`.w-cycle`/`.sys-etch`/`.imprint`/`.damp`/`.notes`/`.air-note`）。
- **游戏内进入设置（`stage.dataset.title === 'dismissed'`）**：**100% 保持原样**——观察窗退后、`#sheet` 居左 `left: 40px`、右侧保留活着的露蒂持续呼吸（严格保护 `tests/koma-sound-game.mjs:189-197` 断言）。

### 5.2 `stage.dataset.title` 四态流转（`prototype/js/title.js`）

扩展为 `'open' | 'system' | 'leaving' | 'dismissed'`：
1. **主菜单点「观察舱设置」（`action === 'system'`）**：调用 `openSystem()`（不调 `close()`，不设 `'dismissed'`）：
   ```js
   function openSystem() {
     returnToTitleFromSystem = true;
     openState = false;
     leaving = false;
     root.classList.remove('is-leaving');
     root.inert = true;
     stage.dataset.title = 'system';
     L.System?.open('audio');
   }
   ```
2. **关闭主菜单设置（`Esc` 或点右上关闭气泡）**：`mode` 回到 `'observe'` → `title.js` 捕获 `returnToTitleFromSystem` → 调 `open()` 返回主菜单（`stage.dataset.title = 'open'`），并将焦点落回 `[data-title-action="system"]`。
3. **关键隐藏坑修复 — `enterLoaded()` 与重置本轮（`title.js:262, 276`）**：
   - 在主菜单设置页里通过「打开观测留影簿」读档或点击「重置本轮」时，`openState` 已经是 `false`，旧 `close()` 会直接早退而把 `stage.dataset.title` 卡死在 `'system'`！
   - 必须显式清零：
     ```js
     enterLoaded() {
       returnToTitleFromSystem = false;
       if (openState) close({ instant: true });
       else {
         leaving = false;
         video?.pause();
         root.hidden = true;
         stage.dataset.title = 'dismissed';
       }
     }
     ```
   - `game.subscribe` 中 `returnToTitleFromSystem && next.slice !== prev.slice` 分支同样同步将 `stage.dataset.title = 'dismissed'`。

### 5.3 主菜单虚化背景与居中设置

- 设置和读取存档使用当前主菜单作为背景。标题变为 `inert` 时暂停视频、视差和标题动效，保留当前构图，在 480ms 内将 `.title__frame` 渐变至 8px 虚焦。沿用视频已有的外延，由标题视口裁边，进出时菜单保持同一大小与位置。
- 主菜单设置沿两轴居中，液膜在显示前已按游戏内尺寸的 125% 排好。中文标题在前，五颗导航悬泡和正文一起放大，右上保留「返回标题」。
- 主菜单留影簿与设置使用相近的可读宽度和左上聚光的水膜轮廓。可以直接读取自动档或六个手动槽。从设置内打开时暂时收起下层设置，关闭留影簿后回到存档页。
- 返回标题时恢复标题层交互、焦点与播放策略。游戏内设置沿用左侧液膜与右侧露缇的构图。


---

## 6. 给执行 AI 的分步施工顺序、禁止项与全量验收闸门

### 6.1 推荐三批次执行顺序

1. **批次 A — 音频根治 + 主菜单虚化设置背景**：
   - 文件：`src/audio/dsp/music-deck.ts`、`src/audio/lutie-bridge.ts`、`src/audio/core/snapshots.ts`、`prototype/js/title.js`、`prototype/js/theatre.js`、`prototype/index.html`、`prototype/css/title.css`、`prototype/css/system.css`、`src/ui/system/SystemPanel.vue`、`tests/koma-sound-m3.test.mjs`、`tests/koma-sound-game.mjs`。
   - 新增自动化验证：
     - 单测覆盖 `resolveMusicSlot({ base: 'title', overlay: 'terminal', cycle: 4 }) → ['title-raindrop']`、`soundSpace('open', '', 'web', 'human')`、`soundSpace('system', 'living', 'system', 'human')`；
     - `koma-sound-game.mjs` 新增 ① `web_step` 存档重载主菜单确认 `mode === 'observe'` 且 `currentBgm === 'title-raindrop'`、退场后切 `terminal-quiet-ocean`；② 主菜单点设置确认 `data-title === 'system'`、`#titleScreen` 可见、虚化且 inert，液膜文字清晰、`.w-env`/`.w-cycle` 不可见、`#sheet` 居中、`currentBgm === 'title-raindrop'`，截留 `title-settings.png`。

2. **批次 B — 本场回看剧场台本层 + 设置页存档无框水膜重构**：
   - 文件：`prototype/index.html`、`prototype/js/theatre.js`、`prototype/css/theatre.css`、`prototype/css/shore.css`、`src/ui/system/SavePage.vue`、`prototype/css/system.css`、`tests/theatre-controls.mjs`、`tests/save-folio.mjs`。
   - 核验重点：
     - 本场回看打开时 `#dialog`/`#choices` 淡隐；全幕无框墨纱（0 圆角弹窗、0 `backdrop-filter`、0 `<kbd>`、0 `border-left`、0 中文伪斜体）；点击 `(12, 12)` 空白幕纱正常关闭并恢复焦点；
     - 设置页「存档 SAVE」分栏 0 Web 卡片盒、0 灰底药丸按钮、单屏不滚动、全部按钮可访问名与操作流完整通过 `tests/save-folio.mjs`。

3. **批次 C — 观测留影簿（`#saveFolio`）去塑料化 / 去 Web 化 / 信息大瘦身**：
   - 文件：`prototype/js/system.js`、`src/ui/system/SaveFolio.vue`、`src/ui/system/save-tools.ts`、`prototype/css/save-folio.css`、`tests/save-folio.mjs`。
   - 核验重点：
     - 断言 `folio-glass canvas` 渲染尺寸大于 `.folio-plate`（证实 `PAD = 28px` 未被 CSS 压扁）；
     - 零 `backdrop-filter`、零塑料凹块、零圆角 6 宫格 Bento 盒、零药丸按钮；
     - 实槽严格 3 行（不含 `拟态期` / `OFFLINE` / `相处中`），空槽不重复编号或长提示语；同步更新 `tests/save-folio.mjs` 中变更的按钮文案断言。

### 6.2 绝对不可突破的工程红线

1. **严禁修改锁定文件**：`prototype/js/agent-presence*.js`、`prototype/js/presence-orb.js`、`prototype/css/agent-presence.css`、`tests/agent-presence-smoke.mjs` 必须保持 `git diff` 为空。
2. **零运行时 `backdrop-filter: blur()`**：`#saveFolio`、`#sheet`、`#titleScreen`、`.dialog-tools`、`.dialog-backlog` 均严禁使用 `backdrop-filter: blur(...)`。
3. **零 PNG 资产膨胀**：`src/ui/system/` 中严禁静态 `import` `references/game-hud/*.png`；构建后确认 `prototype/js/runtime/` 下无多余 `.png` 产物。
4. **每次改动 TS/Vue 后必须执行完整 `npm run build`**（刷新 `prototype/js/runtime/` 产物）。

### 6.3 全量验收闸门（缺一不可）

1. `npm test`（含新增音频优先级与 `soundSpace` 单元测试，全绿）
2. `npm run build`（`vue-tsc` + `tsc -p tsconfig.runtime.json` + `static-panel` + `vite build` 零错误）
3. `node tests/koma-sound-audit.mjs`（23/23 PASS）
4. `node tests/koma-sound-game.mjs`（1600×900 & 1280×720 全绿，含 `web_step` 主菜单 BGM 与主菜单虚化设置页验收）
5. `node tests/theatre-controls.mjs` & `node tests/save-folio.mjs`（1600×900 & 1280×720 全绿）
6. `npm run smoke`（18/18 PASS）
7. **视觉人工审阅全部新截图**（1600×900 与 1280×720）：
   - 新版 `#saveFolio`（存档态 / 读档态）：通透 2× 深海光学玻璃 + 无框画册布局 + 暗银盐实体相片 + 极简 3 行字；
   - 新版 `.dialog-backlog`（客厅 / 观察窗）：全幕无框剧场台本墨纱 + 左名右句双栏排版 + 底部对话框隐退；
   - 新版设置页「存档 SAVE」分栏：0 Web 卡片盒、0 散落药丸按钮，与水膜面板浑然一体；
   - 新版主菜单 → 观察舱设置：当前主菜单虚化，设置居中清晰，绝无观察窗与露蒂穿帮。
