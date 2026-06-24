# BatterySee AI · 产品需求文档（PRD）

> 版本：v2.0（倒推） · 2026-06-21  
> 状态：**MVP 已交付**  
> 关联：[MRD](./MRD.md) · [复盘](./RETROSPECTIVE.md)

---

## 1. 产品概述

### 1.1 产品名称

**BatterySee AI** — 电池行业海外社媒舆情监测与内容运营驾驶舱

### 1.2 产品定位

| 维度 | 说明 |
|------|------|
| 目标用户 | 海外运营、舆情监控、内容策划、运营负责人 |
| 核心价值 | 监测 → 分析 → 机会 → 选题 → 生产 → 风险 → 分发，一条工作流 |
| 终端 | Web（桌面优先，响应式兼容平板） |
| 部署 | 本地开发 / Docker（API + Web） |

### 1.3 产品架构（逻辑）

```
┌─────────────┐     RapidAPI      ┌──────────────┐
│ 内容检索页   │ ───────────────► │ FastAPI       │
│ (四平台采集) │                   │ collector.py  │
└─────────────┘                   └──────┬───────┘
                                         │ SQLite
┌─────────────┐     REST API      ┌──────▼───────┐
│ Vue 驾驶舱   │ ◄──────────────► │ posts / jobs  │
│ 10 页面      │     DeepSeek     │ risk / memory │
└─────────────┘                   └──────────────┘
```

---

## 2. 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Vue 3.5 + TypeScript + Vite 8 |
| 图表 | ECharts 5 + echarts-wordcloud |
| 样式 | SCSS，浅色商用管理台 |
| 状态 | Vue reactive（`store/dashboard.ts`、`pageSession.ts`） |
| 国际化 | 自研 i18n（中/英） |
| 后端 | FastAPI + Python 3.10+ |
| 数据库 | SQLite（`server/data/battery.db`） |
| AI | DeepSeek API（对话、报告、定级、选题、脚本） |
| 采集 | RapidAPI：YouTube / X / TikTok / LinkedIn |

### 2.1 项目结构（交付态）

```
battery-overseas-ai/
├── src/                    # Vue 前端
│   ├── views/              # 10 个页面
│   ├── components/         # 图表、筛选、布局、检索面板
│   ├── api/                # REST 封装
│   ├── store/              # dashboard + pageSession
│   ├── i18n/               # 中英文
│   └── mock/               # unifiedPosts.json（演示/种子）
├── server/                 # FastAPI
│   ├── main.py             # 路由入口
│   ├── collector.py        # 四平台采集
│   ├── collect_service.py  # 任务编排
│   └── data/battery.db     # 运行时生成
├── scripts/                # build-frozen-demo.mjs
├── demo.html               # 冻结静态演示
├── start-dev.ps1 / .sh     # 一键启动
├── docker-compose.yml
├── DELIVERY.md             # 甲方交付指南
└── docs/                   # MRD / PRD / 复盘
```

---

## 3. 信息架构与导航

### 3.1 页面清单

| ID | 页面 | 分组 | 说明 |
|----|------|------|------|
| home | 首页 | — | 驾驶舱总览 + 六模块入口 |
| content-search | 内容检索 | 工作流 | 四平台采集 |
| data-library | 内容库 | 工作流 | 帖文 CRUD / 导入导出 |
| settings | 系统设置 | 工作流 | LLM、Key、Memory |
| trend-radar | 趋势雷达 | Battery Social | 核心看板 + AI 报告 |
| content-opportunity | 内容机会 | Battery Social | 词云 → 营销策略 |
| topic-recommendation | 选题推荐 | Battery Social | 分平台选题 |
| content-production | 内容生产 | Battery Social | 脚本生成 |
| risk-alert | 风险预警 | Battery Social | L1–L4 事件 |
| account-distribution | 账号分发 | Battery Social | 人设匹配（演示） |

### 3.2 工作流顺序（FlowStrip）

