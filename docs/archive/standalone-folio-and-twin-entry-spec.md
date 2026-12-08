# 独立观测留影簿（方案 A · 有机液态水膜）与顶角双气泡改造规格书

> **用途**：本规格书面向接手执行的前端/全栈 AI，定义 **Pre-LLM 前端收口增补改造** 的全部架构契约、几何参数、视觉/字号规范、逐文件改动清单与自动化验收闸门。\
> **基准基线**：`main` 分支 `1d9b2be`（Pre-LLM 非 LLM 收口基线）。\
> **核心目标**：
> 1. **架构解耦**：将「存档 / 读档（观测留影簿）」彻底移出「观察舱设置（`#sheet`）」，设置页瘦身为纯粹的 4 页（`音频 / 显示 / 文本 / AI 接入`），留影簿升格为与设置页平级的一等舞台模式（`data-mode="folio"`）。
> 2. **顶角伴生双气泡**：在观察舱右上角弧形舱壁 `#sysEntry` 左侧新增独立留影气泡 `#folioEntry`，贯穿观察舱、上岸房间、综合终端与主菜单，支持「留影 ↔ 设置」无闪横切。
> 3. **视觉去硬软化（方案 A）**：彻底废除 `ConsoleOptics.bakePlate` 硬矩形板与 `carveWell` 嵌套凹槽框，改用与 `#sheet` 同源的 `L.Blob.field` + `L.Glass.build` **有机液态水膜 + 左侧 3 颗悬吊气泡水舌托 + 右侧留白陪伴露缇**。
> 4. **基本 UI 与字号规范（严禁堆砌小字）**：废除 `< 12px` 的装饰性微缩英文副标与碎标签，建立 3 档克制字阶，单槽信息严格控密度，精简剧场对话框冗余小字按钮。\
> **日期**：2026-12-07

---

## 0. 铁律与红线（动手前必读）

1. **严禁触碰锁定文件**：
   - `prototype/js/agent-presence.js`
   - `prototype/js/agent-presence-preview.js`
   - `prototype/js/presence-orb.js`
   - `prototype/css/agent-presence.css`
   - `tests/agent-presence-smoke.mjs`
2. **零实时 `backdrop-filter: blur()`**：`#saveFolio` 与 `#sheet` 内部及所有 `.glass__body` 禁止开启实时高斯模糊（统一 `#saveFolio .glass__body { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }`），沿用预烘焙液态边缘高光与暗水透膜，维持观察舱 60 FPS。
3. **禁止硬矩形框与通用 Web 表单味**：留影簿内部**零卡片边框、零 `carveWell` 凹槽盒、零 Segmented Control 胶囊槽、零描边药丸按钮**；一切分区仅用渐隐发丝线（`.sect`）与留白层次表达。
4. **双端构建同步**：修改 `src/ui/system/**` 或 `src/audio/**` 后必须执行 `npm run build`（自动同步 `prototype/js/runtime/system-panel.js` 与 `dist/`）。
5. **8 GB 内存 Mac 测试纪律**：所有 Playwright 脚本必须**严格串行**执行，严禁并发启动多个 Chromium；仅在 `vite preview` 临时端口测试，不重复拉起占用 5173 的开发服。

---

## 1. 信息架构解耦与全场景交互流

### 1.1 「观察舱设置（`#sheet`）」瘦身为 4 页

从 `src/ui/system/pages.ts` 与 `src/ui/system/SystemPanel.vue` 中彻底移除 `存档 SAVE` 分页，并**删除** `src/ui/system/SavePage.vue`：

| 页序 | 原 5 页 | 改造后 4 页 |
|---|---|---|
| 0 | 音频 AUDIO | **音频** (`AUDIO`) |
| 1 | 显示 DISPLAY | **显示** (`DISPLAY`) |
| 2 | 文本 TEXT | **文本** (`TEXT`) |
| 3 | ~~存档 SAVE~~ | **AI 接入** (`AI`) |
| 4 | ~~AI 接入 AI~~ | *(移除)* |

原 `SavePage.vue` 中的全部功能无损迁入独立留影簿的第 3 颗气泡「**维护**」页：
- `自动记录` 开关（复用 `SystemChoice` 双瓣液态胶囊）
- `导出备份` / `导入备份`（消除原先设置页与留影簿底栏两处重复）
- `重置本轮` / `清空全部记录`

> `SystemPanel.vue` 中的快捷键清单 `controls` 保留 `['S', '打开留影簿']`（原 `'打开存档'`，可同步统一措辞）。

### 1.2 独立「观测留影簿（`#saveFolio`）」3 气泡结构

留影簿不再是盖在 `stage` 顶层的孤立弹窗（`data-modal="folio"`），而是升格为与 `system` 完全对等的 **一等舞台模式 `L.store.get('mode') === 'folio'`（`stage.dataset.mode = 'folio'`）**，挂在 `.hud__layer[data-depth="6"]` 内与 `#sheet` 并列。

