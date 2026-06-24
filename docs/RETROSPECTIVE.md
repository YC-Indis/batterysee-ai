# BatterySee AI · 项目复盘

> 版本：v1.0 · 2026-06-21  
> 范围：从「趋势雷达 MVP」到「BatterySee AI 驾驶舱」完整交付

---

## 1. 项目概览

| 项 | 内容 |
|---|---|
| 产品名 | BatterySee AI（电池海外社媒舆情监测驾驶舱） |
| 目标用户 | 电池/新能源企业海外运营团队、舆情监控岗、内容策划岗 |
| 交付形态 | Web 驾驶舱 + FastAPI 后端 + 本地/ Docker 部署 + 静态冻结演示 |
| 代码仓库 | https://github.com/YC-Indis/battery-overseas-ai |
| 当前版本 | MVP v1.0 |

**一句话定位**：把「海外社媒采集 → 趋势分析 → 内容机会 → 选题生产 → 风险预警 → 账号分发」串成一条可操作的运营工作流，而不是只做一张看板。

---

## 2. 演进时间线（倒序归纳）

| 阶段 | 形态 | 关键变化 |
|------|------|----------|
| **Phase 0** | 单页趋势雷达 | Vue + mock JSON，深色主题，231 条 Excel 合并数据，筛选 + 图表 + 帖子表 |
| **Phase 1** | 驾驶舱多页 | 首页工作流、6 个 Battery Social 模块、侧栏导航、底部 Agent 对话栏 |
| **Phase 2** | n8n 采集链路 | 工作流编排、检索任务、四/五平台 API 抓取（后废弃） |
| **Phase 3** | 后端直采 Pivot | FastAPI + SQLite；RapidAPI 直调；移除 n8n 依赖 |
| **Phase 4** | 数据闭环 | 内容库 CRUD、CSV 导入导出、采集结果本页展示、批次管理 |
| **Phase 5** | AI 增强 | DeepSeek 趋势报告、选题/脚本生成、采集后自动风险定级 |
| **Phase 6** | 出海规范 | 英文热词云、移除 Facebook、LinkedIn 接入、i18n 中英切换 |
| **Phase 7** | 交付收尾 | 一键启停脚本、Docker、DELIVERY 文档、冻结静态 demo（≥1MB） |

---

## 3. 最终交付清单

### 3.1 前端（10 页面）

| 页面 | 能力 |
|------|------|
| 首页 | 驾驶舱总览 + 工作流入口 |
| 内容检索 | 四平台 Key 自检、多行/批量检索、后台采集、本批结果表 |
| 内容库 | 帖文增删改查、筛选、CSV 导入导出、模板下载 |
| 趋势雷达 | 五维雷达、AI 报告、词云/饼图/情感/热点、帖子明细 |
| 内容机会 | 词云选标签 → AI 营销策略 → Idea 库 |
| 选题推荐 | 分平台选题方案生成 |
| 内容生产 | Idea → 平台 → 脚本预览 |
| 风险预警 | L1–L4 统计、分类卡片、AI 定级事件列表 |
| 账号分发 | 6 类传播方向人设 + 选题匹配（前端演示） |
| 系统设置 | 多 LLM 配置、RapidAPI Key、Agent Skills 长期记忆 |

### 3.2 后端

- FastAPI + SQLite（`server/data/battery.db`）
- RapidAPI 四平台直采：YouTube / X / TikTok / LinkedIn
- 采集任务异步执行（`/collect/start` + job 轮询）
- 帖文 CRUD、批量导入导出、ingest 鉴权接口
- DeepSeek 对话（RAG 检索监测库）+ 采集后风险定级
- 连接自检、Key 测试、检索预设记忆

### 3.3 工程与交付物

| 交付物 | 路径 |
|--------|------|
| 开发启动 | `start-dev.ps1` / `start-dev.sh` |
| 状态/停止 | `status-dev.ps1` / `stop-dev.ps1` |
| Docker | `docker-compose.yml` + `deploy/README.md` |
| 甲方指南 | `DELIVERY.md` |
| API 说明 | `server/API.md` |
| 冻结演示 | `demo.html` / `demo/index.html`（1.16MB，10 页 1:1） |
| 构建脚本 | `node scripts/build-frozen-demo.mjs` |

---

## 4. 架构决策与取舍

### 4.1 做对的事

1. **Pivot 到后端直采**：去掉 n8n 中间层，部署从「3 服务」降到「API + Web」，甲方运维成本明显下降。
2. **SQLite 本地优先**：零外部数据库依赖，Mac/Windows 双击脚本即可跑通，符合 MVP 交付节奏。
3. **工作流页面拆分**：不是一个大 Dashboard，而是按运营动作分页，和甲方《资源运营执行方案》的 Level/响应节奏对齐。
4. **采集与展示解耦**：采集结果先进内容库，趋势雷达读统一 store/API，避免「采完必须切页才能看」。
5. **冻结 demo 单文件**：便于无环境展示，内嵌全量 mock + 截图归档。

