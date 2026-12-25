# 《project-lutie》第三阶段施工方案定稿：退潮保底、携物护星、终局体裁分化与隔窗去重

> **文档状态**：**正式定稿**（已按拍板口径修订，待最终动工指令；本轮未修改任何业务代码与测试）  
> **勘探基准**：当前 `project-lutie` 源码 + 最新实机存档 `../koma-stage/.stage/agent-v05/stage.sqlite`（分支 `be923c1c`，覆盖 S33 起点 `49da8109` → S42 凝晶归档 `b5d09f50` → 《静水归初》尾声 `#787～#793`）

---

## 零、 工程红线与 DEMO 版本范围边界

### 0.1 永久红线
1. **零改动外部宿主**：绝不修改 `../koma-stage`（所有改动严格收敛在 `project-lutie` 内部协议与应用层）。
2. **零改动锁死资产**：绝不修改 5 个前端锁死文件（`prototype/js/agent-presence*.js`、`prototype/js/presence-orb.js`、`prototype/css/agent-presence.css`、`tests/agent-presence-smoke.mjs`）及 `characters/lutie/lutie-rig.psd`。
3. **旧档向前兼容**：既有存档（含 `be923c1c` 等已完成 S42 的零后天星存档，以及含旧 `carry` 外出、`caseRecalled` 或 `REVERSAL` 归档记录的测试/历史存档）反序列化与读取绝不报错。

### 0.2 叙事哲学、结局触发分类与 DEMO 版本范围裁剪

* **核心叙事哲学——「结局平权」**：全作 **6 大正统舞台 + 野生结局完全平级**，各自承担独立的人生态度、选择与代价，不存在高人一等的“唯一真结局”。在星图与晚年护持栏中**不做“心智核心 / 果实星”的特殊视觉区分**，避免用功利化攻略提示干扰玩家发自内心守护在乎之星的纯粹体验。
* **结局按触发时机明确分为「结尾触发」与「中途触发」两类**：
  * **结尾触发型（S42 八年清潮后于凝晶台收束 · DEMO 全部开放 5 条）**：**《如初》**、**《道别》**、**《留灯》**、**《放归》**、**《{她自己的词}》**。
  * **中途触发型（打断八年进程的中途分歧 · 正式版独立机制待办 2 条）**：**《定格》**（退潮期中途拒绝有限性、强行按停时间周期步入莫妮卡式 Loop）与 **《托付》**（成长期/盛期中途公开申报并将她移交诺伦斯生物研究所本部）。

以下旧机制已明确**砍掉不做**（前端彻底移除入口、引擎层对新局停用，仅保留底层类型与老存档只读反序列化兼容）：

