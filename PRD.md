# 电池海外舆情监控平台 PRD v1.0

> **文档目的**：为后续开发（Cursor 等AI编程工具）接力提供完整、明确的产品需求与技术上下文。本文档基于已交付的 MVP 版本，结合甲方《资源运营执行方案 V1.0》补充完整需求。

---

## 一、项目背景

### 1.1 业务背景
电池/新能源行业企业拓展海外市场，需要建立海外社媒舆论监控能力，实现：
- **舆情早发现**：及时发现海外社媒上与公司/行业相关的讨论
- **趋势可追踪**：量化追踪话题热度、情感倾向、传播趋势
- **响应可分级**：按紧急程度分级响应（Level 1-4），保障时效SLA

### 1.2 参考产品
- **VapeSee AI**（界面布局参考）
- **识微、新浪舆情通、Meltwater、Sprinklr**（功能参考，已调研）

### 1.3 甲方核心文档
- 《资源运营执行方案 V1.0》（12页 PDF，已解析）
  - 双标签体系：人群标签 × 内容选题标签
  - 200个KOC账号分布
  - Level 1-4 舆情响应分级机制
  - 多语言/多平台运营规范

---

## 二、产品定位

| 维度 | 说明 |
|------|------|
| 产品名称 | Battery Overseas AI · 趋势雷达 |
| 用户角色 | 海外运营团队、舆情监控人员、管理层 |
| 核心价值 | 一屏掌握电池行业海外舆情全貌，辅助分级响应决策 |
| 终端形态 | Web 端（桌面优先，响应式兼容平板） |

---

## 三、技术栈与项目结构

### 3.1 技术栈
- **框架**：Vue 3.5 + TypeScript 6 + Vite 8
- **图表**：ECharts 5.6 + echarts-wordcloud 2.1
- **样式**：SCSS（dark theme，深色背景）
- **状态管理**：Vue reactive（轻量store，未用Pinia）
- **构建**：`vue-tsc` 类型检查 + `vite build`
- **Node**：v22.16.0 / npm 10.9.8

### 3.2 项目结构（当前MVP已实现）
```
E:\Battery overseas AI\
├── index.html                      # 标题 "Battery Overseas AI · 趋势雷达"
├── vite.config.ts                  # base: './'（支持file://打开）
├── package.json
├── tsconfig*.json
├── preview-screenshot.png          # UI截图
└── src/
    ├── main.ts                     # 入口
    ├── App.vue                     # 主布局（3行：顶部三列/词云/底部双列+表格）
    ├── style.css                   # 全局样式
    ├── api/
    │   └── trendRadar.ts           # API层（预留，MVP用mock）
    ├── assets/
    │   ├── hero.png
    │   └── vite.svg / vue.svg
    ├── components/
    │   ├── charts/                 # 6个图表组件
    │   │   ├── RadarChart.vue      # 雷达图（分类维度）
    │   │   ├── ScoreCards.vue      # AI评分卡片（平台维度）
    │   │   ├── PieChart.vue        # 平台占比饼图
    │   │   ├── WordCloud.vue       # 关键词云（双标签着色）
    │   │   ├── SentimentTrend.vue  # 情感趋势折线图
    │   │   └── HotTopicList.vue    # 热点Top10排行榜
    │   ├── common/
    │   │   ├── LoadingState.vue
    │   │   └── EmptyState.vue
    │   ├── filters/                # 4个筛选组件
    │   │   ├── DateRangeFilter.vue  # 日期范围（7/14/30天 + 自定义）
    │   │   ├── PlatformFilter.vue   # 平台多选
    │   │   ├── CategoryFilter.vue   # 分类多选
    │   │   └── SearchBox.vue        # 关键词搜索
    │   ├── details/
    │   │   ├── PostTable.vue        # 帖子明细表
    │   │   └── PostDetailModal.vue  # 帖子详情弹窗
    │   └── layout/
    │       └── AppHeader.vue
    ├── mock/
    │   ├── unifiedPosts.json       # 231条真实数据（5 Sheet 合并）
    │   ├── radarData.ts            # （旧mock，已由store计算替代）
    │   ├── scoreCardsData.ts
    │   ├── pieData.ts
    │   ├── wordCloudData.ts
    │   ├── sentimentTrendData.ts
    │   └── hotTopicsData.ts
    ├── store/
    │   └── dashboard.ts            # 全局响应式store（筛选+聚合计算）
    ├── styles/
    │   ├── variables.scss          # 设计token（颜色、间距、圆角）
    │   └── global.scss
    └── types/
        ├── post.ts                 # UnifiedPost / FilterState / Platform
        └── trendRadar.ts           # 图表组件Props类型
```

