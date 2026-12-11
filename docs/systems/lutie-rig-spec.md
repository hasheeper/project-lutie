# 露缇 2D Rig 接入、语义表情契约与美术验收

通用 Rig 工具链由独立 `Koma Rig` 仓库维护（通用规格见其 `docs/implementation-plan.md`）。本页沉淀露缇侧的**观察舱接入、14 态语义表情统一契约、动效控制兼容接口与美术验收红线**；历史源 PSD 逐层盘点与早期绑定施工明细归档于 [lutie-expression-rig-plan.md](../archive/lutie-expression-rig-plan.md)。

---

## 一、 观察舱运行时接入与美术交付红线

- **运行时挂载**：观察舱从 `prototype/vendor/koma-live/` 加载播放器，角色挂载点 `data-rig-work` 指向 `works/lutie/koma-work.json`。加载时先显示舱景与 HUD，首帧绘出后显身；开启减少动态效果时停在首帧。感官视角首次打开时才按需加载透明原图绘制剪影。[观察舱适配器](../../prototype/js/rig-host.js) · [透明立绘基准](../../characters/lutie/extra/portrait-transparent.png)
- **美术与视觉验收红线**：
  - 共同视线下双眼对齐、闭眼无虹膜/眼白残留、透刘海分层（纯线条眉眼 `0.42–0.56`，含眼白合层眼 `0.24`）不泛白；
  - 预乘 Alpha（PMA）与同表面凝胶组 Knockout 遮罩，深海暗底接缝无亮缝/暗斑/重影；
  - 垂手与贴窗手差分不叠出双手，打断时按批准退场路径平顺收回；
  - 离线切片包由美术侧导出（浏览器绝不读 PSD），`rig-core` 与播放器禁止引入第三方补间/物理库或校准台代码。

---

## 二、 露缇 14 态语义表情矩阵（游戏与 LLM 唯一合法白名单）

以下 14 个语义表情覆盖日常观察、4 大房间剧本、画布交互、生理预警与 Cycle 07–08 终局，既是 `lutie-live.js` 的状态契约，也是剧场与 LLM 对话 `<cue exp="..."/>` 的**唯一合法表情白名单**：

| 语义 ID | 中文名 | 眼槽 `eye_expr` | 眉槽 `brow_expr` | 嘴槽 `mouth` | 腮红 `blush` | 暗影 `strain` | 水母物理基调 | 荧光与 `front` 漫符 | 典型触发场景 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **`calm`** | 静谧常态 | `live` | `live` | `default` | `0.00` | `0.00` | `drift` | 温和薄荷青呼吸 | 默认待机、安稳陪伴 |
| **`happy`** | 弯月浅笑 | `happy` | `happy` | `smile_open` | `0.45` | `0.00` | `bloom`（柔） | 暖薄荷亮光 + 音符/水心 | 开心回应、摸头满足 |
| **`sparkle`** | 水光星瞳 | `sparkle`（4 层真追踪） | `raised` | `small_o` | `0.28` | `0.00` | `bloom` | 高亮星光 + 薄荷四角星芒 `✦` | 棱镜彩虹、首次发现新事物 |
| **`curious`** | 歪头探询 | `live` | `worried` | `small_o` / `default` | `0.08` | `0.00` | `bloom`（轻） | 伞缘脉冲 + 水珠问号 `?` | 轻敲观察窗、探询发问 |
| **`squeeze`** | 眯眼猫笑 | `squeeze` | `squeeze` | `cat_w` | `0.65` | `0.00` | `bloom` | 暖桃微光 + 水心涟漪 `♡` | 连续摸伞冠、被逗笑害羞 |
| **`yummy`** | 馋嘴期待 | `wet` | `soft_droop` | `yummy` | `0.52` | `0.00` | `bloom` | 轻快亮光 + 金蜜光粒 | 餐厨焦糖布丁等美味刺激 |
| **`puzzled`** | 委屈困惑 | `worried` | `worried` | `pout` | `0.00` | `0.12` | `drift` | 荧光微敛 + 省略水珠 `···` | 隔窗受阻、理解受限 |
| **`dizzy`** | 水波晕眩 | `dizzy` | `dizzy` | `wavy` | `0.18` | `0.15` | `drift`（微晃） | 伞盖微乱 + 慢旋水波环 | 信息过载、被快速连点 |
| **`shock`** | 受惊圆睁 | `shock` | `high` | `gasp_o` | `0.10` | `0.00` | 瞬时 `pulse` | 伞盖急缩亮闪 + 珊瑚叹号 | 突然响动、意外惊吓 |
| **`teary`** | 含泪委屈 | `teary` | `sad` | `sad` | `0.22` | `0.32` | `deep`（发抖） | 冷淡微颤 + 眼尾细泪珠 | 认同冲击、凝润过低疼痛 |
| **`drowsy`** | 沉水困倦 | `live`（半眯 `0.58`） | `flat` | `default` | `0.05` | `0.08` | `deep` | 极缓暗青呼吸 + 睡眠泡 `○` | 静水回池、久置、刚醒 |
| **`blank`** | 放空发呆 | `blank` | `flat` | `flat` | `0.00` | `0.18` | `deep` | 低稳荧光、视线漫游放缓 | 低刺激发呆、凝润偏低神游 |
| **`overload`** | 压力过载 | `blank` / `worried` | `sad` | `flat` / `wavy` | `0.00` | `0.78` | `bloom`（急颤） | 高频不稳荧光 + 蓝紫应激线 | 压力逼近上限、强烈刺激 |
| **`hollow`** | 归海失焦 | `blank` | `flat` | `flat` | `0.00` | `0.52` | `deep`（`0.55×`） | 荧光渐熄、无漫符、失焦 | Cycle 07–08 终局萎缩 |