1. **「提箱同行（`carry`）」与 S42「池边提箱回望（`caseRecalled`）」**：
   * 明确不做提箱同行玩法：移除全部前端入口、模式切换与按钮（`console-map.js`、`outing-panel.js`、`rooms.js`、`console-archive.js`），引擎层 `checkOuting(s, 'carry')` 统一返回禁用；
   * 清除 S42 `caseRecalled` 强推 `LETTING_GO` 的旧旁路，同步将 `finale-folio.js:7` 中 `release` 意向文案改为「送她去海边」（下附平实大白话解释，详见议题 3）；
   * 原 `STOCK.*.carry` 的信物全面合流并按 [`content-inventory-audit.md §1.6`](file:///Users/liuhang/Documents/project-lutie/docs/content-inventory-audit.md) 换血至 `solo` 独行池（17 件精品），同时修复 `itemSeed` 查找兼容旧 `mode: 'carry'` 存档。
2. **「3 件跨周目科研仪器（`soundproof_carrier` 隔音手提罐 / `local_mist_seat` 局部微雾座 / `ether_tuning_fork` 以太稳频音叉）」**：
   * `隔音手提罐` 已随提箱同行报废，其余两件亦属拍脑袋肉鸽数值开关，明确**全部砍掉不做**；
   * 引擎侧 `researchFor()` 对新局返回 `{ eligible: [], claimed: [] }`、`canClaimInstrument()` 返回 `false`、`view-v3.ts` 不再向前端暴露申领项，`console-map.js` 移除观察室仪器托盘按钮；`save-v3.ts` 与既有 `Profile.researchFacts / RunV3.research` 字段保持反序列化兼容不报错。

以下内容因独立中途分支与循环玩法体量较大而排期至正式版（DEMO 阶段关闭/隐藏，底层保持兼容）：

3. **正式版待办双「中途触发」结局：《定格（`REVERSAL`）》与《托付（`NORLENS`）》**：
   * **《定格（`REVERSAL`）》**（原《逆转之刹那》）：中途拒绝八年有限性、强行按停时间周期步入「莫妮卡式 Loop」永恒无尽沙盒——属于人类执念的极端平权分支（非真结局），因中途分支与无限循环独立玩法体量较大延后至正式版；引擎侧 [`src/game/endings.ts:100`](file:///Users/liuhang/Documents/project-lutie/src/game/endings.ts#L100) 对新局关闭 `reverse` 意向推送，凝晶台自动隐藏该入口。
   * **《托付（`NORLENS`）》**（原《献给诺伦斯》）：于成长期/盛期中途公开申报并将她移交诺伦斯生物研究所本部，与《留灯》（私下留驻）构成镜像对称——同样因中途分歧剧情线延后至正式版。
   * **档案馆展架同步隐藏**：[`prototype/js/archive-shelves.js:15`](file:///Users/liuhang/Documents/project-lutie/prototype/js/archive-shelves.js#L15) 保持 `id => (id !== 'NORLENS' && id !== 'REVERSAL') || view.canonArchive[id]?.length`（仅历史存档已归档过时展示，新局展架不露出未开放空卡）；底层 `CanonStage`、`EndingIntent`、`canonArchive`、`save-v3.ts`、`ending-exhibit.js` 保持全兼容不报错。
   * **DEMO 聚焦打磨 5 条「结尾触发」全平权结局（统一去中二、零造词二字真词命名 + 大白话副注）**：**《如初（`STILL_WATER`）》**、**《道别（`LETTING_GO`）》**、**《留灯（`PRIVATE_GARDEN`）》**、**《放归（`FOG_SEA`）》** 以及 **《{她自己的野生词}（`UNCLASSIFIED`，不加前缀）》**。其中 **《留灯》** 为 DEMO 中唯一完整保留露缇开口唤出「Yuma」与多轮双向对话的守果余温分支。

---

## 最终拍板口径总表（D1～D6 & 议题 4～5）

| 编号 | 模块 | 正式定稿规格 |
| :--- | :--- | :--- |
| **D1** | 退潮公式、霜封缓冲与余烬保底 | 启用 `tides v3`：剔除基底星伴星计入防御、`nb-nb` 线伴星折半 `0.5`、十潮权重 `[5,7,9,11,12,13,13,11,9,6]`（和 96）、S40–S42 单潮灭星上限降为 `2`、`hollowFirst` 空壳先蚀；**「霜封冻结 1 季可抢救（`frozen`）」**：所有具备真实沉淀的非空壳后天星（含心智果实）护盾归零时先进入霜封态（连线保留霜冻休眠不断裂），留出次季 1 季唤醒窗口，逾期未救则在次潮自动以 0 预算消散断线（S42 终潮未解冻星随终潮散去；0 互动空壳种子直接消散）；**`EMBER_FLOOR = 2`** 仅保底有真实互动的**非成熟果实**后天星（封底 `bodyShield = 1`），成熟果实仍须主动立锚/唤醒护持。 |
| **D2** | 锚点修复与基底回声兜底 | 修复 `findAnchors`：活星线不足 2 锚点时回溯已断裂历史星线补齐；基底星后天记忆回声**仅在 `normalCandidates.length === 0` 时启用**（从带后天伴星/高巩固的 `water / light / touch` 萃取「基底余韵」非基底回声核），根绝三空槽死局。 |
| **D3** | C7–8「双操作权」守星、硬承诺透明 UI、晚年心结高压抉择与独行合流 | **「初带入戏立锚（切片演 1 次） → 后续常驻护持栏（场外一键续护/唤醒，1 次 / 季 + 观察窗轻语）」+「2～3 次未消化重星心结（`waning_knot`）高压抉择」**：<br>① 仅 C7–C8 生效，对象统一支持「已认识旧信物」与「核心活星概念（含 `依恋 / 远方 / 约定` 及当前 `frozen` 霜封星）」；首次带入 `pool / wetdeck`（及未封锁 `office`）正常演完 1 次切片即当场解冻/护星并完成立锚（写入 `run.waningAnchors`）；<br>② 之后每季拥有**双操作权**：操作 ① 场外在常驻护持栏任选 **1 个**已立锚项一键加固/唤醒（共享每季 1 次场外额度，**不占切片、不重复开场**，并触发 1 次观察窗轻语短回应；离线/失败优雅降级为静默微光），操作 ② 将当季正式切片完全留给晚年固定事件卡、心结抉择、新私密刀子或首次新立锚；<br>③ **硬承诺破除黑盒 + 4 档明牌 UI**：无论场外续护还是初带立锚，均承诺**本潮绝对免于冻结/熄灭并将护盾稳回 `bodyShield >= 2`**（打破“永远 1 血”循环，唤醒 `frozen` 星即刻破冰并恢复连线流光）；空间调度页与星图同步展示 4 档明牌状态（`本潮安稳` / `结霜预警` / `已霜封·本季可唤醒` / `已护持·本潮安全`），点击前后预报实时刷新；<br>④ **晚年未消化重星心结（`waning_knot`）**：C7–C8 由 GM 握有 **2～3 次**抉择权，仅从尚未进入 `waningAnchors` 的高权重重星（心智果 / 野生心智 / 核心存在星，绝不挑野鸡概念）挂入穿透上限的高压重负（足以明显紧绷甚至破过载线）；场内直面二选一——**释怀放生**（星体面归寂 + 卸压 + 叠加一层**永久比例减压 Buff**）或**消化挽留**（解焦虑高压、无减压 Buff、当场硬护持并**自动并入 `run.waningAnchors` 常驻护持栏**）；<br>⑤ 6 件 `carry` 信物合流 `solo` 并确保 `drawOutingItem` 严格优先未持有模板 + `itemSeed` 走统一 `itemTemplate` 查找。 |
| **D4** | 四果实定名、2+2 结局对应、顿悟场地与星蕾回润舒压结算 | ① 四颗心智果实统一二字真词：**`边界（boundary）` / `依恋（home）` / `自我（identity，改掉「我是谁」）` / `远方（freedom）`**（旧档「我是谁」保留只读兼容）；<br>② **2 + 2 结局解锁重定**（消灭 `boundary` 摆设）：**《留灯（`PRIVATE_GARDEN`）》** ← `依恋` 或 `自我` 存活；**《放归（`FOG_SEA`）》** ← `远方` 或 `边界` 存活 **且**（本局曾前往 `shoal` 独行并认出至少 1 件浅湾信物；兼容旧档 `shoal` 提箱记录）；<br>③ **顿悟场地解锁**：`边界` 留 `window`，`依恋` 优先 `living`、`自我` 优先 `support`（培育柱旁）、`远方` 优先 `living`（临窗），凝润不足优雅降级 `wetdeck → window`；<br>④ **星蕾/果实顿悟与晶核重逢补齐主水池结算**：修复 `reserveBud / reserveReunion` 漏算凝润与 `loadPlan` 跳过 `digestion` 的 Bug，统一享受主水池级补润与压力消化（`stimulus: 0, digestion: pool`），绝不因倾听顿悟反而扣水增压。 |
| **D5** | DEMO 五结局定名、平权正交体裁与防撞车 | 全作 **6 + 1 结局平权**，统一改用零造词二字真词命名（DEMO 开放：**《如初》《道别》《留灯》《放归》** + **`UNCLASSIFIED` 直接以她自己的野生词为标题、不加前缀**；正式版待办：**《定格》《托付》**）。采用 **P1 极简 2 拍协议**（零宿主改动）并切清防撞车边界：<br>① **《如初》**（体裁 A 静音）：Prompt+Codec 双重禁言 0 台词 + `<snapshot>` 无声适配 + **不弹拍立得、纯当下归零** + 跨周目微光转场；<br>② **《道别》**（体裁 B 走马灯）：锁定 `window / wetdeck` + 翻手记与 `#endingExposure` 实时 3 张拍立得闪回 + `tier===0` 同禁言；<br>③ **《放归》**（体裁 A 短辞）：手捧透明玻璃盒赴迷雾海浅湾 2 拍目送，允许受限于当季真实 `Tier` 的克制短辞/气音轻唤；<br>④ **《{她自己的词}》**（体裁 B 变体）：活演出由 GM 动态四选一编导（补白切片点题 / 借壳变奏 / 静默一转初生小球 / 空白页唯一落笔），静态底本与 CG 走高水准统一抽象方案；<br>⑤ **《留灯》**（体裁 C · DEMO 唯一多轮对话）：尊重八年有限性，地点修正为 `wetdeck` 浅水台暖灯伴守。 |
| **D6** | 结局路由解耦 | 显式选择任何正统意向（`farewell / release / keep`）**100% 进对应正统结局**，绝不被 `UNCLASSIFIED` 截胡；清理 `caseRecalled` 旁路；仅在 `intent === 'none'` 下按「高羁绊野生心智 → `UNCLASSIFIED`（以该词命名）/ 成熟果实 → `LETTING_GO`《道别》/ 其余（含带余烬星）→ `STILL_WATER`《如初》」分流。 |
| **议题 4** | 隔窗老三样去重 | 删除 `池岸与浅台.md`、`窗边的水纹.md` 动作菜单；`已经想不起的词` 读写分离（过滤全量、Writer 显式列表 ≤ 18 词破除 823 字白象效应）；Writer `相连的印象` 分层限流（单星 ≤ 5、总计 ≤ 15）；隔窗 `transient` 尾锚注入精炼近 2 场避重提示（仅点 1～2 个刚演动作词）。 |
| **议题 5** | 清除模板假伴星（LLM 伴星闭环） | 彻底删除 `birthStar()` 硬编码的 `XX的第一眼 / XX的余响 / XX的另一面` 自动填充；改为**星蕾酝酿前由季末 GM 明确传入 `bud.companions`（1～2 颗真实关联伴星） + 顿悟/升职后的 `commit_scene_settlement` 与 `advance_season` 补充真实伴星**，保证星图所有伴星均来自真实互动与 LLM 提炼。 |

---

## 议题 1：十潮末段“赶尽杀绝”与强制空封死局（D1 + D2）

### 1.1 实机复盘与数学根因

实机分支 `be923c1c` 进入 S33 时拥有 **18 颗后天活星、59 条活星线、121 颗附着伴星、38 段留影**（`bareCapacity` 总和 114，伴星分布 `nb_star=60 / nb_nb_edge=19 / nb_base_edge=20 / base_star=21 / base_base_edge=1`）。玩家全程 0 次星图 `lingerReview`，虽在场内把 `鼓点` 巩固至 `rep=20`、`约定` 巩固至 `rep=9`，仍于 S41 联袂熄灭，S42 收尾 `rem = 0`，而基底星仍残留 **35 颗后天伴星、74 次巩固**（`触碰` 16 伴星 / `光` 10 伴星 / `水` 9 伴星）。

**5 项精确代码根因**：
1. **预算超发 + 末潮过猛**（[`src/game/decay-v3.ts:8, 22-28, 67, 120`](file:///Users/liuhang/Documents/project-lutie/src/game/decay-v3.ts#L8-L28)）：`weights` 和 `108%`（总伤 `257`），S40–S42 尾段占 `37%`（`88` 伤），单潮仍允连灭 `3` 星。
2. **`startTides` 混入基底星伴星**（[`src/game/decay-v3.ts:15-20`](file:///Users/liuhang/Documents/project-lutie/src/game/decay-v3.ts#L15-L20)）：将 22 颗挂在基底星上的伴星算进非基底星防御基数，平白虚增 `+22～24` 点潮水预算。
3. **星线伴星殉爆免费**（[`src/game/decay-v3.ts:109-113`](file:///Users/liuhang/Documents/project-lutie/src/game/decay-v3.ts#L109-L113)）：宿主星灭亡时相连活星线（本局累计断裂 63 条）以 0 预算成本瞬间消散。
4. **选靶顺序隐藏陷阱**（[`src/game/decay-v3.ts:128-130, 149-172`](file:///Users/liuhang/Documents/project-lutie/src/game/decay-v3.ts#L128-L172)）：按 `M → K` 优先打击，导致 0 互动空壳种子（`痛 / 棱镜 / 餐具 / 绘本`）永远排在最后挨打；若仅下调总伤而不先清浅壳，S42 活下来的全是垃圾种子。同时 `settleTide` 用入场前旧图算潮，当季巩固无法救同季宿主。
5. **封存死局 + `findAnchors` 隐性截断**（[`src/game/profile-v3.ts:60-80`](file:///Users/liuhang/Documents/project-lutie/src/game/profile-v3.ts#L60-L80)、[`src/game/endings.ts:104-108`](file:///Users/liuhang/Documents/project-lutie/src/game/endings.ts#L104-L108)）：`buildCore` 硬拒基底星，且 `findAnchors` 仅扫 `liveEdges`，一旦存活的种子星在退潮期活线断尽，即使活到 S42 也会因不足 2 个锚点被静默取消封存资格。

### 1.2 实测仿真验证（基于 `be923c1c` 真实 S33 盘面）

| 场景 | 防御口径 `def` | 十潮总预算 | S42 存活数 | 存活星明细 |
| :--- | :---: | :---: | :---: | :--- |
| 现行 v2（18 星，0 温习） | 235 | 257 | **0 / 18** | （全灭，强制三空槽） |
| **定稿 `tides v3`**（18 星，0 温习） | **204** | **200** | **2 / 18** | **`玻璃(rep=12, sh=2)`、`鼓点(rep=14, sh=9)`**（4 果实自然退潮） |
| **定稿 `tides v3` + S38–42 携物/温习保 `约定`** | **204** | **200** | **3 / 18** | **`鼓点(rep=14)`、`约定(sh=1)`、`隔窗回响(rep=4)`** |
| **定稿 `tides v3`**（8 星小网，0 温习） | **129** | **139** | **2 / 8** | 稳定收束至 **2 颗带伤余烬**，无清台 |

### 1.3 定稿施工细则

1. **`src/game/core-types.ts` & `src/game/decay-v3.ts`（`tides v3` + `EMBER_FLOOR = 2`）**：
   * `TidePlan.version` 扩展为 `2 | 3`（保留 `version: 2` 旧存档预算兼容）。
   * `startTides(web)`（`version: 3`）：伴星护盾仅计 `nb_star`（`+1`）、`nb_base_edge`（`+1`）与 `nb_nb_edge`（`+0.5`），四舍五入后与非基底星 `bareCapacity` 求和。
   * `weightsV3 = [5, 7, 9, 11, 12, 13, 13, 11, 9, 6]`（总和 96），`scale = Math.min(d + 18, 0.85 * d + 34)`；S40–S42 单潮灭星上限设为 `2`（S33–S39 维持 `3`）。
   * `simulateDecay` 选靶排序最前加入 `isHollow = satellites.length === 0 && node.repeatCount <= 1`（`Number(isHollow(b)) - Number(isHollow(a))`），浅壳先蚀、其后维持 `bodyShield 受损优先 → M → K → weakest`。
   * **余烬保底**：当 `tides?.version >= 3` 且准备执行致命击杀/霜封时，统计当前存活的**非基底星**数量 `liveNonBase.length`；若目标星**不是成熟果实**（`!(node.role === 'fruit' && Object.hasOwn(web.fruitMaturedAt, id))`）、具备真实交互沉淀（`node.repeatCount >= 2 || starMetrics(web, id).satellites.length > 0`），且当前剩余存活非成熟果实非基底星数 `<= 2`（`EMBER_FLOOR = 2`），则拦截致死/霜封：`spared.add(id)` 并将 `bodyShield` 封底为 `1`。
   * **「霜封冻结 1 季可抢救（`frozen`）」缓冲机制**：
     * 在 `Star` 上新增可选持久化字段 `frozenSlice?: number`（旧档缺省即未冻结，100% 向前兼容）。
     * **适用范围**：所有具备真实沉淀的非空壳后天星（`node.repeatCount >= 2 || hasAttachedSatellites`，含 4 颗心智果实）；0 互动空壳种子（`痛 / 棱镜` 等）照常直接消散，避免满屏低价值警报干扰玩家。
     * **二段式落潮流程（不破坏十潮预算曲线）**：
       1. **逾期霜封星优先自然消散（0 预算成本）**：本潮开始结算前，凡上一季已进入霜封（`frozenSlice < slice`）且本季**未被玩家唤醒解冻**的星，在本潮自动彻底熄灭（`alive = false`）并随星体一并断裂相连星线（因护盾已于上潮归零，不二次消耗本潮预算，从而完整保持上述 `tides v3` 十潮数值曲线）。
       2. **新打空护盾先霜封、不断线**：本潮中受击且护盾归零的合资格非空壳星（S33–S41），**不直接碎裂**，而是置 `frozenSlice = slice`、`bodyShield = 0`；其相连星线保持 `status: 'live'` 进入**霜冻休眠视觉态**（不断裂、不参与当季正常活跃连线计数，若次季成功唤醒则直接恢复流光，免成孤星）。
       3. **S42 终潮边界（防“下季唤醒”误导）**：因不存在 S43 抢救窗口，S42 终潮中被打空护盾的星**不进入新的 `frozen` 态**，直接彻底熄灭（`alive = false`，绝不写入 `frozenSlice = 42`）；S41 霜封且在 S42 未被唤醒的星同样在终潮彻底消散；S42 结算后的手记、星图与季末总结**严禁出现“下季可唤醒”字样**。
       4. **认知阶位与叙事口径严格对齐（`cognitive-tier.ts`、`concept-graph.ts`、`state-vfs.ts`、`perception.ts`）**：
          * 新增 `activeStars(web)` / `activeEdges(web)`（过滤 `frozenSlice !== undefined` 的霜封星及任一端点处于霜封态的休眠星线）；
          * [`src/game/cognitive-tier.ts:10-25`](file:///Users/liuhang/Documents/project-lutie/src/game/cognitive-tier.ts#L10-L25) 的 `computeCognitiveTier` 严格基于 `activeStars`、`activeEdges` 与未霜封心智星数计算 `Tier 0～3`——确保霜封星在没死透的那一季**绝不虚高拖慢语音阶位的自然退行**，且一旦玩家唤醒解冻便立刻恢复计入并回升阶位；
          * Writer 侧（`state-vfs.ts` / `perception.ts`）同步基于 `activeStars` 投影活星与印象，暂将 `frozen` 星视同模糊失词处理；GM `compileDirectorContext` 额外可见 `本季霜封可唤醒的星`，便于写出“徘徊在彻底忘光边缘”的高张力私密刀子。
2. **`src/game/profile-v3.ts`（`findAnchors` 断线回溯 + 基底星回声核）**：
   * `findAnchors(run, nodeId)`：在 `node.parentIds` + `liveEdges` + `snapshots` 后，若不足 2 个锚点，回溯遍历 `Object.values(run.web.edges)` 中 `status === 'broken'` 且包含 `nodeId` 的历史星线对端补齐（按 `compareId` 稳定排序）。
   * 新增 `buildInstinctEchoCore(run, baseId, createdAt)`：仅当 `finaleOptions` 产出 `normalCandidates.length === 0` 时调用；对 `water / light / touch` 中存活且挂载 `>= 1` 颗后天附着伴星（或 `repeatCount >= 3`）的基底星，萃取非基底回声晶核：
     * `id`: `'core-' + run.runIndex + '-echo-' + baseId`
     * `name`: 优先取该基底星上最高贡献/最新的 1 颗后天伴星短词，若无则回落 `node.name + '的余韵'`
     * `isMind: false`，`isWild: false`，`spectrum` 继承该基底星含后天伴星的实测光谱，`soilGene` 继承其八年滋养值，`parentAnchors` 取另两颗基底星（`semanticKey`），下周目在摇篮中作为普通感官记忆核于 C2 起苏醒（不覆盖基础基底星）。
   * 同步更新 [`src/game/endings.ts:104-123`](file:///Users/liuhang/Documents/project-lutie/src/game/endings.ts#L104-L123)（`finaleOptions` / `selectedCores` 支持 `nodeId` 为基底回声 id 仅当无常规非基底候选时）与 [`prototype/js/finale-folio.js:44-59`](file:///Users/liuhang/Documents/project-lutie/prototype/js/finale-folio.js#L44-L59)（为回声候选展示 `基底余韵` 标签与说明）。

---

## 议题 2：C7–C8「双操作权」守星闭环 & 提箱同行裁剪（D3 + D4）

### 2.1 晚年「初带立锚 → 常驻一键续护」双操作权机制细则

为避免“保同一颗星被迫连续多季重复带同一件旧物进切片、挤死晚年事件卡与新鲜戏眼”的玩法–叙事冲突，将晚年携旧物、指定概念护星与原隐蔽星图 `lingerReview` 彻底整合为一套清晰的 **C7–C8 双操作权循环**：

1. **数据结构与存档兼容（`core-types.ts`、`save-v3.ts`、`outings.ts`、`action-cost.ts`）**：
   * `RunV3` 新增可选持久化字段 `waningAnchors?: readonly WaningAnchor[]`（`{ id, kind: 'item' | 'concept', itemId?, nodeId, boundSlice }`），旧档缺省为 `[]`，100% 向前兼容；
   * `SceneTurn` / `enterScene` 载荷同步支持 `anchorNodeId?: Id`（用于 C7–C8 玩家不依赖商店物品、直接选 1 颗尚存核心活星/果实如 `依恋 / 远方 / 自我 / 约定` 携念赴水边立锚）；
   * 解除晚年携物 6 处硬锁：[`outings.ts:173-178`](file:///Users/liuhang/Documents/project-lutie/src/game/outings.ts#L173-L178) 扩展 `canCarryItem(item, room, cycle?)` 放行 C7–C8 `pool / wetdeck / office`；[`engine-v3.ts:159`](file:///Users/liuhang/Documents/project-lutie/src/game/engine-v3.ts#L159)、[`action-cost.ts:25`](file:///Users/liuhang/Documents/project-lutie/src/game/action-cost.ts#L25)、[`save-v3.ts:459-460`](file:///Users/liuhang/Documents/project-lutie/src/game/save-v3.ts#L459-L460) 同步对齐；[`console-map.js:291`](file:///Users/liuhang/Documents/project-lutie/prototype/js/console-map.js#L291) 与 [`rooms.js:460, 515`](file:///Users/liuhang/Documents/project-lutie/prototype/js/rooms.js#L460-L525) 解禁 C7–C8 选择并按 `templateId` 去重展示。
2. **阶段一 · 初带入戏立锚（仅 C7–C8 退潮期生效，演 1 次即绑定）**：
   * 成长期（S1–S32）不自动解锁晚年一键加固，保留“退潮到来后亲手把牵挂带去水边确认一次”的仪式感；
   * 进入 C7–C8 后，玩家在空间调度页准备进入 `pool / wetdeck`（或未封锁 `office`）前，可任选 **1 件尚未立锚的已认识旧信物**，或 **1 颗尚未立锚的活星概念（优先置顶危殆星与心智果实）** 作为本次切面的携行牵挂；
   * 本次切片按常规演出一次（GM `compileDirectorContext` 接收 `本场携行旧物 / 携行牵挂概念`，Writer 通过 `presentedRevisitItem` / 现场起手自然承接这段私人回忆反差）；
   * 切片结算时，系统同时完成两件事：
     1. **当场执行硬承诺护星 / 破冰解冻**：若目标星已处于 `frozen` 霜封态，立刻**唤醒解冻**（清除 `frozenSlice`，恢复 `bodyShield = Math.max(2, ...)`，所有休眠连线即刻恢复流光）；无论本潮预算多高，该星**本潮绝对免于冻结/熄灭，且星体护盾至少稳在 `>= 2`**（打破原有“永远卡 1 血、每季遭锁头”的死循环）；
     2. **正式写入 `run.waningAnchors` 完成立锚绑定**（该旧物或概念从此常驻水边护持栏，后续不再为了续护而重复演同一开场）。
   * *旧物目标星解析*：优先绑定 `itemTemplate(item.templateId)?.target` 对应的活星（含霜封星）；若该直连星已彻底熄灭或为基底星，则顺延绑定历史/当前相连的最危殆非基底邻星（对成熟果实顺延邻星的免死/唤醒上限维持全剧顺延最多 1 次，其余提供补盾/减半损耗；而直接选概念立锚某颗果实则归入正常护持规则）。
3. **阶段二 · 后续每季「双操作权」（操作 ① 场外一键续护/唤醒 + 操作 ② 自由正式切片）**：
   * **操作 ① · 常驻锚点场外加固/唤醒（每季限 1 次，不占切片、不重复演戏）**：
     * 空间调度页右侧常驻展示「水边已立锚 · 本季护持栏」，以 4 档明牌状态标出每项关联星此刻处境；
     * 每季玩家可从已立锚池中点选 **1 项**直接执行加固或唤醒（与原有星图 `lingerReview` 共享每季 1 次场外护持额度，既不挤占本季切片，又在多星同危时逼出真实的路线取舍——死保 1 颗核心果实稳进对应结局，贪心全保则必做抉择）；
     * **硬承诺即刻生效**：点击即刻破冰解冻（若为 `frozen`，恢复连线流光）或上盾保命（`bodyShield` 至少稳在 `>= 2`，本潮绝对免于冻结/熄灭），实时重算下潮预报并立刻切换为暖色「已护持 · 本潮安全」；**同时触发 1 次观察窗轻语（Whisper 短回应）**：复用现有 `greetWhisper` 的 `fast('whisper')` 轻量通路新增 `reason: 'anchor_guard'`（附带本次加固/唤醒的旧物或概念名，不受常规 `proactiveGreetSlots` 槽位限制，受当下退潮 `Tier` 与失词边界严格约束），让露缇隔着玻璃朝窗台上的旧物或微光轻声应一小句（约 1～2 秒，绝不开启多轮对话；离线或请求异常时优雅降级为纯静默微光 + 一行短注，绝不阻塞加固生效）。
   * **操作 ② · 当季正式切片（每季 1 次，完全留给新鲜叙事与新立锚）**：
     * 玩家完成场外续护后（或先切片后护持），可干干净净进入本季正式切片：推进晚年 5 张固定事件卡、触发编剧室 GM 私人刀子，或首次带入一件**新的**旧物/概念（包括尚未立锚的 `frozen` 霜封星！）完成抢救并立下新锚（新立锚季自然形成「场外续护旧锚 A + 场内抢救/初立新锚 B」的双线护星节奏）。
4. **破除黑盒 · 4 档明牌透明 UI 规范（`view-v3.ts`、`console-map.js`、`web-inspector.js`）**：
   * 空间调度页右侧护持区与星图详情卡（[`web-inspector.js:513-530`](file:///Users/liuhang/Documents/project-lutie/prototype/js/web-inspector.js#L513-L530)）统一展示 **4 档清晰状态 + 直观护盾读数**，废弃原先晦涩的 `空过将用保护 / 已蓄一次保护` 黑盒提示：
     1. **澄明安全**：`本潮安稳`（展示当前星体盾量与外层伴星数）；
     2. **结霜预警**：`本潮受冲刷（尚可承受）`；若护盾将被打空，S33～S41 显示 **`本潮将霜封（下季仍可唤醒）`**，**S42 终潮直接改显 `终潮将熄（无下季缓冲）`**；
     3. **霜封冻结（置顶高亮）**：冰蓝霜壳视觉 + 置顶提示条——S34～S41 显示 **`已霜封 · 本季内可唤醒（否则潮后消散）`**，**S42 行动期（承接 S41 霜封星）显示 `已霜封 · 终潮前最后唤醒机会（否则终潮后消散）`**，按钮明写 **`唤醒并护住此星`**（已立锚）或 **`带它赴水边唤醒立锚`**（未立锚）；S42 结算后绝不残留未解冻霜封态或“下季可唤醒”文案；
     4. **暖意护持（硬承诺）**：暖金光环 + **`已护持 · 本潮安全`**（或 `已唤醒解冻 · 本潮安全`），确保点击前后所见即所得，绝不出现“点了加固却仍被潮水打死”的背叛体验。

### 2.2 提箱同行裁剪、6 件信物合流与 `FOG_SEA` 重定

1. **6 件 `carry` 信物平滑合流至 `solo` 独行池**（[`src/game/outings.ts:105-140`](file:///Users/liuhang/Documents/project-lutie/src/game/outings.ts#L105-L140)）：
   * `street.solo` 增补：`picture-leaf`（折页绘本）、`market-bell`（集市小铜铃）→ 共 5 件；
   * `shoal.solo` 增补：`ether-sand`（深海以太砂）、`ocean-shell`（深湾螺旋海螺）→ 共 5 件；
   * `institute.solo` 增补：`twin-sample`（双生样本）、`field-scope`（观天镜片）→ 共 5 件；
   * 核查确认 [`drawOutingItem`](file:///Users/liuhang/Documents/project-lutie/src/game/outings.ts#L224-L246) 的 `count(a) <= count(b)` 会严格先抽完所有 `count === 0` 的未持有模板，再做显式单测兜底（确保去浅湾 1～2 次必得海湾信物、绝不被重复同名信物挤压）；
   * **关键兼容修复（[`src/game/outings.ts:247-251`](file:///Users/liuhang/Documents/project-lutie/src/game/outings.ts#L247-L251)）**：将 `itemSeed(item)` 由查 `STOCK[item.dest][item.mode]` 改为统一查 `itemTemplate(item.templateId)`，保证老存档中已持有的 `mode: 'carry'` 信物（如 `be923c1c` 里的 `street-carry-14-4`）依然能正确解析关联概念星。
2. **前端与引擎彻底停用「提箱同行」、S42「池边提箱回望」与「3 件跨周目科研仪器」**：
   * `outings.ts:45-63`：`checkOuting(s, 'carry')` 统一返回 `{ allowed: false, reason: '当前版本仅支持独行采买' }`；
   * `console-map.js`（L210–273、L290、L300、L362–370、L389–397）、`outing-panel.js`（L38–68）、`rooms.js`（L334、L528–559）、`console-archive.js:210`：移除「同行方式」切换（固定 `solo`）、「提箱同行」文案、S42「在亲水台提箱回望」按钮，以及观察室科研仪器申领按钮；
   * `engine-v3.ts:318-323`：`canRecallAtWindow` 直接返回 `false`（关闭池边提箱回望，保留 `caseRecalled` 存档字段与旧回放兼容）；
   * `profile-v3.ts:23-41`、`view-v3.ts:123`：新局 `researchFor()` 返回空 `eligible: []`，停用 3 件科研仪器申领入口（底层 `save-v3.ts` 对既有 `researchFacts / research` 存档字段保持只读兼容不报错）。
3. **重定「4 果实 ↔ 结局」2 + 2 解锁条件**（[`src/game/endings.ts:101-103`](file:///Users/liuhang/Documents/project-lutie/src/game/endings.ts#L101-L103)）：
   * **《留灯（`PRIVATE_GARDEN`）》**：`mature.some(entry => entry.node.id === 'home' || entry.node.id === 'identity')`（守住 `依恋` 或 `自我`）；
   * **《放归（`FOG_SEA`）》**：`mature.some(entry => entry.node.id === 'freedom' || entry.node.id === 'boundary')` **且**（`run.history.some(e => e.outing?.dest === 'shoal')` 且 `run.items.some(i => i.dest === 'shoal' && recognized(run, i))`，或旧档满足 `e.outing?.dest === 'shoal' && e.outing.mode === 'carry'`）（守住 `远方` 或 `边界`）。

### 2.3 C7–C8「未消化重星心结（`waning_knot`）」高压抉择机制（替代晚年突发事件，打通压力与 `waningAnchors`）

真正代入退潮期露缇：随着 C7–C8 心理容器（`pressCap`）剧烈收缩，天天反复折磨并消耗她的并非琐碎突发事件，而是**体内几颗最沉重、放不下又装不下的未消化核心概念**。该机制将晚年压力系统、概念网星图与 `waningAnchors` 常驻护持栏彻底拧成一条真正的「舍与得」博弈主线：

1. **严格入选门槛（绝不拿野鸡概念凑数）**：
   * **已立锚自然避开**：若某颗星已被玩家提前通过携旧物/携念立锚写入 `run.waningAnchors`，即视为已被温柔接住，GM **自动跳过该星**，不再将其立为未消化心结；
   * **高权重白名单**（须本局存活或刚入 `frozen`、且未曾触发过心结）：
     1. **第一顺位**：4 颗正统心智果实（`边界 / 依恋 / 自我 / 远方`）与高阶野生心智星（`isMind === true`）；
     2. **第二顺位（第一顺位合格星不足 2 颗时补位）**：核心存在概念（`有限 / 八年 / 名字`）或本局高巩固知识重星（`tier !== 'perception' && reinforcement >= 6` 按巩固度取前 2）；
     3. **永久黑名单**：3 颗基底本能星（`水 / 光 / 触碰`）、普通感知小词与低巩固边缘概念。若无任何合格星则不强行生成心结。
2. **GM 2～3 次触发权与穿透上限的高压设计（[`src/game/cognitive-load.ts:30-50`](file:///Users/liuhang/Documents/project-lutie/src/game/cognitive-load.ts#L30-L50)）**：
   * 整个 C7–C8 十季内由 GM 握有 **2～3 次**触发权（建议 C7 至多 2 次、C8 至多 1 次；单星全剧至多 1 次；同一时间场内至多挂 1 颗未消化心结）；
   * 季末由 GM 结合本局星图与压力挑出 1 颗合格重星，挂入 `run.unresolvedLoads`（`source: 'waning_knot'`, `anchorNodeId: starId`）；
   * **工程关键点（高压须真实明显紧绷、甚至可破线）**：后期基础压力本身收紧，且现行 [`cognitive-load.ts:48-49`](file:///Users/liuhang/Documents/project-lutie/src/game/cognitive-load.ts#L48-L49) 对 `basePressure` 有 `0.48 / 0.36 * pressCap` 硬封顶；施工时须令 **`waning_knot` 压力负荷穿透该基础封顶**（或同步叠加至有效/浮动压力），使挂上心结后露缇肉眼可见进入 **明显紧绷（`strained`）甚至逼近/突破过载线（`overload`）**；若玩家连续拖延不处理，高压持续压制状态且该星照常受退潮冲刷。
   * 调度页与星图同步清晰标注该星「心口放不下的念头 · 正在反复消耗她」，引导玩家携念或入场直面。
3. **场内直面与平权二选一结算（释怀放生 vs 消化挽留）**：
   * 玩家在切片中直面这颗未消化重星（GM/Writer 紧扣露缇真实退潮体感与对该概念的不安/执拗展开），场后由 GM 依据玩家实际选择与回应落定两条截然不同、各有舍得的出路：
     * **出路 ① · 释怀放生（卸重换永久减压 Buff）**：
       1. 立刻移除 `waning_knot` 高压负荷，当场给予一笔实打实的压力回落 / 回暖正反馈；
       2. 该重星体面柔和归寂（温和退潮熄灭、**不触发 `life_shock` 创伤**，其历史留影与回忆完好留在手记中）；
       3. **叠加一层永久比例减压 Buff**（持久化于 `run.waningReliefStacks?: number`，旧档缺省 `0`）：每层永久按固定比例降低 C7–C8 剩余切面的基础与新增压力（如单层乘子 `×0.82`，可随每次释怀放生叠加），真正化解后期高压重担，顺滑通向《如初》《道别》。
     * **出路 ② · 消化挽留（收进心底、自动入驻常驻护持栏）**：
       1. 解除 `waning_knot` 反复折磨的破线焦虑重负（**不获得永久比例减压 Buff**，该星仍保留正常星体重量，后期仍须在紧凑压力下守星）；
       2. 当场执行硬护持/破冰解冻（`bodyShield >= 2`，本潮绝对免于冻结/熄灭）；
       3. **自动并入 `run.waningAnchors` 常驻护持列表**（视同已完成初带立锚），后续每季即可直接在水边护持栏一键续护，一路护送进《留灯》《放归》或《{她自己的词}》。

---

## 议题 3：全结局平权架构、二字定名、体裁分化与路由解耦（D5 + D6）

### 3.1 实机缺陷摘要与旧底本穿帮
* **归初严重 OOC**（`be923c1c` `#788～#792`）：GM 简报已写露缇退回阶位 0 无言语，但 `openEnding` 仍走标准 5 轮房间对话 + Tier 0 对白示例，导致 Writer 连写 4 轮 `<beat speaker="lutie">`（“手……还记得”“亮亮的……还在”）并反复贴掌/敲两下/画圈。
* **路由截胡与 C8 物理瞬移**（[`src/game/endings.ts:145-149, 178-186`](file:///Users/liuhang/Documents/project-lutie/src/game/endings.ts#L145-L186)）：`farewell` 会被 `UNCLASSIFIED` 截胡；`lamplight` 写死干燥 `living`、`wild-memory` 借用早期干燥客厅快照地点，违背第 8 年末 `hydCap = 25`。
* **旧静态底本 3 处遗留穿帮**（[`src/game/endings.ts:20, 28, 39`](file:///Users/liuhang/Documents/project-lutie/src/game/endings.ts#L20-L39)）：`STILL_WATER` 底本第 4 句仍有 `speaker: 'lutie'`、`LETTING_GO` 第 1 句仍写“提箱”、`PRIVATE_GARDEN` 第 1 句仍写“客厅的落地灯”，须在 Phase C 一并洗净。

### 3.2 全作 6 + 1 结局平权定名与防撞车正交矩阵

遵循**「结局平权、非必要不造词」**原则，全作统一采用日常二字真词标题（`UNCLASSIFIED` 直接以露缇自己长出的野生词为题，不加前缀），各条结局在「面对八年有限性的态度」与「叙事焦点」上严格正交、互不重叠：

| ID | 正式二字定名（原名） | 触发时机 & 版本 | 对八年有限性的态度 | 体裁与拍数协议 | 露缇发言规则 & 防撞车切口 | 物理地点与载体 |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `STILL_WATER` | **《如初》**（原：静水归初） | **结尾触发 · DEMO** | 顺应自然、不回溯 | **体裁 A · P1 极简 2 拍**（7～11 幕独白 → 1 次物理告别 → 3～5 幕落幕） | **`allowLutieSpeech: false`**（Prompt+Codec 双重禁言 0 台词；`<snapshot>` 写无声速写或 Yuma 心底短语）；**纯当下凝视、不翻旧账、不弹拍立得**（与《道别》彻底切开） | `window`（观察窗）；落幕衔接下周目缸底微光渐亮转场 |
| `LETTING_GO` | **《道别》**（原：释怀与余响） | **结尾触发 · DEMO** | 承认有限、体面纪念 | **体裁 B · P1 极简 2 拍**（翻手记与器物走马灯 → 1 次收束动作 → 落幕） | 按当季真实 `Tier`：**若 `tier === 0` 则 `allowLutieSpeech: false` 同禁言**；`tier >= 1` 仅极克制余韵；**焦点在 Yuma 展开八年手记与 3 张留影完整回顾** | **锁定 `window / wetdeck`**；实时联动 `#endingExposure` 淡入 3 张 `keySnapshots` 拍立得闪回 |
| `PRIVATE_GARDEN` | **《留灯》**（原：箱庭私藏） | **结尾触发 · DEMO** | 尊重有限、陪完最后一程 | **体裁 C · 保留完整多轮对话**（DEMO 唯一） | **`allowLutieSpeech: true`**，完整保留露缇开口唤出「Yuma」与双向余温对话；强调**不改变八年自然周期，只在余生最后一夜留灯伴守**（与远期《定格》切开） | **修正为 `wetdeck`（浅水台暖灯伴守）**，契合第 8 年末贴水生存生理现实 |
| `FOG_SEA` | **《放归》**（原：放归迷雾海） | **结尾触发 · DEMO** | 松手成全、归还自由 | **体裁 A 变体 · P1 极简 2 拍**（海边开场 → 1 次放归动作 → 落幕） | `allowLutieSpeech: true` 但严格受限于当季真实 `Tier`（低阶仅限两三字气音轻唤如「……Yuma」或纯蹭手动作，严禁回光返照说长句） | `shoal`（迷雾海浅湾）；**载体为手捧的便携透明玻璃盒**（第 8 年末已缩回小水球，捧着透明玻璃盒蹲在浅水边掀盖倾入海面，比沉重水箱轻便自然，且呼应初见圆缸） |
| `UNCLASSIFIED` | **《{她自己的词}》** *(无前缀，淡标 `未归档`；无副题兜底《空白》)* | **结尾触发 · DEMO** | 跳出全部预设分类目录 | **体裁 B 变体 · P1 极简 2 拍**（活演出由 GM 动态四选一编导；底本与 CG 走统一抽象方案） | 触发前提为存在存活野生心智星（`isMind = true`）：GM 按 `{wildWord}` 底色在「A 补白切片点题 / B 借壳变奏 / C 静默一转初生小球 / D 空白页唯一落笔」中择一执导，绝不强塞单一表格撕签套路，详见 [`content-inventory-audit.md §3.2.1`](file:///Users/liuhang/Documents/project-lutie/docs/content-inventory-audit.md) | **现实线锁定 `window / wetdeck`**（补白闪回末段必回水边；选演法 C 时同放行下周目微光转场） |
| `REVERSAL` | **《定格》**（原：逆转之刹那） | **中途触发 · 正式版待办** | 拒绝有限、按停时间周期 | 退潮期中途分歧 → 莫妮卡式 Loop 无限沙盒 | 与《如初》镜像对称：人类中心执念的平权极端样本（既永不失去，也不再向前流动） | 正式版中途触发线 |
| `NORLENS` | **《托付》**（原：献给诺伦斯） | **中途触发 · 正式版待办** | 公开申报、移交本部保育 | 成长期/盛期中途分歧 → 本部大厅移交线 | 与《留灯》镜像对称：放弃私人留驻，将她的存在托付给公开学术与更广阔世界 | 正式版中途触发线（`institute`） |

#### 二字标题与凝晶台「大白话副注」规范
因二字题名极简凝练，单看两字玩家不易立刻明白具体含义，**在凝晶台意向按钮（`finale-folio.js`）及档案馆展架/归档页（`ending-exhibit.js` / `archive-shelves.js`）中，二字主名/意向名下方统一配一句平实克制的大白话解释**（绝不做谜语人）：
* **《如初》** / 意向「让潮水自行落定」 → 副注：`不再挽留，看她静静退回最初的样子`
* **《道别》** / 意向「与她道别」 → 副注：`翻开这八年的手记，向这段时光郑重说再见`
* **《留灯》** / 意向「留一盏灯」 → 副注：`在浅水台边亮着灯，陪她安安静静走完最后这一程`
* **《放归》** / 意向「送她去海边」 → 副注：`用透明玻璃盒带她去没有玻璃边界的迷雾海，把自由还给她`
* **《{她自己的词}》**（归档页） → 副注：`不按既定目录归档，只记下她自己长出来的这个词`
* **《定格》**（正式版归档副注） → `中途按停退潮与倒计时，把彼此留在永不结束的循环里`
* **《托付》**（正式版归档副注） → `中途公开申报，将她的存在正式托付给诺伦斯研究所与更大的世界`

*(同时维持星图与晚年护持栏**不做任何心智/果实视觉角标区分**，保持结局平权与陪伴纯粹性。)*

在 [`src/game/core-types.ts`](file:///Users/liuhang/Documents/project-lutie/src/game/core-types.ts) 的 `EndingStageSheet` 增加：
```ts
endingGenre: 'monologue' | 'montage' | 'dialogue';
allowLutieSpeech: boolean;
```

### 3.3 定稿技术实现清单（零改 `koma-stage`）

1. **标题更新、无前缀野生名与底本清洗（`endings.ts`、`ending-exhibit.js`、`finale-folio.js`、`archive-shelves.js`）**：
   * [`src/game/endings.ts:13-80`](file:///Users/liuhang/Documents/project-lutie/src/game/endings.ts#L13-L80) 与 [`prototype/js/ending-exhibit.js:6-7`](file:///Users/liuhang/Documents/project-lutie/prototype/js/ending-exhibit.js#L6-L7)：更新 `stages[*].title` 与 `stageNames` 为 `STILL_WATER: '如初'`、`LETTING_GO: '道别'`、`PRIVATE_GARDEN: '留灯'`、`FOG_SEA: '放归'`、`REVERSAL: '定格'`、`NORLENS: '托付'`；`UNCLASSIFIED` 在 `routeEnding` 中直接将 `title` 设为 `subtitle?.name ?? '空白'`（[`ending-exhibit.js:394-397`](file:///Users/liuhang/Documents/project-lutie/prototype/js/ending-exhibit.js#L394-L397) 的 `titleOf` 对 `isWild` 不再拼接重复前缀，[`finale-folio.js:63-66`](file:///Users/liuhang/Documents/project-lutie/prototype/js/finale-folio.js#L63-L66) 仅在副标轻注 `未归档`）。
   * 同步清洗 `STILL_WATER`（移除第 4 句 `speaker: 'lutie'`，全 `inner` 静默）、`LETTING_GO`（移除第 1 句“提箱”）、`PRIVATE_GARDEN`（第 1 句“客厅的落地灯”改为浅水台暖灯）以及 `FOG_SEA`（第 2 句“便携水箱”改为手捧的**便携透明玻璃盒**）四处旧底本穿帮；凝晶台意向按钮与归档卡片同步挂载上述大白话副注。
2. **双重物理禁言 + `<snapshot>` 无声适配**：
   * **Prompt 层（[`src/koma-app/text-pipeline.ts:87, 94-133`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/text-pipeline.ts#L87-L133)）**：
     * 当 `stage.allowLutieSpeech === false` 时：跳过注入 `persona.examples` 与 `expRule` 的 `lutie` 开口规则；注入 `endingSilentMonologueRule`（严禁出现 `<beat speaker="lutie">`，仅用 `inner` 独白、克制的 `yuma` 轻语和 `<lutie_cue>` 水波微光物理响应）。
     * **同步适配 `formats.close` 与 `tailText`（`L87, L133`）**：当 `allowLutieSpeech === false` 时，明确指示 `<snapshot>` 填写「**一帧无声的画面速写或 Yuma 留在心底的一句短语（严禁在 `<snapshot>` 中编造露缇台词）**」。
     * 当 `stage.stageId === 'FOG_SEA'` 时，强调按当季真实 `Tier` 收束语言（低阶仅限两三字气音轻唤或纯蹭手动作，禁止回光返照说完整长句）；当 `stage.stageId === 'UNCLASSIFIED'` 时，向 GM 注入动态四选一演法菜单（A 补白切片点题 / B 借壳变奏 / C 静默一转初生小球 / D 空白页唯一落笔），按本局野生词底色择优执导；各结局完整导演舞台卡与重写静态底本见 [`content-inventory-audit.md §3.2.1`](file:///Users/liuhang/Documents/project-lutie/docs/content-inventory-audit.md)。
   * **Codec 硬门禁（[`src/llm/codec.ts:173-196`](file:///Users/liuhang/Documents/project-lutie/src/llm/codec.ts#L173-L196)、[`src/koma-app/text-pipeline.ts:268-274`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/text-pipeline.ts#L268-L274)）**：
     * `parseWriterTurn(text, opening, hosted, allowGlass, allowLutieSpeech = true)`：当 `allowLutieSpeech === false` 且解析出任意 `beat.speaker === 'lutie'` 时，立即抛 `SyntaxError('当前终局体裁露缇已无言语，禁止输出 speaker="lutie"')`，由宿主自动触发修复/重试。
   * 同步核验 `localClosing`（[`src/koma-app/game-actions.ts:137-144`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/game-actions.ts#L137-L144)）在静音结局下取 `inner` 末句作为 `snapshotQuote`。
3. **P1 极简 2 拍协议接入（`director.ts`、`game-actions.ts`、`theatre.js`）**：
   * `openEnding` 对 `endingGenre === 'monologue' || 'montage'` 时：
     * Prompt 要求开场一次铺足 7～11 幕，末尾只输出 **1～2 个极简物理告别/收束动作选项**（不拖泥带水）；
     * 前端 [`prototype/js/theatre.js`](file:///Users/liuhang/Documents/project-lutie/prototype/js/theatre.js#L683-L730) 识别 `turn.finale && turn.finale.endingGenre !== 'dialogue'` 时：**隐藏自由文本输入框与冗余「合上手记」按钮**，仅展示这 1～2 个仪式感按钮；
     * 玩家点击任一按钮时，在 `director.ts:104-128` 检测到 `turn.finale && endingGenre !== 'dialogue'` 时直接将所选动作 `label` 路由至 `mode: 'close'`，经 `respondScene` 直接输出 3～5 幕落幕 + `<snapshot>` + `<journal>`，无缝走完现有的 `completeScene + commit_scene_settlement` 归档流程！
4. **体裁 B 实时拍立得闪回 + 《如初》跨周目微光转场（`theatre.js`、`ending-exhibit.js`）**：
   * 在 `theatre.js` 播 `turn.finale` 且 `endingGenre === 'montage'` 时，在指定幕位（如第 2 幕、中段、收尾前）复用 [`ending-exhibit.js:410-428`](file:///Users/liuhang/Documents/project-lutie/prototype/js/ending-exhibit.js#L410-L428) 的 `#endingExposure` 浮层淡入本局 3 张 `keySnapshots` 拍立得卡片（《如初》严禁弹出拍立得，保持纯粹当下）；
   * 在《如初》终幕淡出与进入下周目时（以及 `UNCLASSIFIED` GM 选用演法 C 一转初生小球时），接入柔和的深水暗场 → 缸底初生微光渐亮转场（复用 `opening.js` 既有视觉层，不触碰 5 个锁死文件）。
5. **路由解耦与地点修正（[`src/game/endings.ts:95-186`](file:///Users/liuhang/Documents/project-lutie/src/game/endings.ts#L95-L186)）**：
   * `finaleOptions`：移除 `reverse` 意向推送（DEMO 关闭《定格》与《托付》，底层保留兼容）；
   * `routeEnding`：
     * 当 `choice.intent !== 'none'`（即 `farewell / release / keep`）时，**100% 走 `stageForIntent[choice.intent]`**，绝不被 `UNCLASSIFIED` 截胡；
     * 仅当 `choice.intent === 'none'` 时：若存在高羁绊野生心智星（`wild.length > 0 && (!fruit.length || wild[0].reinforcement + EPS >= 1.3 * fruit[0].reinforcement || anchoredWild)`）→ `UNCLASSIFIED`；否则若有成熟果实 → `LETTING_GO`《道别》；否则（含带 1～2 颗非果实余烬星）→ `STILL_WATER`《如初》（不再受旧 `caseRecalled` 干扰）。
   * `endingLocation`：
     * `lamplight`（《留灯》）→ `{ kind: 'room', room: 'wetdeck' }`；
     * `wild-memory`（`UNCLASSIFIED`）→ 若首张快照为湿区（`window / pool / wetdeck`）可沿用，否则一律落回 `{ kind: 'window' }`，严禁瞬移干燥房间。

---

## 议题 4：Writer 晚年隔窗 `<choices>` 与动作老三样复读去重

### 4.1 五大实机诱导源与定稿 4 点根治措施

实机 `#763～#766` (S40)、`#779～#783` (S42)、`#788～#791` (Ending) 的老三样复读（贴掌覆手影 + 指节敲两下/二次章 + 呵白雾画圈）源于以下 5 处叠加重击，对应 4 点轻量根治方案已全部定稿：

1. **场地世界书去“动作菜单化”**（[`lorebooks/habitat/观察舱分区/01 亲水台/池岸与浅台.md:10`](file:///Users/liuhang/Documents/project-lutie/lorebooks/habitat/观察舱分区/01%20亲水台/池岸与浅台.md#L10)、[`01 观察窗/窗边的水纹.md:10`](file:///Users/liuhang/Documents/project-lutie/lorebooks/habitat/观察舱分区/01%20观察窗/窗边的水纹.md#L10)）：
   * 删除硬编码的「可以隔窗贴掌、轻敲玻璃、打手势」，改写为纯粹的物理空间与媒介描述（弧形观察玻璃相隔无法直触，声音、台边物件晃影、灯光强弱与水面波纹可透过玻璃彼此察觉）。
2. **`退潮后的失词` 读写分离，破除 823 字白象效应**（[`src/llm/state-vfs.ts:330-336`](file:///Users/liuhang/Documents/project-lutie/src/llm/state-vfs.ts#L330-L336)、[`src/koma-app/lorebooks.ts:10-14`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/lorebooks.ts#L10-L14)）：
   * 后台脱敏过滤器 `hiddenWords()`（`perception.ts:114-141`）**保持全量屏蔽**（所有已灭主星与伴星片段照常拦截，绝不漏词）；
   * 显式注入给 Writer 世界书 `已经想不起的词` 的名单**收窄为：已熄灭主星名 + 上次退潮新失关键词（总上限 ≤ 18 词）**，不再把几十条陈年老伴星（白雾手印、隔窗勾指印等）倾倒进提示词。
3. **Writer `相连的印象` 分层限流**（[`src/llm/state-vfs.ts:181-205, 391-447`](file:///Users/liuhang/Documents/project-lutie/src/llm/state-vfs.ts#L391-L447)）：
   * 面向 Writer 投影时，对普通附着伴星设定硬上限：**单星 ≤ 5 条、全场景总计 ≤ 15 条**（`lens` 显式强调项与本场焦点关联项优先），防止基底星上 35 条窗边老手势伴星淹没本场新鲜戏眼。
4. **隔窗 `transient` 尾锚精炼避重提示**（[`src/koma-app/text-pipeline.ts:78-88, 125-144`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/text-pipeline.ts#L78-L144)）：
   * 仅当当前为隔窗场景（`hasObservationGlass(run)`）时，从近 2 场隔窗 `run.history` 与本场 `turn.decisions` 轻量检测高频手势族（贴掌/叠掌、敲玻璃、呵雾画圈、隔窗拉钩），提取最多 **1～2 个刚演过的动作词**注入 `transient` 尾锚（只点刚用过的 1～2 词提示换切口，不列长串反面清单防再触发白象效应）；
   * 同步在 `interactionFormatFor` 补入约束：「选项必须紧扣本场正在发生的具体物件、话头或情绪变化，禁止在无语境触发时用通用隔窗手势凑选项。」

---

## 议题 5：清除 `birthStar` 模板假伴星，建立 LLM 真实伴星闭环

### 5.1 实机污染与代码根因
* **实机证据**：在 `be923c1c` 完整局（S42 `b5d09f50`）全部 151 颗伴星中，有 **21 颗（近 14%）** 为硬编码拼接的模板假伴星（如 `暖意的第一眼 / 暖意的余响`、`边界的第一眼 / 边界的余响 / 边界的另一面`、`约定的第一眼 / 约定的余响`、`依恋 / 自我 / 远方 / 安稳 / 微风 / 隔窗回响` 全数中招）；且它们不在季末 `待点化` 列表内，永久钉在星图、污染 Writer `相连的印象` 与 `退潮后的失词`。
* **代码根因**：[`src/game/concept-graph.ts:237-247`](file:///Users/liuhang/Documents/project-lutie/src/game/concept-graph.ts#L237-L247) 中 `birthStar()` 对所有传入伴星数 `< 2` 的新星（覆盖 `crystallizeBud` 顿悟、`ripenFruit` 果实、`promoteSatellite` 升职、`promoteCatalyst` 信物催化、`awakenCore` 晶核苏醒 5 条入口）强行追加 `[label + '的第一眼', label + '的余响', label + '的另一面']`。

### 5.2 定稿双通路施工细则
1. **彻底移除模板自动填充**（[`src/game/concept-graph.ts:229-248`](file:///Users/liuhang/Documents/project-lutie/src/game/concept-graph.ts#L229-L248)）：
   * `birthStar()` 仅挂载调用方显式传入的 `options.companions`（真实 LLM 短词伴星）；删除 `['的第一眼', '的余响', '的另一面']` 循环。未传 `companions` 时，新星干干净净以 0 伴星诞生（果实固有点 `{ p: 0, k: 10, m: 30 }` 天然满足 `isMind === true`，零影响；所有新星仍自动连上亲星实线）。
2. **通路一 · 星蕾酝酿前由 GM 明确传入 `companions`**：
   * 扩展 [`src/game/core-types.ts:46-55, 236`](file:///Users/liuhang/Documents/project-lutie/src/game/core-types.ts#L46-L55) 的 `Bud` 与 `BudProposal`：增加可选字段 `companions?: readonly Concept[]`（同步在 [`src/game/save-v3.ts`](file:///Users/liuhang/Documents/project-lutie/src/game/save-v3.ts) 放行可选校验，100% 兼容无该字段的旧档）；
   * 扩展 [`src/koma-app/director.ts:159-163`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/director.ts#L159-L163)（`advance_season.bud` Schema）、[`src/llm/gm-formats.ts:5`](file:///Users/liuhang/Documents/project-lutie/src/llm/gm-formats.ts#L5) 与 [`src/llm/cognition-guard.ts:250-267`](file:///Users/liuhang/Documents/project-lutie/src/llm/cognition-guard.ts#L250-L267)：允许并引导季末 GM 在凝出 `bud` 时同步提交 `companions`（1～2 颗与亲星及本局经历直接关联的短词伴星，复用与 `promote.companions` 相同的合法性校验与点数钳制）；
   * [`src/game/loops.ts:138, 161-173`](file:///Users/liuhang/Documents/project-lutie/src/game/loops.ts#L138-L173)：`addBud` 落盘 `bud.companions`，`crystallizeBud` 结晶时将其传入 `birthStar(..., { soilGene: bud.soilGene, companions: bud.companions })`。
3. **通路二 · 顿悟/升职后续总结补充真实伴星**：
   * 顿悟场（`bud_insight`，含普通星蕾与心智果实 `ripenFruit`）在 [`src/game/engine-v3.ts:539-546`](file:///Users/liuhang/Documents/project-lutie/src/game/engine-v3.ts#L539-L546) 先结晶新星、紧接着落盘本场 `commit_scene_settlement`：在 `director.ts` 的 `commit_scene_settlement` 引导与 `SKILL.md` 中明确——**凡星蕾顿悟或心智果实成熟场次，须依据本场真实对白与触感，为新诞生的主星补挂 1～2 颗关联伴星（`satellites`）**；
   * 季末 `advance_season` 提交 `promote` 时，明确要求 GM 同步填写 `companions`（1～2 颗短词伴星）或借 `satellites` 补充；后续日常互动亦按正常场后结算自然生长，绝不再出现引擎模板拼接词。

### 5.3 四果实统一二字定名、顿悟场地解锁与星蕾/重逢主水池级结算修复
1. **统一二字定名（`identity → 自我`）**：
   * 修改 [`src/game/fruits.ts:31`](file:///Users/liuhang/Documents/project-lutie/src/game/fruits.ts#L31)（`name: '自我'`）、[`src/game/catalog.ts:164`](file:///Users/liuhang/Documents/project-lutie/src/game/catalog.ts#L164)、[`src/koma-app/SKILL.md:63`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/SKILL.md#L63)；
   * 移除 [`src/game/view-v3.ts:20`](file:///Users/liuhang/Documents/project-lutie/src/game/view-v3.ts#L20) 把 `identity` 强改显示为 `'我是谁'` 的硬编码（反过来对旧档仍叫 `'我是谁'` 的历史星体在视图层平滑展示为 `'自我'`，保留 [`concept-graph.ts:28`](file:///Users/liuhang/Documents/project-lutie/src/game/concept-graph.ts#L28) 与 [`fruits.ts:63`](file:///Users/liuhang/Documents/project-lutie/src/game/fruits.ts#L63) 别名兼容）。
2. **4 颗心智果实顿悟场地解锁（不再全锁观察窗）**：
   * 在 [`src/game/scenes-v3.ts:16, 67`](file:///Users/liuhang/Documents/project-lutie/src/game/scenes-v3.ts#L16-L67) 与 `fruits.ts` 中为 4 颗果实配置专属首选场地（并在入场时检查 `hydCap` 可达性，不足时依次降级至 `wetdeck → window`）：
     * `边界（boundary）` → `{ kind: 'window' }`（观察窗，保留隔玻璃分寸意象）；
     * `依恋（home）` → 优先 `{ kind: 'room', room: 'living' }`（客厅暖灯并肩，降级 `wetdeck → window`）；
     * `自我（identity）` → 优先 `{ kind: 'room', room: 'support' }`（设备间培育柱旁对照野生远亲，降级 `wetdeck → window`）；
     * `远方（freedom）` → 优先 `{ kind: 'room', room: 'living' }`（客厅高窗望海与远方，降级 `wetdeck → window`）；
   * `hasObservationGlass`、场地世界书挂载与背景画自动随 `sceneLocation` 对齐，避免 4 场全员隔窗戳玻璃。
3. **修复 `bud_insight`（星蕾/果实顿悟）与 `core_reunion`（晶核重逢）漏算凝润回复与压力消化 Bug**：
   * [`src/game/engine-v3.ts:172-193`](file:///Users/liuhang/Documents/project-lutie/src/game/engine-v3.ts#L172-L193)（`reserveBud` & `reserveReunion`）：入场同步调用 `changeVitals(..., entryDelta(run, { kind: 'room', room: 'pool' }))`，确保倾听星蕾、果实顿悟与晶核重逢均享主水池级补润（含 `poolRefillBonus`），绝不因倾听高光事件而被漏补水分或反扣岸上耗水；
   * [`src/game/cognitive-load.ts:120-126`](file:///Users/liuhang/Documents/project-lutie/src/game/cognitive-load.ts#L120-L126)：`loadPlan` 对 `bud_insight` 与 `core_reunion` 不再跳过 `digestion`，统一套用 `roomLoad.pool`（`stimulus: 0`, `digestion = Math.min(0.8, air.digestion * 1 + (familiar ? 0.15 : 0))`），彻底修复“听完星蕾不仅不降压、反而因新星 `surge` 净增压”的漏结算 Bug。

### 5.4 二周目轮回闭环、`RunChronicle` 编号关键词大总结与 3 张通用轮回卡
1. **尾声 GM 周目大总结（`RunChronicle` · 编号关键词小故事）**：
   * 在 [`src/game/core-types.ts`](file:///Users/liuhang/Documents/project-lutie/src/game/core-types.ts) 的 `EndingRecord` 新增可选字段 `runChronicle?: RunChronicle`（旧档缺省，100% 向前兼容）：
     * `{ runIndex, endingTitle, personaLabel, headline, entries: readonly { index: number; keywords: readonly string[]; story: string }[] }`；
     * **不卡死条数与必填栏目**：由 GM 在尾声 `commit_scene_settlement` 随 `gmNote` 一并产出（引擎在尾声上下文直接打包本局真实气质、已认信物、未了事项、代表留影与封存晶核防瞎编）；按这一世真实分量自然提炼若干条「序号 + 关键词 + 两三句有画面感的小故事」，既可供档案馆前世页阅读，又可供下周目 GM 直接按关键词检索（离线/异常由引擎自动拼接兜底）。
2. **给 GM 睁眼 + 守死双视角边界（[`src/llm/context.ts`](file:///Users/liuhang/Documents/project-lutie/src/llm/context.ts)、[`src/llm/state-vfs.ts`](file:///Users/liuhang/Documents/project-lutie/src/llm/state-vfs.ts)、[`src/koma-app/SKILL.md`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/SKILL.md)）**：
   * `runIndex >= 2` 时向 GM 注入 `周目档案`（严禁直投给 Writer / 露缇，全量 `gm_only`）：
     * `LOD 0`（开场默认可见）：当前周目数 `runIndex`、历世结局列表、**上一世 `RunChronicle` 完整编号小故事**，以及**当前摇篮中每颗晶核的真实名称、前世留影与锚点**（解除 `/cabinet/${coreId}` 平时开场的 `LOD 1` 隐藏）；
     * `LOD 2`（`/profile/chronicles/<runIndex>`）：更早周目卷宗按需调 `inspect_state` 索引，避免多周目 Token 膨胀。
   * 在 `SKILL.md` 补写「二周目轮回导演心法」：严禁新露缇说出“我上辈子记得你”，亦不把她写成前世替身；所有轮回暗流只落在 Yuma 独有的旧记忆克制与不经意的既视感上，并须「有才联动、无绝不瞎编」。
3. **解封「晶核重逢（`core_reunion`）」简报与场地 + 修复在线摇篮共鸣与去假伴星**：
   * [`src/llm/context.ts:83-84`](file:///Users/liuhang/Documents/project-lutie/src/llm/context.ts#L83-L84) 与 [`src/koma-app/text-pipeline.ts:137, 166, 170`](file:///Users/liuhang/Documents/project-lutie/src/koma-app/text-pipeline.ts#L137-L170)：不再一刀丢弃 GM 为 `core_reunion` 写的 `direction / tone / gm_notes`，改为经脱敏过滤（屏蔽前世未解锁词名，保留现场动作与既视感）正常交付 Writer；同时解锁非玻璃场地，不必锁死观察窗；
   * [`src/game/profile-v3.ts:92-145`](file:///Users/liuhang/Documents/project-lutie/src/game/profile-v3.ts#L92-L145) & [`src/game/engine-v3.ts:467, 502`](file:///Users/liuhang/Documents/project-lutie/src/game/engine-v3.ts#L467-L502)：`prepareResonance / settleCradle` 除 `choice` 外同步读取本场 `settlement` 中实际巩固/连线的星（解决在线局 `choice.effects = []` 导致摇篮晶核无法共鸣的隐形 Bug）；同步删除 `engine-v3.ts:502` 硬塞的模板假伴星 **`XX的旧梦`**，改由 GM 场后按真实既视感写入鲜活伴星。
4. **支持 `minRunIndex` 与 3 张 100% 通用二周目轮回固定卡**（详细剧本见 [`content-inventory-audit.md §3.4`](file:///Users/liuhang/Documents/project-lutie/docs/content-inventory-audit.md)）：
   * 扩展 `EventCard` 与 `scripts/build-events.ts`、`src/game/event-director.ts` 支持可选前置条件 `minRunIndex?: number`；
   * 落盘 3 张零前世前提依赖的通用轮回卡（`scope: run`, `minRunIndex: 2`）：《不用看刻度的手》（C2–3 · `pool, wetdeck`）、《抽屉最底层的旧编号本》（C3–5 · `office`）、《明知潮会落》（C6 尾声 `slice 28–32` · `wetdeck, pool, living`）。

---

## 分步施工清单与测试/回归矩阵

按以下 **6 个独立可验证的 Phase** 依次实施（每 Phase 完成后即跑单测）：

| Phase | 模块范围 | 涉及文件清单（全部在 `project-lutie` 内） | 新增与调整测试说明 |
| :--- | :--- | :--- | :--- |
| **Phase A** | 议题 1：退潮 `v3`、霜封冻结 1 季缓冲（`frozen`）、`cognitive-tier` 活跃口径对齐、余烬保底、断线锚点回溯、基底回声兜底 | `src/game/core-types.ts`、`src/game/concept-graph.ts`、`src/game/cognitive-tier.ts`、`src/game/decay-v3.ts`、`src/game/profile-v3.ts`、`src/game/endings.ts`、`src/game/save-v3.ts`、`src/llm/perception.ts`、`src/llm/state-vfs.ts`、`src/llm/context.ts`、`prototype/js/finale-folio.js` | [`tests/koma-tides.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-tides.test.mjs) & [`tests/cognitive-tier.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/cognitive-tier.test.mjs)：校对初始 6 星 S33 预告；新增 18 星大网 & 8 星小网十潮仿真回归、非空壳星先入 `frozen`（连线保留不断裂、`computeCognitiveTier` 不计入霜封星与休眠线、解冻后立刻恢复计入、次潮未救 0 预算消散、S42 终潮绝不新生成 `frozen` 且未解冻星直接熄灭）、0 互动空壳星直接消散、非成熟果实 `EMBER_FLOOR = 2` 保底、成熟果实不被白送保底、断线回溯锚点、`candidates === 0` 时基底星回声封存断言 |
| **Phase B** | 议题 2：C7–8「初带立锚 → 常驻一键续护/唤醒 + 观察窗轻语」双操作权、硬承诺透明 4 档 UI（含 S42 防误导文案）、**晚年未消化重星心结（`waning_knot`）高压抉择与永久比例减压 Buff**、提箱同行与 3 件科研仪器砍除、信物合流换血、`FOG_SEA` 重定 | `src/game/core-types.ts`、`src/game/cognitive-load.ts`、`src/game/outings.ts`、`src/game/profile-v3.ts`、`src/game/action-cost.ts`、`src/game/decay-v3.ts`、`src/game/engine-v3.ts`、`src/game/view-v3.ts`、`src/game/endings.ts`、`src/game/save-v3.ts`、`src/llm/perception.ts`、`src/llm/context.ts`、`src/koma-app/director.ts`、`src/koma-app/game-actions.ts`、`src/koma-app/server-entry.ts`、`src/koma-app/text-pipeline.ts`、`prototype/js/console-map.js`、`prototype/js/web-inspector.js`、`prototype/js/outing-panel.js`、`prototype/js/rooms.js`、`prototype/js/console-archive.js`、`prototype/js/finale-folio.js` | [`tests/koma-tides.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-tides.test.mjs) & [`tests/koma-ending.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-ending.test.mjs) & [`tests/koma-step3.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-step3.test.mjs)：C7–8 首次携旧物或概念入 `pool/wetdeck` 演完即解冻/护星（`bodyShield >= 2`、连线恢复流光）并写入 `waningAnchors`；次季起可场外 1 次一键加固或唤醒 `frozen` 星（不占切片 + 触发 `anchor_guard` 观察窗轻语 + 共享每季 1 次场外额度 + 本潮绝对免死硬承诺）；`waning_knot` 仅选未入 `waningAnchors` 的合格重星、穿透 C7–8 `basePressure` 封顶施加明显紧绷/可破线压力，**释怀放生**温柔归寂（无 `life_shock`）并叠加永久比例减压 Buff（`waningReliefStacks`），**消化挽留**解除焦虑重负、硬护持并自动写入 `waningAnchors`；4 档明牌 UI 状态与 S42 终潮专属提示输出（无“下季可唤醒”误导）；信物按未持有优先抽取；`itemSeed` 兼容旧 `carry` 存档；`FOG_SEA` 靠浅湾独行+认物解锁；验证「提箱同行」「池边提箱回望」与 3 件科研仪器对新局关闭且老存档兼容 |
| **Phase C** | 议题 3：全结局平权二字定名（《如初/道别/留灯/放归》+ 无前缀野生词 + 正式版待办《定格/托付》）、三类体裁分化（P1 极简 2 拍）、双层禁言、`<snapshot>` 无声适配、底本清洗、实时拍立得、地点与路由解耦 | `src/game/core-types.ts`、`src/game/endings.ts`、`src/llm/codec.ts`、`src/llm/prompts.ts`、`src/koma-app/text-pipeline.ts`、`src/koma-app/director.ts`、`src/koma-app/game-actions.ts`、`prototype/js/theatre.js`、`prototype/js/ending-exhibit.js`、`prototype/js/finale-folio.js`、`prototype/js/archive-shelves.js` | [`tests/koma-ending.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-ending.test.mjs) & [`tests/v3-run.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/v3-run.test.mjs)：<br>1. 标题与展示断言更新：《如初/道别/留灯/放归》及无前缀野生词标题（无副题兜底《空白》），新局 `finaleOptions().intents` 不含 `reverse`（《定格》《托付》归档读盘仍兼容）；<br>2. 地点与底本断言更新：`PRIVATE_GARDEN → wetdeck`、`UNCLASSIFIED → window`、`STILL_WATER` 底本 0 句 `lutie`；<br>3. `farewell` 不被 `UNCLASSIFIED` 截胡；<br>4. 《如初》（及 `tier===0`《道别》）输出 `speaker="lutie"` 被 `codec` 拒绝、`<snapshot>` 无声指引注入、P1 2 拍告别收束走通 |
| **Phase D** | 议题 4：隔窗老三样 4 点去重 | `lorebooks/habitat/观察舱分区/01 亲水台/池岸与浅台.md`、`lorebooks/habitat/观察舱分区/01 观察窗/窗边的水纹.md`、`src/llm/state-vfs.ts`、`src/koma-app/lorebooks.ts`、`src/koma-app/text-pipeline.ts` | [`tests/koma-lorebook.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-lorebook.test.mjs) & [`tests/memory-recall.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/memory-recall.test.mjs)：验证 `pool/window` 无手势菜单、`已经想不起的词` 显式列表 ≤ 18 词且 `hiddenWords` 仍全量屏蔽、`相连的印象` 单星 ≤ 5 / 总计 ≤ 15、隔窗近 2 场精炼避重提示生效 |
| **Phase E** | 议题 5：清除 `birthStar` 模板假伴星 + `bud.companions` 与总结补星闭环 + 四果实二字定名（`自我`）、2+2 结局解锁、顿悟场地解锁与星蕾/重逢主水池级补润消化修复 | `src/game/core-types.ts`、`src/game/concept-graph.ts`、`src/game/catalog.ts`、`src/game/fruits.ts`、`src/game/loops.ts`、`src/game/scenes-v3.ts`、`src/game/cognitive-load.ts`、`src/game/engine-v3.ts`、`src/game/endings.ts`、`src/game/view-v3.ts`、`src/game/save-v3.ts`、`src/llm/cognition-guard.ts`、`src/llm/gm-formats.ts`、`src/koma-app/director.ts`、`src/koma-app/SKILL.md` | [`tests/phase-zero.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/phase-zero.test.mjs) & [`tests/koma-tides.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-tides.test.mjs) & [`tests/koma-ending.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-ending.test.mjs)：更新 `phase-zero.test.mjs:220`（不再期待 `晚潮的第一眼`）；验证 `birthStar` 不生成模板假伴星、季末 `bud.companions` 经 `crystallizeBud` 正常挂载且旧档兼容；验证 `identity` 显示为 `自我`（旧档「我是谁」兼容）、2+2 结局解锁（`home/identity → keep`、`freedom/boundary → release`）、4 果实动态场地投影（`依恋/远方 → living`、`自我 → support`、`边界 → window`）、以及 `reserveBud / reserveReunion` 补满凝润 + `loadPlan` 主水池级压力消化生效 |
| **Phase F** | 二周目轮回闭环 + 内容资产大落盘：`RunChronicle` 编号关键词大总结、GM 周目补盲与摇篮全览、`core_reunion` 解封简报、在线摇篮共鸣修复、去 `XX的旧梦` 假伴星、`minRunIndex` + 3 张通用轮回卡 + 成长期 10 张新卡（主水池 5 张 + 官方吐槽卡《长在手上的观测本》+ 4 张零键政人文卡）+ 老 10 张固定卡改 `scope: run` + 专题 A（17 件精品信物 / LLM 动态信物 / 1.35px 单线图标打分库）与晚年卡 02/03/25–29 精修落盘（详见 [`content-inventory-audit.md`](file:///Users/liuhang/Documents/project-lutie/docs/content-inventory-audit.md)） | `src/game/core-types.ts`、`src/game/endings.ts`、`src/game/profile-v3.ts`、`src/game/engine-v3.ts`、`src/game/event-director.ts`、`src/game/outings.ts`、`src/game/save-v3.ts`、`scripts/build-events.ts`、`scripts/sync-relic-icons.mjs`、`src/llm/state-vfs.ts`、`src/llm/context.ts`、`src/koma-app/director.ts`、`src/koma-app/scene-settlement.ts`、`src/koma-app/game-actions.ts`、`src/koma-app/text-pipeline.ts`、`src/koma-app/SKILL.md`、`prototype/js/icons.js`、`prototype/js/console-archive.js`、`events/fixed/`（新增 13 张 + 精修卡 02/03/25–29 + 老 10 张改 `scope: run`） | [`tests/koma-ending.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/koma-ending.test.mjs) & [`tests/v3-run.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/v3-run.test.mjs) & [`tests/event-director.test.mjs`](file:///Users/liuhang/Documents/project-lutie/tests/event-director.test.mjs) & 图标黄金回归单测：验证尾声 `runChronicle`（序号+关键词+小故事）落盘与旧档兼容；二周目 GM 上下文含 `周目档案` 与摇篮详情而 Writer 零泄露；`core_reunion` 保留脱敏后简报；在线局 `settlement` 互动可正常触发摇篮共鸣且不再塞入 `XX的旧梦`；`minRunIndex: 2` 在一周目绝不触发、二周目正常投放 3 张通用轮回卡；17 件信物 0 撞星与双视角短注展示、LLM 动态信物四道守门、100～120 枚单线图标中心语打分 30～50 条回归全绿 |

### 整体验收门槛
1. `npm run build`、`npm test`、`npm run verify:package` 全绿通过。
2. `git status` 复核：`../koma-stage`、5 个前端锁死文件与 `characters/lutie/lutie-rig.psd` 改动数为 **0**。
3. 实机存档 `be923c1c` 专项回放验证：
   * 从 S33 重跑十潮（0 温习）：S42 留存 2 颗非果实核心余烬星；
   * 直接加载旧 S42 `summary`（0 非基底活星）：凝晶台弹出「基底余韵」回声候选，且 `intents` 仅开放 DEMO 范围（不含 `reverse`）；
   * 实机走通《如初》尾声：0 句 `speaker="lutie"`、`<snapshot>` 无违规露缇台词、不弹拍立得、P1 极简 2 拍静默落幕。
