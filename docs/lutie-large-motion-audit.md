# 露缇（Lutie）大肢体动作现状审核与 Koma Live 工作区嫁接方案

> **适用场景**：给接手优化露缇动作幅度与灵活度的 AI / 开发者使用。汇总当前立绘资产实测体检、限制动作幅度的真实根因（区分「代码锁紧」与「素材硬上限」）、大肢体动作分级准备清单，以及迁移到 Koma Live 独立调优的标准工作流。

---

## 一、工作区选择结论：强烈建议转到 Koma Live 调优（不要在游戏大界面硬看）

**结论：大肢体动作的拆件、绑骨、调幅与审片，必须切回 `layer-rig` 的 Koma Live / Studio 进行，最后再回游戏界面做半身构图复核。**

### 1. 为什么不能在游戏大界面（`localhost:5175/prototype/`）硬调？
- **视野被遮挡与裁切**：`prototype/css/stage.css`（L156）对 `.lutie__rig` 施加了 `mask-image: linear-gradient(180deg, #000 60%, transparent 71%)`，再叠加观察舱玻璃、水波、对话框与室内背景，根本看不清肩肘接缝、手型轮廓、发翼尾梢与底部重心。
- **缺力学调试反馈**：游戏页面默认 `validateGeometry: false`，看不见翻面三角形、骨骼枢轴、网格密度与运动轨迹弧线，调大动作极易在边界踩雷或漏掉微小撕裂。
- **Koma Live 专治这些问题**：提供全身无遮挡 `1696 × 2528` 视口、实时骨骼/网格叠加、审查模式自动标红翻面三角形、顶部一键切 14 态/触发动作、代码与 `rig.json` 自动热重载，并直连 CLI（`check-bend` / `audit-motion` / `auto-head` / `inspect:live`）。

### 2. 权威目录与防踩坑警示（极重要！）
| 目录 | 真实状态 | 是否可编辑 |
|---|---|---|
| **`/path/to/project-lutie/prototype/works/lutie`** | **唯一权威最新源**（75 层、70 骨、14 槽、58 头转 Morph、`lutie-live.js` 88KB、已含全部新表情与 2.5D 头转） | **唯一编辑目标** |
| `/path/to/layer-rig/examples/lutie` | **过期旧拷贝**（11 月 26 日停更，仅 42 层、54KB 脚本、无新表情） | **严禁直接编辑！** |

### 3. 零漂移接入 Koma Live 的两种方式（直接挂载权威目录）
启动 Koma Rig 开发服务（在 `/path/to/layer-rig` 执行）：
```sh
cd /path/to/layer-rig
npm run dev -- --host 127.0.0.1 --port 5186
```
- **方式 A（推荐，不污染 `layer-rig` 仓库）**：浏览器打开 `http://127.0.0.1:5186/?view=live`，直接点击打开或将 `/path/to/project-lutie/prototype/works/lutie` 文件夹拖入画布（IndexedDB 会记住目录句柄，刷新一键恢复，实时监听文件改动热重载）。
- **方式 B（URL 直达热重载）**：在本地建一个临时软链（完成后可删），使 `vite.config.ts` 的 `resolveInsideRepo` 直接指向权威源：
  ```sh
  ln -s /path/to/project-lutie/prototype/works/lutie \
        /path/to/layer-rig/examples/lutie-current
  # 然后直达：
  # Studio 绑骨：http://127.0.0.1:5186/?work=examples/lutie-current
  # Koma Live 动帧：http://127.0.0.1:5186/?view=live&work=examples/lutie-current
  ```
- **重要联调提醒**：所有大动作调优在 Koma Live 里看全身物理自然度，同时须牢记**游戏内有效可视区是画布上方 0%–65%（伞盖、头、躯干、双臂与裙摆中上段）**，动作重心务必落在半身视野内；调完回 `http://localhost:5175/prototype/` 复核游戏构图与 `node --test tests/expressions.test.mjs`。

---

## 二、项目现状全量审核（截至实测）

