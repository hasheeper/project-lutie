# 光与水的孩子 · Lutie

一款以露缇（Lutie）为中心的「近未来深海／以太科研箱庭养成与跨物种观察」游戏企划。玩家作为研究员，在温暖、幽静的半水下生态观察舱中照料她，通过日常互动逐渐理解一种与人类感知方式不同的生命。

## 便携版 · v0.5.0

选择对应平台的完整 ZIP，解压到可写目录。启动文件和 `Koma Stage/` 文件夹要放在一起。[版本发布页](https://github.com/hasheeper/project-lutie/releases)

| 系统 | 完整包 | 双击启动 |
| --- | --- | --- |
| Windows x64 | `Lutie-Local-v0.5.0-win-x64.zip` | `Lutie.exe` |
| macOS · Apple 芯片 | `Lutie-Local-v0.5.0-mac-arm64.zip` | `Lutie.command` |

macOS 首次打开若提示「来自身份不明的开发者」，请先核对下载来源。确认可信后，打开「系统设置 → 隐私与安全性」，在安全性区域找到 `Lutie.command`，选择「仍要打开」。

浏览器会自动打开本地大厅。选择「光与水的孩子 → 新建观测会话 → 创建并进入」，默认 **Mock** 模式可以直接试玩。游玩期间保持终端窗口开启。想用自己的模型时，在「模型与供应商」里配置连接、绑定 GM 和 Writer，切到 **Live** 后保存。

点击作品版本号查看更新日志和安装补丁。存档与模型设置保存在 `Koma Stage/data/`，更换完整包前请先退出并备份这个目录。换电脑或系统账户后需重新输入 API Key。[启动与迁移说明](docs/hosted/release-packaging-plan.md)

## 玩家在这里做什么

- **照料生态**：调整水温、湿度与以太光照，投喂软食，维持适合露缇生活的环境。
- **观察与互动**：点按观察窗、改变光源、隔着玻璃交流，观察她的反应与模仿学习。
- **切换感官**：在人类科研视角与露缇的非人感官视角之间切换，体验光斑、声波、情绪色彩和以太流动。
- **记录成长**：记录约八年生命周期中的成长片段，以及记忆晶核的变化。

体验的核心是安静的陪伴、好奇与逐步建立理解。界面中的仪表、按钮和反馈应服务于这些具体互动。

## 怎样理解露缇

露缇是幽影水凝体（Umbragel）的特殊智慧个体，具有水母与凝胶生命的特征：大型伞帽、凝胶长发、蓝绿色柔光，以及能够流动、拟态的身体。

她缺少人类常识，通过整体光场、振动、化学信号与以太变化感知世界；细节识别、复杂语言与步骤理解都有自己的局限。她的可爱来自好奇、模仿与跨物种认知差异。离水过久会脱水退化，强烈刺激可能造成感官过载，因此环境照料也应成为互动的一部分。

完整性格、物种机制与生命周期见[角色档案](characters/lutie/profile.md)。

## 当前主要素材

| 素材 | 文件 | 当前用途 |
| --- | --- | --- |
| 主立绘 | [portrait.png](characters/lutie/portrait.png) | 当前角色形象基准，由 Koma-1-v1.png 归档，参考伞帽、长发、凝胶裙体与整体配色。 |
| 透明底立绘 | [portrait-transparent.png](characters/lutie/extra/portrait-transparent.png) | 角色补充素材，供概念前端与背景、HUD 分层组合。 |
| UI 概念稿 | [Koma-6-v1.png](references/game-hud/Koma-6-v1.png) | 公共 UI 概念参考，展示生态观察舱、角色与边缘 HUD 的完整画面关系。 |
| 生态观察舱背景 | [Koma-1-v1 (1).png](<references/game-hud/Koma-1-v1 (1).png>) | 公共环境素材，用于承载角色、光效与后续界面。 |

主立绘与透明底补充登记在 [char.json](characters/lutie/char.json)，UI 概念稿与公共背景登记在 [references.json](references/references.json)。在 Koma「角色 → 露缇」中查看人物素材，在「参考 → game-hud」中查看 UI 与场景素材。

完整画面可先看 UI 概念稿，再分别查看背景和透明底立绘，按「背景 → 角色 → 独立 HUD 与反馈」理解画面分层。概念图中的文字、数值和控件细节属于示意。

原有主立绘、蓝光参考与根目录两张旧图已从当前资料中移除，归档于 `_archive/lutie-art-20261116/`。完整人设原文与绘图 TAG 保持现有内容。

## 运行网页游戏

仓库同时维护 Standalone 网页版和运行在 [Koma Stage](https://github.com/hasheeper/koma-stage) 上的作品包。当前作品包版本为 `0.5.0`，使用 `@koma/protocol` `0.5.22`。[文档索引](docs/README.md) · [双仓集成路线图](docs/hosted/integration-roadmap.md)

在仓库根目录执行 `npm ci` 和 `npm run dev`，打开开发服务器显示的地址即可进入游戏。空间工作台位于同一地址的 `/design-studio/`，调音台位于 `/design-studio/sound/`。执行 `npm run build` 可生成供静态托管的 `dist/` 与 Koma Stage 作品包 `dist-koma/`。[历史运行与核验记录](docs/archive/pre-llm-baseline.md#运行与核验)

[多周目试玩](prototype/?preview=v3-showcase)从第八周目第四年「暖流经过」的地图开始，沿用档案样本里的信物、星图和留影。确认进场或完成本季观测时会显示 Agent，随后进入对白或切季演出。试玩进度保存在当前页面，刷新可回到同一个起点。

`npm test` 检查玩法规则。执行 `npm run build` 后运行 `npm run smoke`，可检查 V3 生产页面的切页、进场、Agent 交接和试玩复位。

## 实机截图

2026 年 12 月 8 日的 MAP 同机位实机对照记录了新版布局和旧版材质。[当前 MAP 基线图](refs/in-game/pre-llm-map-comparison.jpg)

下表是 2026 年 11 月 18 日的网页原型截图（`225c908`）。概念稿与场景素材保存在 `references/game-hud/`。

| 界面 | 截图 |
| --- | --- |
| MAP · 设施空间视图 | [map.png](refs/in-game/map.png) |
| 设置 · 默认音频页 | [settings.png](refs/in-game/settings.png) |
| 生态观察舱 · 主界面 | [observation-chamber.png](refs/in-game/observation-chamber.png) |

## 画面应传达什么

观察舱是一个温柔、通透、可以长时间停留的空间。参考《深海迷航》的水下基地与沉浸式观察感，同时保留露缇带来的治愈、安静与生命温度。

- **角色与空间**：中央保留充足的水光空间，让露缇成为视觉焦点；HUD 沿观察窗边缘自然分布。
- **材质**：流体玻璃、凝胶膜、水滴与悬浮光环，结合轻微折射、水波焦散和细腻光丝。
- **色彩**：环境以深海青蓝为底，露缇以薄荷青荧光呼应，少量琥珀与暖白点出温度和以太能量。
- **信息密度**：围绕照料、互动、感官切换与成长记录保留必要反馈，避免厚重面板和密集数据遮挡观察。

当前设计对象是游戏内的空间化 HUD。完整功能意象与视觉要求统一维护在 [HUD 设计资料](lore/game-hud.md)。

## 从哪里继续阅读

| 想了解的内容 | 资料 |
| --- | --- |
| 游戏设计、当前基线、LLM 规格及归档 | [项目文档索引](docs/README.md) |
| 当前主界面的目标与设计要求 | [lore/game-hud.md](lore/game-hud.md) |
| 露缇的人设、非人感官、行为与生命周期 | [characters/lutie/profile.md](characters/lutie/profile.md) |
| 诺瓦大陆、诺伦斯、以太与研究设施背景 | [lore/world.md](lore/world.md) |
| 当前角色简介、主立绘引用与绘图 TAG | [characters/lutie/char.json](characters/lutie/char.json) |
| 原始混合设定稿 | [3-光与水的孩子.txt](3-光与水的孩子.txt) |

本 README 提供项目总览与素材入口；角色、世界与 HUD 的细节分别以对应专题原文为依据。

Koma 中可从「企划集 → 设定」阅读本 README 和设计文档，从「角色 → 露缇」查看当前人设图与透明底补充，从「参考 → game-hud」查看 UI 概念与公共场景背景。外部 Agent 协作画板时，查阅 Koma 在企划根目录生成的 `PROTOCOL.md`。
