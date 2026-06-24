# BatterySee AI

电池行业海外社媒舆情监测驾驶舱。

🌐 **在线演示**：http://124.156.203.234:8080/

**甲方交付文档 → [DELIVERY.md](./DELIVERY.md)**（GitHub 克隆、Mac/Windows 启动、配置说明）

## 快速启动

### macOS

```bash
chmod +x start-dev.sh stop-dev.sh status-dev.sh
cp server/.env.example server/.env
npm install
./start-dev.sh --open
```

### Windows

```powershell
copy server\.env.example server\.env
npm install
.\start-dev.ps1 -OpenBrowser
```

驾驶舱：**http://127.0.0.1:5173**

## 技术栈

- 前端：Vue 3 + TypeScript + Vite
- 后端：FastAPI + SQLite
- 采集：RapidAPI 四平台直采（YouTube / X / TikTok / LinkedIn）
- AI：DeepSeek（对话 RAG + 风险定级）

## Docker 部署

```bash
cp server/.env.example server/.env
docker compose up -d --build
```

详见 [deploy/README.md](./deploy/README.md)

## GitHub

https://github.com/YC-Indis/batterysee-ai