### 1. 当前资产与自动化健康度（全绿，底座非常扎实）
- **资产规格**：画布 `1696 × 2528`，`75` 图层、`70` 骨骼、`14` 差分槽、`58` 个 2.5D 头转 Morph（`head-rig.json`）。
- **全量校验实测**：
  - `npm run rig -- verify-slices`：**`mismatches: 0`**
  - `npm run rig -- check-bend --max-angle 75 --warn-below 25`：**12 条骨链 `warnCount: 0`**
  - `npm run rig -- audit-motion`（全 14 态）：**`geometryErrors: 0, idleSnapAlerts: 0, turnSnapAlerts: 0, clampFreezeAlerts: 0, antiInertiaAlerts: 0`**（上一轮 `wing_r` 反惯性告警已修复）
  - `npm run rig -- doctor`：`errors: 0, warnings: 1`（唯一历史旧提示：`skirt_lining` 枢轴距图层偏离 519px）
  - `node --test tests/expressions.test.mjs`：**21 / 21 全通过**

### 2. 为什么现在觉得「动作幅度偏小、灵活度不够」？—— 根因拆解

本次实测同时排查了 **`motion/lutie-live.js`（代码层）** 与 **骨骼网格/原画切片（素材与 Rig 层）**，发现原因由两层叠加造成：

#### A. 代码层锁得极保守——现有骨架的安全余量只用了不到 15%！
| 部位 / 骨骼 | `check-bend` 实测安全转角 | 当前 `lutie-live.js` 实际锁死幅度 | 现状诊断 |
|---|---|---|---|
| **右臂 `arm_r`** (`shoulder/upper/forearm/hand`) | `forearm_r: -75° ~ +75°`<br>`hand_r: -43.5° ~ +56.25°` | `shoulder: -1.8°~+2.6°`<br>`upper: -1.8°~+5.2°`<br>`forearm: -2.8°~+4.6°`<br>`hand: ±5.8°` | **只用了 ~8% 能力！** 且双臂只跟水波做固定对称微摆，**完全未接入 `stepBody`、表情或互动** |
| **左臂 `arm_l`** (`shoulder/upper/forearm/hand`) | `forearm_l: -75° ~ +30.25°`<br>`hand_l: -69.25° ~ +63.5°` | `shoulder: -2.6°~+1.8°`<br>`upper: -5.2°~+1.8°`<br>`forearm: -4.6°~+2.8°`<br>`hand: ±5.8°` | 同上（注意 `forearm_l` 向内弯上限 `+30.25°`） |
| **躯干脊柱** (`waist / spine / chest`) | `torso` (`spine -> chest`): **`-28.25° ~ +27°`** | 每节仅 `~0.3° ~ 1.5°`，`body.lean` 峰值仅 `2.15°` | 几乎僵直，身体侧倾/探身/舒展感极弱 |
| **头部与 2.5D 头转** (`neck / head` + `head-rig.json`) | `head-rig.json` 当前仅配置 `yaw ±11°, pitch +6°/-8°`（对比 Abyssa `±21°, +12.5°/-17.5°`） | `neckRot: ±1.4°`<br>`headRot: ±3.5°` | 歪头、仰望、低头幅度都非常克制，少了灵动歪头杀 |
| **整体浮沉与横移** (`stepBody`) | `2528 px` 画布 | `floatY` 最大 `16 px`（`0.6%` 身高）<br>`chestX` 最大 `8 px`（缩放后屏幕仅 `~4 px`） | 在 1600×960 游戏窗口里几乎只是「轻微震动」而非明显肢体语言 |
| **发翼与后发** (`wing_r/l`, `hair_back`, `sidelock`) | `wing_r: -27°~+33.5°`<br>`wing_l: -43°~+25°`<br>`hair_back: ±38°` | `wingWash` 约 `±6.5°~8.5°` | 有流动感，但缺少随大倾身/大抬手带出的舒展飘摆 |

#### B. 素材与 Rig 结构层存在 4 个真实的物理硬瓶颈（决定大动作的天花板）
通过拆解导出 `arm_r / arm_l / torso / waist / skirt / leg_r / leg_l` 独立图层并核对 `manifest.json` Z 序，查出以下 4 个硬限制：

1. **手臂 Z 序完全压在躯干与裙摆后面**：
   - 现状层序：`arm_r (Z=9)`、`arm_l (Z=10)` < `waist (Z=13)` < `skirt (Z=15)` < `torso (Z=16)`。
   - 对比范例 Abyssa：`arm_upper / forearm / hand (Z=18..23)` 均位于 `torso (13)` 与 `dress (14..17)` **前方**。
   - **直接后果**：现有切片下，露缇的双臂**无法向身前收拢、捧胸、托腮、贴观察窗玻璃或捧布丁**——一往里收就会直接穿模藏到躯干与裙摆背面！
   - **不能暴力直接把 `arm_r/l` 挪到 `torso` 前方**：实查切片像素，`arm_r` 肩部内侧是斜切缺口（原本靠 `torso` 遮住接缝），直接提 Z 序会暴露硬切缝。
