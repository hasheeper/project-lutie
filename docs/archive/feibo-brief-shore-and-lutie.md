# Project Lutie 勘探报告与改良需求简报（交接肥波）

> **阅读说明**：本文档汇总当前仓库实码勘探与自动化体检结果，帮你省去盲扫代码的时间与额度。需求只给**方向、问题现场与硬性边界**，具体视觉设计、动效方案与节奏手感全部交由你自主判断与发挥。
>
> **参考边界**：本次只动 `prototype/`（及必要测试/工具）；不要碰 `design-studio/`、`src/game/`，不要擅自 git commit。本地预览服务在 `http://localhost:5175/prototype/`。

---

## 一、快速文件地图（直达核心，免全仓扫描）

### 模块 1：水上（岸上）界面、对话框与过场切换
| 文件 | 规模 | 当前职责 |
|---|---|---|
| `prototype/index.html` | 485 行 | 舞台结构：`.shore` / `.shore-near`（L104–128）、`#dialog` 与内联 SVG `.shore-frame`（L353–432）、`.passage` / `.curtain` 过场层（L477–479） |
| `prototype/css/shore.css` | 635 行 | 岸上总样式：隐藏观察舱 HUD、`.shore__art` 房间背景、`lutie` 缩放位移、`w-dialog` SVG 细线框、右翼 `.choice`、左上角 `.damp`、`.passage` 黑屏横线 |
| `prototype/css/theatre.css` | 1014 行 | 统一 AVG 对话排字、左翼结算日志 `.notes`、暗角 `.shade`、水下选项与呼吸光效 |
| `prototype/css/hud.css` / `tokens.css` | 24KB / 2KB | 水下液态玻璃框；字体体系（已锁定方案 B：`Noto Serif SC 500` 对话、`LXGW WenKai Screen` 手写日记、`Cormorant Garamond 600` 人名） |
| `prototype/css/stage.css` / `modes.css` | 391 / 380 行 | 舞台基座、`.lutie__rig` 底部渐变遮罩（`stage.css` L156）、`observe / system / map / web` 模式切换 |
| `prototype/js/shore.js` | 153 行 | 进出岸上房间（`living / dining / support`），背景图已挂载 `references/game-hud/shore-*.png` |
| `prototype/js/rooms.js` / `map.js` | 391 / 435 行 | 3D 设施地图选房与 `enter()` 跳转逻辑 |
| `prototype/js/theatre.js` / `vitals.js` / `demo.js` | 1051 / 579 / 204 行 | 四幕剧本（观察窗/客厅/餐厨/培育区）、凝润/压力/周期逻辑、快捷预览（`?preview=shore|dining|support|choice|settle|c07|c08`、`LutieDemo`） |

### 模块 2：露缇活立绘动作与表情差分
| 文件 | 规模 | 当前职责 |
|---|---|---|
| `prototype/works/lutie/slices/manifest.json` | 75 层 | 原 42 层 + 33 新增表情/面饰/闭眼睫毛层（非默认层均 `visible: false`） |
| `prototype/works/lutie/slices/rig.json` | 70 骨 / 14 槽 / 58 Morph | 含双轴 2.5D 头转（`head-rig.json`：左右 ±11°、仰 6° / 俯 8°）、透刘海 `peekAfter` 与 `clipTo` |
| `prototype/works/lutie/motion/lutie-live.js` | 2075 行 | 单文件自包含演出脚本：水母浮游物理、14 表情、闭眼帘换眼、5 点眉线过渡、唇心双层嘴 Morph、6 种身体小动作、2D 漫符、触区交互 |
| `prototype/js/rig-host.js` | 250 行 | Koma Live 挂载、14 表情透传、`speak` / `vitals` / 指针触区转发 |
| `tools/import-expressions.py` | 254 行 | 从 9 宫格源 PSD 配准导入表情、生成 `expr_fx_blush/strain` 与 `expr_blink_lashes` |
| `tests/expressions.test.mjs` | 21 项单测 | 覆盖槽位、2.5D 头转、眨眼换图、眉/嘴过渡、身体小动作与 C08 优先级 |
| `docs/lutie-expression-rig-plan.md` | 438 行 | 上一轮表情接入的完整技术记录（备查，不必通读） |

---

## 二、大块一：水上界面、水上对话框 & 过场切换动画