```
趋势雷达 → 内容机会 → 选题推荐 → 内容生产 → 风险预警 → 账号分发
```

### 3.3 全局组件

- **AppSidebar**：分组导航、语言切换（中/En）
- **ChatBar**：底部 Agent 输入（调用 `/api/v1/llm/chat`，RAG 监测库）
- **FlowStrip**：Battery Social 模块进度条

---

## 4. 数据模型

### 4.1 UnifiedPost（前端 / API）

```typescript
type Platform = 'YouTube' | 'TikTok' | 'X' | 'Google' | 'LinkedIn';

interface UnifiedPost {
  id: string;
  platform: Platform;
  title: string;
  link: string;              // UNIQUE
  author: string;
  publishedAt: string | null;
  category: string;          // 内容选题标签
  region?: string;           // 采集检索地区
  batch: string;             // 批次号
  level?: number;            // 1-4 风险等级
  riskType?: string;
  riskReason?: string;
  metrics: {
    views?, likes?, comments?, shares?, reposts?, replies?, quotes?
  };
}
```

### 4.2 采集平台（运行时）

**COLLECT_PLATFORMS** = `YouTube | X | TikTok | LinkedIn`（无 Facebook）

### 4.3 数据库表（SQLite）

| 表 | 用途 |
|----|------|
| posts | 帖文主表 |
| collect_jobs | 异步采集任务 |
| search_presets | 检索条目记忆 |
| risk_alerts | 风险事件 |
| settings | LLM / API Key 配置 |
| agent_memory | Skills 长期记忆 |

### 4.4 双标签体系（甲方方案）

| 类型 | 状态 |
|------|------|
| 内容选题标签（category） | ✅ 采集行可指定；库内可编辑 |
| 人群标签（Audience） | ⏳ 词云图例预留，数据未全量 |
| 地区标签（region） | ✅ 检索维度 |

---

## 5. 功能需求

### 5.1 功能总表

| 编号 | 模块 | 功能 | 状态 |
|------|------|------|------|
| F-01 | 全局 | 侧栏导航 + 10 页切换 | ✅ |
| F-02 | 全局 | 底部 Agent 对话（RAG） | ✅ |
| F-03 | 全局 | 中英 i18n | ✅ |
| F-04 | 全局 | 连接自检 diagnostics | ✅ |
| F-10 | 内容检索 | 四平台 Key 状态（设置页配置） | ✅ |
| F-11 | 内容检索 | 多行检索：地区+类别+关键词 | ✅ |
| F-12 | 内容检索 | 批量粘贴模式 | ✅ |
| F-13 | 内容检索 | 中文词自动扩展英文 query | ✅ |
| F-14 | 内容检索 | 后台异步采集 + job 轮询 | ✅ |
| F-15 | 内容检索 | 本批结果表（指标+风险等级） | ✅ |
| F-20 | 内容库 | 列表筛选（平台/地区/批次/关键词） | ✅ |
| F-21 | 内容库 | 新增/编辑/删除 | ✅ |
| F-22 | 内容库 | CSV 导入/导出 + 模板 | ✅ |
| F-23 | 内容库 | 批量删除 | ✅ |
| F-30 | 趋势雷达 | 日期/平台/分类/关键词筛选 | ✅ |
| F-31 | 趋势雷达 | 统计卡片（帖文数/平台分布/综合指数） | ✅ |
| F-32 | 趋势雷达 | 五维雷达图 | ✅ |
| F-33 | 趋势雷达 | AI 趋势分析报告（DeepSeek） | ✅ |
| F-34 | 趋势雷达 | 英文热词云（出海规范） | ✅ |
| F-35 | 趋势雷达 | 平台占比饼图 | ✅ |
| F-36 | 趋势雷达 | 情感趋势折线图 | ✅（部分模拟） |
| F-37 | 趋势雷达 | 热点 Top10 + 帖子明细表 | ✅ |
| F-38 | 趋势雷达 | 帖子详情弹窗 | ✅ |
| F-40 | 内容机会 | 词云点击 → AI 营销策略 | ✅ |
| F-41 | 内容机会 | Idea 策略库 | ✅ |
| F-50 | 选题推荐 | 分平台 Tab + AI 选题方案 | ✅ |
| F-60 | 内容生产 | Idea 选择 + 平台 + 脚本生成 | ✅ |
| F-70 | 风险预警 | L1–L4 统计卡片 | ✅ |
| F-71 | 风险预警 | 风险分类卡片 | ✅ |
| F-72 | 风险预警 | 采集后 AI 自动定级 | ✅ |
| F-73 | 风险预警 | 事件列表 + 原帖链接 | ✅ |
| F-80 | 账号分发 | 6 类传播方向人设 | ✅ |
| F-81 | 账号分发 | 选题自动匹配（前端演示） | ✅ |
| F-90 | 系统设置 | 多 LLM 配置档 + 测试 | ✅ |
| F-91 | 系统设置 | RapidAPI 四 Key + 测试 | ✅ |
| F-92 | 系统设置 | Agent Skills / Memory CRUD | ✅ |
| F-100 | 交付 | 一键启停脚本 | ✅ |
| F-101 | 交付 | Docker Compose | ✅ |
| F-102 | 交付 | 冻结静态 demo | ✅ |

