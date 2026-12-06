# 露缇（Lutie）表情差分与活立绘演出升级规划（AI 交接执行文档）

> **文档定位**：本规划基于已完成拆件的 9 宫格表情源稿 PSD、参考范例 `layer-rig/examples/abyssa` 的成熟多通道表情架构、以及 `project-lutie` 现有水母活立绘与剧场宿主代码编写，供下游 AI 代理**按阶段直接落地施工**。

---

## 0. 路径索引与执行红线

### 0.1 关键文件路径
| 角色 | 绝对路径 | 说明 |
|---|---|---|
| **本次新增表情源 PSD** | `Koma-1-v1 (15).psd` | **`1254 × 1254` 8-bit RGB 9 宫格分件源稿**（含 57 节点，已拆好双眉/双眼/嘴，无蒙版与特效） |
| **露缇现有立绘作品目录** | `/path/to/project-lutie/prototype/works/lutie/` | 含 `koma-work.json`、`slices/manifest.json`（`1696 × 2528`, 42 层）、`slices/rig.json`、`motion/lutie-live.js` |
| **参考范例（Abyssa）** | `/path/to/layer-rig/examples/abyssa/` | 重点参考 `slices/manifest.json`、`slices/rig.json`、`head-rig.json`、`motion/abyssa-live.js` |
| **Koma Rig 工具链与文档** | `/path/to/layer-rig/` | CLI：`npm run rig -- ...`、`npm run inspect:live`；Python 环境：`tools/psd/.venv/bin/python` |
| **游戏宿主集成目录** | `/path/to/project-lutie/prototype/js/` | 重点涉及 `rig-host.js`、`theatre.js`、`vitals.js`、`demo.js` |
| **人设与企划基准** | `/path/to/project-lutie/characters/lutie/profile.md` | 水母少女感官异质性、8 周期演化、性格边界 |

### 0.2 四条不可逾越的执行红线
1. **切勿直接覆盖原有 `slices/` 包**：`Koma-1-v1 (15).psd` 是 `1254 × 1254` 九宫格特写分件稿，**不是** `1696 × 2528` 全身 PSD；必须通过 Python 离线配准脚本将有效五官分件缩放对齐后**增量注入**现有 `prototype/works/lutie/slices/`，原有 42 层、骨骼树、水母伞盖/裙摆/发翼物理**零破坏**。
2. **严格遵守 Koma Rig Schema 纪律**：
   - 所有新增贴图必须平铺在 `slices/textures/` 根目录，文件名严格匹配 `/^textures\/[A-Za-z0-9_-]+\.png$/`（禁止建子目录）。
   - 所有非默认差分层在 `manifest.json` 中必须置 `visible: false`，从而保证 `npm run rig -- verify-slices` **始终 `mismatches === 0`**。
   - `rig.json` 中每个 `semantics.slots` 的所有非默认态，必须在 `transitions` 中存在回到 `default` 的有向边（每条边带 `minHoldMs: 0, exitWindowMs: [0, 0]`），避免 `rig spec` 校验失败。
3. **严格遵守 `koma-rig.performance.v1` 四护栏**：`motion/lutie-live.js` 保持单文件零外部 `import`、确定性 PRNG + 洁净 `reset()`、2D 逻辑画布绘制（禁止 `resetTransform()`）、绝不 `catch` 吞掉 `GeometryError`。
4. **守住露缇水母少女气质边界**：**禁止**照搬 Abyssa 的怒气青筋、死鱼威压眼、暗红黑泥侵蚀；露缇的情绪表达永远是**柔和、透明、非攻击性、偏水光与生物荧光**的。

---

## 1. 源 PSD 逐层盘点、像素审计与精确配准参数

### 1.1 源稿体检结论（已实测解析）
对 `Koma-1-v1 (15).psd` 做全树解析与像素检查后，确认以下事实：
- **画布与格式**：`1254 × 1254`，8-bit RGB，全部图层均为普通 `pixel` / `PASS_THROUGH` 组，**零蒙版、零剪贴、零图层效果、零非 Normal 混合模式**。
- **结构特点**：9 格表情（上/中/下 × 左/中/右）均已将 **双眉、双眼、嘴** 干净拆开，透明抠图无白边杂晕；且 **第 2 格（星瞳）** 更已细拆为 **眼白 / 瞳孔 / 金星高光 / 睫毛框 / 双挑眉 / 椭圆嘴** 6 层！
- **与原立绘脸壳的天然配准精度**：露缇标准 `face` (`textures/14.png`) 在 `1696 × 2528` 画布上的实测有效边界（`alpha ≥ 40`）为 **`[672, 436, 352, 342]`**，中心 **`(848.0, 607.0)`**；源 PSD 中每格隐藏的完整单格参考层（`CELL_REF`）脸壳尺寸约为 `380~384 × 373~378`。用各格 `CELL_REF` 轮廓做均匀等比缩放（`s ≈ 0.912 ~ 0.922`）对齐 `(848.0, 607.0)` 后，9 格的全部眉/眼/嘴与原立绘五官解剖位置误差仅 `±1~3 px`！

### 1.2 三项必须在提取脚本中自动处理的像素级问题（实拍查出）

1. **【必须去重】Cell 4（中排左·无高光放空）在 PSD 中存在重复两组**：
   - 组 `addr=2` 包含 `lyid=25`（嘴）、`lyid=26`（双平眉）、`lyid=27`（双眼）；
   - 组 `addr=5` 重复包含 `lyid=35`（双平眉）、`lyid=36`（双眼）、`lyid=37`（嘴）。
   - 实测对比：`lyid=25/26/27` 线条更实、色相更稳（`p25RGB=[50, 63, 69]`，与 C1–C3 一致），**提取脚本必须只取 `lyid=25, 26, 27`，显式忽略 `lyid=35, 36, 37`**。
2. **【必须丢弃】21 个非五官废层**：
   - `lyid=1`（锁定原图）
   - 9 个隐藏单格底图 `lyid=3, 4, 5, 23, 29, 30, 46, 47, 48`（**仅用于计算该格配准 bbox，不导出为立绘切片**）
   - `lyid=24`（残余底图）
   - 9 个果冻脸壳废层 `lyid=6, 7, 8, 32, 33, 34, 49, 50, 51`（原立绘已有高精 `face` `14.png`）。
3. **【必须调色统一】下排（C7 / C8 / C9）眉与嘴的线条偏纯黑**：
   - 原立绘 `brow_r/l`、`lash_up_r/l` 与 C1–C6 的眉/嘴描边是柔和的**深青灰蓝**（`RGB ≈ [52~105, 64~133, 70~131]`），与淡青透明肤色融为一体；
   - 但实测下排 `lyid=52`（C7 垂眉）、`lyid=54`（C7 哭撇嘴）、`lyid=55`（C8 高挑眉）、`lyid=58`（C9 微垂眉）为近纯黑 `RGB ≈ [10~24, 7~22, 10~26]`（`lyid=60` 吐舌嘴的嘴线也略偏黑）。
   - **修复规则（在 Python 提取脚本中自动执行）**：对 `lyid ∈ {52, 54, 55, 58}` 全层以及 `lyid=60` 的低饱和暗部描边像素（`max(R,G,B) < 72` 且 `R - B < 20`，确保完全不伤粉色舌头与口腔内色），按亮度平滑映射到目标青灰墨色：
     ```python
     # 将暗中性黑线平滑提亮并注入露缇专属冷青墨调，与 C1~C6 及原稿保持 100% 同画笔质感
     # 目标参考：眉线 -> RGB(64, 80, 90)；嘴线 -> RGB(78, 108, 108)
     ```
   - 同时对所有导出切片执行 `layer_rig_psd.slices.trim_stray_alpha_report()` 清理角落极弱噪点，保证紧致 `rect`。