左侧沿舱壁刻度细线 `#sysEtch` 悬吊 **3 颗液态空气泡**，水膜伸出有机水舌（`folioTongue(i)`）托住当前页：

| 气泡索引 | 导航名（纯中文） | 路由键 `tab` | 核心内容与行为 |
|---|---|---|---|
| `0` | **存入** | `'save'` | 观察舱 / 上岸 / 终端打开时的默认落位；顶部「自动留影」单行 + 下方「手动留影」2×3 无框画廊。点击槽位二次确认封存/覆盖。**从主菜单打开时禁用（`disabled`）并自动落位至索引 `1`（读取）。** |
| `1` | **读取** | `'load'` | 主菜单点「读取存档」或损坏存档自检触发时的默认落位；同一画廊，视觉强调色由薄荷青柔转为冰蓝浅水；点击实槽二次确认读取并进入画面，空白槽置灰禁用。若存在 `records.corrupt !== null`，在「自动留影」位置原位展示损坏数据导出/忽略条。 |
| `2` | **维护** | `'archive'` | 复刻 `#sheet` 原生 `.row` 印刷排布，仅 3 行极简控件：`自动记录`（`SystemChoice` 双瓣胶囊 `开启 / 关闭`）、`本机备份`（`导出备份 | 导入备份`）、`观测重置`（`重置本轮 | 清空全部记录`，主菜单下同样可用，`canReset` 控制禁用态）。 |

### 1.3 顶角伴生双气泡（`#folioEntry` + `#sysEntry`）全场景矩阵

在 `prototype/index.html` 的顶角入口 `.hud__layer[data-depth="9"]` 中，紧邻 `#sysEntry` 左侧新增 `<button id="folioEntry" class="w bubble entry entry--folio glass" data-glass="entryFolio">`：

```text
Stage 1820×1024 右上角弧线排布（观察舱 / 上岸房间）：
  #folioEntry : right: 138px; top: 16px;  尺寸 60×60  (--cx: 30px; --cy: 30px; --bob: -4.2s)
  #sysEntry   : right:  56px; top: 32px;  尺寸 68×68  (--cx: 34px; --cy: 34px; --bob: -1.5s)
```

| 场景 / 状态 | `#folioEntry` 表现 | `#sysEntry` 表现 | 点击交互 |
|---|---|---|---|
| **观察舱 (`observe`)** | 液态折射气泡（留影框星芒线稿） | 液态折射气泡（齿轮线稿） | 分别打开 `mode='folio'`（默认存入） / `mode='system'` |
| **上岸房间 (`place="shore"`)** | 同观察舱，常驻右上角 | 同观察舱，常驻右上角 | 同上；打开后露缇平滑右移，背景微虚 |
| **综合终端 (`console="open"`)** | 变形为 `56×56` 光学圆钮，列队于 `right: 364px; top: 22px`（圆心与 `< 返回观察窗` 同高 `y=56px`） | 变形为 `56×56` 光学圆钮，原位 `right: 294px; top: 22px` | 点击直接切入 `folio` / `system`（记录返回前是否终端或统一切回 `observe`，与现行 `#sysEntry` 保持一致） |
| **留影簿展开 (`mode="folio"`)** | `aria-expanded="true"`，图标旋变为 `×`（关闭） | 保持齿轮态，**保持可点击** | 点 `#folioEntry` 或 `Esc` 关回 `observe`；点 `#sysEntry` **无缝横切** `folio → system` |
| **设置页展开 (`mode="system"`)** | 保持留影图标，**保持可点击** | `aria-expanded="true"`，图标旋变为 `×`（关闭） | 点 `#sysEntry` 或 `Esc` 关回 `observe`；点 `#folioEntry` **无缝横切** `system → folio` |
| **主菜单打开留影簿 (`title="folio"`)** | 仅展示 `#folioEntry` 旋变为 `×`（悬停字 `返回标题`） | 隐藏（与 `title="system"` 隐藏无关控件对称） | 点 `#folioEntry` 或 `Esc` 滑回主菜单，焦点回到 `[data-title-action="load"]` |
| **主菜单打开设置页 (`title="system"`)** | 隐藏 | 仅展示 `#sysEntry` 旋变为 `×`（悬停字 `返回标题`） | 与现状一致 |
| **回忆回放 / 结局 / AgentPresence** | 随 `.entry--system` 一同隐藏 | 隐藏 | 不可交互 |