### 3.3 关键设计约定
- **单文件构建**：`vite-plugin-singlefile` 已配置，产物为单个HTML文件可双击运行
- **深色主题**：`--color-bg-page: #0a0e1a`，所有图表配色需适配深色背景
- **响应式布局**：`>1200px` 三列 / `768-1200px` 单列 / `<768px` 简化
- **图表容器**：使用绝对定位 + `min-height: 0` 防止高度塌陷（已踩过的坑）

---

## 四、数据模型

### 4.1 核心实体：UnifiedPost

```typescript
// src/types/post.ts
export type Platform = 'YouTube' | 'Facebook' | 'TikTok' | 'X' | 'Google';

export interface PostMetrics {
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  reposts?: number;   // X
  replies?: number;   // X
  quotes?: number;    // X
}

export interface UnifiedPost {
  id: string;              // `${platform}_${randomId}`
  platform: Platform;
  title: string;           // ⚠️ 部分中文标题有GBK编码乱码（见已知问题）
  link: string;            // 原帖URL
  author: string;
  publishedAt: string | null;  // ISO 8601
  category: string;        // 内容选题标签（如"矿产材料"、"行业趋势"）
  batch: string;           // 数据批次标识（如 "2026-06-13 #001"）
  metrics: PostMetrics;
}
```

### 4.2 当前数据规模
- **总量**：231 条
- **平台分布**：Google 85 / X 66 / YouTube 31 / Facebook 25 / TikTok 24
- **时间范围**：以 2026-06-19 为基准，向前回溯约7天
- **分类**：6类（矿产材料、行业趋势、电池技术、储能系统、竞品动态、政策法规）
- **⚠️ 缺失平台**：LinkedIn（甲方方案要求覆盖，当前数据中无）

### 4.3 双标签体系（甲方方案核心）

#### 人群标签（Audience Tag）
描述内容的目标受众群体，用于内容分发定位。
| 标签 | 说明 |
|------|------|
| KOL | 行业意见领袖 |
| KOC | 关键消费者（200个核心账号） |
| Professional | 专业受众（技术/投资） |
| General Public | 大众受众 |
| Investor | 投资者群体 |

#### 内容选题标签（Content Tag）
描述内容主题分类。
| 标签 | 当前MVP对应 |
|------|-------------|
| 矿产材料 | ✅ category="矿产材料" |
| 行业趋势 | ✅ category="行业趋势" |
| 电池技术 | ✅ category="电池技术" |
| 储能系统 | ✅ category="储能系统" |
| 竞品动态 | ✅ category="竞品动态" |
| 政策法规 | ✅ category="政策法规" |

> **MVP现状**：仅实现了内容选题标签（单维度），人群标签尚未接入。后续需扩展 `UnifiedPost` 增加 `audienceTag` 字段。

---

## 五、功能需求

### 5.1 功能全景图

```
┌──────────────────────────────────────────────────────┐
│                    顶部导航栏                          │
│  [Logo] Battery Overseas AI · 趋势雷达    [刷新] [设置] │
├──────────────────────────────────────────────────────┤
│                    筛选栏                              │
│  [日期范围▼] [平台▼] [分类▼] [搜索框] [重置]  N条结果   │
├──────────┬──────────┬────────────────────────────────┤
│  雷达图   │ AI评分卡片│        平台占比饼图              │
│ (6维度)  │ (5平台)  │                                │
├──────────┴──────────┴────────────────────────────────┤
│                   关键词云                              │
│           (双标签着色 · 可点击下钻)                       │
├────────────────────────┬──────────────────────────────┤
│    情感趋势折线图        │      热点话题Top10             │
│  (正/负/中性 · 按日)    │   (按互动量排序 · 可点击)       │
├────────────────────────┴──────────────────────────────┤
│                 帖子明细表                              │
│  [平台|标题|作者|日期|互动量|等级]  ← 点击行打开详情弹窗    │
├──────────────────────────────────────────────────────┤
│                 帖子详情弹窗（Modal）                    │
│  标题/作者/平台/时间/链接/互动数据/内容摘要/响应状态         │
└──────────────────────────────────────────────────────┘
```

### 5.2 已实现功能（MVP）