### 1. 现状勘探结果
- **已完成且应保留的基底**：
  - 3 张手绘室内背景图（客厅 / 餐厨 / 培育区）已接通 `shore.js`，左翼在实景游玩时保持清空、仅 `settle` 结算浮现手写观察日记，字体方案 B 已定型。
  - 岸上已移除观察舱玻璃仪表与玻璃泡按钮，凝润/压力精简至左上角 `.damp`。
- **实际存在的视觉与体验问题**：
  1. **岸上对话框与界面质感偏平、缺少"在场感"**：
     - 现有 `.shore-frame` 只是偏保守的双细线圆角 SVG 框 + 深色半透明底，和精致的手绘室内光影以及水下极有记忆点的液态玻璃语言相比，显得偏常规模板化，缺乏贴合本作「水与光 / 室内微光同居」的材质层次与呼吸感。
     - 说话人名（`LUTIE / YUMA`）悬在顶框断口处靠黑晕硬托，叠在亮色发翼/裙摆前仍显割裂；不同房间（暖灯客厅、暖汽餐厨、冷光培育区）的氛围呼应偏弱。
     - 岸上 `.damp` 读数、右翼无框选项 `.choice` 与立绘本体（`scale: 1.08` 叠加 `stage.css` L156 硬性下缘线性透明裁剪）之间融合度不够，立绘在家具与暖光环境里仍有轻微"贴片浮空感"。
  2. **过场动画与切换效果几乎缺失**：
     - **水下观察窗 ↔ 岸上房间**（`shore.js` `pass()`）：目前仅有一层纯黑 `#050302` 淡入 620ms + 居中拉一条 1px 横线（`.passage i`），进出所有房间千篇一律，完全缺少「离水推门上岸 / 回池潜入」的空间与湿度仪式感。
     - **MAP 选房 → 进入现场**（`rooms.js` L126–139）：水下房是关地图后干等 700ms 出字，岸上房直接套黑屏，缺少从建筑模型切入实景的过渡。
     - **进入/结束剧场、切换切片、周期推进（C07 萎缩 / C08 终局）**：几乎为硬切或纯数值变化，缺乏电影感时间/氛围转场。
     - **窗口内模式切换与视觉呼吸**：`observe / map / web / system` 虽有基础 blur/opacity，但与房间/切面转场尚未统一成同一套视觉语言。

### 2. 硬性审美红线（已踩过且被用户明确否决，切勿复现）
- 岸上对话框**不要**用强 `backdrop-filter: blur`（青绿立绘 + 暖木背景混合会变成浑浊灰绿"脏玻璃"）。
- **不要**做 45° 赛博切角、浮夸黑金边框或居中模态弹窗式结算卡。
- 对话正文字体保持左对齐标准 AVG 换行，**不要**居中或 `text-wrap: balance`（打字机会左右晃动跳行）。
- 尊重 `prefers-reduced-motion: reduce`。

### 3. 给你的开放需求方向（自主发挥）
- **水上界面与对话框**：重新审视并改良岸上（客厅 / 餐厨 / 培育区）的整体 HUD 构成、对话框造型/材质/光影、人名呈现、右翼选项、左上状态读数以及立绘与室内空间的光影衔接，让岸上与水下形成「一冷一暖、一隔窗一同室、但同属一部精品作品」的高级感。
- **过场动画与切换系统**：设计并落地一套克制、流畅、不拖沓的过场与场景切换效果（覆盖：水下↔岸上进出、MAP 选房入场、切面起止/进入下一切面、以及 C07/C08 特殊氛围切换等），避免千篇一律的死黑屏。

---

## 三、大块二：露缇活立绘动作与表情差分改良

### 1. 现状体检与视觉审计结果（已实跑全套工具）
- **技术健康度（底座很干净，无需推倒重做）**：
  - `npm run rig -- verify-slices`：`mismatches: 0`（0 像素误差）
  - `npm run rig -- doctor`：`errors: 0, warnings: 1`（唯一旧警告：`skirt_lining` 骨骼枢轴偏离图层 519px）
  - `npm run rig -- check-bend`：12 条骨链全部通过，`warnCount: 0`
  - `node --test tests/expressions.test.mjs`：**21/21 全通过**
  - `npm run rig -- audit-motion`（全 14 态）：`geometryErrors: 0`、`idleSnapAlerts: 0`、`turnSnapAlerts: 0`、`clampFreezeAlerts: 0`
