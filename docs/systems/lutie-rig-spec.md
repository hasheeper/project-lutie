# 露缇 2D Rig 接入、语义表情契约与美术验收

露缇的正式作品入口是 [koma-work.json](../../prototype/works/lutie/koma-work.json)。独立工具仓 `layer-rig` 提供 Koma Rig 和 Koma Live。游戏与 Writer 共用 26 个语义表情，演出脚本另提供 7 个定向微反应。早期 PSD 拆层记录见 [一期归档](../archive/lutie-expression-rig-plan.md)。

---

## 一、 观察舱运行时接入与美术交付红线

- **运行时挂载**：观察舱从 `prototype/vendor/koma-live/` 加载播放器，角色挂载点 `data-rig-work` 指向 `works/lutie/koma-work.json`。加载时先显示舱景与 HUD，首帧绘出后显身；开启减少动态效果时停在首帧。感官视角首次打开时才按需加载透明原图绘制剪影。[观察舱适配器](../../prototype/js/rig-host.js) · [透明立绘基准](../../characters/lutie/extra/portrait-transparent.png)
- **美术与视觉验收红线**：
  - 共同视线下双眼对齐、闭眼无虹膜/眼白残留、透刘海分层（纯线条眉眼 `0.42–0.56`，含眼白合层眼 `0.10`）不泛白；
  - 预乘 Alpha（PMA）与同表面凝胶组 Knockout 遮罩，深海暗底接缝无亮缝/暗斑/重影；
  - 垂手与贴窗手差分不叠出双手，打断时按批准退场路径平顺收回；
  - 离线切片包由美术侧导出（浏览器绝不读 PSD），`rig-core` 与播放器禁止引入第三方补间/物理库或校准台代码。

---

## 二、露缇 26 态语义表情矩阵

剧场、低语和存档使用 [EXPRESSIONS](../../src/game/providers.ts) 校验表情。Writer 通过 [performanceMatrix](../../src/llm/prompts.ts) 选择 `<lutie_cue expr="gentle"/>` 等指令。原有 14 个 ID 均可继续读取。

