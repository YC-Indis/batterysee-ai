<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStore } from '../store/dashboard';
import StatCards from '../components/layout/StatCards.vue';
import RightWidgets from '../components/layout/RightWidgets.vue';
import RadarChart from '../components/charts/RadarChart.vue';
import PieChart from '../components/charts/PieChart.vue';
import WordCloud from '../components/charts/WordCloud.vue';
import SentimentTrend from '../components/charts/SentimentTrend.vue';
import HotTopicList from '../components/charts/HotTopicList.vue';
import PostTable from '../components/details/PostTable.vue';
import PostDetailModal from '../components/details/PostDetailModal.vue';
import DateRangeFilter from '../components/filters/DateRangeFilter.vue';
import PlatformFilter from '../components/filters/PlatformFilter.vue';
import CategoryFilter from '../components/filters/CategoryFilter.vue';
import SearchBox from '../components/filters/SearchBox.vue';
import type { TagCategory } from '../types/trendRadar';
import { chatLlm } from '../api/llm';

const {
  state,
  filteredPosts,
  platformStats,
  topPosts,
  wordCloudData,
  resetFilters,
  setQuickRange,
  loadPosts,
} = useStore();

const topicInput = ref('');
const showDetails = ref(true);
const reportLoading = ref(false);
const reportText = ref('');
const quickDays = [7, 14, 30] as const;

const loading = computed(() => state.loading);
const empty = computed(() => !state.loading && !state.error && filteredPosts.value.length === 0);

const platformColors: Record<string, string> = {
  YouTube: '#ff0000',
  Facebook: '#1877f2',
  TikTok: '#000000',
  X: '#1d9bf0',
  Google: '#4285f4',
  LinkedIn: '#0a66c2',
};

function calcEngagement(p: (typeof filteredPosts.value)[number]): number {
  const m = p.metrics;
  return (m.views || 0) + (m.likes || 0) + (m.comments || 0) + (m.shares || 0) + (m.reposts || 0) + (m.replies || 0) + (m.quotes || 0);
}

const statCards = computed(() => {
  const count = filteredPosts.value.length;
  const ps = platformStats.value;
  const total = count || 1;
  const bars = Object.entries(ps)
    .filter(([, v]) => v.count > 0)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 3)
    .map(([name, v]) => ({
      name,
      percent: Math.round((v.count / total) * 1000) / 10,
      color: platformColors[name] || '#999',
    }));

  const fiveDim = fiveDimScores.value;
  const composite = fiveDim.length
    ? Math.round(fiveDim.reduce((s, d) => s + d.value, 0) / fiveDim.length)
    : 0;

  return [
    {
      label: '监测帖文数（当前周期）',
      value: count,
      sub: '基于当前监测数据库中与电池行业相关的动态',
    },
    {
      label: '平台分布',
      value: bars[0]?.name || '—',
      sub: bars.length ? `Top 平台占比 ${bars[0]?.percent}%` : '暂无数据',
      bars,
    },
    {
      label: '综合指数',
      value: `${composite} / 100`,
      sub: '受众 · 传播 · 互动 · 品牌 · 覆盖 五维加权',
    },
  ];
});

const fiveDimScores = computed(() => {
  const posts = filteredPosts.value;
  if (!posts.length) return [];

  let totalViews = 0;
  let totalShares = 0;
  let totalInteraction = 0;
  let totalEngagement = 0;
  const platforms = new Set<string>();

  for (const p of posts) {
    const m = p.metrics;
    totalViews += m.views || 0;
    totalShares += (m.shares || 0) + (m.reposts || 0);
    totalInteraction += (m.likes || 0) + (m.comments || 0) + (m.replies || 0);
    totalEngagement += calcEngagement(p);
    platforms.add(p.platform);
  }

  const n = posts.length;
  const norm = (v: number, scale: number) => Math.min(100, Math.max(0, Math.round(v / n / scale * 100)));

  return [
    { dimension: '受众关注度', value: norm(totalViews, 500), max: 100 },
    { dimension: '内容传播力', value: norm(totalShares, 5), max: 100 },
    { dimension: '用户互动性', value: norm(totalInteraction, 20), max: 100 },
    { dimension: '品牌影响力', value: norm(totalEngagement, 200), max: 100 },
    { dimension: '监测覆盖度', value: Math.round((platforms.size / 4) * 100), max: 100 },
  ];
});