- **实测抓出的真实缺陷与可改良点**：
  1. **【实测力学告警】`wing_r` 反惯性/钢板感**：`audit-motion` 报出 `wing_r` 在转头响应期 `peakLagPx: 0, peakLeadPx: 6.6`（发梢顺着转头方向前冲而非在水中拖拽滞后），建议排查 `lutie-live.js` 发翼惯性/符号与 `headYaw` 叠加关系并消除告警。
  2. **表情生动度与"活感"仍有提升空间**：
     - 当前单层差分眼（`worried / dizzy / teary / shock / wet / blank`）在停留态**完全不自然眨眼**（`lutie-live.js` L1036 & L1279），且 `dizzy` 螺旋/`blank` 几乎静止，长台词停留时略显静态贴片感；可酌情增加克制、不拉变形的自然生命力（微眨眼、水波感、泪光/瞳孔微动等）。
     - 现有 6 个身体小动作（`bounce / peek / nod / double / droop / flinch`）幅度与姿态变化偏保守（头部转角被 `softRange(..., -3.5, 3.5)` 收得很窄，手臂几乎只跟水流做固定对称摆动），不同情绪之间"肢体语言辨识度"还可以拉得更有灵气、更像活生生的水母少女。
  3. **2D 漫符与面饰的审美融合度**：
     - `lutie-live.js` L111–240 的 2D 漫符目前用较粗的深青描边（`#486a78`）+ 偏卡通高饱和图标（音符/叹号/螺旋）以 `2.75×` 缩放挂在头侧，与露缇空灵、半透明水光的美术气质略有割裂，值得重新打磨风格与比例（更通透、水光、精致、克制）。
     - `expr_fx_strain`（额头暗影，尤其是 `overload` 高权重时）偏平直灰块感；`expr_fx_blush` 与原画脸颊自带的淡暖晕叠加时的色温/柔和度也可再微调；合层眼在齐刘海下的 `peekOpacity: 0.24` 偶有轻微眼白透灰感。
  4. **触区交互与说话口型手感**：
     - `pat_bell`（摸伞冠）、`poke_cheek`（戳脸颊）、`tap`（敲玻璃）与 `speak`（打字机轻声口型）已打通但反馈偏机械固定，可按你对活立绘的审美做更自然的节奏起伏与微反馈。

### 2. 硬性技术与人设约束
- **人设边界**：露缇是柔和、透明、非攻击性的水母少女——所有表情、动作与漫符都要贴合水光与微弱生物荧光气质，不要做成浮夸颜艺或 Abyssa 式的攻击/威压黑化风。
- **Koma Rig / Koma Live 纪律**：
  - `motion/lutie-live.js` 必须保持单文件零外部 `import`、确定性 PRNG + 洁净 `reset()`、2D 逻辑画布绘制（禁用 `resetTransform()`）、绝不 `catch` 吞掉 `GeometryError`。
  - 若改贴图/切片，须保证贴图平铺在 `slices/textures/` 且非默认层 `visible: false`，保持 `verify-slices` `mismatches === 0`。
  - 参考项目 `/Users/liuhang/Documents/layer-rig/examples/abyssa` 随时可对照工艺，但不必照搬其风格。

---

## 四、快速验证命令与省额度提醒

1. **优先用纯 Node 秒级校验**（不要动辄跑超长无头 Playwright！实测本机 SwiftShader 软件 WebGL 渲染 75 层全分辨率立绘极慢，长 timeline 易超时烧时间）：
   ```sh
   # 1) JS 语法 & 21 项表情/动作单测（< 1 秒）
   cd /Users/liuhang/Documents/project-lutie
   node --check prototype/js/shore.js prototype/js/rooms.js prototype/js/theatre.js prototype/js/rig-host.js prototype/works/lutie/motion/lutie-live.js
   node --test tests/expressions.test.mjs

   # 2) Koma Rig 静态 + 力学全量体检（数秒内出结果，重点把 antiInertiaAlerts 降到 0）
   cd /Users/liuhang/Documents/layer-rig
   npm run rig -- verify-slices /Users/liuhang/Documents/project-lutie/prototype/works/lutie/slices
   npm run rig -- doctor /Users/liuhang/Documents/project-lutie/prototype/works/lutie
   npm run rig -- audit-motion /Users/liuhang/Documents/project-lutie/prototype/works/lutie
   ```
2. **需要做视觉审片时**：`inspect:live` 控制短时间轴、少抽帧；或直接截单帧关键画面验收。
3. **文档与工具参考**：若需查 Koma Rig API，直接看 `/Users/liuhang/Documents/layer-rig/.agents/skills/koma-rig-animation/references/tools-and-contracts.md`（无需翻全仓源码）。