> **关键防遮挡联动（`prototype/js/feedback.js`）**：\
> 当前 `feedback.js:58-60` 将观察窗顶部通知条定位在 `top = settings.offsetTop + settings.offsetHeight / 2 + 10`（即 `y = 76px`），刚好擦到 `#folioEntry` 底部（`top: 16 + 60 = 76px`）及其悬停文字区。必须将该计算调整为 `top = Math.max(settings.offsetTop + settings.offsetHeight, folioEntry.offsetTop + folioEntry.offsetHeight) + 22`（约 `y = 122px`，在右侧三颗快捷气泡 `top: 206px` 上方留出干净通道），避免提示条遮挡双气泡。

### 1.4 剧场右下控制轨精简

- 从 `prototype/index.html` 的 `.dialog-tools` 中**移除 `[data-dialog-save]`（`存档` 按钮）**，剧场微轨收敛为更克制的 3 键：**`回看` / `自动` / `隐屏`**。
- **保留**全局 `S` 快捷键（`prototype/js/theatre.js` 的 `openSave()` 在 `readingControlsAvailable()` 时暂停自动推进并调用 `L.SaveFolio.open('save')`），确保键盘流玩家零成本存档。

---

## 2. 视觉、材质与排版规范（方案 A · 严控小字）

### 2.1 液态水膜几何与坐标（`1820×1024` 舞台基准）

彻底废弃 `system.js` 中的 `bakeFolio()`（`ConsoleOptics.bakePlate` + `carveWell`），改为在 `prototype/js/shapes.js` 定义与 `sheet` 同源的流体聚合形状：

1. **设置页 4 气泡坐标更新（`L.Shapes.NAV`）**：
   - 原 5 气泡改为 4 气泡，沿 `#sysEtch` 左弧（舞台 `y = 214..722`）均匀排布：
     ```js
     const NAV = [
       [81, 124, 42],
       [69, 241, 40],
       [72, 359, 41],
       [91, 476, 40],
     ];
     ```
   - `L.Shapes.sheet` 外轮廓与 `w: 972, h: 632` 保持不变；`nav0..nav3` 导出 4 项（可保留兼容别名防止旧代码报空）。

2. **留影簿孪生水膜（`L.Shapes.folioSheet` + `FOLIO_NAV` + `folioTongue`）**：
   - 容器位置：`#saveFolio` 位于 `left: 36px; top: 136px; width: 1120px; height: 740px;`
   - 水膜实体区域：`x = 216..1112, y = 24..716`（宽 `896px` × 高 `692px`），右下角带 2 颗将滴未滴的游离水珠：
     ```js
     const folioSheet = {
       w: 1120,
       h: 740,
       cell: 3,
       ratio: 1.5,
       parts: [
         tube([[292, 96, 74], [660, 88, 58], [1048, 92, 56]], { step: 44 }),
         tube([[292, 96, 74], [276, 370, 60], [282, 650, 64]], { step: 44 }),
         tube([[1048, 92, 56], [1054, 366, 54], [1020, 636, 52]], { step: 44 }),
         tube([[282, 650, 64], [656, 654, 54], [1020, 636, 52]], { step: 44 }),
         tube([[362, 236, 152], [978, 232, 138]], { step: 84 }),
         tube([[358, 496, 152], [964, 488, 132]], { step: 84 }),
         bead(1076, 686, 6.5, { k: 0 }),
         bead(1094, 662, 3.6, { k: 0 }),
       ],
       optics: { ...FILM, near: [236, 24, 1080, 0.22] },
     };

     const FOLIO_NAV = [
       [80, 212, 42],
       [68, 356, 40],
       [82, 500, 41],
     ];

     const folioTongue = (i) => {
       const [x, y, r] = FOLIO_NAV[i];
       return tube([[x, y, r + 7], [x + r + 22, y + 1, 32], [196, y, 30], [278, y, 44]], { k: 34 });
     };
     ```
   - 3 颗左悬气泡 `folioNav0..folioNav2` 与 `nav` 共用 `{ ...AIR, edge: r, bend: 0 }` 空气泡光学配方。
   - **顶角新增留影入口气泡 `L.Shapes.entryFolio`**：
     ```js
     const entryFolio = {
       w: 60,
       h: 60,
       centre: [30, 30],
       parts: [
         bead(30, 30, 26, { wobble: [[2, 0.032, 1.3], [3, 0.015, 3.8]] }),
         bead(54, 54, 3.2, { k: 0 }),
       ],
       optics: { ...AIR, edge: 26, bend: -16, shadow: [0.3, 8, 10], contact: [0.34, 3, 4] },
     };
     ```

