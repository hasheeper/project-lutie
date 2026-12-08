# 《光与水的孩子 · Lutie》统一终端侧栏（`console-wing`）去塑料板改造规格（跨 AI 交接稿）

> **用途与定位**：承接上一轮 [《UI 底材光学与字体权重校准规格》](ui-material-typography-calibration-spec.md) 的验收结果。上一轮已成功解决档案左栏裸奔、字重发虚、塑料白边按钮与主 HUD 液囊反光问题；但终端三页共用的**统一 3D 侧栏翼板（`.console-wing`）本体依然呈现严重的「实心深蓝塑料板 + LED 灯带发光边」观感**。本文档给出彻底将侧栏改造为「通透厚切面深海光学熏玻璃」的完整工程方案。
>
> **参考锚点（实施前请务必对照）**：
> * 概念视觉定调：[`refs/in-game/console/01-facility-control.png`](../../refs/in-game/console/01-facility-control.png)、[`02-concept-web.png`](../../refs/in-game/console/02-concept-web.png)、[`03-archive-relics.png`](../../refs/in-game/console/03-archive-relics.png)（三张定调稿中，左右侧翼均为**能隐约透出深海大厅暖灯与水景深度的厚切面熏玻璃**，绝非不透明实心板）。
> * 仓内已验证的材质标杆：
>   * 通透感基准：[`prototype/css/console.css`](../../prototype/css/console.css) 的 `.cslot-catalog-plate`（档案左栏，半透深海冷青 `0.38–0.46`）与 [`ending.css`](../../prototype/css/ending.css) 的 `.cabinet-case`；
>   * 7mm 厚玻璃内墙折光基准：[`prototype/js/settle-ledger.js`](../../prototype/js/settle-ledger.js) 的 `drawRelief()`（`L19-46`）与 `bake()`（`L58-70`）。
>
> **严禁红线**：
> 1. **严禁触碰 `agent-presence` 相关任何文件**。
> 2. **严禁给 `.console-wing` 引入运行时 `backdrop-filter: blur()`**（保持零 runtime blur，100% 在现有静态 2× Canvas 烘焙体系 `L.ConsoleOptics` 内完成，零帧率退化）。
> 3. **保持 `L.ConsoleOptics.bakePlate` 向后兼容**：新增的所有光学选项必须为可选参数，默认值保持旧行为，**不得误伤** `confirm.js`、`settle-ledger.js`、`season.js`、`ending-exhibit.js`、`web-dock.js`、`archive-relief.js`、`run-folio.js` 或外框 `backplane`！

---

## 一、 塑料板病灶的精确代码根因（为什么看着像 PVC 塑料板）

直接对照 [`prototype/js/console.js`](../../prototype/js/console.js)（`L140-217`）与 [`prototype/js/console-optics.js`](../../prototype/js/console-optics.js)（`L198-365`），当前统一侧栏存在 **4 处叠加失真**：

1. **致命伤 · 100% 不透明死色填充（`console.js:202`）**
   ```js
   tint: ['#0e283b', '#0c202f', '#0b1e2d'], // alpha = 1.0 完全不透光！
   ```
   三个色标明度差仅约 3%，铺在 `624×696`（档案右翼）/ `452×756`（星网右翼）/ `326–356px`（地图双翼）整块大板上，把背后已经柔焦降亮的水下大厅与暖灯 100% 堵死——放在通透的深海玻璃终端里，大脑立刻将其识别为**实心哑光 PVC / 塑料挡板**。
2. **外框过曝像「LED 霓虹灯带」（`console-optics.js:290-362`, `console.js:168-192, 208-211`）**
   * `scatterWidth: 5.0, scatterStrength: 1.0` 在整块板外圈打出 5px 亮青霓虹晕；
   * `rimG`（`console-optics.js:320-324`）硬编码全周高亮（左上 `0.84`、中段背光 `0.30–0.52`、右下 `0.64`），且无参数可控；
   * `hotspots` 再叠两段 `alpha: 0.94, glow: 0.32, r: 240` 的强烈白光弧。
   * **「100% 不透明深蓝平板」+「全周亮青白双线发光框」= 最典型的廉价边发光亚克力板**。