### 1.3 源 PSD 有效分件完整清册与目标 `layerId` 映射表

> 基准对齐公式（对每格 `cid ∈ 1..9`）：
> 设该格 `CELL_REF` (`alpha ≥ 40`) 紧致包围盒为 `[sx0, sy0, sx1, sy1]`，中心 `(scx, scy)`；标准脸壳 (`14.png`) 中心 `(848.0, 607.0)`、尺寸 `352 × 342`；均匀缩放因子 `s = 0.5 * (352/(sx1-sx0) + 342/(sy1-sy0))`。
> 任意分件坐标 `(px, py)` 映射到 `1696 × 2528` 画布为：
> `dx = round(848.0 + (px - scx) * s)`，`dy = round(607.0 + (py - scy) * s)`（使用 `Image.Resampling.LANCZOS` 缩放）。

| 格号 | 配准参考 `lyid` & 实测 `s` | 源层 `lyid` | 源层中文名 | 目标 `layerId` | 目标贴图文件 | 归属通道 / 槽位态 | 映射后约略中心 `(x,y)` & 尺寸 | 特殊处理备注 |
|---|---|---|---|---|---|---|---|---|
| **C1**<br>弯月笑 | `lyid=3`<br>`s=0.9168` | `9` | 左侧双弯眉 | `expr_brow_happy` | `textures/expr_brow_happy.png` | `brow_expr: happy` | `(844, 584)` `259×39` | 透刘海 `0.42` |
| | | `10` | 左侧眯眼笑弧 | `expr_eyes_happy` | `textures/expr_eyes_happy.png` | `eye_expr: happy` | `(845, 641)` `346×37` | 纯睫毛弧，透刘海 `0.56` |
| | | `11` | 左侧微笑张嘴 | `expr_mouth_smile_open` | `textures/expr_mouth_smile_open.png` | `mouth_smile_open: on` | `(845, 702)` `54×30` | 开心张嘴 / 开心说话峰值 |
| **C2**<br>水光星瞳 | `lyid=4`<br>`s=0.9192` | `12` | 中间双挑眉 | `expr_brow_raised` | `textures/expr_brow_raised.png` | `brow_expr: raised` | `(843, 574)` `255×32` | 透刘海 `0.42` |
| | | `16` | 中间双眼眼白 | `expr_sparkle_white` | `textures/expr_sparkle_white.png` | `eye_expr: sparkle` | `(845, 624)` `277×80` | **4 层独立！**被瞳孔/高光 `clipTo` |
| | | `14` | 中间双眼瞳孔 | `expr_sparkle_iris` | `textures/expr_sparkle_iris.png` | `eye_expr: sparkle` | `(844, 624)` `222×80` | `clipTo: expr_sparkle_white`，支持活体视线追踪 |
| | | `15` | 中间双眼高光 | `expr_sparkle_hi` | `textures/expr_sparkle_hi.png` | `eye_expr: sparkle` | `(841, 624)` `205×60` | `clipTo: expr_sparkle_white`，金星呼吸闪烁+微弹 |
| | | `13` | 中间双眼睫毛框 | `expr_sparkle_lash` | `textures/expr_sparkle_lash.png` | `eye_expr: sparkle` | `(846, 618)` `347×97` | 纯睫毛框，透刘海 `0.56` |
| | | `17` | 中间微张椭圆嘴 | `expr_mouth_small_o` | `textures/expr_mouth_small_o.png` | `mouth_small_o: on` | `(845, 707)` `27×31` | 惊奇小 `o` / 说话轻柔元音 |
| **C3**<br>`><` 挤眼猫嘴 | `lyid=5`<br>`s=0.9216` | `18` | 右侧双平眉 | `expr_brow_squeeze` | `textures/expr_brow_squeeze.png` | `brow_expr: squeeze` | `(844, 586)` `257×30` | 透刘海 `0.42` |
| | | `19` | 右侧挤眼线条 | `expr_eyes_squeeze` | `textures/expr_eyes_squeeze.png` | `eye_expr: squeeze` | `(844, 641)` `254×55` | 纯线条，透刘海 `0.56` |
| | | `20` | 右侧 w 猫嘴 | `expr_mouth_cat_w` | `textures/expr_mouth_cat_w.png` | `mouth_cat_w: on` | `(844, 700)` `57×15` | 摸头/俏皮猫猫嘴 |
| **C4**<br>无高光放空 | `lyid=23`<br>`s=0.9155` | `26` | 成对水平微弯细双平眉 | `expr_brow_flat` | `textures/expr_brow_flat.png` | `brow_expr: flat` | `(844, 569)` `251×16` | **丢弃重复 `lyid=35`**；透刘海 `0.42` |
| | | `27` | 成对无高光冷漠半垂双眼 | `expr_eyes_blank` | `textures/expr_eyes_blank.png` | `eye_expr: blank` | `(845, 623)` `345×93` | **丢弃重复 `lyid=36`**；透刘海 `0.24` |
| | | `25` | 简短水平青灰色小横线冷漠嘴 | `expr_mouth_flat` | `textures/expr_mouth_flat.png` | `mouth_flat: on` | `(844, 705)` `31×4` | **丢弃重复 `lyid=37`**；发呆/失焦/过载 |
| **C5**<br>八字困惑 | `lyid=29`<br>`s=0.9131` | `38` | 中间双八字眉 | `expr_brow_worried` | `textures/expr_brow_worried.png` | `brow_expr: worried` | `(843, 568)` `167×14` | 透刘海 `0.42` |
| | | `39` | 中间委屈双眼 | `expr_eyes_worried` | `textures/expr_eyes_worried.png` | `eye_expr: worried` | `(846, 623)` `347×89` | 透刘海 `0.24` |
| | | `40` | 中间下弯撇嘴 | `expr_mouth_pout` | `textures/expr_mouth_pout.png` | `mouth_pout: on` | `(844, 702)` `19×9` | 轻微困惑小撇嘴 |
| **C6**<br>水波晕眩 | `lyid=30`<br>`s=0.9155` | `41` | 右侧双八字微皱眉 | `expr_brow_dizzy` | `textures/expr_brow_dizzy.png` | `brow_expr: dizzy` | `(844, 565)` `178×13` | 透刘海 `0.42` |
| | | `42` | 右侧蚊香圈双眼 | `expr_eyes_dizzy` | `textures/expr_eyes_dizzy.png` | `eye_expr: dizzy` | `(846, 626)` `344×91` | 透刘海 `0.24`；支持水波旋动 `deform` |
| | | `43` | 右侧波浪锯齿嘴 | `expr_mouth_wavy` | `textures/expr_mouth_wavy.png` | `mouth_wavy: on` | `(846, 703)` `48×9` | 懵懂波浪嘴 |
| **C7**<br>含泪委屈 | `lyid=46`<br>`s=0.9119` | `52` | 左侧双八字垂眉 | `expr_brow_sad` | `textures/expr_brow_sad.png` | `brow_expr: sad` | `(842, 566)` `185×25` | **需青灰调色提亮**；透刘海 `0.42` |
| | | `53` | 左侧含泪大哭双眼 | `expr_eyes_teary` | `textures/expr_eyes_teary.png` | `eye_expr: teary` | `(845, 627)` `346×92` | 透刘海 `0.24`；眼尾泪光微颤 |
| | | `54` | 左侧哭泣撇嘴 | `expr_mouth_sad` | `textures/expr_mouth_sad.png` | `mouth_sad: on` | `(843, 698)` `31×13` | **需青灰调色提亮**；深倒弯嘴 |
| **C8**<br>受惊圆睁 | `lyid=47`<br>`s=0.9119` | `55` | 中间双高挑眉 | `expr_brow_high` | `textures/expr_brow_high.png` | `brow_expr: high` | `(845, 552)` `228×33` | **需青灰调色提亮**；透刘海 `0.42` |
| | | `56` | 中间惊吓睁圆双眼 | `expr_eyes_shock` | `textures/expr_eyes_shock.png` | `eye_expr: shock` | `(846, 618)` `347×97` | 透刘海 `0.24`；支持缩瞳微颤 |
| | | `57` | 中间惊呼椭圆张嘴 | `expr_mouth_gasp_o` | `textures/expr_mouth_gasp_o.png` | `mouth_gasp_o: on` | `(844, 705)` `37×46` | 竖椭圆惊呼 `O` |
| **C9**<br>期待吐舌 | `lyid=48`<br>`s=0.9180` | `58` | 右侧双八字微垂眉 | `expr_brow_soft_droop` | `textures/expr_brow_soft_droop.png` | `brow_expr: soft_droop` | `(844, 582)` `256×39` | **需青灰调色提亮**；透刘海 `0.42` |
| | | `59` | 右侧含泪吐舌双眼 | `expr_eyes_wet` | `textures/expr_eyes_wet.png` | `eye_expr: wet` | `(846, 623)` `349×86` | 透刘海 `0.24`；水润含泪期待眼 |
| | | `60` | 右侧微笑吐舌嘴 | `expr_mouth_yummy` | `textures/expr_mouth_yummy.png` | `mouth_yummy: on` | `(849, 699)` `62×27` | **仅调暗色嘴线，保留粉舌** |