3. **露缇右侧陪伴几何与主菜单居中规则**：
   - **观察舱 / 上岸（`mode="folio"`）**：水膜右沿在 `x = 1148px`，右侧至舱壁边缘（`1798px`）留出 **`650px` 清澈水面**。在 `system.js` 的 `attach(port)` 中计算 `--folio-shift` 与 `--folio-back: 0.88`（露缇宽约 `489px`，左右各留约 `80px` 呼吸余量，完全不与水膜重叠）：
     ```js
     const FOLIO_FILM_RIGHT = 36 + 1112;
     const FOLIO_BACK = 0.88;
     const folioShift = Math.min(
       (FOLIO_FILM_RIGHT + edge) / 2 - port.width / 2,
       port.width / 2 - 22 - LUTIE.clear - LUTIE.half * FOLIO_BACK,
     );
     stage.style.setProperty('--folio-shift', `${Math.round(folioShift)}px`);
     stage.style.setProperty('--folio-back', String(FOLIO_BACK));
     ```
   - **主菜单打开（`data-title="folio"`）**：居中微放大铺在虚化深海背景上，四边留白充裕，不裁剪：
     ```css
     .stage:is([data-title="open"], [data-title="folio"]) .folio-sheet {
       left: calc(50% - 560px);
       top: calc(50% - 370px);
       scale: 1.08;
       translate: none;
     }
     ```
   - **膜体暗度（保证可读性且通透不发死）**：
     ```css
     .folio-sheet > .glass__body {
       background:
         radial-gradient(64% 80% at 18% 0%, rgba(150, 224, 245, 0.10), transparent 62%),
         linear-gradient(100deg, rgba(4, 26, 44, 0.78) 24%, rgba(3, 21, 38, 0.70) 68%, rgba(3, 18, 33, 0.56) 100%);
       -webkit-mask-image: linear-gradient(132deg, #000 66%, rgba(0, 0, 0, 0.58) 98%);
               mask-image: linear-gradient(132deg, #000 66%, rgba(0, 0, 0, 0.58) 98%);
     }
     ```
     > 注意右下方 mask 保底 `0.58`（略高于 `#sheet` 的 `0.36`），因为留影簿右列有第 02 / 04 / 06 号槽位文字，必须确保哪怕背景处于明亮浅滩或客厅灯下，APCA 主字对比度仍稳定 `|Lc| ≥ 75`、次字 `≥ 52`。

### 2.2 基本 UI 与防「一堆小字」硬规范（必守！）

> **用户明确要求：「注意基本的 UI 和设计规范，不要一堆小字了」**。落地时必须严格执行以下 5 条红线：

1. **最低字号硬红线（`1820×1024` 逻辑 px）**：
   - 留影簿（`#saveFolio`）与双入口气泡悬停标中**严禁出现任何 `< 12.5px` 的文字**！
   - 禁止复刻 `8.5px` 英文副标（`WITH LIGHT AND WATER`、`SLOTS`、`AUTO`、`SAVE / LOAD / ARCHIVE` 等装饰性微缩英文全删或替换为清晰中文）。
   - **全留影簿仅允许 3 档字阶（绝不碎成 5–6 档）**：

   | 字阶 | 逻辑字号 | 在 1280×720 下实际渲染 | 字重 / 字体 | 唯一用途 |
   |---|---|---|---|---|
   | **L1 标题** | `24px` | `~16.9px` | `400` `--font-journal` / `--font-dialog` | 水膜顶部主标题：`观测留影`（单一纯中文标题，不叠大段英文口号） |
   | **L2 主文 / 操作** | `16px–17px` | `~11.3–12px` | 地点/主操作 `500`，摘录/便签/导航 `400` | 左悬气泡中文（`存入` / `读取` / `维护` `16px`）、槽位地点名（`17px / 500`）、无框操作词（`更新自动档` / `导出备份` `15px / 400`）、空白态文案（`空白留影` / `封存此刻` `15px`） |
   | **L3 辅助信息（底线）** | `13px–14px` | `~9.2–9.9px` | `300–400` | 分区抬头（`自动留影` / `手动留影` `13.5px / 400` + 渐隐细线，**无英文后缀**）、对白摘录/手写便签（`14px / 400`）、槽位落款时间与编号（`13px / 300`） |

2. **顶角双气泡悬停标签同步去小字**：
   - `#folioEntry` 与 `#sysEntry` 的 `.bubble__label` 字号由 `9.5px` 提升至 `12.5px`，改为简洁纯中文（`留影` / `设置` / `关闭` / `返回标题`），不再用 `9.5px` 的 `SYSTEM / CLOSE`。
   - **同步克制设置页微缩字**：在 `system.css` 中将 `.nav__label i` 与 `.sect i` 等既有微缩英文副标适度收轻或维持原设置页单屏不溢出，**绝不向留影簿扩散 `8.5px` 英文小标**。