### 5.2 待二期功能

| 编号 | 功能 | 优先级 |
|------|------|--------|
| F-110 | 响应 SLA 时间线（脚本 1h / 上线 24h） | P1 |
| F-111 | L1 顶部告警横幅 + 置顶 | P1 |
| F-112 | 200 KOC 真实账号库 | P1 |
| F-113 | 人群标签全量 + 筛选 | P1 |
| F-114 | 真实情感分析 API | P2 |
| F-115 | 图表联动下钻 | P2 |
| F-116 | 定时采集 + 告警推送 | P2 |

---

## 6. 模块详细规格

### 6.1 内容检索

**输入**
- 每平台条数（默认 5）
- 时间范围（天，默认 15）
- 多行：启用开关 | 地区 | 类别 | 检索词
- 目标平台：YouTube / X / TikTok / LinkedIn（全选）

**处理**
- `POST /api/v1/collect/start` 创建后台任务
- 前端轮询 `GET /api/v1/collect/jobs/{id}`
- collector：清洗、去重、删帖过滤、spam 过滤
- 完成后：LLM 批量风险定级

**输出**
- 采集摘要（合计/新增/更新/定级数）
- 本批表格：平台、地区、类别、标题、阅读、点赞、转发、评论、风险、链接

**异常**
- Key 无效：平台级错误信息
- LinkedIn 超时：建议缩短 query 或增大 timeout
- 无结果：提示换英文关键词

### 6.2 趋势雷达

**筛选栏**：时间快捷（7/14/30）| 平台 chips | 分类下拉 | 标题搜索 | 重置

**分析区**
- 左：周期 pills + 话题输入 + 「生成雷达分析报告」+ 雷达图
- 右：AI 报告（五维分数 chips + 纯文本段落）
- 侧栏 Widgets：数据资产 / AI 服务 / 模块说明

**图表区**
- 英文词云 Top60（仅 `[a-z]+`，剔除 CJK/URL/stop words）
- 平台占比环形图
- 情感趋势（正/负/中性）
- 热点 Top10（按互动量）
- 帖子表 + 详情 Modal

**数据源**：`GET /api/v1/posts` + 前端 store 聚合

### 6.3 风险预警

**等级定义**（对齐甲方方案）

| 等级 | 含义 | 视觉 |
|------|------|------|
| L1 | 紧急：安全、重大舆情、政策突发 | 红 |
| L2 | 高：重大合作、投运 | 橙 |
| L3 | 中：行业热点 | 黄 |
| L4 | 低：常态 | 灰 |

