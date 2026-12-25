# Koma Sound v0.1 · 基底架构与实施规格书（定稿）

> **定位**：定义 **Koma Sound** 作为独立、轻量、可复用的浏览器原生 Web Audio 音频基底（与 `Koma-Live` 平行，同样遵循「一切可代码化 · 无框架核心运行时 + 声明式 JSON 配方 + `/design-studio/sound/` 独立调音台」三层基因），并承载《光与水的孩子 · Lutie》「毛毡与玻璃的呼吸」完整声学体验。
>
游戏主线与设置页已接入 Koma Sound。下文保留 M0–M3 的架构和实施记录，当前曲目与开场接线见项目基线。[项目基线](../archive/pre-llm-baseline.md#当前实现) · [设置与存档阶段规格](../archive/pre-llm-closure-and-system-spec.md)
>
> **已锁定核心拍板**：
> 1. **零重库依赖，坚决不用 Tone.js**：100% 原生 Web Audio API + 自研极简 TypeScript 内核（核心运行时目标 `< 20 KB gzip`），全链路透明可代码化。
> 2. **以 `AudioWorklet`（内联 Blob URL、零 GC 分配）为定稿主力**：主水舱混响直接定稿为 **Dattorro 8 字形板式/舱体 `AudioWorklet`**（支持边播边拧参数零爆音与心智 M 尾音微颤/冻结），仅在无安全上下文或 Worklet 初始化失败时由程序化 `ConvolverNode` 无感兜底；短小近场空间（04 暖木房 / 隔窗空腔）配程序化短 IR 辅轨。
> 3. **M0–M2 全程 0 外部音频文件，但绝不妥协为“露馅电子琴”**：用物理声学建模（Minnaert 气泡共振、阻尼双模亚克力叩击、多谐波失谐 + 毛毡击弦瞬态的物理钢琴/玻璃泛音合成、布朗流体微压床）支撑高格调零资产出声；M3 再按需叠加少量 CC0/CC-BY 真实采样。
> 4. **双层频谱与响度自动化自检**：调音台内置实时 FFT 频谱与 `1kHz–4kHz` 疲劳红线监控 + `OfflineAudioContext` 自动化离线声学体检（数学校验削波、DC 偏移、尾音归零、频段能量红线、BGM 留白占比）。

---

## 一、 核心工程定位与三层解耦

对照本仓库已验证的 **`Koma-Live`** 架构范式，**Koma Sound** 严格拆分为三层，确保内核可复用于后续任何 Koma 项目：

| 层级 | 职责边界 | 是否耦合 Lutie 规则 |
| --- | --- | :---: |
| **Koma Sound Core**<br>（`src/audio/core/`） | `AudioContext` 生命周期、Bus 总线树与 Aux 发送、3 层可叠加 Acoustic Snapshot 栈、带 Slew 平滑的 RTPC 参数总线、Voice 并发池与防抖冷却、Chris Wilson Lookahead 精密时钟、内联 Blob `AudioWorklet` 加载器与 Dattorro 混响、程序化 IR 兜底、离线声学体检器 | **否（100% 通用）** |
| **Koma Sound DSP & Pack**<br>（`src/audio/dsp/`、`recipes/`、`lutie-bridge.ts`） | 流体胶质物理合成器、深海声纳/生物电合成器、物理建模兜底 + 稀疏多点采样器、40% 留白生成式室内乐引擎、生理直连环境底噪、`lutie.v1.json` 配方表与薄游戏桥接层 | 仅 `recipes/` 与 `lutie-bridge.ts` 含游戏语义 |
| **Koma Sound Studio**<br>（`design-studio/sound/`） | 独立零框架调音工作台（平级于 `/design-studio/`）：配方触发矩阵、宏观旋钮、连续拉线触控板、实时频谱/响度红线监视、游戏状态模拟器、JSON 配方导出与离线体检/WAV 导出 | 仅加载配方与状态模拟器 |

---

## 二、 业内实践借鉴与关键技术决策

| 领域 | 借鉴来源 | Koma Sound 定稿方案 |
| --- | --- | --- |
| **游戏音频中间件** | Wwise / FMOD、`rapt0p7/scenegrid-console`（`@scene-grid/engine`） | 提炼最核心的 4 原语：`Bus + Aux`、`3 层可叠加 Snapshot 栈`、`Slew RTPC`、`Voice 预算与冷却防抖`；不做冗余 3D HRTF 节点图。 |
| **运行时底座** | 原生 Web Audio API（对比 Tone.js、`@rexa-developer/tiks`、`websfx`） | **摒弃 Tone.js**（规避 ~300 KB 体积、黑盒 Transport、GC 泄漏与物理微雕受限），纯原生 Web Audio + 严格 TypeScript，AI 可直接精确到毫秒级包络与滤波方程。 |
| **流体与气泡物理** | Andy Farnell《*Designing Sound*》、Minnaert 气泡公式、`jthaler` | 以 $f \approx \frac{3.26}{r}$ Minnaert 共振（pinch 窄带噪声激发 + 微幅上滑正弦高 Q 衰减）统一液囊回弹、伞尖凝珠、水底微泡与露缇气泡元音滚字，彻底消灭“廉价木琴/八音盒味”。 |
| **精密时钟** | Chris Wilson《*A Tale of Two Clocks*》（`cwilso/metronome`、`WAAClock`） | 内置 ~80 行 Lookahead Scheduler（`25ms` 轮询、`120ms` 提前写入 `AudioContext.currentTime`），确保 Koma-Live WebGL 满载渲染时钢琴乐句、4.2Hz 口型音与心跳零抖动。 |
| **空间与混响** | `khoin/DattorroReverbNode`（Unlicense）、程序化 `ConvolverNode` IR | **主力定稿为内联 Blob 加载的 Dattorro `AudioWorklet`**（独立音频线程、零 GC 预分配浮点缓冲区、实时拧动 `decay/damping/excursion` 零爆音、支持心智 M 空灵拖尾）；程序化 `ConvolverNode` 同时服务 04 暖木近场小房、隔窗空腔，并作为 Worklet 不可用时的 0 感知保底。 |
| **采样与格式策略** | `danigb/smplr`、VSCO 2 CE（CC0）、Salamander（CC-BY 3.0） | M0–M2 全程 0 外部音频文件（纯物理建模合成发声）；M3 仅引入 8–12 点稀疏采样叠加真木质/气声细节。资产清单采用 **`[.webm (Opus), .m4a (AAC)]`** 双源回退（避开 Safari 裸 `.ogg` 解码坑）；Pianobook 逐包核验版权，严禁误入非商用包。 |

---

## 三、 Koma Sound 基底信号路由与核心模块

### 1. 总线与空间信号拓扑

```mermaid
flowchart LR
  subgraph Sources["发声源层 (100% 物理建模合成 + M3 可选稀疏采样)"]
    S1["Fluidic UI Synth\n(液囊/叩击/Minnaert气泡/pita)"]
    S2["Sonar & Bio Synth\n(亚低频Pip/35ms反射/P·K·M/拉线/DeadPing)"]
    S3["Generative BGM\n(物理毛毡钢琴/玻璃泛音/暖垫/客厅吉他)"]
    S4["Ambience & Heartbeat\n(水压布朗床/恒温管/泊松微泡/胶质心跳)"]
    S5["Voice & Foley\n(微泡元音滚字/M3 情绪短音与器物)"]
  end

  subgraph Buses["子混音总线层 (Per-Bus Shaping)"]
    B_UI["sfx_ui\n(轻度 StereoPanner ±0.35)"]
    B_W["sfx_world\n(物理拟音)"]
    B_BGM["bgm\n(动态 LPF + 磁带 Wow/Flutter)"]
    B_AMB["ambience\n(凝润生理阻尼 LPF)"]
    B_VOX["voice\n(隔窗厚玻璃 LPF + 空腔开关)"]
  end

  subgraph Aux["共享空间 Aux Sends"]
    R_DATT["reverb_chamber\n(Dattorro AudioWorklet 主水舱\n无 Worklet 自动降级程序化 IR)"]
    R_ROOM["reverb_room\n(04 暖木干声小房 程序化短 IR)"]
    D_SONAR["delay_sonar\n(35ms Delay + 450Hz LPF 舱壁回波)"]
  end

  subgraph MasterChain["主链、感官滤镜与安全限幅"]
    SENSE["Global Sense FX\n(VIEW 异种带通 + 慢 Phaser 干湿混)"]
    MASTER["master_gain\n(总音量 + 切后台平滑淡出)"]
    LIM["DynamicsCompressor\n(软限幅防削波 -1 dBFS)"]
    ANA["AnalyserNode\n(Studio 实时 FFT 与红线监测)"]
    OUT(("AudioDestination"))
  end

  S1 --> B_UI
  S1 --> B_W
  S2 --> B_UI
  S2 -.-> D_SONAR
  S3 --> B_BGM
  S4 --> B_AMB
  S5 --> B_VOX

  B_UI & B_W & B_BGM & B_AMB & B_VOX --> SENSE
  B_W & B_BGM & B_VOX -.-> R_DATT
  B_BGM & B_VOX -.-> R_ROOM
  R_DATT & R_ROOM & D_SONAR --> SENSE

  SENSE --> MASTER --> LIM --> OUT
  LIM -.-> ANA
```

### 2. 核心模块规格（`src/audio/core/`）

1. **`engine.ts`（引擎生命周期与防爆音保护）**
   - 支持显式传入 `BaseAudioContext`（实时运行用 `AudioContext`，离线声学体检直接复用同一套图跑 `OfflineAudioContext`！）；
   - 自动监听首次用户手势（`pointerdown / keydown`）解锁音频上下文，解锁瞬间 `120ms` 柔和淡入防爆音；解锁前所有 `trigger` 安全空操作不抛错；
   - 监听 `visibilitychange`，页面切后台 `180ms` 淡出并 `suspend()`，回到前台恢复并淡入；
   - 统一导出主链限幅（`threshold: -3 dB, knee: 6 dB, ratio: 12, attack: 0.002, release: 0.12`）与 `dispose()` 全量释放。
2. **`params.ts`（安全 AudioParam 工具与 RTPC 总线）**
   - 封装 `rampLinear` / `rampExpSafe`（强制下界 `1e-5`，彻底避免传 `0` 抛 `RangeError`）与 `setTargetSafe`（兼容全版本 Safari，绝不裸用无垫片的 `cancelAndHoldAtTime`）；
   - `RtpcStore`：注册连续游戏参数（`hydration`, `pressure`, `cycle`, `starCount`, `decaySeverity`, `dragTension`, `pointerX`），内置平滑斜率（Slew）与映射曲线，杜绝拖滑块/拉星线时的拉链噪（Zipper Noise）。
3. **`snapshots.ts`（3 层可叠加声学快照栈）**
   - 解耦空间与交互态，3 层独立设置、实时合成目标参数并以 `setTargetAtTime`（`tau = 0.18s ~ 0.65s`）平滑过渡：
     - **Base Space（底层空间）**：`title` / `window` / `shore_living` / `shore_other`
     - **Overlay Focus（交互焦距）**：`none` / `terminal`（LPF 下潜 + 推高玻璃泛音）/ `system_sheet`
     - **Modulator（感官修饰）**：`sense_lutie`（开启 VIEW 异种带通 + 慢速 Phaser 干湿混）/ `muted_bg`
4. **`voices.ts`（声部池、防抖与去机械化微扰）**
   - 按 Cue ID 强制管理 `maxVoices`、`cooldownMs`（悬停防抖 `≥ 38ms`）、抢占策略（`oldest | reject`）与微幅人性化抖动（`pitchJitterCents`, `gainJitterDb`）；
   - 所有一次性节点统一在 `onended` 强制 `disconnect()`，保障长时游玩零内存增长。
5. **`clock.ts`（Lookahead 精密时钟）**
   - `25ms` 轮询、`120ms` 预调度窗口，支持向 `OfflineAudioContext` 注入虚拟确定性时钟（用于离线 60 秒生成式 BGM 留白率自动化测试！）。
6. **`worklets/dattorro-reverb.ts` + `reverb.ts`（内联 Blob `AudioWorklet` 定稿方案）**
   - **内联 Blob 加载机制**：将 Dattorro 8 字形混响 `AudioWorkletProcessor` 代码内联为字符串模块，运行时通过 `new Blob([PROCESSOR_SRC], { type: 'text/javascript' })` + `URL.createObjectURL` 注入 `audioWorklet.addModule()`，完成后即刻 `URL.revokeObjectURL`——**彻底消除 Vite 多入口打包路径错位与静态服务器 MIME/404 隐患**；
   - **音频线程零 GC 铁律**：所有延迟线（`Float32Array` 环形缓冲）、全通滤波器、一阶阻尼器状态全部在 `constructor` 一次性预分配，`process()` 内零对象/数组创建，并加入 `1e-20` 防非正规浮点（Denormal）保护，确保跨浏览器长时间运行零爆音；
   - **可实时连续调制参数（`k-rate AudioParam`）**：`preDelay`、`bandwidth`（输入低通）、`inputDiffusion1/2`、`decay`（`0..0.995`，支持心智 M 触发时逼近冻结）、`decayDiffusion1/2`、`damping`（高频阻尼）、`excursion`（延迟线微调制深度，赋予深海玻璃泛音呼吸感）；
   - **自动兜底与近场辅轨**：若运行环境（如无头旧环境或受限 CSP）不支持 `AudioWorklet`，`reverb.ts` 自动透明降级到同接口的程序化 `ConvolverNode` IR，调用层零感知；04 暖木房短混响（`0.7s`）与隔窗空腔（`0.35s`）由程序化 `ConvolverNode` 承担，与主水舱 Dattorro Worklet 通过 Aux Gain 平滑交叉切换。
7. **`audit.ts`（双层频谱与响度自检引擎）**
   - 详见第六节，直接作为内核一等能力，同时服务 `/design-studio/sound/` 实时看板与自动化离线体检。

---

## 四、 零外部文件也能守住格调的声学合成层（`src/audio/dsp/`）

既然 M0–M2 全程 0 外部音频文件，发声层**严禁使用单薄的正弦/三角波充当廉价电子琴**，必须以物理声学结构塑形：

### 1. `fluidic-ui.ts`（远焦 · 纯流体力学派）
- **液囊按压 / 回弹（`gelPress` / `gelRelease`）**：
  - 按下：带通粉红噪声胶质粘滞瞬态（`580–720Hz, Q=2.2, 22ms`）+ 软包络低频下潜（`300Hz → 150Hz, 36ms`），受 `viscosity` 旋钮连续调制；
  - 抬起：短促水膜破张瞬态 + Minnaert 风格平滑上扬扫频（`220Hz → 580Hz, 44ms`），干净利落无高频金属拖尾。
- **物理气泡（`bubbleMinnaert`）**：按气泡半径计算中心频率与阻尼时长，pinch 激发 + 指数微上滑，驱动伞尖凝珠与水底微泡。
- **厚亚克力叩击（`glassTap`）**：双阻尼共振模态体（`102Hz` 主腔体 + `168Hz` 面板副模，极快衰减 `85ms`）+ 微弱 `420Hz` 指腹接触低通噪声 + 微量水舱混响，呈现厚实沉闷的水族馆防爆玻璃手感。
- **硅胶吸附（`gelTouch`）**：低通扫频湿润噪声（`850Hz → 240Hz, 58ms`）模拟 `pita` 排空水膜，抬手跟一颗高阻尼微小剥离珠。
- **露缇滚字音（`typewriterPip`）**：弱化微缩气泡（`280–460Hz, 22ms`）+ 双共振峰极轻气声（软元音色彩），固定受 ~4.2Hz 最小间隔锁约束，走 `voice` 总线自动受隔窗滤镜塑造。

### 2. `sonar-bio.ts`（近焦 · 深海声纳与生物电派）
- **亚低频悬停微脉冲（`hoverPip`）**：`160–250Hz, 18ms` 温润波形经 `WaveShaper` 极轻偶数谐波软饱和，能量严格锁在 `150–400Hz` 暖区（零 1–4kHz 疲劳感），随鼠标 X 轻度声像偏移（`±0.32`）。
- **双回波确认（`sonarConfirm`）**：主脉冲直出 + 发送 `delay_sonar`（`35ms` + `450Hz LPF`）呈现温润舱壁反射「啵·啵…」。
- **跨焦距下潜 / 上浮（`focusTransition`）**：破膜水滴 → `terminal` 快照 LPF 下潜 + 单次深沉长声纳；退出时双微泡释压上浮恢复高频。
- **认知网 P / K / M 声学织体（`starSelect`）**：
  - `p`（感知·蓝）：清润短距单水波回声；
  - `k`（知识·金）：`30ms` 微延迟双泛音科研定位 Ping；
  - `m`（心智·彩光）：低频声纳激发低调制比 FM 生物电谐振长尾（慢起音 `180ms`、送入 Dattorro Worklet 激发深海微颤泛音）。
- **连续拉线声部（`DragFilamentVoice`）**：持续极轻生物电微流 + 共振带通滤波，随 `dragTension ∈ [0, 1]` 无级收紧频点与 `Q` 值；接通时融合为饱满双频水下共鸣，取消则平滑收回。
- **Cycle 7–8 星体熄灭（`deadPing`）**：强制 `reverbSend = 0, delaySend = 0`（声纳干声沉底无回波），紧接生物电微鸣指数断电下坠（`250Hz → 46Hz, 420ms`）。

### 3. `felt-acoustic.ts` + `sampler.ts` + `generative-bgm.ts`（高格调零资产物理室内乐 + M3 采样平滑接管）
为了保证 M1–M2 零音频文件时**绝对不露电子琴马脚**，内置三套物理声学建模发声体，并与 `sampler.ts` 共用同一 `VoiceInstrument` 接口（M3 塞入 CC0 采样后自动平滑替换或混合）：
- **物理毛毡钢琴模型（`FeltPianoSynth`）**：
  - **非纯单振荡器**：每音采用 2～3 根微失谐（`±1.8 cents`）弦谐波叠加（以奇偶衰减谐波定制 `PeriodicWave`，主动削减 6 次以上刺耳高次泛音）；
  - **毛毡软击槌瞬态**：极短（`18ms`）低通粉红噪声（`500–900Hz` 随力度联动）模拟毛毡包槌敲击弦体的“噗”声木质呼吸感；
  - **双段衰减 + 力度联滤波**：起音后快速跌落至柔和持续段，低通截止频率随衰减自然缓慢闭合（越到尾音越温润暗沉，模拟真实琴弦高频先衰减的物理规律），送入 Dattorro 水舱混响。
- **物理玻璃泛音 / 弓拉颤音琴模型（`GlassHarmonicSynth`）**：
  - 高 Q 窄带噪声摩擦起音（`280ms` 慢浮现）+ 非整数泛音比例极轻 FM 晶莹光泽（低通严格压在 `4.5kHz` 以下防尖锐），负责代表露缇以太光尘。
- **温暖模拟暗流（`WarmTapeDrone`）& 04 客厅尼龙吉他（`NylonPluckSynth`）**：
  - 暖垫：极低音量多相失谐低通基频 + 缓慢呼吸滤波；
  - 客厅尼龙弦（仅 `shore_living` 激活）：经典 **Karplus-Strong 物理拨弦延迟线**（极轻低通平滑的温润尼龙质感，绝非合成器弹拨），瞬间拉开岸上与水下反差。
- **40% 留白生成调度器（`generative-bgm.ts`）**：
  - **严禁五声音阶套路**：采用现代室内乐低饱和和声语汇（如 `D Dorian / F Lydian / A minor add9` 开放voicing，偏好大七、挂二、挂四与开放五度）；
  - 单次乐句（1–3 个稀疏错落音）落下后，由 Lookahead 时钟强制进入 **4.0～6.5 秒呼吸静默窗**，保证宏观留白占比 `≥ 40%`；
  - **Cycle 7–8 音乐失忆症**：按 `decaySeverity` 抽稀音符密度、关闭玻璃泛音层、注入克制磁带 `Wow & Flutter`（`0.18–0.42Hz` LFO 微漂 `±4~14 cents`）；第 8 年末仅余孤单稀疏单音与水流。

### 4. `ambience.ts`（生理直连程序化底噪）
- 水压低频布朗噪声床（双低通慢速海浪呼吸调制，`80–210Hz`）+ 诺伦斯黄铜管道极弱恒温微鸣（`55Hz + 110Hz`，进 `04` 客厅淡出）+ 泊松微气泡流（随 `hydration` 降低变得稀疏干涩）；
- 压力 `过载预警 / 过载` 时由 Lookahead 时钟无缝浮现低频胶质心跳（`48Hz → 30Hz` 双搏动 `lub-dub`）+ 极克制以太晶体谐振丝。

---

## 五、 声明式配方表（`src/audio/recipes/lutie.v1.json`）

宏观旋钮与底层 DSP 参数分离，调音台所见即所得、一键导出覆盖生效：

```json
{
  "schemaVersion": 1,
  "packId": "lutie-v0.1",
  "macros": {
    "warmth": 0.72,
    "viscosity": 0.56,
    "echoDepth": 0.44,
    "damping": 0.58,
    "glassCutoffHz": 1150,
    "detuneFlutter": 0.0,
    "panWidth": 0.30
  },
  "reverb": {
    "chamber": { "engine": "dattorro-worklet", "preDelayMs": 18, "bandwidth": 0.62, "decay": 0.66, "damping": 0.52, "excursion": 0.35 },
    "room":    { "engine": "procedural-ir",    "duration": 0.72, "decay": 3.8, "dampingHz": 3600, "preDelayMs": 6 },
    "pane":    { "engine": "procedural-ir",    "duration": 0.34, "decay": 4.2, "dampingHz": 1500, "preDelayMs": 4 }
  },
  "snapshots": {
    "base": {
      "title":        { "bgmLpfHz": 11000, "chamberSend": 0.52, "roomSend": 0.0,  "guitarGain": 0.0,  "voiceGlassLpfHz": 1150, "ambPumpGain": 0.10 },
      "window":       { "bgmLpfHz": 14000, "chamberSend": 0.44, "roomSend": 0.0,  "guitarGain": 0.0,  "voiceGlassLpfHz": 1150, "ambPumpGain": 0.14 },
      "shore_living": { "bgmLpfHz": 16000, "chamberSend": 0.03, "roomSend": 0.24, "guitarGain": 0.36, "voiceGlassLpfHz": 18000, "ambPumpGain": 0.0 }
    },
    "overlay": {
      "none":         { "bgmLpfScale": 1.0,  "glassPadBoost": 1.0,  "ambGainScale": 1.0 },
      "terminal":     { "bgmLpfScale": 0.22, "glassPadBoost": 1.38, "ambGainScale": 0.70 },
      "system_sheet": { "bgmLpfScale": 0.52, "glassPadBoost": 1.06, "ambGainScale": 0.80 }
    },
    "modulator": {
      "sense_lutie":  { "bandpassMix": 0.82, "bandpassHz": 420, "bandpassQ": 1.15, "phaserDepth": 0.44 }
    }
  },
  "cues": {
    "ui.gel.down":    { "synth": "fluidic.gelPress", "bus": "sfx_ui", "gainDb": -10, "maxVoices": 2, "cooldownMs": 30, "pitchJitterCents": 35 },
    "ui.sonar.hover": { "synth": "sonar.hoverPip",   "bus": "sfx_ui", "gainDb": -16, "maxVoices": 3, "cooldownMs": 42, "pitchJitterCents": 20 },
    "web.star.dead":  { "synth": "sonar.deadPing",   "bus": "sfx_ui", "gainDb": -8,  "maxVoices": 2, "cooldownMs": 120, "sendEcho": 0.0 }
  }
}
```

---

## 六、 双层频谱与响度自检规格（红线工程化护栏）

沿用 `Koma-Live` 的“视觉统计校准 + 数学单测”思路，将音频主观听感红线固化为客观可量化的 **两层声学自检**（`src/audio/core/audit.ts`）：

### 1. 调音台实时监视器（`/design-studio/sound/`）
- **对数频谱仪（20Hz–16kHz）**：用低饱和冰青波形实时绘制主输出 FFT，并用浅琥珀虚线区高亮标出 **`1kHz–4kHz` 听觉疲劳敏感区**（红线 1 视觉护栏），盲调 UI 声纳与液囊时一眼看出是否窜入刺耳频段；
- **实时 Peak / Short-term RMS 响度表**：标出 `-1 dBFS` 削波红线与 `-18 dBFS` 温和室内乐目标舒适区；
- **一键「全套配方离线体检」按钮**：在浏览器内基于 `OfflineAudioContext` 跑完整套配方并在工作台输出逐项绿/黄/红体检报告，同时支持导出单个 Cue 的 `.wav` 试听文件。

### 2. 自动化离线声学体检指标（`OfflineAudioContext` + 测试脚本）

| 体检项 | 检查对象 | 量化通过阈值（红线） |
| --- | --- | --- |
| **数学安全与零削波** | 全部单发 Cue + 连续底噪 + BGM | 零 `NaN` / `Infinity`；绝对峰值 `Peak ≤ -1.0 dBFS`（`≤ 0.891`）；直流偏移 `|DC Mean| < 0.002` |
| **尾音干净归零** | 全部单发 SFX / UI Cue | 声明结束窗后末 `50ms` RMS `< -65 dBFS`（杜绝悬空振荡器/混响直流残留） |
| **交互防刺耳红线** | 全部 `sfx_ui`（尤其悬停 / 液囊 / 声纳） | `1kHz–4kHz` 频带能量占比 `≤ 22%`（悬停 `hoverPip` 更严格要求主能量 `≥ 75%` 落在 `120–450Hz` 暖区） |
| **40% 留白铁律** | 生成式 BGM 离线 60 秒采样 | 活跃有效帧（short-term RMS `> -48 dBFS`）占比 `≤ 60%`，即**静默/纯混响呼吸窗口 `≥ 40%`** |
| **音乐失忆症退化梯度** | `Cycle 04` vs `Cycle 08` 各离线 45 秒 | `Cycle 08` 的发声密度与 `> 1.5kHz` 泛音能量显著低于 `Cycle 04`（量化验证终局减法生效） |

---

## 七、 目录落盘与工程集成

```text
src/audio/
├── core/
│   ├── engine.ts                # AudioContext 生命周期、总线树、Limiter、切后台保护
│   ├── params.ts                # 安全 AudioParam 斜坡 + RTPC 存储与 Slew 平滑
│   ├── snapshots.ts             # 3 层可叠加声学快照栈与平滑插值
│   ├── voices.ts                # Voice 预算、防抖冷却与去机械化微扰
│   ├── clock.ts                 # Lookahead 精密调度器（支持离线虚拟时钟）
│   ├── reverb.ts                # ReverbUnit 抽象 + Dattorro Worklet 加载 + 程序化 IR 兜底
│   ├── worklets/
│   │   └── dattorro-reverb.ts   # 内联 Blob 零 GC Dattorro 8 字形混响处理器源码
│   └── audit.ts                 # 离线 PCM 频谱/响度/留白体检分析器 + WAV 编码器
├── dsp/
│   ├── fluidic-ui.ts            # 远焦：液囊、Minnaert 气泡、厚玻璃叩击、pita 吸附、气泡滚字
│   ├── sonar-bio.ts             # 近焦：亚低频 Pip、35ms 反射、P/K/M 神经织体、连续拉线、Dead Ping
│   ├── felt-acoustic.ts         # 物理建模发声体（毛毡钢琴 / 玻璃泛音 / 模拟暖垫 / Karplus-Strong 尼龙弦）
│   ├── sampler.ts               # 稀疏多点采样器（.webm/.m4a 双回退，无采样时自动代理至物理建模发声体）
│   ├── generative-bgm.ts        # 40% 留白稀疏生成调度 + 空间层联动 + Cycle 7–8 音乐失忆症
│   └── ambience.ts              # 水压底噪、恒温管微鸣、泊松气泡、低频胶质心跳
├── recipes/
│   └── lutie.v1.json            # 声明式配方表（Studio 实时调参导出）
├── index.ts                     # Koma Sound 通用入口（createKomaSound）
└── lutie-bridge.ts              # 薄游戏适配层（M3 接入游戏主线，严禁触碰 agent-presence*）

design-studio/sound/             # 独立调音与模拟工作台（零框架，平级 /design-studio/）
├── index.html
├── studio.css
└── app.ts                       # 试听矩阵 + 宏观旋钮 + 实时 FFT/疲劳红线仪 + 游戏态模拟器 + 离线体检 + JSON/WAV 导出

tests/
├── koma-sound.test.mjs          # 纯 Node 单测（Snapshot 合并、RTPC、Voice 限流、失忆症调度、FFT 体检算法）
└── koma-sound-audit.mjs         # Playwright Headless 离线音频体检脚本（OfflineAudioContext 跑全套红线断言）
```

**工程集成钩子（M0–M2 几乎零侵入主仓库）**：
- `tsconfig.runtime.json`：追加 `"src/audio/**/*.ts"`，同步编译到 `prototype/js/runtime/audio/`；
- `vite.config.js`：`rollupOptions.input` 追加 `'design-studio/sound/index.html'`；
- M3 通过 `lutie.settings.v1` 的音频偏好向液膜设置页接入音频控制。[批次 B/C 原规格](../archive/pre-llm-closure-and-system-spec.md) · [当前设置页](../../src/ui/system/pages.ts)

---

## 八、 分阶段实施路线图（M0 → M3）

| 阶段 | 范围（外部文件数） | 核心交付 | 验收门槛 |
| --- | --- | --- | --- |
| **M0 · 基底内核与 Worklet 混响** | `src/audio/core/*`（**0 外部音频**） | Bus 树、3 层 Snapshot 栈、RTPC、Voice 池、Lookahead 时钟、**内联 Blob 零 GC Dattorro `AudioWorklet`**（+ 程序化 IR 兜底）、`audit.ts` 体检分析器 | `tests/koma-sound.test.mjs` 全绿；`npm run build` 0 错。 |
| **M1 · 双焦距物理合成 + 独立调音台** | `fluidic-ui.ts`、`sonar-bio.ts`、`ambience.ts`、`lutie.v1.json`、`/design-studio/sound/`（**0 外部音频**） | 全部远焦流体派、近焦声纳/生物电派、连续拉线、Dead Ping、环境底噪与心跳；调音台含实时频谱/`1–4kHz` 红线仪、状态模拟器与一键离线体检 | 在 `/design-studio/sound/` 实机盲听验手感；`koma-sound-audit.mjs` 全套 UI 频段/削波/归零红线 PASS。 |
| **M2 · 物理建模毛毡钢琴与音乐失忆症** | `felt-acoustic.ts`、`sampler.ts`、`generative-bgm.ts`（**0 外部音频**） | 物理建模毛毡钢琴/玻璃泛音/暖垫/Karplus-Strong 尼龙弦；40% 留白稀疏生成调度；Cycle 02→08 退化滑杆与音乐失忆症 | 60 秒离线体检验证留白 `≥ 40%`、Cycle 08 密度/泛音显著退化、连续播放 5 分钟零卡顿零内存上涨。 |
| **M3 · 采样精修注入与游戏主线接线** | `lutie-bridge.ts` + 精选 CC0/CC-BY 稀疏采样（`.m4a/.webm`）+ 设置页音频恢复 | 8–12 点毛毡钢琴采样叠加、~10 条物理器物采样、12–15 条露缇情绪短音；接入观察窗/终端/客厅/VIEW 滤镜/Koma-Live 手势 | `npm test` + `npm run build` + `npm run smoke` 零回归，全流程实机听感验收。 |

---

## 九、后续扩展记录（2026-12-25）

- **响应就绪与报错提示音**：在 `src/audio/dsp/sonar-bio.ts` 与 `src/audio/recipes/lutie.v1.json` 中新增 `ui.agent.ready`（`sonar.agentReady`，温和上行 `A4 → D5`，1–4kHz 能量占比 `0.23%`）与 `ui.agent.error`（`sonar.agentError`，阻尼下行 `D4 → Bb3`，1–4kHz 能量占比 `0.00%`），通过统一 `master × sfx_ui` 音量链路输出。
- **后台切页保活旁路总线（`notifyBus`）**：在 `src/audio/core/engine.ts` 中新增与主 `master` 并列的 `notifyBus → notifyMaster → limiter` 旁路总线，并配引用计数的 `holdBackground()` / `wakeForAlert()`。玩家在场内等待 AI 响应期间切到其他标签页或软件时，BGM/环境底噪照常静音归零，仅保留单一 `AudioContext` 待命以便 `ready` / `error` 提示音清晰穿透，随后在 `850ms` 后自动挂起节能（主观察窗低语无弹窗，显式不触发报错提示音）。
