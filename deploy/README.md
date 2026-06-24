# BatterySee 部署说明

## Docker（海外 VPS 推荐）

```bash
cp server/.env.example server/.env   # 填入 DEEPSEEK_API_KEY
docker compose up -d --build
```

| 端口 | 服务 |
|------|------|
| 8080 | Vue 驾驶舱 |
| 8000 | FastAPI |

访问：**http://服务器IP:8080**

## 架构

- **前端**：Vue 3 + Vite
- **后端**：FastAPI + SQLite（`server/data/battery.db`）
- **采集**：后端直调 RapidAPI（YouTube / X / TikTok / Facebook），无需 n8n

## 环境变量（server/.env）

| 变量 | 说明 |
|------|------|
| DEEPSEEK_API_KEY | DeepSeek 对话与风险定级 |
| RAPIDAPI_KEY | 可选，预填 4 平台 Key |
| DATA_API_KEY | 内部 API 鉴权，默认 dev-local-key-change-me |

平台 RapidAPI Key 也可在驾驶舱「内容检索」页分别填写。

## 故障排查

| 现象 | 处理 |
|------|------|
| 驾驶舱打不开 | `docker compose ps` 确认 web/api 均为 Up |
| 采集无数据 | 检查 RapidAPI Key；海外 VPS 无需代理 |
| LLM 无响应 | 系统设置或 .env 中配置 DeepSeek Key |