3. **每个留影槽位「最多 3 要素」，彻底消灭碎标签堆叠**：
   - **缩略图**：`152×86`（16:9），取消厚重金属相框感，改用极轻薄的暗水贴片（`border-radius: 6px`，`1px solid rgba(196, 240, 250, 0.22)` 柔边 + 轻投影）；左上角仅一枚清爽序号 `01`（`13px / 400`）。
   - **右侧文案列（202px 宽，严格 3 行对齐，绝不加第 4 项）**：
     1. **行 1（主行）**：`客厅`（`17px / 500`，`#f4fdff`）+ 轻量间隔的 `低空雾季`（`13.5px / 300`，`#9ec6d4`）。*去掉「第 N 轮」碎标；如确需区隔多周目，仅在便签/确认弹窗呈现，不塞进画廊卡片。*
     2. **行 2（内容）**：优先展示手写便签（`#c2f3e6` `--font-journal` `14.5px`），无便签则展示对白摘录（`#e2dac8` `--font-dialog` `14px`），严格单行 `text-overflow: ellipsis`。
     3. **行 3（退隐落款）**：`第 02 年` + 1 颗凝润状态微光圆点 + 右对齐 `12/07 20:06`（统一 `13px / 300`，`#8db4c2`）。*移除 `✦` 心智小星、移除文字标签徽章。*
   - **空白槽位（柔和去机械感）**：
     - 删去四角硬直角取景线（`.is-unexposed::before` 的 8 段直角边），改为极轻的**深海柔暗浅窝**（`border-radius: 6px; background: rgba(2, 14, 24, 0.28); box-shadow: inset 0 1px 8px rgba(1, 8, 16, 0.42)`）+ 低对比水滴线稿 + 左上序号 `04`（`13px / 300`）。
     - 右侧仅留 1 行文字：`空白留影`（存入态 hover 轻转为发光 `封存此刻`）或 `尚未封存`（读取态），**绝不附带任何小字操作说明**。
   - **悬停交互（去框化）**：
     - 鼠标悬浮槽位时，无实体边框弹出，仅在水膜局部泛起一层极轻的径向水光晕（薄荷青 `163,240,224` 表示存入，冰蓝 `174,234,250` 表示读取），缩略图微浮 `translateY(-2px)`，右上角轻现编辑便签（笔图标）与删除（`×`）两个 28×28 无框图标。

4. **「自动留影」单行区同样去重复词**：
   - 分区细线抬头已写 `自动留影`（旁边直接带一颗微光录影状态圆点，hover `title` 注明开启/暂停），行内**不再重复写「自动留影」四字**！
   - 单行内容从左到右仅 4 项：`136×76` 缩略图 → 两行文案（`主观察舱 · 低空雾季` + 摘录） → 时间 `12/07 20:06`（`13px / 300`）→ 右端无框操作词 `更新自动档` / `读取自动档`（`15px / 400`，hover 底部泛起流光细线）。

5. **「维护」页（第 3 颗气泡）单屏极简，零说明段落**：
   - 内容区宽 `760px`，使用与 `#sheet` 同款的 `.sect` + `.row` 网格，全页只有 3 行，无滚动条、无长句说明：
     1. 分区 `记录` → `自动记录` + `SystemChoice` 双瓣液态胶囊（`开启 / 关闭`）
     2. 分区 `备份` → `本机存档` + 无框文字操作 `导出备份` | `导入备份`
     3. 分区 `重置` → `观测进度` + 无框文字操作 `重置本轮` | `清空全部记录`（暖珊瑚 `#e4bca9`）
   - 状态反馈（如「当前进度已保存」「无法导入备份」）在内容区左下角以单一 `14px` 柔薄荷状态句（`role="status"`）静默淡入，不占额外固定底栏。

### 2.3 内容区垂直预算核验（确保单屏零滚动）

水膜内容视口 `.folio-sheet__pages`：`left: 296px; top: 126px; width: 760px; height: 556px;`

| 区域 | 高度预算 | 细项 |
|---|---|---|
| 自动留影区 | `124px` | 分区头 `28px` + 单行内容 `96px`（缩略图 `136×76`） |
| 区块间距 | `16px` | — |
| 手动留影区 | `412px` | 分区头 `28px` + 2 列 × 3 行（每行 `116px`，`row-gap: 14px`，`column-gap: 24px`，单卡宽 `368px`） |
| **合计** | **`552px` ≤ `556px`** | **主画廊在 1600×900 与 1280×720 下均单屏完整呈现，零滚动条** |

---

## 3. 逐文件精确改造清单

按以下顺序修改，每步职责清晰、不引入耦合：

### 3.1 液态形状与 HTML 骨架
1. **`prototype/js/shapes.js`**
   - 将 `NAV` 更新为 4 颗气泡坐标 `[[81,124,42],[69,241,40],[72,359,41],[91,476,40]]`。
   - 新增 `folioSheet`、`FOLIO_NAV`、`folioTongue`、`folioNav0..2`、`entryFolio`，挂载到 `L.Shapes`。