---

## 三、 `lutie-live.js` 动效控制接口契约

- **`meta.states`**：`['calm', 'happy', 'sparkle', 'curious', 'squeeze', 'yummy', 'puzzled', 'dizzy', 'shock', 'teary', 'drowsy', 'blank', 'overload', 'hollow']`。
- **向后兼容别名**：`setState()` 将旧状态 `'drift' → 'calm'`、`'bloom' → 'curious'`、`'deep' → 'drowsy'`，保持旧调用零报错。
- **`meta.triggers`**：`['pulse', 'blink', 'tap', 'pat_bell', 'poke_cheek', 'expr', 'speak', 'vitals', 'fx']`：
  - `trigger('expr', { name, holdMs?, eye?, brow?, mouth?, blush?, strain? })`：剧情微反应临时覆写或混搭；
  - `trigger('speak', { active, intensity? })`：对白打字机联动轻声口型；
  - `trigger('vitals', { hyd, press, cycle })`：宿主同步凝润/压力/周期，动态调节困倦度、暗影权重与晚年亮度衰减。

---

<details>
<summary>2D Rig 离线切片、参数化变形与确定性水下次级物理原始设计备忘（工具端已迁入 Koma Rig）</summary>

1. **三类参数化变形器**：刚性挂载 + 语义锚点（双眼独立校准）；`3×3 / 4×4` 2D 晶格 FFD（脸颊、呼吸、伞帽，限制 `±15°` 内微动并做有向面积与面积比防翻面检查）；样条丝带（发梢、触须、裙摆，根部锁定且查同面自交）。
2. **求值流水线**：动作校验 → PCHIP 单调插值 → 主姿势 Crossfade → 耦合椭圆安全域软钳制与四角映射 → 离散差分槽退场状态机 → 固定步水下次级物理（Spring-Damper + Wave Phase）与最终限幅 → 顶点与遮罩几何 → PMA 凝胶 Knockout 合成。
3. **数据边界**：AI 仅读取校准台导出的白名单 `rig-capabilities.json` 并编写 `motions/*.json`，永不直接读写网格顶点、纹理路径或弹簧参数；Node CLI、校准台与网页播放器共用同一 `rig-core` 求值内核。

</details>
