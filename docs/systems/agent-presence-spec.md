# 《光与水的孩子 · Lutie》Agent 响应与等待界面规格

> 本文合并原前端交接规格与程序动效方案，记录在线等待界面的视觉定案、二元形态抽象、构图排字、程序化渲染与验收口径。相关运行时文件为 **5 个锁定文件**（`agent-presence.js`、`agent-presence-preview.js`、`presence-orb.js`、`agent-presence.css`、`agent-presence-smoke.mjs`），任何重构严禁触碰。[当前控制器](../../prototype/js/agent-presence.js) · [球体渲染器](../../prototype/js/presence-orb.js) · [历史交接基线](../archive/pre-llm-baseline.md#llm-接手点)

---

## 一、 视觉定案、参考资产与实时预览

- **视觉方向概念稿**：[`references/agent-presence/concept-transition-orb.jpg`](../../references/agent-presence/concept-transition-orb.jpg) — 左侧凝聚液态意识球体 + 右侧无外框现代海洋终端实时事项区，悬浮于深海观察舱过渡幕（注意：概念图左下角水印误拼为 `LUTHE`，实现直接复用 `#stage` 真实底图与 `LUTIE` 水印）。
- **原生过渡幕底板（1820 × 1024）**：[`references/agent-presence/baseplate-transition.png`](../../references/agent-presence/baseplate-transition.png)。
- **隔离实时预览入口**：球壳、切面晶心、珠光流带、灯光反射、六颗水珠与事件脉冲全由代码生成，启动项目后可打开 [季末](../../prototype/?preview=agent-transition)、[进入场景](../../prototype/?preview=agent-scene) 或 [对白回应](../../prototype/?preview=agent-dialog)。季末支持 `&loop=1` / `&state=error` / `&state=interrupt`；对白支持 `&room=living` / `&response=fast`。
- **实机样张**：[季末巡检 1280×720](../../references/agent-presence/runtime-season-1280.webp) · [对白等待 1280×720](../../references/agent-presence/runtime-dialog-1280.webp) · [岸上客厅样张](../../references/agent-presence/styleframe-b-shore-1600.png) · [Opus 评审留档](../archive/agent-presence-opus-review.md)。

---

## 二、 四类场景的二元抽象（严禁混用或过度设计）

| 抽象形态 | 覆盖场景 | 所在画面与交互边界 |
| :--- | :--- | :--- |
| **形态 A · 全屏过渡态**<br>*(Liquid Orb Transition)* | 1. 进入场景（场景切换中）<br>2. 季度切片结算（季末切季总结）<br>3. 终局尾声舞台开场 | 全屏深海过渡幕（`z-index: 13`，低于 `#actionConfirm` 的 `z-index: 14`）：MAP 确认后接管 `L.Passage.cross`；完成本季观测时**必先收起概念网再显等待幕，严禁盖在概念网之上**。 |
| **形态 B · 对白框原位轻加载**<br>*(Inline Dialog Loading)* | 1. 选择选项 / 自由输入后等回应<br>2. 极端慢网下的事件结算收尾 | 留在当前剧场实景（露缇仍在眼前），直接复用 `#dialog` / `#whisper` 容器，绝不拉黑全屏、绝不遮挡露缇、绝不额外造大球体。 |

> **快速局部交互不进等待层**：观察窗自由低语、星图手动牵线、驻留温习仅在原位做呼吸反馈。纯离线模式保持 **0 延迟**，严禁人为加假 loading。

---

## 三、 形态 A（全屏过渡态）构图、材质与事件流

下文像素均指 `1820 × 1024` 逻辑舞台：

| 部位 | 逻辑舞台定点 | 画面与动效处理 |
| --- | --- | --- |
| **舷窗与底景** | 舷窗、刻印、水泡列沿用舞台原坐标 | 远景柔焦 `6px`，前景岩石柔焦 `3.5px`，临时隐去 `.hud` / `.hud__reach` 与扫描纹；保留悬浮粒子、水纹与青蓝斜光，四周与海底渐暗。 |
| **液态意识球** | 球心 `(667, 488)`，球壳直径 `260px`（含轨道包络约 `380px`） | WebGL 逐像素求球壳深度与内核 40 面晶心（复用视角切换结晶），WebGL 不可用时降级 Canvas 2D；DPR 钳位 `min(dpr, 1.5)`，隐藏后立即停 rAF。三条椭圆光轨 + 六颗错速水珠。新活动外圈 `520ms` 收光，进行中数量决定晶心转速，响应时 `1.12s` 珠光掠面，完成时 `660ms` 短闪；异常或中断当帧定格转灰。严禁画散成水母烟雾或赛博线框。 |
| **右侧无框事项区** | 标题组左上 `(899, 354)` 宽 `518px`；英文/图标/底轨起于 `x=940`，行文起于 `x=970` | 完全无外框卡片、无百分比进度条、无按钮干扰。主状态：`23px` 冰青旋转残环 + `32/42px` 无衬线主标题（字距 `0.095em`，`#eef8fa`）+ 水平渐隐细线与振幅 ≤3 的液态微波形 + `14–15px` 英文状态码。滚动活动流：`24/32px` 正文、视窗最多 3 行（底进顶出 `300ms`），未来步骤不占位；开始=亮双圈、响应=珠光菱点、完成=实点与细勾、中断=空心方点。底部配极细光学微流光轨。 |

---

## 四、 形态 B（对白框原位轻加载）与镜头交接

- **锚点**：观察舱在 `#dialog` 内 `(72, 30)` 对齐 `#whisper` 正文栏（`17px` 冰青残环 + `20/34px` 终端无衬线）；岸上在 `856 × 164` 暖光框内 `(59, 55)`，上缘微光扫过。
- **提交与交还**：提交时锁选并收起选项，**180ms 内有首句直接打字**；超时才以 `120ms` 亮起「她正在感受你的回应…」，首句抵达同帧撤掉等待提示从原正文起点打字，零跳位。慢手记仅在「末句结束且结算未落盘」同时成立时显示「正在整理本季观测手记…」。
- **镜头交接**：地图入场合幕 `260ms`，待机位、背景解码与首句齐备再 `380ms` 揭幕（若合幕时已齐直接揭向实景）；季末遮满后先清星图再显等待幕，待 `#seasonSequence` 首帧就绪再交接。`prefers-reduced-motion: reduce` 下停轨定格柔和画面，遮盖保持有效。

---

## 五、 玩家可见文案词表（去技术腔、去矫情长句）

严禁向玩家暴露 `GM Agent / Turn / LLM / Prompt / JSON / XML / Token` 等工程词：

- **形态 A · 进入场景**：主状态 `正在前往${placeName}`（`SCENE · PREPARING`）；活动示例「正在读取露缇此刻的状态…」「已收到开场回应」。
- **形态 A · 季度切片结算**：主状态 `本季切片演算中`（`AGENT · PROCESSING`）；活动示例按实际调用动态带入星名、连线两端或留影摘要。
- **形态 B · 对白轻加载**：「她正在感受你的回应…」→「正在记录这一刻的变化…」；慢手记兜底「正在整理本季观测手记…」。

---

## 六、 解耦控制契约与异常衔接

挂载于 `window.Lutie.AgentPresence`：

```ts
type Activity = { id: string; type: 'start' | 'response' | 'complete'; label?: string; eventId?: string };
interface TransitionSpec { title: string; en?: string; tone?: 'cyan' | 'warm'; signal?: AbortSignal; }
interface PresenceSession {
  activity(event: Activity): void;
  freeze(reason?: 'error' | 'interrupt'): void;
  isLive(): boolean;
  hide(opts?: { instant?: boolean }): Promise<void>;
}
interface AgentPresenceAPI {
  showTransition(spec: TransitionSpec): PresenceSession;
  showDialogLoading(text?: string): void;
  updateDialogLoading(text: string): void;
  clearDialogLoading(): void;
  freezeForError(): void;
  hide(opts?: { instant?: boolean }): Promise<void>;
  isActive(): boolean;
}
```

- 正常等待态全程零按钮；异常时调用 `freezeForError()` 使球体定格转灰，由 `z-index: 14` 的光学确认框提供「重新尝试 / 前往设置与调试 / 暂不处理 · 使用默认继续」三键接管。
- 过渡态激活期间隔离底层 `#stage` 点击、滚轮与全局快捷键，退出后恢复原 `inert` 与焦点。

---

## 七、 验收口径

| 检查项 | 通过条件 |
| --- | --- |
| `1600 × 900` 与 `1280 × 720` 静帧 | 舷窗、水印、球壳与文字对齐，中文正文对最亮背景对比度 ≥ `4.5:1`（实测初版均高于 `5.2:1`）。 |
| 60 fps 转场录屏（地图 & 季末） | 遮满、换源、揭幕无闪现旧星图、旧主界面或空底；减动效模式静态遮盖同样有效。 |
| 窗内与岸上对白等待 | 首字回原正文坐标不叠印，对白框外像素变化为 0；离开等待后球体 rAF 立即停帧释放。 |
| 回归守门 | `npm test`、`npm run build`、`npm run smoke` 全绿，且 5 个锁定文件哈希零变更。 |
