# 数据 API 规范（替代飞书）

n8n 工作流 **WF1 数据采集** 的最后一环：HTTP 请求节点调用本 API，不再写飞书。

## 端点

### `POST /api/v1/posts/ingest`

批量写入/更新帖子（按 `link` 去重 upsert）。

**Headers**
```
Authorization: Bearer ${DATA_API_KEY}
Content-Type: application/json
```

**Body**
```json
{
  "batch": "2026-06-19 #001",
  "platform": "YouTube",
  "posts": [
    {
      "platform": "YouTube",
      "title": "...",
      "link": "https://youtube.com/watch?v=xxx",
      "author": "Channel",
      "category": "矿产材料",
      "published_at": "2026-06-18T12:00:00Z",
      "metrics": { "views": 1000 }
    }
  ]
}
```

**Response**
```json
{ "inserted": 5, "updated": 0, "batch": "2026-06-19 #001" }
```

### `GET /api/v1/posts`

前端驾驶舱读取（替代 `unifiedPosts.json` 静态 import）。

Query: `platform`, `category`, `since`, `limit`, `offset`

### `POST /api/v1/knowledge/sync`

可选：触发知识库增量同步（后续 RAG 阶段）。

---

## 与旧 n8n（飞书版）的对应关系

| 旧节点 | 新方案 |
|---------|--------|
| Manual Trigger | n8n **手动触发** 或 **Schedule** |
| HTTP RapidAPI × N | n8n **HTTP Request** 节点 |
| Code Format | n8n **Code** 节点 |
| Merge + Dedup | n8n **Merge** + **Code** |
| Feishu Write | **POST /api/v1/posts/ingest** |

工作流文件：`n8n/battery-wf1-youtube-v4.json`

---

## 部署建议（SaaS 前期）

| 组件 | 推荐 |
|------|------|
| 数据库 | PostgreSQL（Supabase 免费层 / 自建 VPS） |
| API | FastAPI，单容器 |
| 采集 | n8n 本地或 VPS（http://localhost:5678） |
| 前端 | 静态构建 + Nginx |