const radarChartData = computed(() => fiveDimScores.value);

const pieChartData = computed(() => {
  const ps = platformStats.value;
  const total = filteredPosts.value.length || 1;
  return Object.entries(ps)
    .filter(([, v]) => v.count > 0)
    .map(([name, v]) => ({
      name,
      value: v.count,
      percentage: Math.round((v.count / total) * 1000) / 10,
      color: platformColors[name] || '#999',
    }));
});

const wordCloudChartData = computed(() =>
  wordCloudData.value.map(w => ({
    text: w.name,
    weight: w.value,
    category: (w.category === '电池技术' || w.category === '储能系统' ? 'content' : 'audience') as TagCategory,
  }))
);

const sentimentTrendData = computed(() => {
  const map: Record<string, { date: string; count: number }> = {};
  for (const p of filteredPosts.value) {
    if (!p.publishedAt) continue;
    const day = p.publishedAt.slice(0, 10);
    if (!map[day]) map[day] = { date: day, count: 0 };
    map[day].count++;
  }
  return Object.values(map)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => ({
      date: d.date,
      positive: Math.round(d.count * 0.4),
      negative: Math.round(d.count * 0.2),
      neutral: Math.round(d.count * 0.4),
    }));
});

const hotTopicsData = computed(() => {
  const top = topPosts.value;
  const maxEngagement = top[0] ? calcEngagement(top[0]) : 1;
  return top.map((p, i) => {
    const eng = calcEngagement(p);
    return {
      rank: i + 1,
      topic: p.title.length > 40 ? p.title.slice(0, 40) + '…' : p.title,
      volume: eng,
      changePercent: Math.round((eng / maxEngagement) * 100),
      sentimentBreakdown: { positive: 60, negative: 20, neutral: 20 },
    };
  });
});

function isQuickActive(days: 7 | 14 | 30) {
  return state.filters.quickRange === days && !state.filters.dateRange;
}

async function generateReport() {
  reportLoading.value = true;
  reportText.value = '';

  const topic = topicInput.value.trim() || '电池行业海外舆情';
  const dims = fiveDimScores.value;
  const topPlatform = statCards.value[1]?.bars?.[0]?.name || '多平台';

  try {
    reportText.value = await chatLlm(
      'report',
      `请撰写「${topic}」的趋势分析报告，结合以下监测数据。`,
      {
        page: '趋势雷达',
        topic,
        stats: {
          postCount: filteredPosts.value.length,
          topPlatform,
          composite: statCards.value[2]?.value,
          fiveDim: dims,
        },
        posts: filteredPosts.value.slice(0, 10).map(p => ({
          platform: p.platform,
          title: p.title.slice(0, 120),
          author: p.author,
        })),
      },
    );
  } catch (e) {
    reportText.value = '生成失败：' + (e instanceof Error ? e.message : '未知错误');
  } finally {
    reportLoading.value = false;
  }
}
</script>

