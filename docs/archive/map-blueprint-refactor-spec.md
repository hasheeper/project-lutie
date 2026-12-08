# 3D 设施空间视图（MAP）重构参考文档（v2 · 纠偏定稿版）

> 历史提案。最终布局与材质见 [MAP 基线](../pre-llm-baseline.md#map-定案)。

> **⚠️ 接手 AI 必读（极其重要）**：
> 本项目此前已尝试过一版“压暗哑光蓝图（v1）”，实机效果**严重翻车（纯退步）**：画面变得灰黑肮脏、家具变成暗黑塑料块、培育柱顶盖变成丑陋的土褐色、水池与发光培育柱失去通透冰蓝光感，且最核心的**“透明墙壁层层穿帮重叠”一条没解决**。
>
> **本 v2 文档已彻底推翻 v1 错误前提。执行前必须先回滚 v1 改坏的文件到 `HEAD` 基线，再严格按本 v2 方案施工。**

---

## 第 0 步：先清理 v1 失败改动 & 牢记 4 条翻车红线

### 0.1 回滚 v1 改坏的地图文件（仅回滚以下文件，绝对不要 `git reset --hard`！）
工作区中还有已验收通过的开场序章、音乐凝胶、系统面板与音频代码，**只能精确回滚 v1 改坏的地图相关文件**：

```bash
git checkout HEAD -- \
  design-studio/contours.js \
  design-studio/finishes.js \
  design-studio/model.js \
  design-studio/overview.js \
  design-studio/rendering.js \
  prototype/css/map.css \
  prototype/css/rooms.css \
  prototype/js/map-fields.js \
  prototype/js/map-model.js \
  prototype/js/map.js \
  prototype/js/rooms.js
```
（并可删除旧临时计划 `docs/map-blueprint-plan.md`。）

> 以下所有源码行号均基于干净的 `HEAD`（`1d9b2be`）基线核对。

### 0.2 v1 翻车血泪教训（4 条死红线，触犯即失败）
1. **❌ 严禁把家具涂成深灰/炭黑实心块**：v1 把沙发、床、餐桌、厨台涂成 `#233c49`～`#496674` 死暗灰（`opacity: 1, roughness: 0.9`），结果比白模更像脏兮兮的暗色塑料模型屋。
2. **❌ 严禁把 `M.brass` 涂成不透明土褐色（如 `#977b53`）**：`M.brass` 同时用于**两根冰蓝培育柱的顶盖/底环**和锅炉，一旦变土褐，培育柱就像扣了两个棕色瓶盖，瞬间毁掉海洋科研美学。
3. **❌ 严禁压暗水池与培育柱发光度、严禁为了“简洁”删掉 3D 家具**：
   - 原版最好看的就是**清澈冰蓝发光水域 + 亮冰蓝培育柱 + 露缇荧光核心**，必须完整保留甚至衬托得更纯净；
   - 3D 家具是区分卧室/客厅/餐厅/观察室的关键空间锚点，**绝对不能删除家具**（删了家具房间立刻失去辨识度）。
4. **❌ 严禁在地板上额外画奇怪的同心圆/雷达光圈**：不要在生活区家具脚下硬叠割裂画面的圆环线条。

---

## 一、真正的核心病根（两件事必须同时治，顺序绝对不能错）

对照 `HEAD` 版 MAP 实机画面与 [design-studio/model.js](../../design-studio/model.js)，画面显乱、显廉价的根源是**两个并存的底层问题**：

### 病根 A（首要罪魁祸首）：全屋透明 X 光墙壁层层穿帮重叠 + 12 组玻璃隔断叠出乱线麻花
1. **该实的墙全做成 26% 透明玻璃片**（`finishes.js:32, 55`；`model.js:116-128, 275, 286`）：
   - 后方承重外墙（`east`/`south`）、卧室与卫生间的实体隐私墙、培育区背墙 `cultivation-backing`（切高还突兀地设为 `1.65m`）、水池与观察室地下挡土墙，全都是透明壳 + 加色亮线框。
   - 从西北俯视过去，观察室 / 楼梯 / 培育区 / 卫生间 / 卧室这一片**连续穿透 4～6 层透明墙**，前后墙互不遮挡，顶边、底边、立柱、切口全用 `AdditiveBlending` 叠成一团分不清前后的白色线框乱麻！
2. **中轴 `z = 0.8` 玻璃墙 + 错开 6cm 的 3 扇平行停靠推拉门**（`model.js:131-135`）：
   - `model.js:64-69` 每调用一次 `glass()`，就会同时创建 **1 块透明玻璃 + 发光四边线框 + 顶部 `wallCap` 亮线 + 2 根金属柱 + 底部带线框的金属压条**。
   - 全模型一共调用了 **12 次 `glass()`**！尤其是 `z = 0.8` 一整排中轴玻璃墙前，又在 `z = 0.86` 平行停了 **3 扇重叠推拉玻璃门**（`L133, L135`），再加上卫生间淋浴玻璃（`L287`）、楼梯挡板（`L144`），在地图正中央生生横切出一道密集的双层发光铁丝网！
3. **水池前缘四层套娃**：近外墙（`west`/`north`）+ 水池挡土墙 + 主观察窗 + `meniscus` 液面盒四套线框紧贴重叠。

### 病根 B（塑料感的真实物理来源）：家具半透明内发光 + 亚克力高光边 + 镜面地板 + 贴纸焦散
1. **家具像注塑树脂玩具**：`finishes.js:39-59` 给所有家具设了 `opacity: 0.72–0.86` + 内发光 `emissiveIntensity: 0.06–0.10` + 塑料粗糙度 `0.36–0.50`；`model.js:391-402` 又给 `soft/linen` 叠了强菲涅尔边缘自发光（`RIM = 0.7`）、给 `wood/white/dark` 叠了亚克力导光边（`addEdgeLight`）。
2. **地板亮面清漆与实时镜面倒影**：`finishes.js:34-35`（`roughness: 0.2, clearcoat: 0.3`）+ `overview.js:47`（`addFloorReflection`），把白模沙发清楚倒映在平板上，坐实“亮面亚克力展示盒”。
3. **水池焦散贴在两侧池壁且过于尖锐**：`finishes.js:169` 的单频 Voronoi（系数 `21`）+ `model.js:174-191` 的 `opacity: 0.8 × 1.3` + 两侧池壁 `wash` 贴片，像儿童泳池贴纸。
4. **10 级楼梯线框全权过曝**：`contours.js:111-115` 让 10 级台阶每级都有全亮顶边和立边，叠成一团发白栅格。

---

## 二、v2 正确视觉目标：「清澈冰蓝 · 精密建筑剖面微缩模型」

参考顶级建筑事务所剖面白模/玻璃模型与高质量等轴测室内图（*Monument Valley* 的清澈空间层次、高端建筑实墙剖面模型 × 海洋光学水体），确立 **4 条核心美学准则**：

1. **实墙真正做实（物理遮挡），一刀清除 70% 穿帮乱线**：
   - 把建筑中本该是**实体结构墙**的部分（`east`/`south` 后外墙、卧室与卫生间隐私实墙、培育区 `backing` 背墙、地下挡土墙）做成**高遮挡不透明哑光建筑墙体**（清澈深海雾蓝灰，不是死黑！），让前方的实墙**物理挡住背后的杂乱线条与背面家具**！
   - 墙体水平剖切顶口（`wallCaps`）做成干净利落的**细冰青建筑断面亮边 + 极淡断面填充**，一眼读懂完整建筑平面格局，清爽度直接跃升一个维度！
2. **玻璃极度克制，只留 2 处核心叙事透明面**：
   - **总览 MAP 模式下隐藏全部 3 扇平行重叠推拉门**（`z = 0.86`）与卫生间淋浴玻璃；
   - 中轴 `z = 0.8` 隔墙（干湿分区隔断）大幅削矮为极克制的 **`0.22–0.30m` 矮门槛/低玻璃踢脚**（取消 `1.1m` 高壁与多余金属柱、取消顶切亮框），彻底打通客厅—餐区—观察室视线；
   - 近外墙（`west`/`north`）紧贴基底收口，绝不立半截发亮玻璃挡在水池前；
   - 全场真正做清透玻璃的，**只留最核心的 2 处**：① **01 水池与 02 观察室主观察窗**（`L123`），② **两座发光培育柱玻璃管**（`L124` 观察室/培育井间玻璃保留极轻极淡通透面，无重框线）。
3. **100% 保住并衬托原版最出彩的「清澈冰蓝光感」**：
   - **水池与露缇**：保持清澈发光的深蓝→青绿水体（**绝不压暗成灰黑死水！**），只删掉贴在两侧池壁上的 `wash` 焦散片、略微柔化池底焦散网格（保留水波灵动闪光，不再像硬贴纸），露缇全息投影保持最澄澈的薄荷生物微光。
   - **两座培育柱**：完整保留原版清澈发亮的冰蓝培养液、发光样本球、上升气泡与微光环！`M.brass` 改为**清冷雅致的浅香槟银/雾铂金**（高明度、微金属感），彻底杜绝土褐色。
   - **生活区暖灯**：保持温柔暖琥珀小光晕，作为全图 10% 的克制人文暖点。
4. **保留全部 3D 家具作空间锚点，升级为「清润建筑石膏/白卡模型质感」**：
   - **不删家具，也不涂死黑**！保持**清润、明亮、克制的浅雾海蓝灰/建筑冷白灰**（一眼就能清晰辨认沙发、床、餐桌、厨台、观察椅，画面清透舒展）；
   - 彻底去除家具上的**半透明（改 `opacity: 1`）、内发光（`emissiveIntensity: 0`）、菲涅尔塑料边（`RIM = 0`）与亚克力导光边（移除 `addEdgeLight`）**，轮廓线权重压低至主建筑墙的 `25%–35%`，靠**温柔的方向光阴影 + 适度接触 AO**立出干净高级的建筑模型体积感！

---

## 三、逐文件精确改造清单（基于干净 `HEAD` 基线）

> **解耦原则**：通过 `createOverview(canvas, { style = 'map', ... })` 与 `createFacility(parameters, { style = 'workbench' | 'map' })` 区分游戏内 MAP 与 `design-studio/index.html` 独立工作台，确保工作台默认行为不受破坏。

### 1. `design-studio/model.js` —— 治本核心：实墙遮挡 + 清理 12 组玻璃重叠噪音
- **① 实体墙与透明玻璃彻底分家**：
  - 将后方外墙（`east`/`south`, `L118-119`）、卧室隔墙（`L275`）、卫生间实墙（`L286`）、地下挡土墙（`L121-122, L128`）与培育区背墙 `backing`（`L126-127`）在 `map` 模式下使用**新的不透明建筑墙体材质 `M.solidWall`**（不再共用透明 `M.wall`！）。
  - `backing`（`L127`）的 `cutawayHeight` 在 `map` 模式下从 `1.65` 统一降至 **`1.1`**，消除培育区中间那块高出一截的错位穿帮板。
  - 近侧外墙（`west`/`north`, `L116-117`）在 `overview.js` 中保留低切（紧贴池底/基座收口），且不产生突兀悬浮亮边。
- **② 大砍冗余重叠玻璃（消灭中轴双层亮线麻花）**：
  - **`L133` 与 `L135` 的 3 扇平行停靠推拉门**（`z = 0.86`）：在 `map` 模式下**直接不生成/隐藏**！
  - **`L287` 卫生间淋浴玻璃**：在 `map` 模式下**直接不生成/隐藏**！
  - **`L131, L134` 中轴 `z = 0.8` 干湿隔断玻璃**与 **`L144` 楼梯挡板**：在 `map` 模式下**高度压缩为 `0.24m` 极矮分隔门槛**（或仅画一条贴地微弱建筑分区细线，取消 `1.1m` 高玻璃面、取消金属立柱、取消顶切亮框），不再横切沙发、餐桌与楼梯。
  - **`L123` 主观察窗（核心）** 与 **`L124` 观察室/培育井隔窗**：保留清透 `M.glass`，但去掉 `glass()` 里给底边金属条额外生成的重复粗线框（`L67` 改 `outline = false`），只保留干净纤细的玻璃结构感。
- **③ 清理家具塑料边 & 楼梯过曝白栅格**：
  - `L391` `RIM` 表：在 `map` 模式下移除 `soft`、`linen`（设为 `0`），仅保留 `glass`/`vessel` 极轻折射光；
  - `L394` `EDGE` 表：在 `map` 模式下**移除全部家具材质**（`wood`/`white`/`dark`/`metal`/`brass`），只保留建筑主墙与楼板的极轻边光；
  - 轮廓线分级（`L360-388`）：拆分 3 套共享 `ContourMaterial`：
    - `structure`（墙体/剖切顶口 `wallCaps`）：主清晰线（`wallCaps` 略亮利落，立柱竖线略克制）；
    - `glass` / `water`：轻盈细线（水池 `meniscus` 顶边清晰，竖向和池底线压低到 `0.15–0.25`）；
    - `furniture`：极轻参考线（`contourGain: 0.22–0.30`，绝不与墙体争亮！）；
  - 10 级楼梯（`contours.js:111-115`）：`map` 模式下把楼梯踏步线权重压低至 `0.38`、踢面立边压至 `0.22`，消除刺眼白格栅。
- **④ 水池去贴纸但保清澈发光 + 岩体融合**：
  - 删除池壁两侧的 `wash` 焦散片（`L188-191`）；
  - 池底/浅台 `causticMaterial`（`L174`）：不乘 `1.3`，`opacity` 从 `0.8` 调至 **`0.42–0.50`**（依然波光粼粼、一眼认出是清澈水池，但不再刺眼抢戏）；
  - **保持**水体深浅渐变亮通透（`deep: 0x094566` → `shallow: 0x30bccb`）、保持 `poolGlow` 适中明亮（`3.6–4.0`，别砍死！）、完整保留露缇全息投影与培育柱发光介质（`L232-255` 培育柱发光参数**保持原版清澈亮冰蓝，绝不压暗！**）；
  - 隐蔽休息区岩体 `shelter`（`L196-202`）：材质微调为带深海冷青调的沉稳岩体（`0x1d4759`）并加微弱冷青边缘光（`addSurfaceRim(..., 'cyan', 0.3)`），融入水池不再像外来的橡皮泥球。
- **⑤ 地板 1m 建筑网格**：
  - 将 `floorJoints`（`L107-115`）合并为单个 `LineSegments` 放入独立组 `floorGrid`（`opacity: 0.08–0.10`），在 `overview.js` 中显式开启，同时保持 `dimensions` 隐藏。

---

### 2. `design-studio/finishes.js` —— 清润高级的建筑模型材质表（严禁死黑与土褐！）

| 材质键 | `HEAD` 原值 | `map` 模式建议重构值 | 视觉效果说明 |
| :--- | :--- | :--- | :--- |
| **`solidWall`**（新增） | （原共用透明 `wall`） | `color: 0x264d63`, `roughness: 0.78`, **`transparent: false, opacity: 1`**, `envMapIntensity: 0.35` | **治乱核心！** 沉稳清冷的实心建筑墙体，彻底遮挡背后杂线，不发暗也不发黑 |
| `slab` / `plinth` | `0x275a78 / 0x2f6c8c`, `opacity .8` | `0x1b4259 / 0x16384d`, `roughness: 0.80`, `opacity: 0.96` | 稳重托底基座，托住整栋建筑 |
| `floor`（含 `livingFinish`） | `0x1b4560`, `roughness .2, clearcoat .3` | `0x183f57`, `roughness: 0.72`, **`clearcoat: 0`**, `envMapIntensity: 0.30`, `opacity: 0.96` | **去镜面亚克力！** 清澈深海哑光底板，比 v1 亮润通透得多 |
| `wet`（亲水台/池底） | `0x26768f`, `roughness .22, clearcoat .35` | `0x1e6078`, `roughness: 0.52`, `clearcoat: 0.08`, `opacity: 0.96` | 带微润水感的浅蓝灰亲水石板 |
| `panel`（培育背板等） | `0x4c7e94`, `opacity .7` | 归入 `solidWall` 或 `0x2d5a70`, `roughness: 0.76`, `opacity: 1` | 扎实遮挡培育井后方结构 |
| `glass` / `vessel` | `opacity .10 / .14` | 保持极清透 `opacity: 0.08 / 0.12`, 锐利微光 | 仅用于主观察窗与培育柱 |
| **`soft` / `linen`**（沙发/床） | `0xc9d9db / 0xdfeaea`, `opacity .85, emissive .10` | **`0x8fb0bc / 0xa8c5cf`**, `roughness: 0.78`, `sheen: 0`, **`emissiveIntensity: 0`, `opacity: 1`** | **清润浅冷灰石膏模型感！** 彻底去掉白模自发光塑料感，同时比 v1 明快清爽 3 倍 |
| **`wood` / `white`**（桌/柜/洁具） | `0x9fb8c0 / 0xbccfd2`, `opacity .74, emissive .07` | **`0x6f93a3 / 0x99b8c4`**, `roughness: 0.70`, **`emissiveIntensity: 0`, `opacity: 1`** | 干净清晰的建筑体块，与地板保持良好明度差，绝不泥泞脏黑 |
| `dark`（厨柜底座/茶几脚） | `0x1b3f57`, `opacity .86` | `0x284e63`, `roughness: 0.72`, `opacity: 1` | 沉稳深蓝灰，不再死黑 |
| `metal` / **`brass`** | `0x98b8c0 / 0xa3bcc2`, `metalness .08` | `metal`: `0x7aa0b0, metalness: 0.35, roughness: 0.42, opacity: 1`；<br>**`brass`: `0xc4b596, metalness: 0.38, roughness: 0.36, opacity: 1`** | **清冷淡香槟铂金！** 绝不是土褐色，培育柱顶盖和锅炉保持高级冰冷科研仪器感 |
| `glow`（培育样本） | `0x7ceaf0, emissiveIntensity: 2.1` | **保持原值 `2.0–2.1`！** | 保住最核心的生命发光焦点 |
| `warm`（台灯/落地灯） | `emissiveIntensity: 3.2` | `0xffe09e, emissiveIntensity: 1.9` | 温柔暖灯不过曝成白点 |

- **焦散纹理（`createWaterTextures`, `L169`）**：
  - 把尖锐单频蜂窝 `Math.exp(-Math.pow((second - first) * 21, 2))` 适度柔化为系数 `11–13`（不要柔化过度导致水波糊成泥巴），保留清晰清透的水光涟漪感。
- **反光环境（`createReflectionEnvironment`, `L138-151`）**：
  - 将反光卡强度从 `3.6 / 2.0 / 2.2` 适度收到 `2.2 / 1.3 / 1.4`（降过曝，不砍暗）。

---

### 3. `design-studio/contours.js` & `design-studio/rendering.js` & `design-studio/overview.js`
1. **`contours.js`**：
   - 支持每个 `ContourMaterial` 独立设置 `userData.contourWidthScale`（默认 `1`），在 `tuneContours` 中乘以该系数：
     - `wallCaps` 建筑剖切顶口（L1）：`widthScale = 1.05, gain = 0.95`（锐利干净，定义全场建筑骨架）；
     - 实墙/楼板外缘（L2）：`widthScale = 0.75, gain = 0.50`（稳重克制）；
     - 玻璃/水体弯月线（L3）：`widthScale = 0.65, gain = 0.42`；
     - 家具轮廓（L4）：`widthScale = 0.50, gain = 0.24`（只做极轻的边缘描边，绝不发光糊一片）；
   - `amber` 校准为清透暖香槟色 `0xf0c784`。
2. **`rendering.js`**：
   - **光照保持明亮清透，不要压成阴间暗房！**
     - `sun`: `0xd8f3ff, intensity: 1.75`（保留清脆的建筑阴影与明暗体块！），`shadow.intensity: 0.65`；
     - `fill`: `0xffd9a0, intensity: 0.48`；
     - `sky`: `0x90cce0 / 0x102a3b, intensity: 0.34`；
     - `scene.environmentIntensity`: `0.50`（去塑料高光泛滥，但保持冰蓝通透感）。
   - **SSAO 温和增强**（`L177`）：从 `1. - min(.2, occlusion * .08)` 提到 **`1. - min(.32, occlusion * .16)`**（拉出家具脚、墙角、楼梯的清晰建筑接触阴影，但绝不发脏发黑！）。
   - **Bloom 适度收敛**（`L160`）：从 `smoothstep(.85, 1.6, l)` 微调到 **`smoothstep(1.0, 1.8, l)`**，`SPREAD` 微调至 `[.12, .05, .02, .009]`——实墙与家具完全不泛白雾，但露缇、培育柱和暖灯依然拥有迷人光晕！
3. **`overview.js`**：
   - `map` 模式下**关闭 `floorReflection` 实时镜面反射**（消灭亚克力倒影 + 省一遍离屏渲染）；
   - 启用 `facility.groups.floorGrid.visible = true`；
   - **不要添加生硬的圆环/雷达地板贴片**！选中/悬停区域时保持原本优雅克制的角标框线 `marks`（可配极淡、严格贴合房间边界的柔和底色微亮，绝不能画出超出或切割家具的圆环）。
   - 保持 `prototype/js/map-fields.js` 湿度等值线与以太流向在生态视图默认完全隐藏，仅在对应 tab 开启。

---

## 四、不可破坏的工程边界与契约

1. **5 个锁定文件绝对不可修改**：
   - `prototype/js/agent-presence.js`
   - `prototype/js/agent-presence-preview.js`
   - `prototype/js/presence-orb.js`
   - `prototype/css/agent-presence.css`
   - `tests/agent-presence-smoke.mjs`
2. **`overview.js` 返回接口完整保留**：`rooms, floors, her, add, site, metrics, details, resize, aim, step, project, roomAt, look, render, dispose`；`facility.selectable` 与 `model.floors`（含 `water: true`）结构不可破坏。
3. **合批器 `design-studio/batching.js` 兼容**：
   - 任何 `transparent && DoubleSide` 材质须设 `forceSinglePass = true`；
   - `ContourMaterial` 仅复用 3–4 个共享实例（仅 `outerWalls` 因独立裁剪面保留 `clone()`）；
   - `renderer.setClearColor(0x000000, 0)` 保持透明背景；禁止运行时 `backdrop-filter: blur()`。
4. **8GB Mac 串行纪律**：改完必须先 `npm run build`，所有 Playwright 套件严格串行执行，严禁并发。

---

## 五、强制 A/B 实机目检验收标准（接手 AI 必须执行）

落地后**必须**用 `vite preview --port 0` + Metal GPU Playwright（`deviceScaleFactor: 2`）截取 **生态视图、01/04 区域聚焦、湿度视图、以太流向、`design-studio/index.html`** 共 6 张图，并**与 `HEAD` 原版截图逐项肉眼对比**。以下 6 条**缺一不可**，任一条翻车必须当场返工调参：

- [ ] **墙壁穿帮彻底消失**：后外墙、卧室/卫生间实墙、培育背墙真正实现物理遮挡，中轴再无双层推拉门亮线栅栏，4 个区域的空间边界一秒清晰可读。
- [ ] **比原版更清爽高级，绝不比原版更暗更脏**：整张图保持诺伦斯深海冰蓝的清澈通透感，零死黑泥泞感。
- [ ] **培育柱与水池光彩不减反增**：两座培育柱依然晶莹发蓝光、**零土褐色顶盖**；水池清澈有波光、无侧壁焦散贴纸，露缇全息投影清晰突出。
- [ ] **家具保留且彻底去塑料**：沙发、床、餐桌、厨台清晰可辨，呈现清润浅冷灰建筑模型体块感（零半透明内发光、零亮塑料边、零脏灰炭块）。
- [ ] **地板无亚克力镜面倒影，且无多余圆环噪点**：深海哑光底板 + 极淡 1m 建筑网格，干净耐看。
- [ ] **全套串行测试 100% 通过**：`npm run build` → `npm test` → `node tests/koma-sound-game.mjs` → `node tests/save-folio.mjs` → `node tests/theatre-controls.mjs` → `npm run smoke`，且 `git diff --stat` 确认 5 个锁定文件零改动。