2. **每条手臂为单张连体扁平切片 + 手型焊死向下**：
   - `arm_r`（`501×772`）与 `arm_l`（`444×722`）将上臂、肘部、前臂与五指画死在同一张图上，且手掌固定为「手背朝外、五指朝下微张扶裙」。
   - **直接后果**：做**外展、侧抬、水中划动、收肩**很自然；但若想**屈肘 > 45°~90° 抬手到胸前/脸旁**，连体肘部会出现明显橡胶管挤压与 `GeometryError`（尤其 `forearm_l` 正向仅 `+30.25°`），且手掌朝向永远像木偶僵住。
3. **颈口重叠浅 & 伞盖顶边净空紧**：
   - `torso` 顶边 `y=758`，`face` 下巴底边 `y=778`，仅 `20 px` 重叠；大幅仰头或大歪头时下巴与颈口易露缝。
   - `bell_rim` 顶边紧贴 `y=0`（脚本靠 `ROOT_SAFE_SCALE = 0.955` 硬挤出 4.5% 顶部净空），一旦大幅上浮或大角度歪头，水母伞冠顶端极易被 RenderTexture 顶边裁切。
4. **游戏内半身视口决定了「腿部投入产出比极低」**：
   - 游戏视图仅露出膝盖以上，**90% 的灵活度观感来自：头转歪头 + 脊柱胸肩曲线 + 水母伞盖大张合与顺势追随 + 双臂姿态变化**。腿部无需优先重画。

---

## 三、做「大肢体动作」都有哪些方向？分别需要准备什么？

按**改造成本与收益**拆成三个清晰梯度，建议按顺序推进，不把前期调优卡死在等美术上：

### Tier 1：零新美术素材即可解锁的大幅动态（纯脚本 + 参数升级，立刻见效！）
- **能做出的大肢体动作**：
  1. **有明显轮廓变化的上半身肢体语言**：把 `waist → spine → chest → neck → head` 级联大倾仰与横移打开——真正看得清的**开心轻跃浮起、好奇大力侧歪头探身、害羞缩肩轻蜷、受惊整身猛缩一顿、失落深垂首沉肩、惬意后仰舒展**。
  2. **非对称、情绪化的外展手臂动作**（无需改 Z 序即可自然成立）：
     - 开心 / 发现新奇（`happy / sparkle`）：双臂像在水中一样向外轻盈展开、手腕微翘呼应伞盖舒张；
     - 好奇探看 / 敲玻璃（`curious / tap`）：单侧肩膀微探、异侧手臂顺势外摆平衡，**打破现在的机械左右镜像**；
     - 害羞 / 摸伞冠（`squeeze / pat_bell`）：双肩上提轻耸、上臂微收、头顺势蹭向抚摸侧；
     - 受惊（`shock`）：双肩猛耸 + 双臂短促外张再回落；
     - 困倦 / 失焦（`drowsy / teary / hollow`）：肩臂明显下沉垂落、惯性拉长。
  3. **放大水母伞盖 + 长发翼的呼吸与惯性张力**：随着身体大歪头/大浮沉，伞盖的流体附加质量反倾与收缩张幅同步放大，长发翼带出更饱满的 S 形水波尾迹。
  4. **放宽 2.5D 头转范围**：升级 `head-rig.json`（例如从 `yaw ±11°, pitch +6°/-8°` 试探性放宽至 `yaw ±15°~17°, pitch +9°/-12°`），重跑 `npm run rig -- auto-head` 验证颈口与刘海不露缝。
- **需要准备**：
  - **0 张新美术图**。
  - 微调 `ROOT_SAFE_SCALE`（如 `0.955 → 0.92~0.93`）给大上浮/大歪头预留水母伞冠顶部防裁切净空。

