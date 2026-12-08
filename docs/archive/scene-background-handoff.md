# LUTIE 场景背景资产核对与前端交接

核对日期为 **2026-12-05（上海时间）**。原稿范围为 12 月 4 日修改的 7 张 PNG，以及同日的主观察舱 PSD。本文记录仓库内的素材路径、已生效的背景和下一阶段待补场景。

## 1. 素材档案

7 张新图均为 **2816 × 1584、精确 16:9、RGB 单帧、无人空镜**。七张全尺寸 PNG 与主观察舱 PSD 已从 Downloads 复制到仓库，SHA-256 与原文件逐一一致。Downloads 原稿继续保留。

![场景背景核对图](scene-background-contact-sheet.jpg)

| 资源键 | 仓库文件 · 下载原名 | 画面核对 | 接入状态 |
| --- | --- | --- | --- |
| `room-bedroom` | [room-bedroom.png](../../references/game-hud/backgrounds/room-bedroom.png) · `Koma-1-v1 (26).png` | 暖木床铺、圆球床头灯和磨砂玻璃移门。干燥室内，门后仍是暖色生活区。 | 已入库，待用于 04 生活区子空间预览或指定剧情。当前无独立卧室行动。 |
| `room-office` | [room-office.png](../../references/game-hud/backgrounds/room-office.png) · `Koma-1-v1 (29).png` | 深青灰小隔间、贴窗终端、低矮发光屏、黄铜框与高水位水池齐全。 | 已入库。后台已有 `office`，待替换原型中的通用隔窗背景与 MAP 预览。 |
| `room-wetdeck` | [room-wetdeck.png](../../references/game-hud/backgrounds/room-wetdeck.png) · `Koma-1-v1 (30).png` | 干湿交界清楚，左侧暖光室内与右侧蓝色水池贯通，扶手石阶完整。 | 已入库，待用于 01 亲水平台预览或入水前奏。水域 `pool` 主观察切面走主观察舱。 |
| `outing-street` | [outing-street.png](../../references/game-hud/backgrounds/outing-street.png) · `Koma-1-v1 (32).png` | 港口商业街、港湾透视、暖色店铺和黄铜路灯都吻合。现稿是蓝天直射阳光，和蓝调傍晚规格有出入。 | 晴天原稿先入库，待用于提箱同行、MAP 与档案。蓝调傍晚版仍属待补美术。 |
| `outing-shoal` | [outing-shoal.png](../../references/game-hud/backgrounds/outing-shoal.png) · `Koma-1-v1 (34).png` | 晴天、湿沙、浅水洼、青色海玻璃和远处白灯塔。符合清亮的自然浅滩方向。 | 已入库，待用于提箱同行、目的地缩略图和终局放归。技术键沿用 `shoal`。 |
| `outing-institute` | [outing-institute.png](../../references/game-hud/backgrounds/outing-institute.png) · `Koma-1-v2 (3).png` | 浅石墙、高拱窗、午后斜光和深木前台，画面留白清楚。 | 已入库，待用于本部实地场景与献给诺伦斯舞台。舱内接报和访客仍用舱内背景。 |
| `terminal-web` | [terminal-web.png](../../references/game-hud/backgrounds/terminal-web.png) · `Koma-1-v1 (35).png` | 深蓝黑水面，保留中下部延向右侧的偏亮青白光带。 | 已绑定 WEB 背景，沿用终端现有虚化和整体亮度。 |
| 通用终端 / ARCHIVE | [Koma-3-deep-bay.png](../../references/game-hud/Koma-3-deep-bay.png) | 复用当前主观察舱原图。 | 现有通用背景继续指向同一文件。 |