<template>
  <div class="trend-page">
    <div class="trend-page__header">
      <h1 class="page-title">趋势雷达 · 五维社媒分析</h1>
      <div class="header-actions">
        <button class="refresh-btn" :disabled="state.loading" @click="loadPosts()">
          {{ state.loading ? '加载中…' : '刷新数据' }}
        </button>
        <span class="sync-badge" :class="{ error: !!state.error, loading: state.loading }">
          <span class="dot"></span>
          <template v-if="state.loading">正在加载…</template>
          <template v-else-if="state.error">API 未连接</template>
          <template v-else>已加载 {{ state.posts.length }} 条 · n8n WF1</template>
        </span>
      </div>
    </div>

    <div v-if="state.error" class="api-error">
      {{ state.error }}
    </div>

    <StatCards :items="statCards" />

    <div class="trend-page__main">
      <div class="trend-page__workspace">
        <div class="control-panel">
          <div class="control-section">
            <label class="control-label">分析周期</label>
            <div class="pill-group">
              <button
                v-for="d in quickDays"
                :key="d"
                class="pill"
                :class="{ active: isQuickActive(d) }"
                @click="setQuickRange(d)"
              >{{ d }} 天</button>
            </div>
          </div>

          <div class="control-section">
            <label class="control-label">监测特定话题（可选）</label>
            <input
              v-model="topicInput"
              class="topic-input"
              placeholder="例如：固态电池 · 续航焦虑 · 锂价波动"
            />
          </div>

          <button class="generate-btn" :disabled="reportLoading" @click="generateReport">
            <span v-if="reportLoading" class="spinner"></span>
            <span v-else>✨</span>
            {{ reportLoading ? 'AI 分析中…' : '生成雷达分析报告' }}
          </button>

          <div class="radar-wrap">
            <RadarChart
              :data="radarChartData"
              title="五维雷达图"
              :loading="loading"
              :empty="empty"
            />
          </div>
        </div>

        <div class="report-panel">
          <div class="report-panel__header">
            <h3>AI 趋势分析报告</h3>
            <span v-if="reportLoading" class="report-status">AI 正在分析…</span>
            <span v-else-if="reportText" class="report-status done">分析完成</span>
          </div>

          <div class="metric-row">
            <div v-for="d in fiveDimScores" :key="d.dimension" class="metric-chip">
              <span class="metric-val">{{ d.value }}</span>
              <span class="metric-name">{{ d.dimension }}</span>
            </div>
          </div>

          <div class="report-body">
            <div v-if="reportLoading" class="report-placeholder">
              <div class="report-loading-bar"></div>
              <p>正在结合雷达数据与话题输入生成报告…</p>
            </div>
            <pre v-else-if="reportText" class="report-text">{{ reportText }}</pre>
            <div v-else class="report-placeholder">
              <p>点击「生成雷达分析报告」，DeepSeek 将基于当前筛选数据输出趋势解读。</p>
            </div>
          </div>
        </div>
      </div>

      <RightWidgets />
    </div>

    <div class="filter-bar">
      <DateRangeFilter />
      <PlatformFilter />
      <CategoryFilter />
      <SearchBox />
      <button class="reset-btn" @click="resetFilters">重置</button>
      <span class="filter-count">{{ filteredPosts.length }} 条结果</span>
    </div>

    <div class="wordcloud-section">
      <WordCloud :data="wordCloudChartData" :loading="loading" :empty="empty" />
    </div>

    <button class="details-toggle" @click="showDetails = !showDetails">
      {{ showDetails ? '收起更多图表 ▲' : '展开更多图表 ▼' }}
    </button>

    <div v-if="showDetails" class="details-section">
      <div class="details-row details-row--2">
        <PieChart :data="pieChartData" :loading="loading" :empty="empty" />
        <SentimentTrend :data="sentimentTrendData" :loading="loading" :empty="empty" />
      </div>
      <div class="details-row details-row--2">
        <HotTopicList :data="hotTopicsData" :loading="loading" :empty="empty" />
        <div class="dashboard-card table-card placeholder-card">
          <div class="dashboard-card__title">数据明细</div>
          <div class="dashboard-card__body">
            <PostTable />
          </div>
        </div>
      </div>
    </div>

    <PostDetailModal />
  </div>
</template>

<style scoped lang="scss">
.trend-page {
  padding: 20px 24px 100px;
  max-width: 1600px;
}

.trend-page__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.refresh-btn {
  padding: 4px 12px;
  font-size: 12px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: #fff;
  cursor: pointer;
  &:hover:not(:disabled) { border-color: var(--color-primary); color: var(--color-primary); }
  &:disabled { opacity: 0.6; cursor: not-allowed; }
}

.api-error {
  margin-bottom: 12px;
  padding: 10px 14px;
  font-size: 13px;
  color: #b45309;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 8px;
  code { font-size: 12px; }
}