| 编号 | 功能 | 状态 | 说明 |
|------|------|------|------|
| F-01 | 顶部导航栏 | ✅ | Logo + 标题 + 刷新按钮 |
| F-02 | 日期范围筛选 | ✅ | 快捷7/14/30天 + 自定义日期区间 |
| F-03 | 平台多选筛选 | ✅ | 5平台 Toggle 按钮（YouTube/FB/TikTok/X/Google） |
| F-04 | 分类多选筛选 | ✅ | 6类内容标签 下拉多选 |
| F-05 | 关键词搜索 | ✅ | 标题模糊匹配 |
| F-06 | 重置筛选 | ✅ | 一键清空所有筛选条件 |
| F-07 | 雷达图 | ✅ | 6维度（分类），展示各类帖子数量 |
| F-08 | AI评分卡片 | ✅ | 5平台评分（基于互动量归一化）+ 综合评分 |
| F-09 | 平台占比饼图 | ✅ | 环形图，显示各平台帖子数占比 |
| F-10 | 关键词云 | ✅ | 标题分词，按分类着色，Top60 |
| F-11 | 情感趋势折线图 | ✅ | 按日聚合，正/负/中性三线（MVP用模拟比例） |
| F-12 | 热点话题Top10 | ✅ | 按互动量排序，显示排名/标题/互动量/变化% |
| F-13 | 帖子明细表 | ✅ | 分页表格，显示平台/标题/作者/日期/互动量 |
| F-14 | 帖子详情弹窗 | ✅ | 点击行打开，显示完整信息 + 原帖链接跳转 |
| F-15 | Loading/Empty 状态 | ✅ | 所有图表组件支持 |
| F-16 | 响应式布局 | ✅ | 桌面/平板/移动端三档 |

### 5.3 待开发功能（按优先级排序）

#### 🔴 P0 - 核心缺口（甲方方案明确要求）

| 编号 | 功能 | 说明 | 优先级 |
|------|------|------|--------|
| F-20 | **舆情等级标记** | 每条帖子增加 `level: 1\|2\|3\|4` 字段。表格中用颜色标签展示（L1红/L2橙/L3黄/L4灰），支持按等级筛选 | P0 |
| F-21 | **Level 1 紧急告警** | L1级舆情在表格中高亮/置顶，顶部显示告警横幅（"N条紧急舆情待处理"），支持点击跳转 | P0 |
| F-22 | **响应时效监控** | 记录每条帖子的响应节点：`discoveredAt` → `scriptReadyAt`(1h内) → `publishedAt_response`(24h内)。计算是否超时，超时标红 | P0 |
| F-23 | **响应状态跟踪** | 每条帖子增加 `responseStatus: 'pending' \| 'scripting' \| 'publishing' \| 'done'`。表格中显示状态徽章，支持按状态筛选 | P0 |
| F-24 | **LinkedIn 数据接入** | 平台枚举增加 `'LinkedIn'`，PlatformFilter 增加 LinkedIn 按钮，饼图/评分卡片/表格支持 LinkedIn | P0 |

#### 🟡 P1 - 重要增强

| 编号 | 功能 | 说明 | 优先级 |
|------|------|------|--------|
| F-30 | **人群标签筛选** | 新增筛选维度：人群标签多选。表格增加人群标签列。词云支持按"人群×内容"交叉着色 | P1 |
| F-31 | **数据导出** | 表格支持导出当前筛选结果为 CSV/Excel（复用已有 xlsx 依赖） | P1 |
| F-32 | **情感分析真实化** | 当前情感比例是模拟的（40/20/40）。接入真实情感分析（可用简单关键词匹配或调用API） | P1 |
| F-33 | **多语言支持** | 界面中英文切换（i18n）。当前界面全中文，需支持英文（面向海外团队） | P1 |
| F-34 | **数据刷新机制** | 顶部刷新按钮接入实际数据拉取（当前为静态导入）。可先用定时器模拟，后端就绪后接API | P1 |

#### 🟢 P2 - 体验优化

| 编号 | 功能 | 说明 | 优先级 |
|------|------|------|--------|
| F-40 | **图表交互联动** | 点击饼图某平台 → 自动筛选表格为该平台；点击雷达图某维度 → 筛选该分类 | P2 |
| F-41 | **帖子收藏/标记** | 表格行支持星标收藏，收藏的帖子可在顶部快速访问 | P2 |
| F-42 | **时间线视图** | 新增时间线视图切换（表格 ↔ 时间轴），按时间排列帖子卡片 | P2 |
| F-43 | **竞品对比** | 支持选择竞品进行多维对比（提及量、情感、热度） | P2 |
| F-44 | **自定义看板** | 用户可拖拽排列图表位置，保存布局偏好（localStorage） | P2 |