### 4.2 已知妥协

| 项 | 现状 | 原因 |
|----|------|------|
| 情感趋势 | 部分仍为规则/模拟比例 | 未接第三方情感 API，控制成本 |
| 账号分发 | 前端人设匹配演示，无真实 200 KOC 库 | 甲方账号数据未提供 |
| 响应 SLA 时间线 | 风险定级有，脚本/上线节点跟踪未做 | P0 砍到「定级 + 列表」，SLA 跟踪留二期 |
| Google 平台 | 历史 mock 有，采集四平台不含 Google | 直采聚焦主社媒，Google 作遗留数据 |
| Facebook | 已移除 | 甲方出海规范 + API 维护成本 |
| 人群标签双维 | 词云图例预留，数据层未全量打标 | 依赖甲方标签体系落地 |

### 4.3 重大 Pivot 记录

```
n8n 工作流采集  ──►  FastAPI collector.py 直采
五平台（含 FB）  ──►  四平台（YT/X/TikTok/LinkedIn）
RockApis LinkedIn ──►  LinkedIntel Post Search
深色单页雷达    ──►  浅色驾驶舱 + 10 页 + Agent 底栏
纯前端 mock     ──►  前后端分离 + SQLite 持久化
```

---

## 5. 数据与质量

- **Mock 基线**：`src/mock/unifiedPosts.json` 约 231 条（含历史 Google/Facebook，运行时过滤）
- **采集清洗**：URL/ spam 过滤、删帖检测、双语 query 扩展、去重（link 唯一）
- **词云规范**：仅英文 token，去 CJK/URL/无意义短词，符合出海展示
- **风险定级**：采集完成后 LLM 批量定级 L1–L4，写入 `level` / `riskType` / `riskReason`

**遗留问题**：
- 部分历史中文标题存在 Excel 导入编码乱码
- LinkedIn 双语 query 偶发 30s 超时（可加大 httpx timeout）
- README / DELIVERY 部分文案仍写 Facebook，需与四平台现状对齐

---

## 6. 团队协作与工具

- 开发：Cursor + Vue 3 + TypeScript + FastAPI
- 设计：浅色商用管理台风格（侧栏 + 卡片 + 表格 + 图表）
- 文档：PRD 初版 → 本次倒推 MRD/PRD/复盘
- 版本：GitHub `YC-Indis/battery-overseas-ai`

---

## 7. 经验总结

### 7.1 产品

- 甲方要的不是「舆情大屏」，而是**能指导动作的工作流**；首页 FlowStrip + 六模块比单页雷达更贴业务。
- **采集可用性**是第一优先级；Key 测试、连接自检、错误信息直出，比精美图表更能建立信任。
- 出海场景下**英文热词 / 英文源帖**是硬需求，不能简单翻译凑合。

### 7.2 工程

- 早期堆 n8n 增加交付面，Pivot 后脚本、docker-compose、文档要同步删干净，否则甲方必踩坑。
- 冻结 demo 必须**全页面 + 全量数据 + 足够体积**，否则演示时被一眼看穿是简版。
- API Key 只存本地 `server/.env` + settings 表，**切勿进 Git**。

### 7.3 若重来一次

1. 第一版就直接定「四平台 + 后端直采 + SQLite」，不走 n8n。
2. 数据模型第一天就加 `region / level / batch`，避免后期内容库补字段。
3. 甲方账号库、人群标签在立项时就要数据样本，否则账号分发只能演示。

---

## 8. 二期建议（未做 / 可选）

| 优先级 | 项 |
|--------|-----|
| P1 | 响应 SLA 时间线（discovered → 脚本 → 上线） |
| P1 | 200 KOC 账号库 + 真实匹配打分 |
| P1 | 真实情感分析 API |
| P2 | 人群 × 内容双标签全量打标 |
| P2 | 多租户 / 云端 PostgreSQL |
| P2 | 定时采集 Cron + 邮件/企微告警 |

---

## 9. 验收对照（自检）

- [x] 四平台采集可跑通（需有效 RapidAPI Key）
- [x] 采集结果持久化 + 内容库管理
- [x] 趋势雷达读真实库 + AI 报告
- [x] 风险预警接 AI 定级
- [x] 内容机会 / 选题 / 生产 AI 链路
- [x] 系统设置（LLM + Key + Memory）
- [x] 一键启动 Mac/Windows + Docker
- [x] 静态冻结 demo 可离线展示
- [ ] 响应 SLA 全流程（二期）
- [ ] 真实 KOC 账号分发（待甲方数据）

---

**复盘结论**：MVP 目标已达成——甲方可在本机完成「配置 → 采集 → 分析 → 内容策划 → 风险查看 → 对外演示」闭环。产品从舆情工具升级为**海外内容运营驾驶舱**；后续价值在数据质量、账号资产与 SLA 执行层加深。
