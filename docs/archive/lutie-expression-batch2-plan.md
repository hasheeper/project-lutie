# 露缇表情差分二期 · 接入结果与素材归档

## 2026-12-17 接入结果

- 正式作品共 115 层、73 骨、95 个双轴 Morph。Koma Live 提供 33 态，Writer 使用其中 26 态。详见 [现行立绘契约](lutie-rig-spec.md) 和 [分阶人设](../design/persona-emergence-and-cognitive-tier.md)。
- `deadpan` 使用平涂冷盯。水光轻盯和豆豆眼仅存于原始素材归档。吃痛使用原版挤眼配泪水，新增虚心和心虚，困倦动作分两档。
- `speaker` 表示文本视角，`lutie_cue` 控制露缇。旁白可延续神情。普通点击使用八成幅度的弹跳和短暂睁眼，贴掌仅在隔窗镜头可用。

以下保留从 `22c58c5` 开始的拆层记录和原始方案。正式图层、坐标与动作以 [切片清单](../../prototype/works/lutie/slices/manifest.json) 和 [演出脚本](../../prototype/works/lutie/motion/lutie-live.js) 为准。

---

## 一、 原始素材与接入计划

### 1.1 美术与拆层侧已 100% 闭环
- **18 张预处理定稿母版**（`768×768` RGBA，精确 `2.0×` 对齐露缇标准脸壳 `[32, 42, 704, 684]`）：归档于 [references/lutie-expressions/batch2-finals/](../../references/lutie-expressions/batch2-finals/)（总览 [contact-sheet.png](../../references/lutie-expressions/batch2-finals/contact-sheet.png) · 元数据 [manifest.json](../../references/lutie-expressions/batch2-finals/manifest.json)）。
- **30 件生产级透明切片**（统一精确缩配至 `1696×2528` 全身立绘坐标系、显式 **Non-Premultiplied RGBA PNG**，全部通过纯黑底/白底/贴脸三联实文件直读验收，零白边、零切边、零位移）：归档于 [references/lutie-expressions/batch2-extracted/](../../references/lutie-expressions/batch2-extracted/)，27 件五官/特效坐标清单见 [parts-manifest.json](../../references/lutie-expressions/batch2-extracted/parts-manifest.json)。
  - **脸壳解耦 & 程序腮红（3 件）**：`14_clean_base.png`、`face_cheek_default.png`、`expr_fx_blush_hatch.png`（验收板：[00_face_decouple_qa.png](../../references/lutie-expressions/batch2-extracted/00_face_decouple_qa.png)）。
  - **B 轨确定性算法拆层（19 件）**：4 套纯线/漫符眼 + 3 套稀缺眉 + 10 套嘴 + 2 颗独立瞳孔爱心（验收板：[01_b_track_parts_qa.png](../../references/lutie-expressions/batch2-extracted/01_b_track_parts_qa.png)）。
  - **A 轨外部 Nano Banana 3 原生拆层 + 精修定稿（8 件）**：6 套带眼白睁眼 + 含泪 `><` 眼 + 流口水嘴（初检热力图：[02_a_track_audit_1_la1_la4.png](../../references/lutie-expressions/batch2-extracted/02_a_track_audit_1_la1_la4.png) / [02_a_track_audit_2_la5_lm1.png](../../references/lutie-expressions/batch2-extracted/02_a_track_audit_2_la5_lm1.png) · 最终定稿验收板：[03_a_track_final_qa.png](../../references/lutie-expressions/batch2-extracted/03_a_track_final_qa.png)）。
- **额外高阶资产备忘（不入仓，本地留存）**：
  - 外部香蕉 3 拆出的 21 张 `2048×2048` 原始分图层 PNG（`la1-0..2`～`la7-0..1`、`lm1.png`）由美术侧本地保存，其中 `la1`～`la6` 均为**眼白 / 虹膜 / 睫毛三层分离**且坐标偏移为 `(+0.0, +0.0)px`。未来如需将 `serious_flat / drowsy / jitome_flat` 等升级为真三层活眼瞳孔追踪，可直接复用这批 2048 源分图层。