> **总计新增素材切片**：9 眉 + 12 眼（其中 C2 占 4 层）+ 9 嘴 = **30 张源 PSD 切片** + **2 张脚本生成的程序化面饰切片**（见 2.4 节）= **共 32 张新增切片**（原有 42 层保持不动，合共 74 层）。

---

## 2. 参考 Abyssa 的 5 通道解耦表情架构（`manifest.json` & `rig.json`）

露缇的新增资产比 Abyssa 多出一个天然优势：**9 格眉毛全部独立分件**。因此我们在 Abyssa 的「眼槽 + 独立双层嘴槽 + 脸壳暗影 + 前景漫符」架构上，升级为 **5 通道完全解耦架构**：

```
通道 1: eye_expr   (10 态互斥槽，按眼图选择遮挡过渡或直接切换，见 §4.2)
通道 2: brow_expr  (10 种眉形，过渡时按眉线对齐并混合，独立透刘海 0.42)
通道 3: mouth_*    (9 个独立 none|on 槽 + 常驻默认 mouth，175ms 唇心双层微缩平滑 Morph)
通道 4: face_blush / face_strain (2 张程序化梯度切片，clipTo: 'face'，运行期 opacity 0..1)
通道 5: front 2D 水光漫符 + back 2D 荧光色温/脉动联动
```

### 2.1 `slices/manifest.json` 精确层序（Z-Order，从底到顶）

所有新增切片都归入 `groupId: "grp_head"`、`groups: ["头部主体"]`、`visible: false`、`opacity: 1`，**必须严格按以下层序插入**（确保腮红/压迫暗影永在五官与刘海之下，所有差分五官永在 `sidelock_l/hair_cap/bang_*` 之下以便 `peekAfter` 生效）：

1. `face`（原 `14.png`, `[672, 436, 352, 342]`，`visible: true`）
2. **`expr_fx_blush`**（程序化暖颊晕，`rect: [672, 436, 352, 342]`，`visible: false`） ← **紧贴 `face` 上方**
3. **`expr_fx_strain`**（程序化额头压迫暗影，`rect: [672, 436, 352, 342]`，`visible: false`）
4. `lid_low_l`, `lid_low_r`（原 `15.png`, `16.png`）
5. `mouth`（原 `17.png`, `visible: true`）
6. **`expr_mouth_smile_open`, `expr_mouth_small_o`, `expr_mouth_cat_w`, `expr_mouth_flat`, `expr_mouth_pout`, `expr_mouth_wavy`, `expr_mouth_sad`, `expr_mouth_gasp_o`, `expr_mouth_yummy`**（9 张嘴紧跟 `mouth` 之后）
7. `nose`（原 `18.png`）
8. `brow_r`, `brow_l`（原 `19.png`, `20.png`）
9. **`expr_brow_happy`, `expr_brow_raised`, `expr_brow_squeeze`, `expr_brow_flat`, `expr_brow_worried`, `expr_brow_dizzy`, `expr_brow_sad`, `expr_brow_high`, `expr_brow_soft_droop`**（9 组差分眉紧跟 `brow_l`）
10. `eye_white_r`, `eye_white_l`, `iris_r`, `iris_l`, `lash_low_r`, `lash_low_l`, `lash_up_r`, `lash_up_l`, `highlight_r`, `highlight_l`（原 10 张眼部默认层）
11. **`expr_sparkle_white` → `expr_sparkle_iris` → `expr_sparkle_hi` → `expr_sparkle_lash`**（**注意 Cell 2 严格从底到顶顺序**：眼白 → 瞳孔 → 星高光 → 睫毛框！）
12. **`expr_eyes_happy`, `expr_eyes_squeeze`, `expr_eyes_blank`, `expr_eyes_worried`, `expr_eyes_dizzy`, `expr_eyes_teary`, `expr_eyes_shock`, `expr_eyes_wet`**（其余 8 张差分眼）
13. `sidelock_l`, `sidelock_r`, `hair_cap`, `bang_c`, `bang_r`, `bang_l`, `sidelock_tip_r`, `sidelock_tip_l`（原前发组，保持末尾不变）

### 2.2 `slices/rig.json` 骨骼绑定与 `semantics.slots` 规范