---

## 六、详细功能规格

### 6.1 舆情等级标记（F-20）

#### 数据模型扩展
```typescript
// 在 UnifiedPost 中增加字段
export type SentimentLevel = 1 | 2 | 3 | 4;

export interface UnifiedPost {
  // ... 原有字段
  level: SentimentLevel;           // 舆情等级
  levelReason?: string;            // 定级原因（如"安全事件"、"重大合作"）
}
```

#### 等级判定规则（来自甲方方案）
| 等级 | 触发条件 | 响应时效 | 视觉标识 |
|------|---------|---------|---------|
| L1 紧急 | 安全事件、重大舆情、政策突发 | 1h脚本/24h上线 | 🔴 红色标签 + 闪烁 |
| L2 重大 | 项目签约、投运、重大合作 | 24-48h | 🟠 橙色标签 |
| L3 热点 | 行业相关热点 | 24-48h | 🟡 黄色标签 |
| L4 常态 | 日常规划内容 | 周排期 | ⚪ 灰色标签 |

#### UI 规格
- **表格中**：`Level` 列显示彩色圆点 + "L1/L2/L3/L4" 文字，宽度 80px
- **筛选栏**：新增"等级"筛选下拉（多选），L1 默认选中以突出紧急
- **详情弹窗**：顶部显示等级徽章 + 定级原因
- **默认排序**：L1 优先 → L2 → L3 → L4 → 同级按时间倒序

### 6.2 响应时效监控（F-22）

#### 数据模型扩展
```typescript
export interface ResponseTracking {
  discoveredAt: string;      // 系统发现时间
  scriptDeadline: string;    // 脚本截止时间（discoveredAt + 1h for L1）
  scriptReadyAt?: string;    // 脚本实际完成时间
  publishDeadline: string;   // 上线截止时间（discoveredAt + 24h for L1）
  publishedAtResponse?: string;  // 响应内容实际上线时间
  isOverdue: boolean;        // 是否超时（computed）
}
```

#### UI 规格
- 表格新增"响应状态"列，显示进度条：
  - `🟢 已完成` - 脚本和上线都完成
  - `🔵 进行中` - 脚本完成，待上线
  - `🟡 待处理` - 刚发现，脚本编写中
  - `🔴 超时` - 超过对应等级SLA
- 详情弹窗增加"响应时间线"区块，横向时间轴展示4个节点

### 6.3 人群标签体系（F-30）

#### 数据模型扩展
```typescript
export type AudienceTag = 'KOL' | 'KOC' | 'Professional' | 'General Public' | 'Investor';

export interface UnifiedPost {
  // ... 原有字段
  audienceTags: AudienceTag[];   // 一条帖子可对应多个人群标签
}
```

#### UI 规格
- 筛选栏新增"人群"筛选下拉（多选，在分类筛选右侧）
- 表格新增"人群标签"列，显示为多个小标签（Tag样式）
- 词云着色逻辑改为：
  - `audience` 人群标签 → 蓝色系
  - `content` 内容标签 → 绿色系
  - `region` 地区标签 → 紫色系
- 雷达图可切换维度：内容分类 / 人群分布

---

## 七、UI/UX 规格

### 7.1 设计系统（已在 variables.scss 中定义）

```scss
// 色彩
--color-bg-page: #0a0e1a;        // 页面深色背景
--color-bg-card: #0f172a;        // 卡片背景
--color-bg-card-hover: #1e293b;
--color-border: rgba(255,255,255,0.06);
--text-primary: #f1f5f9;
--text-secondary: #94a3b8;
--text-tertiary: #64748b;

// 平台品牌色
YouTube: #ff0000;
Facebook: #1877f2;
TikTok: #000000;
X: #1d9bf0;
Google: #4285f4;
LinkedIn: #0a66c2;  // 待添加

// 舆情等级色
L1: #ef4444;  // red
L2: #f97316;  // orange
L3: #eab308;  // yellow
L4: #6b7280;  // gray

// 间距/圆角
--radius-sm: 6px;
--radius-md: 10px;
--radius-lg: 16px;
--gap-sm: 8px;
--gap-md: 16px;
--gap-lg: 24px;
```

### 7.2 组件规格

#### 卡片（DashboardCard）
- 背景 `--color-bg-card`，圆角 `--radius-md`
- padding 16px 20px
- 顶部标题栏：16px semibold + 右侧操作区（导出/展开等）
- 内容区：最小高度 280px（表格类 420px）
- 图表容器：`position: relative; width: 100%; height: 100%`