### 1.2 明天动画/Rig 侧开工速查（Phase 3–6 一句话顺序）
1. **先敲定 2 个轻量决策**（见 [第七节](#七-次日开工前仅剩的-2-个快速拍板)）；
2. **Phase 3（切片注册）**：把 30 件 PNG 拷贝进 `prototype/works/lutie/slices/textures/`（1 件原位替换 `14.png` + 29 件新增），增量更新 `slices/manifest.json`（82 层 → 111 层）与 `slices/rig.json`（补槽位与回退边）；
3. **Phase 4（动画驱动）**：升级 `prototype/works/lutie/motion/lutie-live.js`（新表情表、`face_cheek_default` 随 `blush/dry/press/cycle` 衰减、爱心瞳追踪、`gentle` 下睑柔笑拟合、单眼 `wink` 拟合、新睁眼 `LASH_OFFSET` / `PAINTED_PUPILS`）；
4. **Phase 5–6（契约同步与联调验收）**：同步 `src/game/providers.ts`、`src/llm/prompts.ts`、`docs/systems/lutie-rig-spec.md`、`docs/design/persona-emergence-and-cognitive-tier.md`，跑 `npm run build && npm test && npm run smoke && npm run verify:package`，并在 Koma Stage `http://127.0.0.1:4312` 实机验收全表情、眨眼、视线追踪与透刘海暗底效果。

---

## 二、 全部 30 件定稿透明切片清单（可直接按表注入 `slices/`）

> 坐标系说明：全套资产均严格对齐 `1696 × 2528` 全身立绘画布（脸壳区 `[672, 436, 352, 342]`，单图基准框 `[656, 415, 384, 384]`）。全部 PNG 为非预乘 8-bit RGBA，已做 2px 安全留边。

### 2.1 脸壳基底解耦 & 程序斜线腮红（3 件 · 根目录 `batch2-extracted/`）

| 源文件 | 目标 `textures/` 路径 | 目标 `layerId` | `rect` (`1696×2528`) | 默认 `visible` | 建议插入 Z 序位置 | 说明与质检备注 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `14_clean_base.png` | `textures/14.png`（原位替换） | `face` | `[672, 436, 352, 342]` | `true` | 原位（`#22`） | 纯净薄荷青果冻脸壳（零鹅黄），Laplace 调和无缝补全，完整保留玻璃边缘高光 |
| `face_cheek_default.png` | `textures/face_cheek_default.png` | `face_cheek_default` | `[672, 436, 352, 342]` | **`true`** | 紧接 `face`（`#22`）之后、`expr_fx_blush` 之前 | 独立默认暖鹅黄颊晕（纯色 `RGB(255,232,152)`，内缩避开外缘玻璃高光、已补平 2 处高光针孔，纯黑底丝滑无灰圈） |
| `expr_fx_blush_hatch.png` | `textures/expr_fx_blush_hatch.png` | `expr_fx_blush_hatch` | `[672, 436, 352, 342]` | `false` | 紧接 `expr_fx_blush`（`#23`）之后 | 程序生成淡桃粉柔晕 + 4 条抗锯齿斜线害羞腮红，叠在纯薄荷青基底上完全不发橘 |

> **静态守恒提醒**：`14_clean_base.png ⊕ face_cheek_default.png` 视觉上与原 `14.png` 无缝一致；但因鹅黄层刻意避开了外缘折射高光并平滑修复了原图颊面 2 颗白点针孔，两处极小局部像素最大差为 `61/255`。Phase 3 替换 `14.png` 后，如跑严格像素比对 `verify-slices`，需按需同步刷新 `slices/reference.png`。

### 2.2 新增眼型切片（11 套 → `eye_expr` 槽 · 均 `visible: false`，插入 `expr_eyes_wet` 之后、`expr_blink_lashes` 之前）

| 源文件（`parts/` 下） | 目标 `eye_expr` 态 | 轨道 | `rect` (`1696×2528`) | 透刘海权重建议 | 精修与质检备注 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `expr_eyes_serious_flat.png` | `serious_flat` | A (`la1`) | `[671, 579, 353, 82]` | `0.24` | 冷静严肃眼（**不走拟合，手绘留存**）；虹膜已严格按眼白裁切，零溢出 |
| `expr_eyes_drowsy.png` | `drowsy` | A (`la2`) | `[676, 577, 343, 85]` | `0.24` | 水光困眼（替换现行硬压 `squint=0.58`，并兼作 `weary` 底眼）；已清除原 `la2-1` 混入的上方双眉（保留柔困双眼皮折痕）+ 虹膜裁切 |
| `expr_eyes_serious_bite.png` | `serious_bite` | A (`la3`) | `[670, 574, 356, 86]` | `0.24` | 严肃咬唇配眼；原生零改图 |
| `expr_eyes_jitome_aqua.png` | `jitome_aqua` | A (`la4`) | `[670, 585, 356, 74]` | `0.24` | 水光轻盯眼；已从原定稿无损恢复露缇标志性浅冰蓝空心瞳孔圈 |
| `expr_eyes_sleepy_slit.png` | `sleepy_slit` | A (`la5`) | `[670, 602, 356, 42]` | `0.36` | 极困细缝透蓝光；已清除 AI 多画的下方暗黑眼线与边角杂点 |
| `expr_eyes_jitome_flat.png` | `jitome_flat` | A (`la6`) | `[681, 586, 324, 77]` | `0.24` | 正宗内部平涂盯——；已按原定稿色值在虹膜+眼白顶部补加连贯清冷青灰上眼睑阴影层 |
| `expr_eyes_squeeze_cry.png` | `squeeze_cry` | A (`la7`) | `[706, 571, 289, 79]` | `0.50` | 含泪 `><` + 晶亮透明折射泪珠；零改图 |
| `expr_eyes_closed_serene.png` | `closed_serene` | B (`03`) | `[690, 611, 318, 47]` | `0.56` | 静谧长睫闭眼，纯线条极净 |
| `expr_eyes_closed_chill.png` | `closed_chill` | B (`06`) | `[689, 611, 319, 27]` | `0.56` | 水平眯线闭眼，纯线条极净 |
| `expr_eyes_comic_circle.png` | `comic_circle` | B (`09`) | `[732, 564, 239, 78]` | `0.32` | 漫符实心白圆圈呆眼 |
| `expr_eyes_comic_dot.png` | `comic_dot` | B (`11`) | `[747, 580, 200, 45]` | `0.56` | 石化豆豆眼（已放宽顶边修满圆顶与白高光） |

### 2.3 新增稀缺眉型切片（3 套 → `brow_expr` 槽 · 均 `visible: false`，插入 `expr_brow_soft_droop` 之后）

| 源文件（`parts/` 下） | 目标 `brow_expr` 态 | 轨道 | `rect` (`1696×2528`) | 用途与说明 |
| :--- | :--- | :--- | :--- | :--- |
| `expr_brow_serious.png` | `serious` | B (`05`) | `[731, 559, 229, 18]` | 冷静略压认真眉（不凶恶，覆盖严肃 / 轻恼 / 吃醋） |
| `expr_brow_question.png` | `question` | B (`14`) | `[729, 538, 221, 26]` | **一平一微挑疑问高低眉**（替换现行 `curious` 错借的 `worried` 委屈眉） |
| `expr_brow_drowsy.png` | `drowsy` | B (`02`) | `[725, 556, 231, 21]` | 舒展柔垂困倦眉（与冷直 `flat` 区分开暖困感） |

### 2.4 新增高复用嘴型切片（11 套 → 独立 `mouth_*` 槽 · 均 `visible: false`，插入 `expr_mouth_yummy` 之后）

| 源文件（`parts/` 下） | 目标嘴名 | 轨道 | `rect` (`1696×2528`) | 典型用途 |
| :--- | :--- | :--- | :--- | :--- |
| `expr_mouth_drowsy_o.png` | `drowsy_o` | B (`02`) | `[833, 694, 29, 18]` | 困困小呼吸微张嘴（已实心封口无透空） |
| `expr_mouth_smile_soft.png` | `smile_soft` | B (`03`) | `[824, 694, 47, 13]` | 柔和闭口浅笑弧（用于 `closed`、`gentle`） |
| `expr_mouth_bite.png` | `bite` | B (`05`) | `[827, 693, 48, 11]` | 克制轻咬/抿紧小嘴（用于 `huff` / 较真） |
| `expr_mouth_huh.png` | `huh` | B (`07`) | `[835, 693, 29, 24]` | 软圆粉嫩“诶 / 小哈欠”嘴（用于 `sleepy`） |
| `expr_mouth_panic_open.png` | `panic_open` | B (`10`) | `[814, 675, 77, 36]` | 慌张大波浪张口粉嘴（配 `squeeze_cry`） |
| `expr_mouth_awawa.png` | `awawa` | B (`12`) | `[819, 695, 64, 26]` | 害羞慌乱细波浪粉嘴（用于 `shy`） |
| `expr_mouth_laugh_soft.png` | `laugh_soft` | B (`13`) | `[827, 684, 52, 34]` | 小巧轻笑开口（用于 `wink` / 开心说话过渡口型） |
| `expr_mouth_chu.png` | `chu` | B (`14`) | `[844, 686, 17, 25]` | 软萌 `3` 字嘟嘴 / 吹气 |
| `expr_mouth_pout_puff.png` | `pout_puff` | B (`15`) | `[837, 680, 25, 21]` | **正宗日式 `-(` 鼓腮气鼓鼓嘴**（核心配 `pout`） |
| `expr_mouth_drool.png` | `drool` | A (`lm1`) | `[822, 676, 55, 62]` | 晶亮拉丝流口水嘴（通透反光） |
| `expr_mouth_cat_plump.png` | `cat_plump` | B (`18`) | `[822, 675, 65, 26]` | 软萌饱满新 `ω` 猫嘴 |

### 2.5 独立活眼瞳孔特效贴片（2 件 → 紧接 `iris_l` 之后、`lash_low_r` 之前，均 `visible: false`）

| 源文件（`parts/` 下） | 目标 `layerId` | 轨道 | `rect` (`1696×2528`) | 绑定与追踪基准 |
| :--- | :--- | :--- | :--- | :--- |
| `expr_fx_eye_heart_r.png` | `expr_fx_eye_heart_r` | B (`17`) | `[745, 610, 38, 32]` | 已像素级居中对齐 `iris_r` (`23.png` 中心 `763.5, 626.0`)；Rig 内设 `clipTo: eye_white_r` 并跟随 `iris_r` 眼动偏移 |
| `expr_fx_eye_heart_l.png` | `expr_fx_eye_heart_l` | B (`17`) | `[906, 605, 35, 31]` | 已像素级居中对齐 `iris_l` (`24.png` 中心 `923.0, 620.5`)；Rig 内设 `clipTo: eye_white_l` 并跟随 `iris_l` 眼动偏移 |

---

## 三、 动画与程序拟合分工（不额外画图的 4 项能力）

| 能力项 | 实现机制（全部在 `lutie-live.js` 中完成） | 关键要点 |
| :--- | :--- | :--- |
| **默认鹅黄颊晕动态衰减** | 控制 `face_cheek_default` 层不透明度 | 常态 `1.0`；叠加桃粉/斜线害羞腮红时随 `blush` 压至 `0.15 ~ 0.0`（彻底防发橘）；缺水/过载/倦累/`hollow` 时随 `dry/press/cycle` 衰减至 `0.15 ~ 0.30` 显失温清冷感 |
| **水光爱心眼（`heart`）** | `live` 活眼 + 显显 `expr_fx_eye_heart_r / l` | 两颗樱花粉白小爱心跟随 `iris_r / iris_l` 视线平移并受 `eye_white_r / l` 裁切，100% 保留眨眼与视线追踪 |
| **睁眼温柔恬笑（`gentle`）** | `live` 活眼 + 下眼睑柔和上托拟合 + `mouth_smile_soft` + 轻暖腮红 | 睁眼微笑注视 Yuma 时视线保持实时跟随 |
| **单眼 Wink（`wink`）** | 独立闭合单侧眼并显单侧笑弧（另一侧保持 `live` 活眼追踪）+ `mouth_laugh_soft` | 动作灵动、零静态死板单眼贴图 |
| **倦累强撑（`weary`）** | 复用手绘 `expr_eyes_drowsy` + 现有 `sad` 委屈垂眉 + `flat` 嘴 + 鹅黄压至 `0.25` | 与暖困 `drowsy`（配 `drowsy` 眉 + `drowsy_o` 嘴 + 常态鹅黄）一眼拉开情绪反差 |

---

## 四、 语义表情矩阵扩编方案（面向 `lutie-live.js` 与 Writer）

原则：**旧 14 态 Key 100% 保留并无缝升级体验**，新增语义态高区分度、低重叠。

### 4.1 旧 14 态直接升级（零破坏兼容）
- **`curious`**：眉槽由错借的 `worried` 升级为专属 **`question`**（疑问高低眉）；
- **`drowsy`**：眼槽由 `live + squint(0.58)` 升级为手绘 **`drowsy`** + **`drowsy_o`** 嘴 + **`drowsy`** 眉（彻底解决旧版困眼生硬问题）。

### 4.2 新增核心语义表情（10 态 → 构成 24 态核心矩阵）

| 新语义 ID | 中文名 | 眼 / 拟合 | 眉 | 嘴 | 腮红 / 鹅黄策略 | 核心演出场景 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`pout`** | 鼓腮吃醋 | `live`（微斜视偏置）或 `serious_flat` | `serious` / `worried` | **`pout_puff`**（`-(`） | 柔桃微红、鹅黄降至 `0.30` | **Tier 3 `clingy` 吃醋别扭**（解除 Phase 6 兜底） |
| **`deadpan`** | 平涂盯—— | **`jitome_flat`**（默认） | `flat` | `flat` | 鹅黄 `0.85` 或略减 | **Tier 3 `candid` 直球吐槽**（解除 Phase 6 兜底） |
| **`serious`** | 冷静严肃 | **`serious_flat`** | `serious` | `flat` | 鹅黄降至 `0.50` | 专注听讲、观察实验、正经较真 |
| **`huff`** | 认真小恼 | **`serious_bite`** | `serious` | **`bite`** | 微红、微压眉 | 被敷衍、坚持主见、轻咬唇较劲 |
| **`weary`** | 倦累强撑 | **`drowsy`**（复用） | `sad` | `flat` | **鹅黄压低至 `0.25`** | 缺水干涩、高认知负荷未崩、C7–8 强撑陪伴 |
| **`closed`** | 静谧闭眼 | **`closed_serene`** | `soft_droop` | **`smile_soft`** | 柔和常温 | 静水听心跳、感受手心温度、晚年温柔道别 |
| **`gentle`** | 睁眼恬笑 | `live` + 下睑柔笑拟合 | `happy` / `live` | **`smile_soft`** | 淡暖微红 | C4–6 从容陪伴、独行重逢安心、晚年笑着安慰 |
| **`shy`** | 害羞慌乱 | `live`（微闪） | `worried` | **`awawa`** | **斜线腮红 `blush_hatch` + 鹅黄归 `0.10`** | 被夸慌乱、涂鸦/秘密被抓包、吃醋被哄软 |
| **`sleepy`** | 极困迷糊 | **`sleepy_slit`** | `drowsy` | **`huh`** | 柔和暖意 | 刚醒迷糊、深夜快睡着、打小哈欠 |
| **`wink`** | 轻巧眨眼 | `live` 单眼 Wink 拟合 | `raised` / `happy` | **`laugh_soft`** | 轻桃红、鹅黄降至 `0.40` | 俏皮打趣、拆台小得意、轻快互动 |

### 4.3 漫符与彩蛋微反应层（全部接入 `rig.json` 与 `lutie-live.js` 底层）
剩余 6 组特色切片组件：
- **`jitome_aqua`**（水光轻盯，可作轻吐槽/半信半疑备选）
- **`closed_chill`**（水平眯线惬意笑）
- **`comic_circle`**（圆圈呆眼 `stunned`）
- **`squeeze_cry` + `panic_open`**（含泪 `><` 大慌张 `cry_panic`）
- **`comic_dot`**（石化豆豆眼 `petrified`）
- **`fx_eye_heart_r / l`**（瞳孔水光爱心 `heart`）
- **`mouth_drool`**（流口水馋嘴 `drool`）、**`mouth_chu`**（吹气 `3` 字嘴）、**`mouth_cat_plump`**（饱满新猫嘴）

---

## 五、 Phase 3–6 次日动画接入施工清单

| 阶段 | 精确改动文件 | 施工与验收要点 |
| :--- | :--- | :--- |
| **Phase 3 · 切片包注入** | `prototype/works/lutie/slices/textures/*`<br>`prototype/works/lutie/slices/manifest.json`<br>`prototype/works/lutie/slices/rig.json` | 1. 拷贝 30 件 PNG 至 `textures/`（`14_clean_base.png` 覆盖 `14.png`，其余 29 件平铺新增）；<br>2. 按第二节 Z 序增量注册至 `manifest.json`（82 → 111 层；仅 `face` 与 `face_cheek_default` 为 `visible: true`，其余 28 新增层全为 `false`）；<br>3. 更新 `rig.json`：扩充 `eye_expr`（+11 态）、`brow_expr`（+3 态）、新增 11 个 `mouth_*` 开关槽 + `face_cheek_default` / `fx_blush_hatch` / `fx_eye_heart` 开关或参数、补齐全部有向 `transitions` 回退边；<br>4. 确认所有既有 42 层基底、骨骼树与水母次级物理配置零破坏。 |
| **Phase 4 · 动画驱动升级** | `prototype/works/lutie/motion/lutie-live.js` | 1. 接入新表情矩阵、`face_cheek_default` 随 `blush/dry/press/cycle` 衰减；<br>2. 实现 `fx_eye_heart_r/l` 瞳孔追踪、`gentle` 下睑柔笑与单眼 `wink` 拟合；<br>3. 为 6 套新睁眼补录 `LASH_OFFSET`（眨眼过渡线对齐）与 `PAINTED_PUPILS`（微动视线偏移；`jitome_flat` / 漫符眼可设极小或零偏移）以及透刘海权重（含眼白 `0.24`，纯线 `0.50–0.56`）；<br>4. **严守 `koma-rig.performance.v1` 四护栏**：单文件零外部 import、确定性 PRNG、无 `resetTransform`、不吞 `GeometryError`。 |
| **Phase 5 · 游戏与文档同步** | `src/game/providers.ts`<br>`src/llm/prompts.ts`<br>`docs/systems/lutie-rig-spec.md`<br>`docs/design/persona-emergence-and-cognitive-tier.md` | 1. 按拍板结果同步 `EXPRESSIONS` 白名单与 `performanceMatrix`（解除 Tier 3 `pout / deadpan` 兜底说明）；<br>2. 更新 `lutie-rig-spec.md` 至最新层数与表情表；<br>3. 补单测覆盖新表情校验与旧存档兼容。 |
| **Phase 6 · 全量回归与实机验收** | 运行命令与 4312 实机预览 | 1. 跑 `npm run build && npm test && npm run smoke && npm run verify:package` 全绿；<br>2. 在 Koma Stage（`http://127.0.0.1:4312`）逐态检阅新表情 + 眨眼 + 瞳孔追踪 + 桃粉斜线腮红去黄效果 + 深海暗底透刘海（无重影、无双嘴/双眼重叠）；<br>3. 核查 **5 个锁定前端文件 0 diff**；按需整理/保留 `references/lutie-expressions/` 后提交。 |

---

## 六、 施工红线（次日严守）

1. **绝对禁止改动 5 个 Agent Presence 锁定前端文件**：`prototype/js/agent-presence.js`、`prototype/js/agent-presence-preview.js`、`prototype/js/presence-orb.js`、`prototype/css/agent-presence.css`、`tests/agent-presence-smoke.mjs`。
2. **严禁提交 `characters/lutie/lutie-rig.psd`**；未经明确指令不修改 `../koma-stage`、不擅自 `git push`。
3. **透明资产铁律**：若后续微调任何 PNG，必须显式以非预乘 RGBA（`alphaNonpremultiplied`）导出，并在纯黑底 2× 放大直读复检。

---

## 七、 次日开工前仅剩的 2 个快速拍板

1. **Writer 白名单规模**：全部 30 件资产都会进入 `rig.json` 与 `lutie-live.js`，但给 LLM Writer 开放 `<cue exp="..."/>` 时，走 **方案 A**（精简 **24 态**，漫符/彩蛋留给特定交互与剧本触发，防日常出戏）还是 **方案 B**（一并放开圆圈眼 / 豆豆眼 / 含泪 `><` / 爱心瞳 / 流口水 / 眯线，靠提示词约束时机）？
2. **两版盯——分工**：`08_jitome_flat`（平涂冷盯）作 `deadpan` 主默认眼、`04_jitome_aqua`（水光轻盯）作轻吐槽/半信半疑微反应，是否直接按此落代码？