3. **死板 9px 等宽平行内线（`console.js:201`）+ 零内部厚壁折光（缺 `drawInterior`）**
   * `uniformBevel: { inset: 9, thickness: 0.9, alphaTop: 0.34, alphaMid: 0.16, alphaBot: 0.26 }` 绕整圈画了一条等粗内线，像注塑塑料壳的合模缝；
   * 相比 `settle-ledger.js` 的 7px 方向性玻璃切面墙（`drawRelief`），统一侧栏完全没有 `drawInterior`，整片大板毫无“厚玻璃切面体积感”和表面微质感。
4. **遗留的工程历史债务（半透后的防穿帮前提）**
   * 当初被写成不透明，是为了遮挡两处底层元素：① 空间调度（MAP）的中央凹槽 `mapBay`（`x: 344..1450`）向左右翼背面伸入了约 `24–28px`；② 认知概念网（WEB）的亮星与星线会直接穿过右翼背面。
   * **本方案必须同步干净地解决这两处底层穿帮**，才能放心释放玻璃的通透质感。

---

## 二、 目标材质体系：LUTIE OS 光学厚度梯度

改造完成后，整个终端从背景到交互层将形成**连续、递增的真实光学熏玻璃阶梯**（彻底消除左右两半材质断层）：

| 层级 | 元素 | 有效透明度区间 | 视觉职责 |
| :--- | :--- | :--- | :--- |
| **L0** | 观察舱退景背景 | 柔焦 + `brightness(0.36)` | 深海水体、暖灯与岩壁氛围 |
| **L0.5** | 全屏大底板 `backplane` | `0.14 – 0.24`（不变） | 统一终端玻璃外框 |
| **L1** | 档案左栏 `.cslot-catalog-plate` / `.cabinet-case` | `0.38 – 0.46`（不变） | 轻透吸光目录底板 |
| **L2a** | **MAP 左右翼 & ARCHIVE 右翼（本轮核心）** | **`0.54 – 0.64`（中透、边厚）** | 背后大厅暖灯与深海微光隐约呼吸，同时稳保 APCA `-Lc 70+` 阅读对比度 |
| **L2b** | **WEB 节点详情右翼（本轮核心）** | **`0.70 – 0.78`（深熏玻璃）** | 稳压背后亮星与星线不干扰文字，同时保留星海雾气纵深 |
| **L3** | 翼内凹槽托盘 / 选中态 / 主按钮 | 已在上轮统一（不变） | 克制柔和焦点交互 |

---

## 三、 分步精确实施规格

### Step 1：扩展 `L.ConsoleOptics.bakePlate` 的真实玻璃光学原语（`prototype/js/console-optics.js`）

保持所有既有参数完全向后兼容，新增以下 **3 个可选能力**（仅在调用方传入时激活，零破坏性）：

1. **可控外缘折光强度与背光衰减（解决 `rimG` 硬编码过亮问题）**
   * 在 `bakePlate` 的第 7 步 `rimG`（`L315-328`）增加可选参数 `cfg.rimStops`（数组 `[a0, a1, a2, a3, a4]`）或 `cfg.rimAlphaScale`（默认 `1`）：
   * 侧栏调用时，让背光中段边缘真正**溶入暗海**（如左上 `0.54` → 过渡 `0.26` → 中段背光 **`0.10–0.13`** → 过渡 `0.20` → 右下回弹 `0.34`），彻底告别“全周发白的硬边框”。
   * 同步允许第 6 步暗对比边（`L310`）受 `cfg.darkRimAlpha` 控制（默认 `0.36`，侧栏可收至 `0.26` 避免生硬黑线感）。
