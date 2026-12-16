# Lutie 事件卡目录

本目录存放由作者构思、经 `GM → Writer` 活演的两类事件卡：

- `fixed/`：**作者固定事件**（世界观切片、设定揭示、信物背景故事）。演完后写入 `profile.seenEventIds`，**同一存档/世界线跨周目永不重复**。
- `incidents/`：**轻度突发事件**（温柔克制的生活小波澜）。演完后写入 `run.seenIncidentIds`，周目内不重复，新周目重洗。

## Frontmatter 字段

| 字段 | 说明 |
| --- | --- |
| `id` | 全局唯一 ID（`fixed-*` 或 `incident-*`） |
| `kind` | `fixed` 或 `incident` |
| `title` | 简短标题（仅 GM 参考） |
| `rooms` | 允许触发的房间列表：`[pool, wetdeck, office, support, living, dining, bedroom]` |
| `cycleRange` | 适用年份区间，如 `[2, 5]` |
| `requireStars` | 可选，要求存活的主星 ID 列表，如 `[water, light]` |
| `requireItemTemplate` | 可选，绑定信物模板 ID（如 `caramel-cup`）；绑定后仅在持有/携带该信物时触发 |
| `air` | 可选，限定工况列表，如 `[mist, tide]` |
| `lore` | 可选，进场后自动点亮给 Writer 的世界书词条列表（格式 `bookId/entryId`，如 `[norrens/mist-sea]`） |
| `trigger` | 可选，专属事件触发器（如 `first_solo`：由引擎按特定里程碑显式路由，不进随机季初抽签） |
| `teaser` | 地图微预告（10～20 字环境/感官迹象，不剧透设定结论） |

正文支持可选小节 `## 现场背景（Writer 可见）`，该小节会经认知过滤直接送入演出侧现场槽位；其余章节（如起因、世界观切面、演出边界）仅作 GM 导演参考。

修改本目录后运行 `npm run build`（或 `node scripts/build-events.ts`）即可重新编译至 `src/game/event-catalog.ts`。