| 语义 ID | 中文名 | 眼槽 `eye_expr` | 眉槽 `brow_expr` | 嘴槽 `mouth` | 腮红 `blush` | 暗影 `strain` | 水母物理基调 | 荧光与 `front` 漫符 | 典型触发场景 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **`calm`** | 静谧常态 | `live` | `live` | `default` | `0.00` | `0.00` | `drift` | 温和薄荷青呼吸 | 默认待机、安稳陪伴 |
| **`happy`** | 弯月浅笑 | `happy` | `happy` | `smile_open` | `0.45` | `0.00` | `bloom`（柔） | 暖薄荷亮光 + 音符/水心 | 开心回应、摸头满足 |
| **`sparkle`** | 水光星瞳 | `sparkle`（4 层真追踪） | `raised` | `small_o` | `0.28` | `0.00` | `bloom` | 高亮星光 + 薄荷四角星芒 `✦` | 棱镜彩虹、首次发现新事物 |
| **`curious`** | 歪头探询 | `live` | `question` | `small_o` | `0.08` | `0.00` | `bloom`（轻） | 伞缘脉冲 + 水珠问号 `?` | 轻敲观察窗、探询发问 |
| **`squeeze`** | 眯眼猫笑 | `squeeze` | `squeeze` | `cat_w` | `0.65` | `0.00` | `bloom` | 暖桃微光 + 心形凝胶泡 | 连续摸伞冠、被逗笑害羞 |
| **`yummy`** | 馋嘴期待 | `wet` | `soft_droop` | `yummy` | `0.52` | `0.00` | `bloom` | 轻快亮光 + 金蜜光粒 | 餐厨焦糖布丁等美味刺激 |
| **`puzzled`** | 委屈困惑 | `worried` | `worried` | `pout` | `0.00` | `0.12` | `drift` | 荧光微敛 + 省略水珠 `···` | 隔窗受阻、理解受限 |
| **`dizzy`** | 水波晕眩 | `dizzy` | `dizzy` | `wavy` | `0.18` | `0.15` | `drift`（微晃） | 伞盖微乱 + 慢旋水波环 | 信息过载、被快速连点 |
| **`shock`** | 受惊圆睁 | `shock` | `high` | `gasp_o` | `0.10` | `0.00` | 瞬时 `pulse` | 伞盖急缩亮闪 + 珊瑚叹号 | 突然响动、意外惊吓 |
| **`teary`** | 含泪委屈 | `teary` | `sad` | `sad` | `0.22` | `0.32` | `deep`（发抖） | 冷淡微颤 + 眼尾细泪珠 | 认同冲击、凝润过低疼痛 |
| **`drowsy`** | 沉水困倦 | `drowsy` | `drowsy` | `drowsy_o` | `0.05` | `0.08` | `deep` | 垂眼轻点一次头，睡眠泡 `Zzz` | 静水回池、久置、刚醒 |
| **`blank`** | 放空发呆 | `blank` | `flat` | `flat` | `0.00` | `0.18` | `deep` | 低稳荧光、视线漫游放缓 | 低刺激发呆、凝润偏低神游 |
| **`overload`** | 压力过载 | `blank` / `worried` | `sad` | `flat` / `wavy` | `0.00` | `0.78` | `strained`（急颤） | 颊晕上限 0.30、荧光不稳、蓝紫应激线 | 压力逼近上限、强烈刺激 |
| **`hollow`** | 归海失焦 | `blank` | `flat` | `flat` | `0.00` | `0.52` | `deep`（`0.55×`） | 荧光渐熄、无漫符、失焦 | Cycle 07–08 终局萎缩 |
| **`pout`** | 鼓腮吃醋 | `live` 斜睨 | `serious` | `pout_puff` | 0.30 | 0 | `bloom` | 桃粉气团 | 小别扭、争取关注 |
| **`deadpan`** | 平涂盯 | `jitome_flat` | `flat` | `flat` | 0 | 0 | `drift` | 固定瞳色 | 平静点破矛盾 |
| **`serious`** | 冷静严肃 | `live`（虹膜微缩至 0.96 + 极轻压上睑） | `serious` | `flat` | 0 | 0 | `drift` | 颊晕 0.85 | 专注观察 |
| **`huff`** | 认真小恼 | `serious_bite` | `serious` | `bite` | 0.23 | 0 | `bloom` | 珊瑚色小怒筋泡 | 被敷衍、坚持主见 |
| **`weary`** | 倦累强撑 | `drowsy` | `sad` | `flat` | 0 | 0.24 | `deep` | 叹气小泡 | 缺水、负荷高、晚年 |
| **`closed`** | 安静弯月浅笑 | `happy` | `live` | `smile_soft` | 0.20 | 0 | `deep` | 无漫符、淡暖颊晕 | 安静浅笑、听心跳、轻柔安抚 |
| **`gentle`** | 睁眼恬笑 | `live` 下睑上托 | `happy` | `smile_soft` | 0.15 | 0 | `drift` | 轻暖 | 陪伴、重逢 |
| **`shy`** | 害羞慌乱 | `live` | `worried` | `awawa` | 0.90 | 0 | `bloom` | 双手收向身后，斜线腮红与桃粉水花 | 被夸、突然成为焦点 |
| **`sleepy`** | 极困迷糊 | `sleepy_slit` | `drowsy` | `huh` | 0.08 | 0.06 | `deep` | 连打两次瞌睡，第二次慢慢抬头，睡眠泡 `Zzz` | 哈欠、快睡着 |
| **`wink`** | 单眼俏皮眨眼 | `live` + 单侧笑弧 | `raised` | `laugh_soft` | 0.26 | 0 | `bloom` | 闭眼侧金色星芒 | 轻快打趣 |
| **`humble`** | 虚心听取 | `live` 垂眼回望 | `soft_droop` | `smile_soft` | 0.28 | 0 | `drift` | 水珠与双层涟漪 | 听取建议、接受纠正 |
| **`sheepish`** | 心虚躲闪 | `live` 侧看再偷瞄 | `worried` | `wavy` | 0.33 | 0.08 | `drift` | 两臂轻收，一侧更靠近裙边，鬓边冰蓝汗珠 | 偷吃被发现、想藏住小失误 |

---

## 三、 `lutie-live.js` 动效控制接口契约

- **`meta.states`** 共 33 态。前 26 态见上表。另有 `closed_chill` 眯线、`stunned` 圆圈眼、`cry_panic` 吃痛含泪、`heart` 爱心瞳、`drool` 流口水、`chu` 嘟嘴和 `cat_plump` 猫嘴，可在 Koma Live 中直接选择，也可由宿主短时触发，如 `L.setExpression('heart', { holdMs: 1200 })`。
- **情绪漫符**随头部投影。问号、叹号、音符、星心、晕眩、睡意和小恼共用半透明泡膜与凝胶高光。汗滴、水花和星芒靠近对应五官，泪珠跟随含泪眼。三种思考态通过水珠的颜色和起伏节奏区分。关闭环境气泡时保留情绪漫符。
- **向后兼容别名**：`setState()` 将旧状态 `'drift' → 'calm'`、`'bloom' → 'curious'`、`'deep' → 'drowsy'`，保持旧调用零报错。
- **`meta.triggers`** 包括 `pulse`、`blink`、`nod`、`agree`、`no`、`glass_touch`、`greet`、`think_calm`、`think_excited`、`think_sad`、`think`、`tap`、`pat_bell`、`poke_cheek`、`expr`、`speak`、`vitals`、`fx`。
  - `trigger('expr', { name, holdMs?, eye?, brow?, mouth?, blush?, strain? })`：剧情微反应临时覆写或混搭；
  - `trigger('speak', { active, intensity? })`：对白打字机联动轻声口型；
  - `trigger('vitals', { hyd, press, cycle })`：宿主同步凝润/压力/周期，动态调节困倦度、暗影权重与晚年亮度衰减。