2. **`prototype/index.html`**
   - 将 `<section id="saveFolio" ...>` **移入** `.hud__layer[data-depth="6"]`（紧邻 `#sheet`），类名为 `class="w sheet folio-sheet" id="saveFolio" aria-label="观测留影" aria-hidden="true"`（去掉 `hidden` / `role="dialog"` / `aria-modal`，按与 `#sheet` 完全一致的 `visibility` + `aria-hidden` 显隐模型驱动；焦点锁定交由 Vue 组件与 `mode` 管理）。
   - 在 `.hud__layer[data-depth="9"]` 中 `#sysEntry` 前新增 `#folioEntry` 按钮（`class="w bubble entry entry--folio glass" id="folioEntry" data-glass="entryFolio" aria-label="留影" aria-expanded="false"`），内含 40×40 留影线稿 SVG（`.entry__mark`）+ 交叉关闭线（`.entry__cross`）+ `<span class="bubble__label" data-human id="folioEntryLabel">留影</span>`。
   - 从 `.dialog-tools` 中删除 `[data-dialog-save]` 按钮，保留 `回看 / 自动 / 隐屏` 3 键。

### 3.2 Vue 系统面板与独立留影组件
3. **`src/ui/system/pages.ts`**
   - `PAGE_MARK` 删除原索引 3（钻石图标），保留 4 项：`[AUDIO, DISPLAY, TEXT, AI]`。
   - `settingsPages()` 删除 `{ zh:'存档', en:'SAVE', ... }` 项，仅返回 4 页。
4. **`src/ui/system/SavePage.vue`**
   - **删除此文件**。
5. **`src/ui/system/SystemPanel.vue`**
   - 删除 `SavePage` 导入与模板渲染。
   - `controls` 快捷键中 `['S', '打开存档']` 更新为 `['S', '打开留影簿']`。
   - 顶角 `#sysEntryLabel` 文本同步改为中文：`backToTitle ? '返回标题' : on ? '关闭' : '设置'`。
   - `onEntry()` 保持调用 `toggle()`；因为 `folio` 与 `system` 都是 `store.mode` 的值，当处于 `mode === 'folio'` 时点 `#sysEntry` 调用 `open()` 会直接将 `mode` 设为 `'system'`，实现**无闪横切**！
6. **`src/ui/system/host.ts`**
   - 移除 `bakeFolio(fromTitle: boolean)` 与 `openSaveFolio(...)`（不再需要设置页去跳留影簿）。
   - 为留影簿提供与设置页对称的水膜服务：
     - `folioNav: [x: number, y: number, radius: number][]`
     - `mountFolioGlass(): void`
     - `warmFolioFace(page: number): void`
     - `showFolioFace(page: number): void`
7. **`src/ui/system/SaveFolio.vue`**（核心重构）
   - 参照 `SystemPanel.vue` 的结构完全重写为 **液态水膜 + 左侧 3 气泡（`存入 / 读取 / 维护`）** 架构：
     - 模板结构：`.sheet__hit` + `.heading.folio-sheet__head`（仅 `观测留影`）+ `<nav class="sheet__nav" role="tablist" aria-label="留影分页">`（3 颗 `data-glass="folioNav0..2"` 气泡 + 纯中文 `.nav__label`：`存入` / `读取` / `维护`）+ `.folio-sheet__pages`（槽位画廊与「维护」页）。
     - 订阅 `host.store.on('mode', mode => ...)`：
       - `on = mode === 'folio'` 时同步 `root.setAttribute('aria-hidden', String(!on))`、`#folioEntry` 的 `aria-expanded` 与标签（`返回标题` / `关闭` / `留影`），并触发 `host.showFolioFace(currentTab)`；
       - `open(initialMode: 'save' | 'load' | 'archive' = 'save', options?: { fromTitle?: boolean })`：计算目标 tab（主菜单下 `'save'` 自动落到 `'load'`），设置 `host.store.set('view', 'human')` + `host.store.set('mode', 'folio')`；
       - `close()`：当 `mode === 'folio'` 时设为 `'observe'`（若来自主菜单，`title.js` 监听 `mode === 'observe'` 自动滑回主菜单并还原焦点至 `[data-title-action="load"]`）；
       - 监听 `#folioEntry` 点击与 `Escape`（无便签编辑且无 `#actionConfirm` 时关闭），以及空载懒烘焙 `scheduleFace()`（与 `SystemPanel.vue` 同机制，零首屏卡顿）。
     - 在「维护」页直接复用 `<SystemChoice>` 渲染 `自动记录（开启 / 关闭）`（主菜单态调用 `records.setSetting('autoRecord', ...)`，游戏态调用 `host.run.setAutoRecord(...)`，完整继承原 `SavePage.vue` 逻辑），并接入 `useSaveTools` 的 `backup / importFile / reset / clearAll`。
     - 保留完整槽位功能：封存、覆盖确认、读取确认、28 字手写便签（支持 IME `isComposing` 截断）、删除确认、损坏自动档导出与忽略恢复。
     - 对外 `defineExpose({ open, close, toggle, isOpen })`。