浏览器已验证 WEB 请求新的 `terminal-web.png`，ARCHIVE 请求 `Koma-3-deep-bay.png`。Vite 生产构建保留 WEB PNG 原始字节，并将 CSS 地址解析到产物。观察舱工作 PSD 未进入发布包。[WEB 样式入口](../../prototype/css/web.css#L411)

现有资源继续作为接线基线。客厅、餐厨、培养室由 `shore.js` 引用 [shore-living.png](../../references/game-hud/shore-living.png)、[shore-dining.png](../../references/game-hud/shore-dining.png) 和 [shore-support.png](../../references/game-hud/shore-support.png)。主观察窗 HUMAN 背景当前在 [prototype/index.html](../../prototype/index.html#L95) 引用 [Koma-3-deep-bay.png](../../references/game-hud/Koma-3-deep-bay.png)。MAP 中 `pool` 和 `office` 的既有预览仍分别使用 Deep Bay 与 Ocean Bay，可在接线时单独替换对应缩略图。[console-map.js](../../prototype/js/console-map.js#L27)

## 2. 主观察舱 PSD 与九层映射

主观察舱工作 PSD（原名 `Koma-3-deep-bay (3).psd`）保留在本地。用 `python tools/export-observation.py --psd /path/to/observation-chamber.psd` 可重建九层运行素材。原稿规格为 **2496 × 1664、8-bit RGB、3:2**。包含 13 个顶层像素层。PSD 内的「锁定原图」和保存的合成预览，分别与项目现用 `Koma-3-deep-bay.png` 逐 RGB 像素比较，均完全一致。该 PNG 可直接用作像素锚定的 `original.png` 和静态降级图。

PSD 中各层目前标记为可见，且栈顶有全不透明的「残余底图」。导出应按下表显式选择层和重组顺序。PSD 里有两组同名图层，使用层 ID 识别。

![主观察舱九层来源对照](observation-background-layer-sheet.jpg)

| 输出 | PSD 图层 ID | 切分与运行用途 |
| --- | --- | --- |
| `L1` 窗外远景 | **11 残余底图 + 2 Background** | 11 满幅不透明，2 只有上方约 70% 画布有像素。以 11 兜底、2 提供窗外岩壁和远海，重点校验两者交界。最慢视差，轻度远景 DoF。 |
| `L2` 窗外海草 | **12、13** | 两株合为一张透明图，保留两个分区各自的根部锚点。低速摆动，与 L1 同做远景 DoF。 |
| `L3` 顶部水面 | **14** | 水面局限于顶梁上方，UV 扰动只读水面区域。锚住和 L4 相接的边。 |
| `L4` 窗框与建筑 | **15** | 弧形黄铜框、窗下矮坎、左墙和壁灯。玻璃格保持透明。固定锚定，可另叠灯晕。 |
| `L5` 室内底部海底 | **16** | 沙砾和原图刻画的焦散。动态焦散低强度叠加，保留原图受光。 |
| `L6` 左侧石阶 | **17** | 石阶、扶手、格栅、灯和岩石，使用中景位移。 |
| `L7` 右侧中景礁石 | **27** | 石缝水草在 L8 单独提供。验收摆草后露出的礁石纹理，使用中景位移。 |
| 露缇与局部气泡 | 前端已有角色与粒子入口 | 绘制顺序为 **L7 → 露缇与上浮气泡 → L8 → L9**。背景 PNG 不包含角色或气泡。 |
| `L8` 室内水草 | **19** | 透明草丛，贴地根部固定，梢部摆动。覆盖角色边缘的区域随草叶运动。 |
| `L9` 最前景暗石 | **20、24** | 左右贴边暗岩合层。最快视差、轻度前景 DoF，能自然遮住角色边缘。 |

PSD 的 **1 锁定原图**只当色彩锚点与比较基准。下载目录的 `koma-layer-slices/` 是另一个 1600 × 1600 的两层角色产物，和这套背景无关。

## 3. 离线管线与验收约定

建议在本地工具目录规划一条短命令，输入原图、PSD 或按表导出的粗分层 PNG，输出九张原画布对齐的 RGBA PNG、层 ID 对照及一张静态合成差分图。全程采用主观察舱原画布坐标，记录图层 `left/top`，渲染时全体共用一次裁切变换。当前实机是 **16:9 舞台对 3:2 母版做 cover 裁切**，起点是既有 `object-position: 50% 44%` 及场景留边。先保持这个机位做同屏切换对比。[stage.css](../../prototype/css/stage.css#L46)

1. **建立可见区。** 按 L9 到 L1 用 Alpha 建累计遮挡，剔除锁定原图；全不透明底只计入 L1。硬遮罩可用 `VisibleMask = support & ~UpperMask` 和 `RevealMask = support & UpperMask`。抗锯齿区域同时保存浮点 Alpha，对上层用 `T = ∏(1 − alpha)` 求透射，避免把柔边当成一刀切的全遮挡。
2. **锚定原图。** 只有当前层拥有完整前景覆盖的可见像素直接复制原图 RGB。原画在毛边处已经混入底层颜色，对复制后的颜色再乘半透明 Alpha 会二次混色。柔边优先用已知底色反合成前景，再与底层重组；对无法稳定恢复的边保留静态原图为中性帧基准。九层合成在中性帧达到像素一致后，才使用「零差异」验收结论。
3. **处理揭露带。** 仅在会被最大视差、摆草或顶部扰动揭露的遮挡带使用替补纹理。取同层交界邻域的原图亮度和色偏校正替补，优先做局部均值/方差匹配，边缘留 2–3px 羽化。羽化写在补丁侧，完整可见区的原图像素保持锁定。L1 底图必须全画布不透明。
4. **检查静态与极端位移。** 先在原生分辨率关闭粒子、景深、色调和所有位移，比较合成 RGB 与锁定原图。再检查方向极值和水草最大偏移，重点看顶梁、黄铜框玻璃格、左阶后方、右礁石石缝、两角暗石和画布边缘。最后在实际 UI 构图下查水面扰动是否跨入窗框，以及近景草/石是否正确遮住角色和气泡。

九张全尺寸 RGBA 同时解码约占 **143 MiB**，这里尚未计入 GPU 副本。静态原图可先显示，图层分批解码完成后再启用 2.5D。降低动效或缺层时走同一机位的单图。MAP 与档案缩略图只消费派生缩略图，不解码分层包。

## 4. 前端场景与 V3 后端对照

| 已有键或事件 | 当前行为 | 建议背景绑定 |
| --- | --- | --- |
| `pool` | 水域观测，走主观察窗。 | 主观察舱单图或九层。01 亲水平台用于 MAP 预览，待明确前奏入口后可用作独立镜头。 |
| `office` | 后端已经有错层观察室行动和剧本，原型仍走通用观察窗。 | 指定 `room-office`，独立验证终端遮挡、角色站位和观察窗 HUD；由场景决定是否显示池边交互。 |
| `support`、`living`、`dining` | 现有 `L.Shore` 全屏室内，保留地点切换和展演。 | 继续使用三张岸上原图。卧室先挂 04 子空间预览，独立互动需要增加房间 ID 和行动。 |
| `outing` + `street / shoal / institute` | 有 `solo` 独行和 `carry` 提箱两种。独行剧情镜头留舱内等待或在门边交接；同行才陪露缇到目的地。 | 同行可用目的地全屏图，独行把外景用于 MAP、信物及拍立得地点缩略图。档案有真实观测快照时优先用快照。 |
| `institute-3/5/7` | 研究所联络/来访核对，脚本仍在舱内收件。当前脚本也可能盖过一次提箱剧情。 | 以演出的实际地点优先。常规联络保留舱内图，本部实地镜头才使用研究所前厅。 |
| `bud_insight` / `insight-bud-…` | 星蕾顿悟，消耗一个观测切面。 | 先用主观察舱，通过台词、局部光源和星光表现；档案展示该次记忆。 |
| `core_reunion` / `reunion-core-…` | 高阶晶核重逢，池底识别旧光后浮出。 | 先用主观察舱。V3 既视感是已有场景内反馈，可与重逢完整切面区别对待。 |
| `wane-*` 及末次提箱回看 | Cycle 7–8 的衰退观测仍用水域叙事。 | 沿用主观察舱及退潮氛围。末次看到提箱可以从主观察窗、场内箱具或档案快照出发。 |

V3 有七个 `EndingStageSheet.visualTheme`。其中 `still-water`、`afterglow` 复用主观察舱，`lamplight` 复用客厅，`institute` 可用研究所本部，`fog-sea` 可用清亮西北浅滩。`turning-tide` 先用主观察舱的受控光效，`wild-memory` 优先用关键快照；两者暂无专属新图。当前后端地点展示文案仍为「西北迷雾浅滩」，终局仍叫「放归迷雾海」；本批美术按西北浅滩命名，显示文案是否同步更新可在接线时确定，资源不依赖中文题名。[V3 舞台表](../../src/game/endings.ts#L8) · [外出剧本](../../src/game/outing-scenes.ts#L53)

### 取键与发布

- V3 的 `readGame(state).scene` 已提供所选行动 `target`、实际演出地点 `location` 及外出资料 `outing`。用 `location.kind` 选镜头，`window` 走主观察舱，`room` 按 `room` 查图，`outing` 按 `dest` 查外景。用 `outing.dest/mode` 标识行程和地点缩略图。提箱途中如触发舱内研究所报告，外出资料仍保留，实际镜头回到 `window`。[V3 类型](../../src/game/core-types.ts#L100)
- `memories[]` 已提供 `location`、`outing` 和 `replay`。新快照在结算时保存已选分支的台词和演出提示，包含剧本 ID、地点文案、选项索引与标题。回放直接读取保存片段，按 `location` 还原背景。旧 V3 快照的 `replay` 与 `location` 为 `null` 时可继续展示 `quote` 和已有行程资料。[V3 记忆结算](../../src/game/engine-v3.ts#L270)
- 主观察舱 2.5D 限定在 `observe + window + human`。现有 `VIEW` 开关保留独立的 `.world--sense`，岸上的 `data-place="shore"` 使用全屏室内。切换 MAP、WEB、ARCHIVE 时暂停背景动画；返回时恢复同一个构图。现有 `.scene` 摄影机位移与新层位移需共用同一输入，避免叠加两套视差。粒子入口只把本地上浮气泡放进角色插入位，原有玻璃前景、HUD 与感官 UI 留在各自容器。[原型场景结构](../../prototype/index.html#L95) · [岸上切换](../../prototype/js/shore.js#L32)
- 前端开工可先接单图。全景已统一入库到 `references/game-hud/backgrounds/<资源键>.png`。接线时可把缩略图单独派生到 `backgrounds/thumbs/`，观察舱九层分别落 `backgrounds/observation/l01.png` 到 `l09.png`，共用相同原点和画布。资源表分出全景、缩略图与分层地址，显示顺序与回退也由资源表声明。Vite 场景资源通过可静态解析的 `new URL(..., import.meta.url)` 或明确的发布复制入口输出。当前显式复制的岸上 PNG 只有客厅、餐厨、培养室三张。上线前检查本机 `/prototype/` 与项目子路径产物的请求，覆盖进入房间、提箱同行、AVG 回放、VIEW、WEB 与 ARCHIVE。[发布清单](../../vite.config.js#L41)

## 5. 待补场景与接线

| 类型 | 待补内容 | 当前可用素材 |
| --- | --- | --- |
| 美术 | **法叶街蓝调傍晚版**。晴天构图已齐，需补时段版本才能符合原规格。 | 晴天街景先用于资源与镜头测试。 |
| 后端行动 | **卧室、亲水平台的独立互动**。如果要做独立可进入的切面，需补对应场景键、行动或剧情入口。 | 现有两张背景可直接支持 MAP 子空间预览。亲水平台可作为现有水域动作的前奏镜头。 |
| 前端展示 | **错层观察室、三处提箱同行和档案地点图**有素材与后端键，待接全景切换、缩略图和实际镜头地点。 | 错层观察室已有 `office`。外出已有 `street / shoal / institute` 和 `solo / carry`。 |
| 2.5D 产物 | **主观察舱九张可运行 PNG**需要从仓库 PSD 按 §2、§3 导出、补边和复合验收。 | 现有单图可直接使用。工作 PSD 放在资源的 `source/` 目录，发布时仅引用成品图。 |
| 后续可选美术 | 若给**逆转之刹那、野史**做独立舞台，可补专属背景。 | 前者先用主观察舱加场景光效，后者优先使用该局关键快照。 |
