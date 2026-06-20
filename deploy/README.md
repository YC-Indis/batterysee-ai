# BatterySee 部署说明

## 最低配上云（推荐路径）

| 组件 | 服务 | 说明 |
|------|------|------|
| 数据库 | **Supabase**（已有项目 `wdlikzzeclfbwwwesxcq`） | 免费 PostgreSQL，在 SQL Editor 执行 `supabase/migrations/001_schema.sql` |
| API + 前端 | **一台 VPS** 或 **Render/Fly.io** | 用 Docker 一键启动 |
| 采集 | **n8n** | 与 API 同机或单独 VPS，Webhook 地址填到「系统设置」 |

Supabase **只提供数据库**，不跑 Python/Vue。API 仍需部署在 VPS / PaaS。

### Docker 一键启动（本地或 VPS 相同）

```bash
# 1. 复制环境变量
cp server/.env.example server/.env
# 编辑 server/.env：DEEPSEEK_API_KEY、N8N_WEBHOOK_URL

# 2. 启动（前端 8080 + API 8000，一个命令）
docker compose up -d --build

# 3. 浏览器打开
http://服务器IP:8080
```

上云后用户只访问 **8080**，不会再出现「只开了前端忘开后端」。

### Supabase 连接

在 Supabase Dashboard → Project Settings → Database 复制连接串，写入 `server/.env`：

```
DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres
SUPABASE_PROJECT_REF=wdlikzzeclfbwwwesxcq
```

> 当前版本默认 SQLite；接 Supabase Postgres 需在后续版本切换 `DATABASE_URL`（甲方交付时可作为 Phase 2）。

## n8n 对接

1. 在 n8n 创建 **Webhook** 节点，路径如 `/webhook/battery-wf1`
2. 「系统设置」填入：`http://你的n8n地址/webhook/battery-wf1`
3. 「内容检索」提交任务 → 点击 **开始采集**
4. 或 n8n 定时 GET：`http://api:8000/api/v1/search-jobs/n8n-export?status=pending`

## GitHub 交付甲方

- 仓库不含 `server/.env`（密钥由甲方自行填写）
- 提供 `server/.env.example` 模板
- 甲方 clone 后：`docker compose up -d --build`

## 费用参考

- Supabase 免费层：数据库
- VPS 2C2G：约 ¥40–70/月（跑 docker compose + n8n）
- DeepSeek API：按量计费
- RapidAPI：按订阅