### 3.3 宿主桥接、音频、模型与路由联动
8. **`prototype/js/system.js`**
   - 抽取通用 `createFilm(sheetEl, shape, tongueFn, prefix)` 工厂函数，同时服务 `#sheet`（4 面）与 `#saveFolio`（3 面），删除旧的 `bakeFolio()` 160 行 `ConsoleOptics` 硬板绘制代码。
   - `attach(port)` 同时计算并写入 `--sys-shift` / `--sys-back` 与 `--folio-shift` / `--folio-back`。
   - 暴露 `hasFolio()`、`openFolio(mode, options)`、`closeFolio()`；首次调用 `openFolio` 时挂载 `#folioEntry` 玻璃与 `mountSaveFolio(root, host)`。
9. **`prototype/js/shell.js`**
   - 绑定 `#folioEntry` 懒加载点击事件（与 `#sysEntry` 对称）：`if (!system?.hasFolio()) L.SaveFolio.open('save');`
   - `L.SaveFolio.isOpen()` 改为 `L.store.get('mode') === 'folio'`。
   - `showTitle()` 与 `hashchange` 守卫同步把 `stage.dataset.title === 'folio' || L.store.get('mode') === 'folio'` 纳入拦截条件（与 `system` 完全对称）。
   - `enterLoaded()` 同步调用 `title.leaveOverlay()`（统一收起 `system` 或 `folio` 态后进入游戏）。
10. **`prototype/js/title.js`**
    - 将原 `returnToTitleFromSystem` 泛化为 `returnToTitleOverlay: null | 'system' | 'folio'`。
    - 点击 `load` 时不再打开旧弹窗，而是与 `system` 对称执行：`returnToTitleOverlay = 'folio'`、`openState = false`、`root.inert = true`、`stage.dataset.title = 'folio'`、`ui.openFolio('load', { fromTitle: true })`。
    - `L.store.on('mode', mode => ...)` 在 `returnToTitleOverlay && mode === 'observe'` 时自动滑回主菜单，并把焦点还给对应的 `[data-title-action="system" | "load"]`。
11. **`prototype/js/rig-host.js` & `src/audio/lutie-bridge.ts`**
    - `rig-host.js:90`：`mode === 'observe' || mode === 'system' || mode === 'folio'`（留影簿展开时露缇继续呼吸）。
    - `src/audio/lutie-bridge.ts`：
      - `folioControl` 选择器更新为 `#saveFolio button`；
      - `title === 'open' || title === 'leaving' || title === 'system' || title === 'folio'` 归为主菜单声场；
      - `overlay`：`mode === 'system' || mode === 'folio' ? 'system_sheet' : ...`。
12. **`prototype/js/feedback.js` & `prototype/js/theatre.js` & `prototype/js/glass.js`**
    - `feedback.js`：调整观察窗通知条 `top` 偏移以避让 `#folioEntry` 及其下方文字。
    - `theatre.js`：移除对 `saveKey`（`[data-dialog-save]`）DOM 的依赖，保留 `S` 快捷键调用 `L.SaveFolio.open('save')`（且在 `mode === 'folio'` 时自动屏蔽剧场按键）。
    - `glass.js`：`DEFERRED_GLASS` 确保 `#saveFolio` 延迟到首次打开或空闲期烘焙（与 `#sheet` 同待遇，不拖慢冷启动与入舱切场）。

### 3.4 样式重构
13. **`prototype/css/modes.css`**
    - 将所有 `.stage[data-mode="system"]` 的场景退隐规则（`--recede: 0.58; --dust: 0.62;`、`.scene` 微虚、`.w-env / .w-cycle` 淡化、`.ruler / .plate` 隐藏、`.sys-etch` 显示）扩展为 `:is([data-mode="system"], [data-mode="folio"])`。
    - 新增 `.stage[data-mode="folio"] .lutie { translate: var(--folio-shift, 560px) 0; scale: var(--folio-back, 0.88); }` 与 `.stage[data-mode="folio"] .lutie__rig { filter: brightness(0.86); }`。
    - 新增 `.entry--folio` 坐标与图标尺寸，并将 `.entry .bubble__label` 字号提升至 `12.5px`（纯中文、清晰字距）。
14. **`prototype/css/console.css`**
    - 为 `.entry--folio` 增加与 `.entry--system` 完全一致的 `::before` 56×56 清透光学圆钮变形规则（`data-console="open"` 下位于 `right: 364px; top: 22px`，`::before` 的 `left: 2px; top: 2px` 对齐中心）。
15. **`prototype/css/system.css`**
    - 删除废弃的 `.save-preview*`、`.save-maintenance*`、`.save-actions*` 等原 `SavePage.vue` 样式（保留 `.save-photo` 若共用则迁入 `save-folio.css`）。
    - 同步让 `.stage[data-title="folio"]` 仅展示 `#saveFolio` 与 `#folioEntry`（与 `.stage[data-title="system"]` 对称）。