.sync-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-success);

  &.loading { color: var(--color-text-secondary); .dot { background: #999; } }
  &.error { color: #dc2626; .dot { background: #dc2626; } }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--color-success);
  }
}

.trend-page__main {
  display: flex;
  gap: 0;
  margin-bottom: 16px;
}

.trend-page__workspace {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  min-width: 0;
}

.control-panel {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.control-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-label {
  font-size: 12px;
  color: var(--color-text-secondary);
  font-weight: 500;
}

.pill-group {
  display: flex;
  gap: 6px;
}

.pill {
  padding: 6px 14px;
  border: 1px solid var(--color-border);
  background: #fff;
  border-radius: 16px;
  font-size: 12px;
  color: var(--color-text-regular);
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    border-color: var(--color-primary);
  }

  &.active {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: #fff;
  }
}

.topic-input {
  padding: 10px 14px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s;

  &:focus {
    border-color: var(--color-primary);
    box-shadow: 0 0 0 3px rgba(74, 144, 217, 0.1);
  }
}

.generate-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 20px;
  border: none;
  background: linear-gradient(135deg, #4a90d9, #2563eb);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: opacity 0.15s;

  &:hover:not(:disabled) {
    opacity: 0.92;
  }

  &:disabled {
    opacity: 0.7;
    cursor: wait;
  }
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.radar-wrap {
  flex: 1;
  min-height: 280px;

  :deep(.dashboard-card) {
    box-shadow: none;
    border: 1px solid var(--color-border-light);
    padding: 12px;
    height: 100%;
  }
}

.report-panel {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  min-height: 480px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    h3 {
      font-size: 15px;
      font-weight: 600;
      margin: 0;
      color: var(--color-text-primary);
    }
  }
}

.report-status {
  font-size: 12px;
  color: var(--color-primary);

  &.done {
    color: var(--color-success);
  }
}

.metric-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-border-light);
}

.metric-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 12px;
  background: var(--color-bg-page);
  border-radius: 8px;
  min-width: 72px;

  .metric-val {
    font-size: 20px;
    font-weight: 700;
    color: var(--color-primary);
  }

  .metric-name {
    font-size: 10px;
    color: var(--color-text-secondary);
    margin-top: 2px;
    white-space: nowrap;
  }
}

.report-body {
  flex: 1;
  min-height: 200px;
}

.report-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 180px;
  color: var(--color-text-placeholder);
  font-size: 13px;
  text-align: center;
  padding: 20px;
}

.report-loading-bar {
  width: 120px;
  height: 3px;
  background: var(--color-border);
  border-radius: 2px;
  margin-bottom: 12px;
  overflow: hidden;
  position: relative;

  &::after {
    content: '';
    position: absolute;
    left: -40%;
    width: 40%;
    height: 100%;
    background: var(--color-primary);
    animation: slide 1.2s infinite;
  }
}

@keyframes slide {
  to { left: 100%; }
}

.report-text {
  font-family: inherit;
  font-size: 13px;
  line-height: 1.7;
  color: var(--color-text-regular);
  white-space: pre-wrap;
  margin: 0;
  overflow-y: auto;
  max-height: 360px;
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  flex-wrap: wrap;
  margin-bottom: 12px;

  .filter-count {
    margin-left: auto;
    font-size: 12px;
    color: var(--color-text-secondary);
  }
}

.reset-btn {
  padding: 4px 12px;
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-text-secondary);
  font-size: 12px;
  border-radius: 6px;
  cursor: pointer;

  &:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }
}

.wordcloud-section {
  margin-bottom: 16px;

  :deep(.dashboard-card) {
    min-height: 320px;
  }
}

.details-toggle {
  width: 100%;
  padding: 8px;
  border: 1px dashed var(--color-border);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 12px;
  border-radius: 6px;
  cursor: pointer;
  margin-bottom: 16px;

  &:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }
}

.details-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.details-row {
  display: grid;
  gap: 16px;
  min-height: 340px;

  &--2 {
    grid-template-columns: 1fr 1fr;
  }
}

.table-card {
  min-height: 420px;
  padding: 0;
  overflow: hidden;
}

@media (max-width: 1100px) {
  .trend-page__workspace {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .details-row--2 {
    grid-template-columns: 1fr;
  }

  .trend-page {
    padding: 12px 12px 100px;
  }
}
</style>