2. **比尔-朗伯中心透光 / 边缘微暗纵深（Center-Clear, Edge-Deep）**
   * 在 `bakePlate` 填充 `cfg.tint` 之后（`L237` 之后），新增可选 `cfg.centerClear`（例如 `{ alpha: 0.14, rx: 0.48, ry: 0.44 }` 或直接支持 `cfg.radialClear`）与更柔和的边缘内吸收：
   * 利用 `globalCompositeOperation = 'destination-out'` 在面板中央区域做极轻微（`0.08–0.14`）的柔和径向减淡，或通过**径向透明渐变叠加**实现“**中心微通透、越靠近曲面边缘越深邃厚重**”的光学玻璃折射厚度感（一举打破扁平单色块的塑料感！）。
3. **极微细光学磨砂颗粒纹理（Optical Micro-Grain，去除塑料光滑感与色带）**
   * 新增可选 `cfg.grainAlpha`（默认 `0`；侧栏建议 **`0.016 – 0.022`**）：
   * 在模块内缓存一张一次性生成的 `128×128` 无缝单色细颗粒 offscreen canvas（固定种子或一次性随机，高冷青灰微噪点，**零运行时开销**）；
   * 在 `ctx.clip(outerP)` 内部以 `createPattern(grainTile, 'repeat')` 叠一层极低不透明度的微质感纹理——肉眼完全看不到“噪点”，但整块 `624×696` 大板的表面立刻从“光滑塑料/网页色块”变成“精密喷砂微蚀刻的光学石英玻璃”。

---

### Step 2：重铸统一侧栏翼板配方（`prototype/js/console.js` `getWingCanvas`）

改造 [`prototype/js/console.js`](../../prototype/js/console.js) 的 `getWingCanvas(side, w, h, sillInset = 0, mode = 'map')`（`L140-229`）：

1. **按场景传入双档熏玻璃透明度（彻底替换 `#0e283b` 死色）**
   * `layoutWings()` 中把 `wing.dataset.wingMode || 'map'` 传入 `getWingCanvas`，缓存 key 纳入档位（`clear` 用于 `map` / `archive`，`web` 用于 `web`）：
   * **`map`（左/右翼）与 `archive`（右翼）——通透深海熏玻璃**：
     * `tint`: `['rgba(12, 40, 58, 0.58)', 'rgba(7, 27, 41, 0.52)', 'rgba(6, 23, 36, 0.62)']`
     * 配合中心极轻透亮衰减（`centerClear` 约 `0.08–0.10`），实效中心透明度约 `0.48–0.52`，边缘厚壁叠吸收后约 `0.66–0.72`——透过玻璃可以柔和感受到大厅远景暖灯与水下光影，同时文字在暗海冷青地板上稳保高清晰度。
   * **`web`（节点详情右翼）——深海星云熏玻璃**：
     * `tint`: `['rgba(11, 36, 52, 0.74)', 'rgba(6, 24, 38, 0.70)', 'rgba(5, 20, 33, 0.78)']`
     * 配合极轻中心透亮衰减（约 `0.05`），保证背后的星图星座隐约透出梦幻星云层感，但绝不刺穿检视器文字。
2. **引入 7mm 真实玻璃切面厚壁（对标 `settle-ledger.js` `drawRelief`）**
   * 为所有侧栏传入 `drawInterior(ctx, outerP)`：
     * 沿 `outerP` 内切绘制一条 `14px` 线宽（裁切后内部实际呈现 **7px 物理玻璃壁厚**）的方向性折光壁：
       * 左上迎光端：`rgba(190, 238, 248, 0.20)` → 22% 处柔收至 `rgba(176, 230, 244, 0.04)` → 52% 处 `transparent` → 右下背光端转入深海暗厚壁 `rgba(2, 16, 26, 0.42)`。
     * 再叠加一层极柔的顶部斜角冷青环境反光掠过（代替僵硬平光）。