#### A. 骨骼绑定原则（复用现有骨骼，或最小增量 2 根辅助骨）
观察露缇现有 `rig.json`，`head` 骨世界静止朝向为 `-90°`（正上方），起点世界坐标 `(844, 786)`（`root(844,1300)` 向上累加 `pelvis(-20)+waist(210)+spine(95)+chest(110)+neck(105)+head(34)`）。
- **默认 `live` 眼 12 层**（`lid_low_l/r`, `eye_white_r/l`, `iris_r/l`, `lash_low_r/l`, `lash_up_r/l`, `highlight_r/l`）：**保持原骨骼绑定不变**，仅在 `bindings` 各自追加 `"variant": { "slot": "eye_expr", "state": "live" }`。
- **默认 `brow_r`, `brow_l`**：保持原绑定不变，追加 `"variant": { "slot": "brow_expr", "state": "live" }`。
- **默认 `mouth`**：保持原绑定不变，**不加 `variant`**（与 Abyssa 一致，通过运行期 `opacity.mouth` 实现双层交叉渐隐，避免切换期间被 slot 强制隐藏）。
- **新增 9 张嘴 (`expr_mouth_*`)**：绑定至现有 **`mouth`** 骨（这样天然继承 `mouthShift` 2.5D 脸部视差，无需在 `deform` 里重复算视差！），各自配置 `"variant": { "slot": "mouth_<key>", "state": "on" }`。
- **新增 9 组眉 (`expr_brow_*`)**：绑定至 **`head`**（或在 `head` 下新增 1 根共享控制骨 `expr_brow_ctrl`，位置 `(191, -2)` 对应世界 `(842, 595)`，方便直接承接 `browShift` 视差与情绪抬眉/压眉！**推荐新增 `expr_brow_ctrl`**），各自配置 `"variant": { "slot": "brow_expr", "state": "<key>" }`。
- **新增 8 张单层眼 (`expr_eyes_*`)**：绑定至 **`head`**（或在 `head` 下新增 1 根共享眼眶控制骨 `expr_eye_ctrl`，位置 `(162, 0)` 对应世界 `(844, 624)`，直接继承 `eyeSocketShift` 2.5D 视差！**推荐新增 `expr_eye_ctrl`**），各自配置 `"variant": { "slot": "eye_expr", "state": "<key>" }`。
- **Cell 2 星瞳 4 层 (`expr_sparkle_*`)**：
  - `expr_sparkle_white`、`expr_sparkle_lash` 绑定至 `expr_eye_ctrl`；
  - `expr_sparkle_iris`、`expr_sparkle_hi` 绑定至新增 `expr_sparkle_iris_ctrl`（`parentBoneId: "expr_eye_ctrl"`，或挂在 `head` 下直接接收 `irisShift`！挂 `expr_eye_ctrl` 下后仅叠加纯 `eyeLook` 相对眼眶偏移即可，最干净！）；
  - 4 层统一配置 `"variant": { "slot": "eye_expr", "state": "sparkle" }`。
- **程序化面饰 2 层 (`expr_fx_blush`, `expr_fx_strain`)**：绑定至 **`head`**，与 `face` 享有完全一致的 `bindOrigin: [672, 436]` 和 `restOffset`（确保 0.00px 漂移贴合脸壳），分别挂 `"variant": { "slot": "face_blush", "state": "on" }` 与 `"variant": { "slot": "face_strain", "state": "on" }`。

> **重要提醒**：新增绑定项的 `restOffset` 请用 `npm run rig -- edit`（`bind-layer` 操作）或按 `rig-spec` 精确公式 `M_bone_rest^-1 · T(rect.x, rect.y)` 自动计算，并务必运行 `npm run rig -- doctor` + `verify-slices` 验证静止帧 0 漂移。

#### B. `semantics.slots` 声明规范（全连通防报错）
- `eye_expr`：`default: "live"`，`states: ["live", "happy", "sparkle", "squeeze", "blank", "worried", "dizzy", "teary", "shock", "wet"]`，`transitions` 生成所有 `i !== j` 的有向边（共 `10 × 9 = 90` 条，均含 `"minHoldMs": 0, "exitWindowMs": [0, 0]`）。
- `brow_expr`：`default: "live"`，`states: ["live", "happy", "raised", "squeeze", "flat", "worried", "dizzy", "sad", "high", "soft_droop"]`，全连通 `90` 条边。
- 9 个独立嘴槽 `mouth_smile_open` / `mouth_small_o` / `mouth_cat_w` / `mouth_flat` / `mouth_pout` / `mouth_wavy` / `mouth_sad` / `mouth_gasp_o` / `mouth_yummy`：各自 `default: "none"`, `states: ["none", "on"]`, `transitions: [none->on, on->none]`。
- 2 个程序面饰槽 `face_blush`、`face_strain`：各自 `default: "none"`, `states: ["none", "on"]`, `transitions: [none->on, on->none]`。

### 2.3 `layerSettings` 透刘海（`peekAfter`）与裁切（`clipTo`）规则

实测露缇齐刘海覆盖范围为 `bang_r y=[442..605]`、`bang_c y=[426..578]`、`bang_l y=[426..592]`，恰好覆盖所有眉毛及上睫毛顶部。必须按分件类型分级设置 `layerSettings`：

```json
[
  { "layerId": "lash_up_r", "peekOpacity": 0.58, "peekAfter": "sidelock_tip_l" },
  { "layerId": "lash_up_l", "peekOpacity": 0.58, "peekAfter": "sidelock_tip_l" },
  { "layerId": "brow_r", "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "brow_l", "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },

  { "layerId": "expr_brow_happy",      "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_brow_raised",     "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_brow_squeeze",    "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_brow_flat",       "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_brow_worried",    "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_brow_dizzy",      "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_brow_sad",        "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_brow_high",       "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_brow_soft_droop", "peekOpacity": 0.42, "peekAfter": "sidelock_tip_l" },

  { "layerId": "expr_eyes_happy",   "peekOpacity": 0.56, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_eyes_squeeze", "peekOpacity": 0.56, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_sparkle_lash", "peekOpacity": 0.56, "peekAfter": "sidelock_tip_l" },

  { "layerId": "expr_eyes_blank",   "peekOpacity": 0.24, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_eyes_worried", "peekOpacity": 0.24, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_eyes_dizzy",   "peekOpacity": 0.24, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_eyes_teary",   "peekOpacity": 0.24, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_eyes_shock",   "peekOpacity": 0.24, "peekAfter": "sidelock_tip_l" },
  { "layerId": "expr_eyes_wet",     "peekOpacity": 0.24, "peekAfter": "sidelock_tip_l" },

  { "layerId": "expr_sparkle_iris", "clipTo": "expr_sparkle_white" },
  { "layerId": "expr_sparkle_hi",   "clipTo": "expr_sparkle_white" },
  { "layerId": "expr_fx_blush",     "clipTo": "face" },
  { "layerId": "expr_fx_strain",    "clipTo": "face" }
]
```

> **设计原理**：纯线条眉眼（`expr_brow_*`、`expr_eyes_happy`、`expr_eyes_squeeze`、`expr_sparkle_lash`）给足 `0.42 / 0.56` 透发清晰度；含眼白的合层眼（`blank/worried/dizzy/teary/shock/wet`）控制为 `0.24`（参考 Abyssa `0.16~0.38`），避免白色巩膜透过齐刘海反光发白；星瞳瞳孔与高光用 `clipTo: 'expr_sparkle_white'`，视线转动永不穿出眼眶！

### 2.4 两张程序化面饰贴图生成规格（0 AI 绘制，Python 脚本直出）

相比在 `front` 2D Canvas 叠加腮红/阴影（会错盖到眼睛和齐刘海上），参考 Abyssa 的 `expr_face_gloom` 机制，直接生成两张与 `face` (`352 × 342`, `rect=[672, 436, 352, 342]`) 等大的软梯度 PNG，并通过 `clipTo: 'face'` + 运行期 `opacity` 无级控制：

1. **`textures/expr_fx_blush.png`（透光蜜桃暖颊晕）**：
   - 尺寸 `352 × 342`（对应画布 `[672..1024, 436..778]`）。
   - 在左右脸颊中心（画布坐标 `(742, 668)` 与 `(952, 664)`，对应切片局部 `(70, 232)` 与 `(280, 228)`）绘制两个横向柔椭圆径向高斯晕（半径 `rx=58, ry=34`），中心柔暖珊瑚桃色 `RGB(255, 168, 152)`、峰值 Alpha `0.58`，外缘平滑衰减到 0；叠加极淡 2–3 条透明果冻水光斜细丝（Alpha ≤ `0.18`），切忌廉价高饱和大红坨。
   - **水母质感呼应**：运行期 `opacity.expr_fx_blush` 随害羞/开心/摸头在 `0.0 ~ 0.85` 平滑过渡，还能随水母伞盖呼吸产生 `±8%` 温润透光呼吸。