16. **`prototype/css/title.css` & `prototype/css/theatre.css`**
    - `title.css`：将 `data-title="system"` 的 HUD 显示白名单对称扩展至 `data-title="folio"`（允许 `#saveFolio` 与 `#folioEntry`）；**删除**第 896 行旧 hack `.stage[data-title="system"]:has(> .save-folio:not([hidden])) .hud { display: none; }`。
    - `theatre.css`：在 `data-memory-replay` 隐藏列表及 `data-mode="system"` 隐藏列表中补入 `.entry--folio` 与 `data-mode="folio"`。
17. **`prototype/css/save-folio.css`**（整文件重写）
    - 按第 2 节规范重写为有机液态水膜样式：复用 `.sheet` 显隐动效、左悬气泡与水舌淡入、零 `carveWell`/零硬边框、3 档字阶（最低 `13px`）、2×3 无框画廊、柔暗空白槽、单屏维护页，以及 `prefers-reduced-motion` / `[data-reduced-motion]` 支持。

---

## 4. 自动化测试更新与验收闸门

### 4.1 同步更新两套 Playwright 验收脚本
1. **`tests/save-folio.mjs`**：
   - 更新设置页断言：`#sheet` 的 tab 数量从 `5` 改为 **`4`**，验证不存在 `存档 SAVE` tab。
   - 新增顶角双气泡断言：观察舱、客厅、综合终端下 `#folioEntry` 与 `#sysEntry` 均可见且不重叠；测试从 `#folioEntry` 打开留影簿、`#folioEntry` ↔ `#sysEntry` 无闪横切、`#folioEntry` 关闭。
   - 更新留影簿几何与材质断言：
     - 验证存在 `.folio-sheet > .glass__body` 与 `.glass__light`（有机液态水膜），不存在 `.optics-canvas` 硬板；
     - 验证 3 个左悬 tab（`存入` / `读取` / `维护`），`维护` tab 内完成 `自动记录` 切换、导出/导入备份、损坏恢复校验；
     - 验证**零实时 `backdrop-filter`**、**单屏无溢出**（`scrollHeight <= clientHeight + 1`）、**无卡片硬边框**；
     - **新增防小字硬断言**：遍历 `#saveFolio` 内所有可见文本节点，断言 `parseFloat(getComputedStyle(el).fontSize) >= 12.5`（1820 基准，确保零 `< 12.5px` 装饰小字）！
     - 保持 APCA 实测对比度底线：主字 `|Lc| ≥ 75`，次字 `|Lc| ≥ 52`（主菜单 + 客厅房间双场景）。
2. **`tests/theatre-controls.mjs`**：
   - `.dialog-tools` 按钮数断言由 `4` 更新为 **`3`**（`回看 / 自动 / 隐屏`）。
   - 保留 `S` 快捷键测试，并将原点击 `[data-dialog-save]` 的步骤替换为点击右上角 **`#folioEntry`** 触发留影簿（断言 `stage.dataset.mode === 'folio'` 且对白游标不前进）。

### 4.2 最终必过串行验收序列（全部 exit 0）

```bash
# 1. 构建同步（TS + Vue Panel + 生产 dist）
npm run build

# 2. 锁定文件零改动核验（输出必须为空）
git diff -- prototype/js/agent-presence.js prototype/js/agent-presence-preview.js prototype/js/presence-orb.js prototype/css/agent-presence.css tests/agent-presence-smoke.mjs

# 3. 严格串行跑完 5 道自动化闸门
npm test
npm run smoke
node tests/koma-sound-game.mjs
node tests/save-folio.mjs
node tests/theatre-controls.mjs
```

### 4.3 必检实机视觉截图清单（`1600×900` 与 `1280×720`）
1. **观察舱顶角双气泡**（确认 `#folioEntry` 与 `#sysEntry` 沿舱壁弧线错落悬浮，不撞右侧快捷气泡与提示条）。
2. **观察舱展开留影簿（存入态）**（确认有机液态水膜 + 水舌托住「存入」气泡 + 露缇清晰陪伴在右侧 + 零硬框 + 无一堆小字）。
3. **留影簿「维护」页**（确认 3 行极简控件单屏清爽，无冗余说明文字）。
4. **综合终端顶栏**（确认 `[留影] [设置] [< 返回观察窗]` 三枚光学控件齐平不撞中央页签）。
5. **主菜单展开留影簿（读取态）**（确认居中液态水膜 + 右上角 `× 返回标题` + 「存入」气泡妥善灰置）。
6. **设置页（4 气泡）**（确认移除存档页后 4 颗气泡沿弧线均匀舒展）。
