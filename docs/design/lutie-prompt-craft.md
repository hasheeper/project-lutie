# 《光与水的孩子 · Lutie》提示词结构、方法论与调优边界

> **维护原则**：所有提示词正文以源码为唯一真相，本文不复制大段提示词全文，只沉淀**架构分工、主笔顶层赋权宪章、反 KPI 原则、反八股护栏、消息拓扑与迭代验收手顺**。  
> **现行代码基线**：`project-lutie` `0.5.0`（`@koma/protocol` `0.5.22`，2026-12-26 同步）。  
> **配套阅读**：[叙事驱动概念生态](llm-narrative-concept-ecology.md) · [人设与认知阶位](persona-emergence-and-cognitive-tier.md) · [Lutie Hosted 适配总案](../hosted/lutie-adapter.md) · [世界书编辑说明](../../lorebooks/README.md) · [Koma Stage 架构总纲](../../../koma-stage/docs/architecture.md)

---

## 一、 三层资产分工与修改地图

### 露缇的人设从哪里来

| 阅读或改稿目的 | 入口 | 实际作用 |
| --- | --- | --- |
| 找作者原文 | [原始设定稿](../../3-光与水的孩子.txt#L322) · [角色档案](../../characters/lutie/profile.md#L9) | 档案收录原文的意象、异质感、角色设定。[感官与认知](../../characters/lutie/profile.md#L24)、[性格](../../characters/lutie/profile.md#L135)、[偏好与习惯](../../characters/lutie/profile.md#L205) 可以分别查阅。Koma 企划的角色卡通过 [char.json](../../characters/lutie/char.json) 指向这份档案。 |
| 改常驻设定 | [胶质膜与眼斑](../../lorebooks/habitat/核心生理/胶质膜与眼斑.md) · [成长周期](../../lorebooks/habitat/成长周期/) | 两端从同一份世界书取外貌、感官、生活习惯和当年形态。Hosted 直接读取，独立在线版用生成的 `habitat.generated.json`。 |
| 改演绎原档与投放顺序 | [profile.yaml](../../characters/lutie/profile.yaml) | `performance.baseTiers` 选择挂载五条原档性格的阶位。`room` 和 `whisper` 分别列出房间和低语插槽。全阶位和退潮期共用 `writer.voiceprint` 的称谓与句尾规则。`acg_traits` 仅供对照。Vite 开发时保存自动更新，构建时自动生成。手动同步可运行 `npm run build:persona`。 |
| 对照学语期 | [lutieExamples](../../src/llm/prompts.ts#L110) · [persona-tiers.ts](../../src/llm/persona-tiers.ts) | 分幕原稿留作对照。房间 Tier 0–1 共用 `earlyDialogue` 的光影与手心冷暖两场。低语读 `early` 的对应档，Tier 0 同样挂载 `whisperResponse`。 |
| 改成长后的戏 | [persona-tiers.ts](../../src/llm/persona-tiers.ts) | Tier 2 共用 `tierTwo`。Tier 3 以 `mature.none` 为均衡基线，双偏向为 `mature.candid`（清澈拆台）和 `mature.clingy`（黏近吃味）。`tone` 管气质，`dialogue` 只写台词，空行换场。`whisper` 管低语，各档和分支独立填写 `whisperExamples`、`tideWhisperExamples`。退潮三阶用 `tideTone` 和 `tide`，二阶用共用示例和 `echo`，一阶以下保留退潮提示，关闭原档性格。 |
| 查某一局为何这样说 | [阶位与气质](../../src/game/cognitive-tier.ts) · [Hosted 装配](../../src/koma-app/text-pipeline.ts#L79) · [独立版装配](../../src/llm/writer-fast.ts#L61) | 房间查看 `run.turn.voice`，观察窗按当前星图重算。三阶非外出且尚未定型时，GM 可提交 `personaSignal`，只接受 `candid` 或 `clingy`。均衡时省略。相邻两季同向后，下一场生效并锁定至本局结束。本地固定剧本按已写好的台词播放。 |

24 态表情（含 `pout` 黏近吃味、`deadpan` 清澈拆台等）已全部接入正式 Rig 与 Writer 白名单，详见 [露缇 2D Rig 与语义表情规格](../systems/lutie-rig-spec.md)。

审稿时可以对照同一句 Yuma 台词，先遮住分支名，看露缇注意到了什么、接着主动做了什么。再读各自的日常收尾，检查她能否在没有打趣、冷落或分歧时自然相处。示例只示范演法，玩家这局的具体往事由分幕和记忆提供。

### 提示词与演出分工

改一处叙事体验时，先找准唯一归属文件，不跨层叠补丁：

| 想调整什么 | 唯一归属文件 | 职责边界 |
| --- | --- | --- |
| **通用 GM 协调原则**（跨作品） | [gm-constitution.ts](../../../koma-stage/packages/server/src/gm-constitution.ts) + [agent.ts](../../../koma-stage/packages/server/src/agent.ts) | 弱身份、正向平衡的通用调度原则，自动拼在作品 `SKILL.md` 之前 |
| **Lutie GM 专项策略与任务词** | [SKILL.md](../../src/koma-app/SKILL.md) + [director.ts](../../src/koma-app/director.ts) | 场地物理边界、信物/失词保密规则、开场引子取材、场间轻微调、事后分幕与季末规则 |
| **场地陈设、年纪特征与动态记忆** | [lorebooks/](../../lorebooks/README.md)（`habitat` / `norrens` / `memory`） | 世界观与日常物件事实（如餐厨长木桌、瓷碟、银勺、温水壶、手记与钢笔），脱离标题也能独立成句 |
| **Writer 主笔宪章、文风骨架与两步思维链** | [preset.ts](../../src/llm/preset.ts) | 顶层主笔赋权宪章（5 条共识）、分层预设（`identity / coreFeatures / fictionStyle / visualNovelStyle / antiCliche / twoStepCot`）与精简 3 步 `<planning>` |
| **AVG 分幕规则、24 态表情矩阵与场景锚点** | [prompts.ts](../../src/llm/prompts.ts) | **24 态**中日英三语表情与 18 态身体动作白名单、ACGN 官中平实口语校准、心结/顿悟/尾声提示词 |
| **实发顺序、剧本历史、选项与尾锚** | [text-pipeline.ts](../../src/koma-app/text-pipeline.ts) | `sequence[]` 编排、Post-History Pre-CoT 落位、纯净剧本历史 `serializeHistoryTurn`、含自然打趣授权的选项协议与收束尾锚 |

---

## 二、 Writer 实发消息拓扑（为什么这样排顺序）

Hosted Writer 通过原生 `sequence[]` 编译出四段清晰的消息顺序（[text-pipeline.ts](../../src/koma-app/text-pipeline.ts#L56-L86)）：

```text
1. 稳定静态前缀  identity → coreFeatures → fictionStyle → visualNovelStyle → antiCliche
                 → roomVoice → galgameStyle → expRule → statusGuidance → performanceMatrix
                 → base / common（按阶位） → voiceprint → cognition → temperament → waning（退潮期）
                 → guidance → example（本场示例） → output_protocol（演出格式与选项协议）
                 ↑ 前缀跨轮不变，利于供应商 Prompt Cache
2. 世界与现场    world_lore_before → character_and_scene（身体/工况/导演简报） → world_lore_after
3. 历史与当轮    chat_history（含按深度插入的 gm_notes） → 当轮玩家输入 + user_suffix 尾锚
4. Post-History  twoStepCot（法语 <think> + 中文 <planning>，紧贴生成前最后一条）
                 ↑ Google 协议下由宿主编译器自动原位映射为 user，其余协议保持 system
```

两项经实机反复验证的结构底线：
1. **Pre-CoT 必须放在 Post-History（`chat_history` 与当轮输入之后）**：实测将 `twoStepCot` 放在系统前部时，隔着 6,000+ 字的矩阵、范例、世界书与历史，模型从第 2 轮起便因注意力衰减直接丢掉法语 `<think>`；移至 Post-History 后（与 Kemini / Izumi 位置一致），实测连续 6 轮法语 `<think>` 触发率恢复至 **100%**。
2. **历史必须输出纯净剧本流，禁止喂压缩 JSON**：`serializeHistoryTurn` 将已提交回合序列化为纯旁白与 `Yuma：…` / `露缇：…` 文本行，不再使用 `JSON.stringify(frames)`，从源头切断结构化填表腔对 Writer 语感的污染。

---

## 三、 核心提示词心法（主笔宪章 × 反 KPI × 反八股）

### 1. 主笔顶层赋权宪章（`coreFeatures` 最高优先级）
经历多轮实机调优后，确立以**正面主笔赋权**统领所有细则，避免过度堆叠禁令导致模型畏手畏脚、写回谜语人或电报体：
1. **面向玩家，融于叙事**：玩家看不到后台设定，把事情来龙去脉、物种差异与人物反应自然融进画面、举动与日常交谈，既不藏着信息打哑谜，也不停下来念百科；
2. **自由裁量，松紧随戏**：Writer 依据当下气氛自主把握节奏、篇幅与分寸——轻松时允许带出轻小说般的明快、俏皮与自然打趣，沉静时让画面与停顿说话，不把任何习惯当成每轮必做；
3. **人物主动，取舍留给玩家**：Yuma 与露缇都是活在当下的人，顺着眼前小事和彼此反应自然推进，重要抉择与收束权留给玩家；
4. **扎根事实与认知边界**：严格贴合当前房间、往事及角色记忆/性格/失词边界，不凭空补编未经历的旧事；
5. **护栏归护栏，创作归创作**：防八股与格式协议是底线而非逐条打卡的考纲，不踩底线时一切笔法以把眼前这场戏写活为先。

### 2. 反 KPI 化四准则（原 `writer-anti-kpi-spec.md` 核心沉淀）
1. **能靠示范传染的，不写成条文**：用分阶范例定语感水位，删掉空洞抽象文风词（如反复堆砌「呼吸感」「细腻白描」）；
2. **用「负向底线 + 弹性授权」，不做硬性摊派**：不写「每轮必须留 1 项打趣 / 写满 N 幕」这类配额，改用「气氛轻松时可以自然带出打趣或调侃」的弹性授权；
3. **结构性的活留在 GM 和编译器，Writer 只拿具象事实**：去重、时间换算、记忆筛选、事件抓手与 `writersRoom` 构思都在场外完成，简报与场记只给纯现场事实，不下元写作指令；
4. **`<planning>` 不做考纲自检**：收敛为精简 3 步（`[废案排除]` / `[本轮推进]` / `[选项与收束]`），聚焦眼前动作与落点，防止自检清单污染正文。

### 3. 反八股与 ACGN 官中平实口语感
- **击杀高发 AI 八股**：重点排雷「对话评判与老练控场腔」（`这句话稳 / 我记下了 / 我认 / 你自己掂量`）、「刻度比较与空气转折」（`比刚才更轻/更重/更稳`、`没有 A 反而只是 B`）以及抽象部位硬晃（「伞缘晃了一下又稳住」）；同时保留**语义语境判断**，不把正常描写动作（如布丁晃动）一刀切误杀。
- **语感校准**：明确以 **ACGN 官中平实口语感** 为准（短句、留三分白、天真固执的萌感），不滑向北方儿化音或乡土方言，也不用文青硬煽情和“落定/定格/还没散”等高频八股词。
- **24 态中日英三语表情矩阵**：[prompts.ts](../../src/llm/prompts.ts) 中全部 24 态表情配齐英文 ID + 日文 ACGN 原词 + 中文触发提示（并把无高光空洞眼 `blank` 与轻愣 `curious` 彻底拆清），消除模型误选表情与“刚切即收回”的寸止感。

### 4. AVG 原生尺度（单幕短句 × 弹性幕数 × 选项本分）
- **单幕轻快、整轮弹性**：单幕保持 1～2 句点击手感，整轮幕数顺着眼前互动的自然停笔点展开，在玩家给出的方向内允许 Yuma 自然补足顺理成章的接话与动作；
- **选项本分与收束质量**：2～3 个选项始终紧扣当下正在发生的话题，给出有区分度的回应态度（含自然打趣、务实行动、轻柔回应），严禁临近尾声敷衍抛出脱离语境的套话选项（如突兀问温水/早睡）；小事真正说完时附 `<suggest_close>true</suggest_close>`，交由玩家确认合书。

### 5. GM 结算命名与留念分工
- **星图命名分轨**：主星与星蕾（`promote.name`、`bud.name`）硬限 **1～3 字凝练词（首选 1～2 字）**，拒绝四字动宾短语；长伴星与星线连接词保持 **2～5 字**具体日常感官短词。
- **动态信物语义归 GM、硬护栏归代码**：[scene-items.ts](../../src/game/scene-items.ts) 仅守名额/冷却、结构字段、去重、末尾锚定器材/消耗品黑名单、轮次越界与活星触及，不再用脆弱的中文句法正则误杀自然手作留念。

---

## 四、 GM 提示词方法：弱身份通用宪法 + 轻量作品补充

参照 `Koma ASK` 的 `L0 原则 + L1 工作区事实` 分层，避免把 GM 塑造成爱演戏的“幕后导演”人设：
1. **通用层（[gm-constitution.ts](../../../koma-stage/packages/server/src/gm-constitution.ts)）**：只讲 6 条平实原则——基于事实果断推进、按需查阅不滥调工具、简报平实具体、顺势与张弛并重、分工不代写台词、有据结算。
2. **作品层（[SKILL.md](../../src/koma-app/SKILL.md)）**：只补 Lutie 专属边界——岸上/隔窗物理条件、未识信物与失词保密、开场引子从信物/待印证连线/房间道具/天气/全部活星多维取材、场间按需用 `add_zone_note` / `activate_lore_entry` 微调，以及事后分幕 `episodes[]` 结算规则。
3. **动态任务词（[director.ts](../../src/koma-app/director.ts#L198-L209)）**：每次 `dispatch` 的 `task` 写清当前具体意图与可用抓手，禁止写成单句转发指令（如旧版 `run_writer：presetId、mode、decision 为 continue。`），防止 GM 退化为透传僵尸。

---

## 五、 开局 7 → 10 实机踩坑与反退化速查表

| 曾经出现的退化症状 | 实码根因 | 现行解药 |
| --- | --- | --- |
| **电报体、每轮仅百字干瘪** | `15–45 字` 死上限 + 摄像头禁内心戏 + `serializeHistoryTurn` 喂 JSON 数组 | 解开硬字数上限、保留短句口述与轻内心戏、历史改为纯净剧本流 |
| **三轮困死在同一杯水上打转** | 旧版“防转折死守起手单”+ 41 字空餐厨世界书 + GM 僵尸任务词 | 去掉防转折死锁、平实补实餐厨日常道具池、GM 启用通用宪法 + 开场多维取材 |
| **三个选项都在撇开话题** | 格式串写了“借房间新物件转换”+ 示例里的“翻手记画画”被直接照抄 | 选项协议明确围绕当前话题给不同行动/角度，示例选项全部紧扣当下 |
| **高光写完后不停、串道具烂尾** | 每轮尾锚单边催“继续推半步”+ CoT 埋太前失效 + 缺收气提醒 | `twoStepCot` 移至 Post-History + 第 4 轮起尾锚加温和收气提醒 |
| **Yuma 与露缇人称叫反** | 角色与世界书缺少明确的第一人称对应声明 | 在世界书、核心原则、`roomVoice`、`galgameStyle` 统一钉死「我 = Yuma，对面 = 露缇」 |
| **5 幕固定节拍器八股** | `lutieExamples` 只有单一 6 幕范例 + 未授权在玩家方向内连贯演完低熵段 | 克制版抢话授权 + Pre-CoT 停笔点前置判断 + 一长一短双示范 |

---

## 六、 调优验收手顺与不可破红线

### 迭代验证闭环
1. 小范围提示词调整使用针对性装配单测。改动 YAML 或世界书时，用 `npm run build:persona` 刷新生成文件。提交发布基线时依次运行 `npm run build`、`npm test`、`npm run smoke` 和 `npm run verify:package`。
2. 在工作台实测新包前，重启已加载旧包的宿主进程，使 Node ESM 重新读取 `server/index.mjs`。
3. 验收直接抽查 `.stage/agent-v05/stage.sqlite` 的 `execution_events`：核对每轮法语 `<think>` 触发率、幕数分布是否随停笔点弹性变化、选项是否紧扣当下话题、`suggestClose` 是否在温暖落点亮起，以及结算伴星是否与对话强关联。

### 不可突破的四条红线
1. `<think_format>` 保持法语原文，不翻译成中文。
2. 严禁混入 NSFW、破限、越狱或 assistant prefill 技巧。
3. 不大段改写或删除原版 `Kemini` 预设正文，只在接口与节奏位做最小外科微调。
4. Writer 请求体始终保持零 `tools`、零未识信物真名/模板 ID 泄漏、零已遗忘词泄漏；5 个锁定前端文件零修改。