#### 表格（PostTable）
- 列：等级(60px) | 平台(80px) | 标题(flex) | 作者(120px) | 日期(100px) | 互动量(100px) | 响应状态(100px)
- 行高 44px，hover 高亮 `--color-bg-card-hover`
- L1 行左侧 3px 红色边框
- 分页：底部，10/20/50 每页
- 空状态：EmptyState 组件

#### 详情弹窗（PostDetailModal）
- 居中，宽 640px，最大高度 80vh，可滚动
- 顶部：等级徽章 + 平台图标 + 标题
- 中部：作者/时间/链接/互动数据网格
- 底部：响应时间线（待实现）+ 操作按钮（标记处理/打开原帖）

---

## 八、已知问题与技术债

### 8.1 数据编码问题 ⚠️
**问题**：`unifiedPosts.json` 中部分中文标题和分类字段出现 GBK 乱码（如 `"鐭夸骇鏉愭枡"` 应为 `"矿产材料"`）。
**原因**：从 Excel 读取时编码转换不完整（Excel 文件含 emoji 和特殊字符）。
**影响**：关键词云、分类筛选、表格标题显示乱码。
**建议方案**：
1. 用 `iconv-lite` 重新转换 Excel 数据
2. 或从原始 Excel 重新导出为 UTF-8 CSV 后再解析
3. 检查 `xlsx` 库读取时的 `codepage` 参数设置

### 8.2 类型定义重复
**问题**：`src/types/post.ts` 和 `src/types/trendRadar.ts` 各自定义了 `Platform` 类型（值不同）。
- `post.ts`: `'YouTube' | 'Facebook' | 'TikTok' | 'X' | 'Google'`
- `trendRadar.ts`: `'TikTok' | 'X' | 'YouTube' | 'LinkedIn'`
**建议**：统一到 `post.ts`，`trendRadar.ts` 只 import 不重复定义。

### 8.3 Mock 数据冗余
**问题**：`src/mock/` 下既有旧的手写 mock（radarData.ts 等），又有新的 unifiedPosts.json。当前 App.vue 实际只使用 unifiedPosts.json（通过 store 计算），旧 mock 文件未使用但未删除。
**建议**：确认后删除旧 mock 文件，或保留作为单元测试固定数据。

### 8.4 情感分析模拟值
**问题**：情感趋势图的 positive/negative/neutral 比例是硬编码的 40/20/40，不反映真实情感。
**建议**：接入简单情感分析（英文用 AFINN 词典，中文用 SnowNLP 或调用 API）。

### 8.5 API 层未使用
**问题**：`src/api/trendRadar.ts` 已定义但未在组件中使用（MVP 直接用 mock 静态导入）。
**建议**：后端 API 就绪后，将 store 的数据源从 `import dataset` 改为 `api.fetchPosts()`，保持组件层不变。

---

## 九、开发环境与命令

```bash
# 进入项目
cd "E:\Battery overseas AI"

# 安装依赖
npm install

# 开发服务器（127.0.0.1:5173）
npm run dev

# 类型检查 + 生产构建
npm run build

# 预览生产构建
npm run preview
```

### 构建产物
- 默认：`dist/` 目录（多文件，需服务器）
- 单文件：使用 `vite-plugin-singlefile`（已在 devDependencies），构建后生成单个 HTML 文件可双击打开
- 当前的 `base: './'` 配置确保 `file://` 协议下资源路径正确

---

## 十、Git 基线

- **当前提交**：`c6e82a4` - 方案 v4 完成（交互筛选 + 数据表格 + 详情弹窗）
- **分支**：main
- **远程**：未配置远程仓库（本地仓库）

---

## 十一、后续开发建议（给 Cursor 的接力指引）

### 11.1 建议开发顺序