3. **大幅收敛「LED 灯带感」外缘与僵硬平行内线**
   * `uniformBevel`: `{ inset: 7, thickness: 0.85, alphaTop: 0.22, alphaMid: 0.04, alphaBot: 0.13 }`（紧贴 7px 折光厚壁内沿，背光中段几乎隐没，彻底去掉塑料壳缝感！）；
   * `edgeAbsorb`: `0.42`, `edgeWidth`: `24`；
   * `innerEdgeLight`: 从 `0.12` 收至 **`0.045`**（消除内壁青色霓虹散边）；
   * `sheenAlpha`: 从 `0.11` 收至 **`0.055`**（柔和大面积玻璃反光，不发白）；
   * `grainAlpha`: **`0.018`**（精密光学微蚀刻质感）；
   * `rimWidth`: **`1.05`**（原 `1.35` 偏粗硬），配合 `rimStops: [0.54, 0.26, 0.11, 0.20, 0.34]`；
   * `scatterWidth`: **`2.8`**（原 `5.0`），`scatterStrength`: **`0.34`**（原 `1.0`，砍掉三分之二廉价外发光晕）；
   * `hotspots`（克制、局部的湿润玻璃折光点，不再全角过曝）：
     * 左上主高光：`r: 150–170`（原 `210–240`）、`width: 1.45`（原 `1.75`）、`alpha: 0.58`（原 `0.94`）、`glow: 0.10`（原 `0.32`）；
     * 右下回弹高光：`r: 120–145`（原 `170–210`）、`width: 1.1`（原 `1.35`）、`alpha: 0.32`（原 `0.54`）、`glow: 0.05`（原 `0.18`）。
   * `shadow`: `[22, side === 'left' ? 5 : -5, 10, 0.38]`（更松弛的悬浮空间感，减少硬黑压边）。

---

### Step 3：彻底解决半透后的底层穿帮问题（MAP 凹槽 & WEB 星图）

这是决定改造能否“丝滑无瑕疵”的关键工程步骤，缺一不可：

1. **修复 MAP 中央凹槽 `mapBay` 穿透左右半透翼板（`prototype/js/console.js` + `prototype/js/console-optics.js`）**
   * 现状冲突：`wingLeft` 占据 `x: 42..368`，`wingRight` 占据 `x: 1422..1778`，而 `mapBay`（`console.js:128`）为 `roundedBay(344, 152, W - 370, 882, 56, 8, 12)`，左右各向翼板背面伸入了 `24–28px`！翼板变半透后，`mapBay` 的亮青竖线会直接透过玻璃切在文字下面。
   * **推荐工程解法（干净、精确、零视觉冲突）**：
     * 在 `bakeInset`（`console-optics.js:149-192`）处理 `cfg.bay` 时，沿用已有的 `dockCutout` 羽化裁切思想，支持可选 `cfg.bay.wingCutouts`（或直接把左右两翼覆盖区域 `x < 372` 与 `x > W - 400` 处的 `mapBay` 描边与底色用柔和的横向羽化梯度 `destination-out` 渐隐淡出，羽化宽度 `~26px`）——或者将 `mapBay` 的左右边界收拢至两翼内腰边缘外侧（`x0 ≈ 372, x1 ≈ W - 402`），使凹槽自然环抱中央 3D 设施，**绝不钻进半透明侧翼背面**！
     * 验收标准：放大查看 MAP 左翼右侧边和右翼左侧边，**不得看到任何穿帮竖线穿过透明翼板**。
2. **保护 WEB 节点详情右翼不被背后高对比亮星干扰（`prototype/css/console.css`）**
   * WEB 右翼已经使用了深一档熏玻璃（`0.70–0.78`），如果实机目测在亮星极密集区域（如 `scenario=buds&focus=glass` 或后期多星簇）仍有亮星微刺文字，可在 `.stage[data-mode="web"][data-web-focus="open"]` 状态下，给右翼容器底层（翼板 `canvas` 正后方，利用同一 `--wing-outline` 裁切或极柔和宽径向暗晕）加一层极柔的深海暗化过渡，使星光柔和退隐在玻璃后方而不突兀截断。