`speaker` 标记台词或旁白的视角。Yuma 是第一人称 POV。`<lutie_cue/>` 只驱动露缇，旧稿中的 `<cue/>` 也可读取。省略 `expr` 时沿用此前的神情，`expr="calm"` 明确回到平静。`nod`、`shake` 宜放在露缇回应或描写她无声回应的那一幕。若写在 Yuma 或来客的台词上，露缇会等这句显示完再做动作。

普通点击沿用 `sparkle` 的弹跳节奏，幅度为原动作的八成。活动眼短暂睁大，眉毛轻抬，沿用当前表情。主池和观察窗共用隔窗镜头，只有隔窗时允许空闲悬停、长按和显式的 `glass="true"`。切换表情默认松手，切到陆上立即清除贴窗状态。

---

## 四、二期切片和审片

正式包为 1696 × 2528，115 层、73 骨、115 个绑定、95 个双轴 Morph 和 28 个槽。眼槽有 19 态，眉槽有 13 态，20 个嘴型各用独立开关，另有闭睑、普通腮红、鼓腮柔光、额影、斜线腮红和爱心瞳开关。

- 默认脸由 `14.png` 与常显的 `face_cheek_default` 合成。颊晕和下睑黄色填色随脸红、缺水、压力和第七至八周期衰减。戳脸和鼓腮时各颊面层共享变形。`pout` 抿嘴后轻鼓双颊，鬓发随脸颊让开，偏头后斜眼回看。说话时脸颊放松。
- 五套手绘睁眼的 `expr_lash_*` 上睫毛与 `expr_eyes_*` 眼底共用眼槽。眨眼时上睫毛沿各自的轮廓下移，接近闭合时切换闭睑线。吃痛眼用原版 `squeeze` 配二期独立泪珠。困缝眼沿下睑弧线收口，使用原画虹膜和高光。爱心贴片以原画瞳孔为中心，与对应虹膜共用切片范围、骨骼和形变网格，受眼白和眼睑裁切。Wink 保留单侧追踪。
- [头转配置](../../prototype/works/lutie/head-rig.json) 与切片一同维护。左右转头各 12°，抬头 8°，低头 10°。眼白、上睫毛、差分眼和闭睑线沿同一曲面采样，高度为 626 px。一期 `import-expressions.py` 会按旧 PSD 重建表情层，二期采用增量注册。
- 本机 Koma Live 通过 `examples/lutie-current` 软链接打开正式作品。静态复验用 `rig verify-slices`，头转和结构用 `rig auto-head --dry-run` 与 `rig doctor`，动态用 `rig audit-motion` 与 `inspect:live`。游戏构图和打包资源在 Koma Stage 复核。

<details>
<summary>2D Rig 离线切片、参数化变形与确定性水下次级物理原始设计备忘（工具端已迁入 Koma Rig）</summary>

1. **三类参数化变形器**：刚性挂载 + 语义锚点（双眼独立校准）；`3×3 / 4×4` 2D 晶格 FFD（脸颊、呼吸、伞帽，限制 `±15°` 内微动并做有向面积与面积比防翻面检查）；样条丝带（发梢、触须、裙摆，根部锁定且查同面自交）。
2. **求值流水线**：动作校验 → PCHIP 单调插值 → 主姿势 Crossfade → 耦合椭圆安全域软钳制与四角映射 → 离散差分槽退场状态机 → 固定步水下次级物理（Spring-Damper + Wave Phase）与最终限幅 → 顶点与遮罩几何 → PMA 凝胶 Knockout 合成。
3. **数据边界**：AI 仅读取校准台导出的白名单 `rig-capabilities.json` 并编写 `motions/*.json`，永不直接读写网格顶点、纹理路径或弹簧参数；Node CLI、校准台与网页播放器共用同一 `rig-core` 求值内核。

</details>