**数据**：`GET /api/v1/risk/alerts` + 采集时 LLM 写入

### 6.4 系统设置

- LLM：名称、模型 ID、Base URL、API Key、预设、测试连接
- RapidAPI：四平台独立 Key，测试后显示 ✓
- Memory：多条 Skills 文本，对话时注入

---

## 7. API 规格摘要

基址：`http://127.0.0.1:8000` · 文档：`/docs`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /health | 健康检查 |
| GET | /api/v1/diagnostics | 连接自检 |
| GET/PUT | /api/v1/settings | 配置 |
| POST | /api/v1/collect/start | 启动采集 |
| GET | /api/v1/collect/jobs/{id} | 任务状态 |
| GET | /api/v1/posts | 帖文列表 |
| POST/PUT/DELETE | /api/v1/posts… | CRUD |
| POST | /api/v1/posts/import | CSV 导入 |
| GET | /api/v1/posts/export | CSV 导出 |
| GET | /api/v1/risk/alerts | 风险列表 |
| POST | /api/v1/llm/chat | Agent 对话 |
| POST | /api/v1/llm/test | LLM 测试 |
| POST | /api/v1/keys/test | 平台 Key 测试 |
| GET/POST/PUT/DELETE | /api/v1/memory… | Skills |

完整说明见 `server/API.md`。

---

## 8. 非功能需求

| 类别 | 要求 |
|------|------|
| 性能 | 采集异步，不阻塞 UI；雷达图表 <2s 渲染（千级帖文） |
| 安全 | API Key 仅存本地 DB/.env；ingest 需 X-API-Key |
| 兼容 | Chrome/Edge 最新；Mac + Windows 启动脚本 |
| 部署 | Docker 单命令；端口 8080(Web) / 8000(API) |
| 演示 | demo.html 单文件 ≥1MB，10 页冻结 |
| 出海 | 词云仅英文；Agent 可配置「避免中文口播」等 Skills |

---

## 9. UI/UX 规范

- **主题**：浅色背景 `#F5F7FA`，卡片白底，主色 `#4A90D9`
- **布局**：左侧 220px 侧栏 + 主内容 + 底部 ChatBar
- **表格**：sticky 表头、平台 tag、风险 level tag、分页
- **图表**：ECharts 统一；词云 echarts-wordcloud
- **空/加载**：LoadingState / EmptyState 组件

---

## 10. 已知限制

1. 历史 mock 含 Google/Facebook 帖文，采集与筛选以四平台为准。
2. 部分 Excel 导入中文存在乱码。
3. 情感趋势非全量 NLP 实算。
4. 账号分发无真实发布接口。
5. README/DELIVERY 部分文案待与四平台对齐。

---

## 11. 验收标准

1. `start-dev.ps1 -OpenBrowser` 可启动并打开驾驶舱。
2. 配置 DeepSeek + 至少一个 RapidAPI Key 后可完成采集。
3. 采集帖文可在内容库、趋势雷达、风险预警中可见。
4. AI 趋势报告、选题、脚本至少各成功一次。
5. CSV 导出/import 模板可用。
6. `demo.html` 离线可浏览 10 页。

---

## 12. 附录

### 12.1 甲方 Level SLA（参考）

| 等级 | 脚本时效 | 上线时效 |
|------|----------|----------|
| L1 | 1h | 24h |
| L2 | — | 24–48h |
| L3 | — | 24–48h |
| L4 | — | 周排期 |

### 12.2 文档索引

| 文档 | 路径 |
|------|------|
| 市场需求 | docs/MRD.md |
| 复盘 | docs/RETROSPECTIVE.md |
| 甲方交付 | DELIVERY.md |
| API | server/API.md |
| 部署 | deploy/README.md |

---

**文档版本**：v2.0  
**最后更新**：2026-06-21  
**项目状态**：MVP 已交付，二期见 §5.2