2. **`textures/expr_fx_strain.png`（额头深水压迫暗影）**：
   - 尺寸 `352 × 342`。
   - 从额顶（`v=0.0`）向鼻梁上方（`v=0.62`）做柔和垂直渐变（颜色取深海青灰紫 `RGB(42, 64, 82)`，绝不用脏纯黑），顶部 Alpha `0.56`，到眼眶中部（`v=0.48`）渐弱至 `0.26`，到 `v=0.66` 归 `0`；叠加极微弱纵向冷青细影丝。
   - 供 `overload`、`teary`、`blank`（低凝润/高压）、`hollow`（C08 终局）按权重 `0.0 ~ 0.90` 柔滑渐显。

---

## 3. 露缇完整语义表情矩阵（14 态统一契约）

以下 14 个语义表情覆盖日常观察、4 大房间剧本（观察窗 / 客厅 / 餐厨 / 培育区）、画布交互、生理预警与 C07–C08 终局，既作为 `lutie-live.js` 内部表达式，也作为后续 `theatre.js` 与 LLM 对话协议的**唯一合法表情白名单**：

| 语义 ID | 中文名 | 眼槽 `eye_expr` | 眉槽 `brow_expr` | 嘴槽 `mouth` | 腮红 `blush` | 暗影 `strain` | 水母物理基调 | 荧光与 `front` 2D 水光漫符 | 典型人设 / 剧情触发场景 |
|---|---|---|---|---|---|---|---|---|---|
| **`calm`** | 静谧常态 | `live` | `live` | `default` | `0.00` | `0.00` | `drift` | 温和薄荷青呼吸 | 默认待机、日常安稳陪伴 |
| **`happy`** | 弯月浅笑 | `happy` | `happy` | `smile_open` | `0.45` | `0.00` | `bloom`（柔和） | 暖薄荷亮光 + 摇摆音符（抚摸时为水心） | 「Yuma 的手很舒服」、开心回应、摸头满足 |
| **`sparkle`** | 水光星瞳 | `sparkle` | `raised` | `small_o` | `0.28` | `0.00` | `bloom` | 高亮薄荷星光 + **薄荷四角星芒 `✦`** | 棱镜彩虹落掌心、第一次发现新事物 |
| **`curious`** | 歪头探询 | `live` | `worried` | `small_o` / `default` | `0.08` | `0.00` | `bloom`（轻微） | 伞缘轻脉冲 + **水珠问号 `?`** | 轻敲观察窗、发问「为什么？」 |
| **`squeeze`** | 眯眼猫笑 | `squeeze` | `squeeze` | `cat_w` | `0.65` | `0.00` | `bloom` | 暖桃薄荷微光 + **半透明水心涟漪 `♡`** | 连续摸伞冠、被逗笑、害羞躲闪 |
| **`yummy`** | 馋嘴期待 | `wet` | `soft_droop` | `yummy` | `0.52` | `0.00` | `bloom` | 轻快亮光 + 微型金蜜光粒 | 餐厨焦糖布丁「甜的！布，丁。」 |
| **`puzzled`** | 委屈困惑 | `worried` | `worried` | `pout` | `0.00` | `0.12` | `drift` | 荧光微敛 + 慢浮小省略水珠 `···` | 「手过不去，为什么？」、「我这边画不出来」 |
| **`dizzy`** | 水波晕眩 | `dizzy` | `dizzy` | `wavy` | `0.18` | `0.15` | `drift`（微晃） | 伞盖微乱节拍 + 慢旋水波纹环 | 信息量过大消化不及、被快速连点 |
| **`shock`** | 受惊圆睁 | `shock` | `high` | `gasp_o` | `0.10` | `0.00` | 瞬时 `pulse` | 伞盖急缩亮闪 + 弹跳的珊瑚色叹号 | 突然响动、小银勺打滑差点铲飞布丁 |
| **`teary`** | 含泪委屈 | `teary` | `sad` | `sad` | `0.22` | `0.32` | `deep`（发抖） | 荧光冷淡微颤 + 眼尾坠落细泪珠 | 培育区认同冲击「柱子里面也是我吗？」、凝润过低疼痛 |
| **`drowsy`** | 沉水困倦 | `live`（半眯 `squint=0.58`） | `flat` | `default` | `0.05` | `0.08` | `deep` | 极缓暗青呼吸 + **轻浮睡眠水泡 `○`** | 静水回池休息、长时间静置、刚睡醒 |
| **`blank`** | 放空发呆 | `blank` | `flat` | `flat` | `0.00` | `0.18` | `deep` | 荧光低稳、视线漫游放缓 | 低刺激发呆、凝润偏低时神游 |
| **`overload`** | 压力过载 | `blank`（高压转 `worried`） | `sad` | `flat` / `wavy` | `0.00` | `0.78` | `bloom`（急促微颤） | 高频不稳定荧光 + 三笔蓝紫应激线 | 压力逼近上限、培育区强烈刺激 |
| **`hollow`** | 归海失焦 | `blank` | `flat` | `flat` | `0.00` | `0.52` | `deep`（超慢 `0.55×`） | 荧光微弱渐熄、近乎无漫符、目光失焦 | Cycle 07–08 终局萎缩、记忆褪色回归海流 |

> **为什么这套组合特别活？**
> - `curious` 与 `drowsy` 巧妙复用 **`live` 原生分件眼** + 新分件眉（`worried` / `flat`），既保留了高敏眼球追踪与果冻瞳孔弹跳，又立刻拥有了鲜明的情绪眉眼差！
> - `sparkle` 独享 **4 层真追踪星瞳**，盯着棱镜或鼠标移动时星星高光会在眼白内跟着视线滑行闪烁！
> - `overload` 与 `hollow` 借助 `blank` 无高光眼 + `expr_fx_strain` 额影 + 荧光/伞盖节奏差，无需额外重绘就精准拉开了「急促过载」与「失焦归海」两种截然不同的叙事张力！

---

## 4. `motion/lutie-live.js` 动效引擎升级规格（对标 Abyssa 工艺）

### 4.1 `meta` 与控制接口兼容策略
为了同时满足 **Koma Live 独立审片工具栏一键切表情** 与 **`project-lutie` 现有 `drift/bloom/deep` 兼容**：
- **`meta.states`**：
  ```js
  states: [
    'calm', 'happy', 'sparkle', 'curious', 'squeeze', 'yummy',
    'puzzled', 'dizzy', 'shock', 'teary', 'drowsy', 'blank', 'overload', 'hollow',
  ]
  ```
- **向后兼容别名**：在 `setState(next)` 内映射旧状态名：`'drift' -> 'calm'`、`'bloom' -> 'curious'`、`'deep' -> 'drowsy'`，确保旧调用 0 报错。
- **`meta.triggers`**：
  ```js
  triggers: ['pulse', 'blink', 'tap', 'pat_bell', 'poke_cheek', 'expr', 'speak', 'vitals', 'fx']
  ```
  - `trigger('expr', payload)`：支持 `{ name, holdMs?, eye?, brow?, mouth?, blush?, strain? }` 临时覆写或切换当前表情（用于剧情微反应与自由混搭）。
  - `trigger('speak', { active: boolean, intensity?: number })`：打字机联动水母轻声说话口型（见 4.4 节）。
  - `trigger('vitals', { hyd, press, cycle })`：宿主同步凝润/压力/周期，微调底层脉动、暗影权重与失焦程度（`hyd < 30` 叠加轻困倦/干燥暗淡；`press > 70` 自动拉升 `strain` 与荧光微颤；`cycle >= 7` 逐级压低饱和脉冲与亮度）。

