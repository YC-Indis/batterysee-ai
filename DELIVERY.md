# 甲方交付与使用指南

## 一、你（开发方）怎么交给甲方

### 方式 A：GitHub（推荐）

1. 在 GitHub 创建/使用仓库：`https://github.com/YC-Indis/battery-overseas-ai`
2. 推送前确认 **不要** 提交：
   - `server/.env`（含密钥）
   - `node_modules/`
   - `server/.venv/`
   - `server/data/`（本地数据库）
3. 推送代码后，把仓库地址和本文档发给甲方

### 方式 B：ZIP 打包

打包整个项目文件夹，但 **排除**：

- `node_modules/`
- `server/.venv/`
- `server/data/`
- `server/.env`
- `dist/`

保留 `server/.env.example` 作为配置模板。

---

## 二、甲方 Mac 电脑本地使用（逐步操作）

### 前置条件（只需装一次）

甲方 Mac 需安装：

1. **Node.js 18+**  
   下载：https://nodejs.org/  
   终端验证：`node -v` 和 `npm -v`

2. **Python 3.10+**  
   Mac 通常自带，或从 https://www.python.org 安装  
   终端验证：`python3 --version`

3. **Git**（若从 GitHub 克隆）  
   终端验证：`git --version`

### 第一次启动

打开 **终端（Terminal）**，依次执行：

```bash
# 1. 克隆项目（把 URL 换成你的仓库地址）
git clone https://github.com/YC-Indis/battery-overseas-ai.git
cd battery-overseas-ai

# 2. 赋予启动脚本执行权限（只需一次）
chmod +x start-dev.sh stop-dev.sh status-dev.sh

# 3. 创建配置文件
cp server/.env.example server/.env

# 4. 编辑 .env，填入 DeepSeek Key（可用文本编辑器打开 server/.env）
#    DEEPSEEK_API_KEY=sk-xxxxxxxx

# 5. 安装前端依赖（只需一次）
npm install

# 6. 一键启动并打开浏览器
./start-dev.sh --open
```

浏览器会自动打开：**http://127.0.0.1:5173**

### 日常使用

```bash
cd battery-overseas-ai
./start-dev.sh --open    # 启动
./stop-dev.sh            # 停止
./status-dev.sh          # 查看 API / 前端是否在跑
```

### 甲方需要自己填的配置

| 位置 | 内容 |
|------|------|
| `server/.env` | DeepSeek API Key（或在「系统设置」页填写） |
| 内容检索页 | YouTube / X / TikTok / Facebook 的 RapidAPI Key |

RapidAPI Key 在 [rapidapi.com](https://rapidapi.com) 注册后，订阅对应接口即可获得。

### 核心使用流程

1. **内容检索** → 填 4 平台 Key → 配置检索条目（地区+类别+关键词）→ 立即采集  
2. 采集在**后台运行**，可切换其他页面  
3. 采集结果在本页下方表格查看  
4. **风险预警** → 查看 AI 自动定级结果  
5. **系统设置** → 配置 DeepSeek、AI 记忆偏好  

---

## 三、甲方 Windows 电脑（备选）

```powershell
git clone https://github.com/YC-Indis/battery-overseas-ai.git
cd battery-overseas-ai
copy server\.env.example server\.env
npm install
.\start-dev.ps1 -OpenBrowser
```

---

## 四、云端部署（可选）

若甲方有海外 VPS，可用 Docker 一条命令部署，详见 `deploy/README.md`：

```bash
cp server/.env.example server/.env
docker compose up -d --build
```

访问：**http://服务器IP:8080**

---

## 五、常见问题

| 问题 | 解决 |
|------|------|
| `permission denied: ./start-dev.sh` | 执行 `chmod +x start-dev.sh` |
| 页面显示 API 未连接 | 运行 `./start-dev.sh --restart` |
| 采集无结果 | 检查 RapidAPI Key 是否有效；检索词可试英文 |
| Mac 上 Python 找不到 | 用 `python3` 代替 `python`（脚本已用 python3） |

技术支持：API 文档 http://127.0.0.1:8000/docs