```
第1步：修复数据编码问题（第八章8.1）
       └─ 确保所有中文标题/分类正确显示

第2步：实现 F-20 舆情等级标记
       └─ 扩展 UnifiedPost 类型
       └─ 表格增加等级列 + 筛选
       └─ 默认数据中补充 level 字段（可用规则自动判定）

第3步：实现 F-22/F-23 响应时效监控
       └─ 扩展 ResponseTracking 类型
       └─ 表格增加响应状态列
       └─ 详情弹窗增加时间线

第4步：实现 F-24 LinkedIn 平台支持
       └─ Platform 类型增加 LinkedIn
       └─ PlatformFilter 增加按钮
       └─ 配色表增加 LinkedIn

第5步：实现 F-30 人群标签
       └─ 扩展 UnifiedPost 增加 audienceTags
       └─ 新增 AudienceFilter 组件
       └─ 词云/雷达图支持维度切换

第6步：实现 F-31 数据导出
       └─ 表格增加"导出"按钮
       └─ 使用 xlsx 库导出当前 filteredPosts

第7步：F-32 情感分析真实化
       └─ 接入情感分析库或API
       └─ store 中替换模拟比例

第8步：F-33 多语言（如需）
       └─ 接入 vue-i18n
       └─ 抽取中文字符串到 locale 文件
```

### 11.2 关键约束（请Cursor遵守）
1. **不要改变深色主题色调**，所有新增UI需适配 `#0a0e1a` 背景
2. **不要移除 `base: './'` 配置**，甲方需要双击HTML打开
3. **图表组件统一使用 ECharts**，不要引入其他图表库
4. **状态管理继续用 reactive store 模式**，不要引入 Pinia（除非功能复杂度确实需要）
5. **保持 TypeScript strict 模式**，所有新增代码需通过 `vue-tsc` 类型检查
6. **修改前先读 `src/store/dashboard.ts`**，所有数据聚合逻辑集中在此文件
7. **图表组件 Props 类型**参考 `src/types/trendRadar.ts`，保持接口一致
8. **新增筛选组件**放在 `src/components/filters/`，与现有4个筛选组件风格一致
9. **表格扩展**优先扩展 `PostTable.vue`，不要新建表格组件
10. **所有中文文案**保留中文（面向甲方团队），注释可中可英

### 11.3 数据扩展模板

新增字段时，在 `src/mock/unifiedPosts.json` 中为每条帖子补充：

```json
{
  "id": "YouTube_d9hcc4",
  "platform": "YouTube",
  "title": "...",
  "link": "...",
  "author": "...",
  "publishedAt": "...",
  "category": "矿产材料",
  "batch": "2026-06-13 #001",
  "metrics": { "views": 751 },
  "level": 3,
  "levelReason": "行业热点讨论",
  "audienceTags": ["Professional", "Investor"],
  "responseTracking": {
    "discoveredAt": "2026-06-18T15:00:00Z",
    "scriptDeadline": "2026-06-19T15:00:00Z",
    "scriptReadyAt": null,
    "publishDeadline": "2026-06-19T15:00:00Z",
    "publishedAtResponse": null
  }
}
```

> 等级自动判定规则建议（可后续调整）：
> - 标题含 "safety\|fire\|explode\|recall\|ban\|lawsuit" → L1
> - 标题含 "deal\|partnership\|launch\|contract\|investment" → L2
> - 互动量 > 10000 且不在L1/L2 → L3
> - 其他 → L4

---

## 十二、附录

### 12.1 甲方舆情分级响应SLA表

| 等级 | 响应类型 | 内容类型 | 脚本时效 | 上线时效 | 剪辑形式 | 内容形式 |
|------|---------|---------|---------|---------|---------|---------|
| L1 | 紧急响应 | 安全事件、重大舆情、政策突发 | 1h | 24h | 精剪/粗剪+反反 | 视频/图文 |
| L2 | 重大项目 | 项目签约、投运、重大合作 | - | 24-48h | 精剪 | 视频/图文 |
| L3 | 热点内容 | 行业相关热点 | - | 24-48h | 粗剪+混剪 | 视频/图文 |
| L4 | 常态运营 | 日常规划内容 | - | 周排期 | 混剪+粗剪 | 视频/图文 |

### 12.2 甲方内容规范要点
- **技术规范**：参数准确、数据可追溯、术语统一
- **多语言规范**：符合本地语言习惯、专业表达一致、避免机械翻译
- **内容规范**：信息客观中立、避免夸大宣传、避免误导
- **合规规范**：遵守平台规则、当地法规、避免敏感议题

### 12.3 参考资料链接
- 原始 Excel 数据：`电池热点监控.xlsx`（5 Sheet，231 条）
- 甲方方案 PDF：《资源运营执行方案 V1.0》（12页）
- 项目截图：`preview-screenshot.png` / `preview-screenshot-full.png`
- 交付包：`E:\Battery-Delivery-20250619-v2\`（含单文件HTML）

---

**文档版本**：v1.0
**最后更新**：2026-06-19
**编写者**：代可行（Agent）
**项目状态**：MVP 已交付，待迭代 P0 功能