### 4.2 眼图切换与眨眼

| 眼图 | 停留时 | 换图时 |
|---|---|---|
| 默认分层眼 `live` | 上下睑控制开度。睁眼时瞳孔局部有果冻回弹，高光轻轻晃动后归位。困倦和低凝润可使眼睑半垂。 | 闭合末段接上参考图里的手绘睫毛。 |
| 四层星瞳 `sparkle` | 眼白裁切独立的星瞳和高光。睁开时两层一起轻弹，星芒保持原画比例。 | 睫毛随眼白开合，星瞳在眼睑下继续跟随视线。 |
| 单层睁眼 `blank / worried / dizzy / teary / shock / wet` | 馋嘴、含泪、困惑与受惊眼的瞳心跟随视线轻动，换图揭开时回弹。眼缘和泪珠固定。螺旋与失焦眼保持原画。单层画停留时不自行闭眼。 | 眼睑轮廓从上下裁切整张原画，手绘睫毛跟随上缘。泪眼下缘稍后收拢，给泪珠保留可见时间。 |
| 已闭眼 `happy / squeeze` | 笑弧和挤眼线随表情轻动。 | 两种闭眼画之间在 140 ms 内交叠过渡。与睁眼画切换时，笑弧或挤眼线和手绘闭合睫毛交接。 |

- 常规换眼约 122 ms 合拢，在手绘睫毛完全遮住眼睛时换图。全闭停留约 19 ms，再用 205 ms 睁开，含泪、馋嘴和困倦眼放缓至 235 ms。两侧睑缘有轻微先后，末端落在同一条原画闭合线上。中途改选从当前开度续接。
- 进入 `shock` 时随挑眉、伞盖反应直接换眼。眼图相同的表情只更新各自变化的通道，例如 `calm → curious` 共用默认眼。
- 眉形单独过渡。按左右眉各五个采样点对齐眉线，用 225 ms 淡入新墨线（受惊挑眉 155 ms）。中途切换保留当下的轮廓和浓淡。
- 对照 `teary → dizzy → calm` 的半闭、全闭和重新睁开几帧。泪珠与螺旋在可见区域应保持原画比例，全闭帧应与手绘参考对齐。

### 4.3 独立双层唇心平滑变形引擎（移植 Abyssa `MOUTH_SPECS`）

完全复用 `abyssa-live.js` L728–742 与 L2693–2748 的双层唇心交叉渐隐 + 微缩弹开机制（`MOUTH_MORPH_DUR = 0.175s`），**与眨眼完全解耦**。露缇统一唇心坐标 **`LIP_CX = 846.5, LIP_CY = 704.0`**，10 嘴参数表：

```js
const LIP_CX = 846.5
const LIP_CY = 704.0
const MOUTH_SPECS = {
  default:    { layerId: 'mouth',                 slotId: null,               cx: 846.5, cy: 704.0, w: 47, h: 10 },
  smile_open: { layerId: 'expr_mouth_smile_open', slotId: 'mouth_smile_open', cx: 844.8, cy: 702.3, w: 54, h: 30 },
  small_o:    { layerId: 'expr_mouth_small_o',    slotId: 'mouth_small_o',    cx: 844.8, cy: 706.7, w: 27, h: 31 },
  cat_w:      { layerId: 'expr_mouth_cat_w',      slotId: 'mouth_cat_w',      cx: 844.3, cy: 699.6, w: 57, h: 15 },
  flat:       { layerId: 'expr_mouth_flat',       slotId: 'mouth_flat',       cx: 843.9, cy: 705.4, w: 31, h: 4  },
  pout:       { layerId: 'expr_mouth_pout',       slotId: 'mouth_pout',       cx: 844.3, cy: 702.4, w: 19, h: 9  },
  wavy:       { layerId: 'expr_mouth_wavy',       slotId: 'mouth_wavy',       cx: 846.2, cy: 703.1, w: 48, h: 9  },
  sad:        { layerId: 'expr_mouth_sad',        slotId: 'mouth_sad',        cx: 843.0, cy: 698.2, w: 31, h: 13 },
  gasp_o:     { layerId: 'expr_mouth_gasp_o',     slotId: 'mouth_gasp_o',     cx: 844.4, cy: 705.0, w: 37, h: 46 },
  yummy:      { layerId: 'expr_mouth_yummy',      slotId: 'mouth_yummy',      cx: 848.5, cy: 699.3, w: 62, h: 27 },
}
```
> 注：提取脚本导出后请以最终实际写入 `manifest.json` 的 `rect` 自动回填精确 `cx, cy, w, h`。

### 4.4 轻柔说话口型（`speak` 打字机联动）
露缇语速轻缓、断句带水波停顿，**绝不可做成高速鬼畜开合**：
- 当 `speak.active === true` 且当前嘴形不是强戏剧嘴（如 `yummy` / `gasp_o`）时：
  - 按缓慢有机双正弦包络（周期 ~`0.42s`，中间自动穿插轻停顿）在「当前情绪基准嘴」与「轻声发声嘴」间平滑交替：
    - 愉悦类（`happy / squeeze / sparkle`）：基准嘴 ↔ `smile_open`（微缩纵幅 `0.75~1.05`）
    - 中性/好奇/脆弱类（`calm / curious / puzzled / teary / blank / drowsy`）：基准嘴 ↔ `small_o`（柔和纵幅 `0.62~0.95`）
  - 说话结束时平滑回归当前表情基准嘴（借助 `MOUTH_MORPH_DUR = 0.175s` 自动消除硬切）。

### 4.5 画布触区互动（移植 Abyssa `resolvePointerHit`，适配露缇 `1696 × 2528` 坐标）

| 优先级 | 触区名称 | 逻辑画布坐标范围 | 触发动作 | 表现编排（约 `2.8 ~ 3.4s`，自然回退当前态） |
|---|---|---|---|---|
| 1 | **水母伞冠区** | `x ∈ [300, 1390]`, `y ∈ [30, 440]` | `pat_bell` | 支持轻点与**按住慢抚**：伞冠顶部产生柔和手掌下压弹性凹陷（叠加在 `bellRimField` 上，`≤ 14px` 柔软果冻回弹，绝不变形鬼畜）+ 切入 `happy` / 持续抚摸升级 `squeeze + cat_w` + 暖颊晕渐升 + `front` 2D 缓升半透明水心涟漪（最多 7 枚封顶） |
| 2 | **果冻脸颊区** | `x ∈ [665, 1030]`, `y ∈ [500, 780]` | `poke_cheek` | 轻戳那一侧的 `face` 网格局部微弹（`≤ 5px`）+ 头部微微躲闪再好奇回望 + 随机切换 `puzzled`（水珠 `?`）或 `yummy`/`squeeze`（暖颊晕）+ 轻柔小脉冲 |
| 3 | **观察窗/侧方水域区** | `y ∈ [360, 1520]`（排除脸部） | `tap`（升级版） | 保留原版 120ms 听声延迟 + 歪头看点击点 + 瞬时切入 `curious`（偶发 `sparkle` 追光）+ 轻漂水珠问号 `?` 或薄荷星芒 `✦` |