### Tier 2：轻度美术拆件补绘（解锁自由屈肘、身前摆臂与多手型）
- **能做出的大肢体动作**：肘部 60°–110° 自由弯曲、手臂自然越过裙摆来到胸前/身侧、自然招手、托举/微拢双手。
- **需要准备（美术侧）**：
  1. **三段拆臂 + 关节球面补绘**（参考 `layer-rig/examples/abyssa`）：将 `arm_r / arm_l` 各拆成 `arm_upper`、`arm_forearm`、`arm_hand` 三张独立切片，在肩头、手肘、手腕交界处补出圆润半透明衔接球面（重叠 ≥ 25–35 px），并把前臂与手置于 `skirt / torso` 前方 Z 序。
  2. **颈口与肩窝补绘**：将 `torso` 颈口向上多补 ~20 px 延伸到下巴后方，防止大仰头/大侧倾露白缝。
  3. **2–3 组通用替换手型切片**（挂 `hand_r_pose / hand_l_pose` 槽）：放松微张（默认）、轻握小拳/害羞蜷指、平摊掌心。

### Tier 3：剧本名场面专属「手臂姿态差分槽」（表现力上限最高，最贴合 Live2D/Galgame 顶配）
对于需要强烈透视缩短与特定手势的标志性动作（仅靠 2D 拆段骨骼很难掰出好看的透视），最省工、效果最惊艳的做法是加 **`arm_pose` 差分槽**（置于 `torso / skirt` 前方，切态时可配合快速收肩/隐现平滑过渡，同时隐藏对应侧原 `arm_r/l`）：
- **最值得优先准备的 3 套露缇核心名场面姿势**：
  1. **`glass_touch`（掌心贴玻璃）**：观察室招牌动作——单手或双手抬至胸前/脸侧压平掌心贴向镜头玻璃（适配 `curious / sparkle` 与观察窗台词）。
  2. **`chest_hold`（双手轻捧胸前 / 蜷缩抱怀）**：适配「这里有名字，我是露缇」、培育区不安（`teary / overload`）、摸伞冠害羞（`squeeze`）。
  3. **`reach_curious`（探手微抬 / 轻扶下巴或凑近桌沿）**：适配客厅看棱镜彩虹、餐厨盯焦糖布丁（`yummy / sparkle`）。
- **需要准备（美术侧）**：
  - 每套姿势按 `1696 × 2528` 原画对齐肩部锚点，准备 1–2 张透明果冻质感的前臂+手部 PNG（可延续表情差分的半身参考裁剪 → GPT Image / 手绘修图 → 脚本配准注入流程）。
  - 接入方式与表情完全一致：`manifest.json` 置 `visible: false`，`rig.json` 建 `arm_pose` 全连通 slot，仍保持 `verify-slices` `mismatches === 0`。

---

## 四、给下游 AI 的嫁接执行建议

1. **优先立刻推进 Phase A（Koma Live 内完成 Tier 1）**：
   - 不等新美术图，先在 Koma Live 里把当前骨架潜力吃透（解锁脊柱/胸肩/头转/非对称外展双臂/伞盖大惯性），同时把 `head-rig.json` 试探性放宽并跑 `auto-head`。
   - 保持自由发挥：重点让不同情绪（`happy / sparkle / curious / squeeze / yummy / shock / teary / drowsy / overload / hollow`）**即使遮住脸只看剪影也能一眼分辨出身体姿态与情绪节奏**，同时守住露缇水母少女的柔和浮游质感（避免生硬机械晃动或陆地人偶感）。
2. **同步准备 Phase B 素材需求（由用户/美术确认后再接入 Tier 2 / Tier 3）**：
   - 如需做贴玻璃、捧胸等身前大动作，按本文第三节 Tier 2 / Tier 3 规格先补图再接槽位。
3. **每次改动后的硬性验收命令**：
   ```sh
   # 1) Koma Rig 静态 + 骨链安全角 + 全 14 态力学体检（全 0 告警）
   cd /path/to/layer-rig
   npm run rig -- verify-slices /path/to/project-lutie/prototype/works/lutie/slices
   npm run rig -- doctor /path/to/project-lutie/prototype/works/lutie
   npm run rig -- check-bend /path/to/project-lutie/prototype/works/lutie --max-angle 75 --warn-below 20
   npm run rig -- audit-motion /path/to/project-lutie/prototype/works/lutie

   # 2) 游戏宿主与表达式回归单测
   cd /path/to/project-lutie
   node --check prototype/works/lutie/motion/lutie-live.js
   node --test tests/expressions.test.mjs
   ```
   - 视觉红线：Koma Live 审查态 0 翻面三角形；大浮沉/大歪头时水母伞冠顶端 0 顶边裁切；肩颈/腰裙接缝 0 露白缝；回 `http://localhost:5175/prototype/` 复核半身裁切窗内动作幅度清晰舒展。
