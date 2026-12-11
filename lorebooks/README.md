# 编辑与挂载世界书

每本书是一个含 `book.json` 的目录。书单按 `order` 排列，主书居首。用 Obsidian 打开本目录即可编辑。新增文件夹、移动笔记会改变下一轮装配台的目录。给笔记一个稳定的 `id`，移动或重命名后 GM 仍能使用同一引用。省略标题时使用文件名。

| 要写什么 | 在哪里写 |
| --- | --- |
| 书名、身份、默认启用状态 | 在书根的 `book.json` 填 `bookId`、`name`、`scope`（`primary` 或 `auxiliary`）。可选 `enabled` 与 `order`。 |
| 固定设定 | Markdown 正文会作为完整段落发送。Frontmatter 的 `slot` 选 `world_lore_before` 或 `world_lore_after`。`activation: constant` 表示常驻。 |
| 场地或状态 | 写 `activation: conditional` 和 `match: { place: "dining", cycle: [1, 2] }`。不同键必须同时匹配，同一键的多个可选值命中一个即可。Lutie 提供 `place`、`cycle`、`slice`、`air`。 |
| 动态记忆 | `sourceField` 引用作品向 Writer 公开的投影字段。非空值替换正文的 `{{value}}`；未写占位时，值另起一行接在正文后。列表可用 `separator` 分隔，`itemTemplate` 可引用单项的字段。空项本轮发送 0 字。 |
| 导演点亮 | 写 `activation: gm` 和一句 `when`。任务会带入书 ID、词条 ID、标题与这句触发时机。可用 `reason`、`inactiveReason` 填写给装配台读者看的原因。 |

Frontmatter 使用简单的 YAML 标量、引号、行内映射／列表，也支持缩进的 `match` 键值与列表。多段正文直接写在结束的 `---` 下方。

**在宿主外挂或停用。** 将一本辅助书复制到 `<宿主数据目录>/lorebooks/lutie/<目录名>/`。在其上一级的 `mounts.json` 保存例如 `{"norrens": false}`，可覆盖作品给出的启用状态。移除该键即恢复作品默认值。运行中的 4337 预览直接读取本源码目录。已安装作品读取 `.koma-app/lorebooks/`，开发启动参数 `--lorebooks <目录>` 可指定另一份原稿。

每次执行开始时读取书架，同一次 GM、Writer 和格式修复沿用当时的版本。旧楼层的激活状态和采用正文保留在原轮。未触发静态笔记按对应作品版本回读。[餐厨场地笔记](./habitat/观察舱分区/04%20餐厨/暖灯下的餐桌.md) · [动态低语笔记](./memory/共同经历/这一季的低语.md)