### 4.6 `front` 2D Canvas 水光风格程序漫符（替代 Abyssa 序列帧）
为了保持零贴图膨胀且 100% 贴合水母透明美学，全部漫符用确定性 2D 矢量绘制在 `front` 层，坐标通过 `pose.bones`（`head` / `bell`）或 `puppet.projectRestPoint('face', ...)` 实时锚定在头右上方（画布 `[1110, 482]` 附近）：
- **薄荷四角星芒 `✦`**（`sparkle` / 追光）：三枚错相明灭的薄荷或暖金菱星，主星带亮面。
- **水珠问号 `?`**（`curious` / `poke_cheek`）：半透明水膜感圆润问号 + 底部悬浮小水珠，轻盈弹性弹出。
- **轻浮睡眠水泡 `○`**（`drowsy`）：1 枚随慢呼吸胀缩的晶透泡泡，飘升渐隐。
- **半透明水心涟漪 `♡`**（`pat_bell`）：淡珊瑚桃与薄荷白双色渐变水膜心形，缓升微摆。
- **惊叹、音符和应激线**：受惊时叹号上弹回落，开心时音符轻摇，压力过载用三笔错落的蓝紫应激线。困惑用逐粒跃动的省略号，晕眩用旋转的螺旋。漫符用深色细边衬亮色，减弱动态时保留静态姿态。
- **细腻泪珠**（`teary`）：紧贴 `expr_eyes_teary` 外眼角慢凝下滴。
- **注意宿主嵌入式开关**：`fxAmbient === false`（游戏内观察室模式）时，**继续保留角色专属情绪漫符（星芒/问号/水心/泪珠/睡眠泡）**，仅隐藏背景大光环与环境杂泡（与现行 `rig-host.js` `loaded.trigger('fx', { ambient: false, tapRipple: false })` 契合）。

---

### 4.7 身体小动作（已接入立绘和剧情）

露缇继续随水流漂浮。台词可以单独指定身体动作，例如研究室的微笑配合点头，走出研究室时的平静表情配合垂首。身体重心、胸口、下巴、肩线分别控制，伞盖和发梢沿用原有的滞后。手臂自然跟随肩膀。

下表位移来自同一时刻、同一表情的有无动作对照，单位为 1696 × 2528 原画像素。游戏窗口会等比缩放。

| 动作 | 半身画面的变化 | 剧情用法 |
|---|---|---|
| 轻弹上浮 `bounce` | 先微沉蓄力，再随伞盖收缩上浮约 15 px。到顶减速，约 0.8 秒回稳。 | 餐厨第一次尝到布丁说「……甜的！」，也是 `sparkle` 的默认动作。 |
| 好奇探看 `peek` | 视线先到，约 70 ms 后胸口向目标靠近并歪头。停下后保留一点倾斜。`yummy` 还会向下看。 | `curious` 跟随指针或敲窗方向，餐厨里对桌上的布丁探看。 |
| 确认点头 `nod` | 下巴相对颈部下移约 8 px，两肩基本同高，约半秒抬回。 | 研究室里轻声回答「……嗯。这里，有名字。我是，露缇。」 |
| 活跃双拍 `double` | 第一拍轻提约 12 px 并向一侧倾，落回后第二拍向另一侧提约 6 px，再慢慢安定。 | 客厅里第一次看到彩光的 `sparkle`。 |
| 垂头泄气 `droop` | 目光先落，胸口和双肩跟着沉下。约 1 秒后重心下移约 8 px，肩比胸口再低约 2 px。维持低姿态时仍会呼吸。 | `teary` 的默认姿态。研究室结尾「她一直低着头」可在 `calm` 下保持到离场。 |
| 受惊缩肩 `flinch` | 双肩同时短提约 4 px，下巴收向领口，伞盖收一下，约半秒松开。 | 餐厨银勺打滑，也是 `shock` 的默认动作。 |

`expr` 的可选 `body` 字段优先于当前表情的默认动作。`happy` 平时只微微舒展胸口，`overload` 收肩，`drowsy` 缓缓垂头。`rest` 可显式回到基础漂浮。连续设置同一个动作会接着当前进度，改选或离场时从当前位置回稳。摸头、戳脸等临时反应结束后会回到场景姿态。

剧场通过 `L.setExpression(name, { body, quietBody, speechPulse })` 一次送入表情和台词动作，`speak` 继续控制口型。平静台词可以触发原来的说话脉冲。轻弹、双拍和缩肩各复用一次伞盖波。直接跳剧情和迟加载只恢复当前姿态，减弱动态时绘制稳定姿态。C08 的 `hollow` 优先于剧情和触摸。

---

## 5. `project-lutie` 游戏宿主集成清单

完成立绘包后，按以下精确契约更新 `prototype/js/`：

1. **[`prototype/js/rig-host.js`](../prototype/js/rig-host.js)**：
   - 取消原来把 4 个 `mood` 压缩成 3 个 `drift/bloom/deep` 的粗映射，直接透传全部 14 个合法表情白名单（非法值回退 `'calm'`）。
   - 新增暴露：
     - `L.setExpression(name, opts)` → `live.setState(name)` 或 `live.trigger('expr', ...)`
     - `L.setSpeaking(active)` → `live.trigger('speak', { active })`
     - `L.syncVitals(v)` → `live.trigger('vitals', v)`
   - 在 `human + observe` 模式下，转发立绘区域 `pointerdown / pointermove / pointerup` 给 `live.setPointer({ x, y, inside, down })`，让玩家在游戏观察窗与上岸界面也能直接**摸露缇的水母伞冠、戳脸颊、敲玻璃**（注意：点到 `.w` / `#dialog` / `#choices` 等 HUD 控件时不穿透触发立绘点击）。
2. **[`prototype/js/theatre.js`](../prototype/js/theatre.js)**：
   - 在 `show()` 中保持 `L.store.set('mood', beat.expression)`，同时在 `say()` 打字机起止处、当 `beat.speaker === 'lutie'` 时调用 `L.setSpeaking(true)`，打完或 `revealAll()` / `clear()` 时调用 `L.setSpeaking(false)`。
   - 将现有 4 个示例剧本（`BLOOM` 观察窗、`LIVING` 客厅、`DINING` 餐厨、`SUPPORT` 培育区）中的台词 `expression` 从旧 4 态细化到新 14 态：
     - `BLOOM`（观察窗）：「凉的。Yuma，你在那边吗？」→ `curious`；「手，过不去。为什么？」→ `puzzled`；「碰到了。好像，又没有碰到。」→ `sparkle`；「我这边，画不出来。」→ `puzzled`；「嗯，还在。那就好。」→ `happy`。
     - `LIVING`（客厅）：「光，碎成了，好多颜色。」→ `sparkle`；「抓住了。暖暖的。」→ `happy`；「Yuma 的手，很舒服。」→ `squeeze`；「等我准备好了，一起去看吧。」→ `happy`。
     - `DINING`（餐厨）：「这个，晃起来，像我。」→ `curious`；「香香的。我可以，尝一口吗？」→ `yummy`；「甜的！……布，丁。」→ `sparkle` / `yummy`；小银勺打滑那句 → `shock`；「跑掉了。不过，不用隔着玻璃，真好。」→ `happy`。
     - `SUPPORT`（培育区）：「它们，不看我，也不说话。」→ `blank` / `overload`；「那，柱子里面，也是我吗？」→ `teary`；「这里，有名字。我是，露缇。」→ `happy`（带轻颤）；离开回池边 → `drowsy`。
3. **[`prototype/js/vitals.js`](../prototype/js/vitals.js)**：
   - 每次 `hyd / press / cycle` 更新时通知 `L.syncVitals?.({ hyd, hydCap, press, pressCap, cycle })`；C08 终局自动驱动 `hollow` 失焦基调。