3. **顺手检查 `archive` 右翼内部与左栏的视觉呼应（`prototype/css/console.css`）**
   * 当档案右翼从不透明 `#0e283b` 变成 `0.52–0.62` 通透深海熏玻璃后，检查 `.archive-stamp`、`法叶街的焦糖布丁`、`.relic-fields`、`.archive-cta-cradle` 与左侧 `.cslot-catalog-plate` 的对比度是否均衡：
   * 预期文字会因为背景透出微妙深海层次而显得“真正嵌在玻璃内壁上”，如遇局部极浅字符（例如 `.relic-field__sub` 或 `.archive-stamp__en`）在透光暖灯处略淡，微调其最低不透明度不低于 `0.74` 即可。

---

## 四、 反模式防踩坑清单（严禁跑偏）

1. **严禁把侧栏改得太透（`< 0.45`）导致文字糊在花背景上**：侧栏承载了最密集的详情读数、字段账本与操作按钮，必须守住 **`0.52–0.64`（MAP / Archive）** 和 **`0.70–0.78`（WEB）** 的甜区——“一眼能看出它是通透深海玻璃，但阅读文字毫不费力”。
2. **严禁把外框完全删到看不见（又变“二极管”）**：保留 `rimStops` 迎光 `0.54` + 7px 方向性厚壁 + 局部克制 `hotspots`，只是**砍掉塑料感的 5px 霓虹晕、0.94 死白灯带和 9px 等宽橡胶壳缝**，让玻璃轮廓呈现出像 `settle-ledger.js` 和概念稿 `01/03` 一样的优雅光学切面。
3. **严禁顺手改坏 `confirm.js` / `settle-ledger.js` / `backplane`**：`ConsoleOptics.bakePlate` 的新参数全部保持可选、默认兼容旧值。
4. **严禁在 `console.css` 里给 `.console-wing` 加 `backdrop-filter: blur()`**：保持静态 2× Canvas 零模糊高性能渲染。
5. **严禁触碰 `agent-presence` 任何文件**。

---

## 五、 实机逐屏验收与回归测试清单

实施完成后，**必须**在 1820×1024 视口（`http://127.0.0.1:5173/prototype/`）下逐一截屏目视复核以下 6 个画面（推荐与 `refs/in-game/console/01..03` 并排对照）：

### 1. 视觉逐屏验收
* [ ] **Archive · 感官信物（`?preview=v3-play&scenario=archive`）**：左右两半材质彻底统一进同一套深海光学熏玻璃！透过右翼可以隐约感受到大厅暖灯与深海水深，7px 切面厚壁自然立体，彻底告别实心深蓝塑料板和 LED 亮白灯带边。
* [ ] **Archive · 快照记忆 / 研究所记录 / 历代封存**：切遍全部 4 个子页，右翼玻璃通透度、字体对比度、底部 `.archive-cta-cradle` 凹槽按钮全部协调清晰。
* [ ] **MAP · 空间调度双翼（`?preview=v3-play&scenario=tools`）**：左右两翼均为通透深海厚玻璃，**左右翼边缘背后绝无 `mapBay` 竖线穿帮**，中央 3D 设施与双翼之间既有空气呼吸感又层次分明。
* [ ] **WEB · 认知概念网节点详情右翼（`?preview=v3-play&scenario=buds&focus=glass`）**：右翼呈现深海星云熏玻璃质感，星图微光隐约透底但不干扰文字阅读，切出/收起过渡顺滑。
* [ ] **跨页切换动效（`空间调度 ↔ 认知概念网 ↔ 信物与档案`）**：切页时两片光学玻璃柔和交叉过渡，无闪烁、无重影穿帮。
* [ ] **回归检查 Confirm 弹窗与观测手记（`settle-ledger`）**：确认 `ConsoleOptics.bakePlate` 的向后兼容未改变已有弹窗与手记的视觉表现。

### 2. 自动化校验
```bash
npm test
npm run build
node tests/agent-presence-smoke.mjs
```
三项全部 PASS，浏览器 Console 零新增报错。
