# BatterySee API 说明

后端入口：`server/main.py`，默认 `http://127.0.0.1:8000`。

在线文档：**http://127.0.0.1:8000/docs**

## 核心接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /health | 健康检查 |
| GET | /api/v1/diagnostics | 连接自检 |
| GET/PUT | /api/v1/settings | DeepSeek 与平台 Key |
| POST | /api/v1/collect/start | 后台采集（推荐） |
| GET | /api/v1/collect/jobs/{id} | 查询采集任务 |
| GET/PUT | /api/v1/search-presets | 检索条目记忆 |
| GET | /api/v1/posts | 帖文列表 |
| POST | /api/v1/llm/chat | DeepSeek 对话（RAG） |
| GET | /api/v1/risk/alerts | 风险预警 |

## 数据

- SQLite：`server/data/battery.db`
- 帖文表 `posts`、检索预设 `search_presets`、采集任务 `collect_jobs`、风险 `risk_alerts`

## 鉴权

`POST /api/v1/posts/ingest` 需 Header `X-API-Key`（与 `DATA_API_KEY` 一致）。其余接口本地开发默认开放。