4. **[`prototype/js/demo.js`](../prototype/js/demo.js)**：
   - 在 `window.LutieDemo` 上增加 `expr: (name) => L.store.set('mood', name)` 与 `speak: (on) => L.setSpeaking?.(on)`，方便人工与自动化遍历验收全部 14 个表情。

---

## 6. 分阶段施工流程与可执行 CLI 命令

### Stage 1：离线提取、调色配准、程序面饰生成与 Rig 注入
1. 编写一次性脚本（建议放于 `/path/to/project-lutie/tools/import-expressions.py`，使用 `/path/to/layer-rig/tools/psd/.venv/bin/python` 运行）：
   - 读取 `Koma-1-v1 (15).psd` 与现有 `prototype/works/lutie/slices/manifest.json`、`rig.json`。
   - 按 1.2 & 1.3 节规则提取 30 张五官切片（去重 Cell 4、青灰线色校准 C7/C8/C9 眉与嘴、LANCZOS 均匀缩放配准、`trim_stray` 去角落弱噪），输出到 `prototype/works/lutie/slices/textures/expr_*.png`。
   - 生成 `textures/expr_fx_blush.png` 与 `textures/expr_fx_strain.png`（`352 × 342`）。
   - 按 2.1 节精确 Z-Order 增量写入 `manifest.json`（全部 `visible: false`）。
   - 按 2.2 & 2.3 节增量更新 `rig.json`（新增 `expr_brow_ctrl`, `expr_eye_ctrl`, `expr_sparkle_iris_ctrl` 三骨、为默认眼/眉加 `variant`、写入 32 个新绑定与全连通 `semantics.slots`、写入 `layerSettings`）。
2. 立即在 `/path/to/layer-rig` 下运行全套静态体检（必须全部 0 错）：
   ```sh
   cd /path/to/layer-rig
   npm run rig -- verify-slices /path/to/project-lutie/prototype/works/lutie/slices
   npm run rig -- doctor /path/to/project-lutie/prototype/works/lutie
   npm run rig -- spec /path/to/project-lutie/prototype/works/lutie
   npm run rig -- check-bend /path/to/project-lutie/prototype/works/lutie --max-angle 75 --warn-below 18
   ```

### Stage 2：升级 `motion/lutie-live.js` 并做无头多态视觉审片
1. 按第 3、4 节改造 `/path/to/project-lutie/prototype/works/lutie/motion/lutie-live.js`。
2. 跑纯 Node 力学审计与多表情审片板：
   ```sh
   cd /path/to/layer-rig
   npm run rig -- audit-motion /path/to/project-lutie/prototype/works/lutie
   ```
3. 使用 `npm run inspect:live -- --plan -` 生成两张核心审片板（裁剪脸部特写 `crop: [540, 340, 620, 520]` + 全身总览）：
   - **审片板 1（全 14 表情矩阵定格板）**：按 timeline 依次切换 14 个表情，每态稳定后截取 1 帧，拼成 `4 × 4` 特写网格，目视逐格核对五官位置、透刘海、线色统一、腮红与暗影裁切。
   - **审片板 2（眨眼桥接 + 唇心 Morph + 摸伞冠连续帧板）**：在 `calm -> sparkle -> happy -> teary` 切换窗口内每隔 `40ms` 抽帧，确认眨眼谷底无缝换眼、嘴形切换 0 重影、`pat_bell` 伞冠柔凹回弹自然、`telemetry.json` 中 `errors` 为空数组。

### Stage 3：接入 `project-lutie` 宿主与联调验证
1. 按第 5 节更新 `prototype/js/rig-host.js`、`theatre.js`、`vitals.js`、`demo.js`。
2. 执行语法与无回归检查：
   ```sh
   cd /path/to/project-lutie
   node --check prototype/js/rig-host.js prototype/js/theatre.js prototype/js/vitals.js prototype/js/demo.js
   ```
3. 通过 `http://localhost:5175/prototype/` 联调观察窗、客厅、餐厨、培育区、C07/C08 以及 `LutieDemo.expr(...)` 实测交互流畅度。

### Stage 4（双轴 2.5D 头转已接入）

游戏角色包的 `head-rig.json` 定义 58 个头部图层的左右转头与俯仰，生成的数据保存在 `slices/rig.json`。校准范围为左右各 11°、仰视 6°、俯视 8°。眼睛先看向指针或声源，头部随后转向。点头与垂首另有少量向下俯仰，与原有的下巴、领口位移配合。

原画五官、眉眼嘴差分、闭眼线、额影和颊晕共用头部曲面。成对的差分眼与闭眼线在同一眼高采样，裁切轮廓按本帧的头转参数投影。瞳心回弹、睫毛闭合、说话口型和头发惯性在各自图层上继续工作。

调整图层位置或角度后，可在 `layer-rig` 根目录重新生成头部网格：

```sh
npm run rig -- auto-head /path/to/project-lutie/prototype/works/lutie
```

刘海投影仍是独立的可选效果。

---

## 7. 视觉与工程验收红线清单（DoD）

- [ ] **零误差静态校验**：`verify-slices` 输出 `mismatches === 0`；`rig doctor` 0 errors；`rig spec` 正常导出 14 槽无孤立状态。
- [ ] **零几何翻面**：`rig audit-motion` 与 `inspect:live` `telemetry.json` 在全部 14 态 + 眨眼 + 触区互动下 `errors.length === 0`。
- [ ] **Cell 4 未重复导入**：`manifest.json` 仅含一套 `blank` 眉/眼/嘴（来自 `lyid=25/26/27`），无任何脸壳废层残留。
- [ ] **线条色相统一**：`teary / shock / yummy`（C7/C8/C9）的眉与嘴线已融入淡青灰墨调，与原立绘及 C1–C6 切换无突兀黑线跳变；`yummy` 粉色舌头保持饱满粉嫩。
- [ ] **透刘海一致性**：全部 9 组差分眉均以 `0.42` 柔透齐刘海；纯睫毛眼（`happy / squeeze / sparkle_lash`）以 `0.56` 柔透；合层眼（`blank / worried / dizzy / teary / shock / wet`）以 `0.24` 柔和透出且眼白不发灰泛白。
- [ ] **星瞳真追踪**：`sparkle` 态下眼球随鼠标/目光自由转动，金星高光呼吸闪烁且严密裁切在 `expr_sparkle_white` 内不穿框。
- [ ] **换眼与眨眼**　常规换眼在全闭时完成，受惊随挑眉切入。同眼图换眉时保持开度，单层眼图的泪珠和螺旋在半闭帧保持原画比例。
- [ ] **嘴形零重影**：10 张嘴切换走 `175ms` 共享唇心微缩变形，过渡帧无双嘴重叠；打字机联动 `speak` 轻柔舒缓不鬼畜。
- [ ] **程序面饰严密裁切**：`blush` 与 `strain` 位于五官与齐刘海之下、严密 `clipTo: 'face'`，转头/漂浮时不溢出脸颊轮廓、不污染眼白与刘海。
- [ ] **水母物理零回归**：原有伞盖双层推进、4 颗挂滴弹性、长发翼 4 阶流体 S 波滞后与果冻裙摆在所有表情下运转如常。
- [ ] **触区交互克制可爱**：摸伞冠有柔和果冻凹陷+水心涟漪、戳脸颊有轻弹羞怯、敲窗有听声歪头追光，且 HUD 按钮点击不误触立绘。
- [ ] **人设与终局氛围准确**：4 幕剧场表情精准对应台词，C08 `hollow` 呈现克制、失焦、微弱荧光的归海感，全程无攻击性或廉价卡通贴图感。
