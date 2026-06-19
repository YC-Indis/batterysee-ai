<script setup lang="ts">
import { ref, onMounted } from 'vue';
import type {
  RadarDataPoint,
  ScoreItem,
  PieDataItem,
  WordCloudItem,
  SentimentTrendPoint,
  HotTopicItem,
} from './types/trendRadar';

import AppHeader, { type TimeRange } from './components/layout/AppHeader.vue';
import RadarChart from './components/charts/RadarChart.vue';
import ScoreCards from './components/charts/ScoreCards.vue';
import PieChart from './components/charts/PieChart.vue';
import WordCloud from './components/charts/WordCloud.vue';
import SentimentTrend from './components/charts/SentimentTrend.vue';
import HotTopicList from './components/charts/HotTopicList.vue';

import {
  fetchRadarData,
  fetchScoreCardsData,
  fetchPieData,
  fetchWordCloudData,
  fetchSentimentTrendData,
  fetchHotTopicsData,
} from './api/trendRadar';

// ===== 状态 =====
const timeRange = ref<TimeRange>(14);
const refreshing = ref(false);

const radarLoading = ref(true);
const radarEmpty = ref(false);
const radarData = ref<RadarDataPoint[]>([]);

const scoreLoading = ref(true);
const scoreEmpty = ref(false);
const scoreData = ref<ScoreItem[]>([]);

const pieLoading = ref(true);
const pieEmpty = ref(false);
const pieData = ref<PieDataItem[]>([]);

const wordCloudLoading = ref(true);
const wordCloudEmpty = ref(false);
const wordCloudData = ref<WordCloudItem[]>([]);

const sentimentLoading = ref(true);
const sentimentEmpty = ref(false);
const sentimentData = ref<SentimentTrendPoint[]>([]);

const hotTopicsLoading = ref(true);
const hotTopicsEmpty = ref(false);
const hotTopicsData = ref<HotTopicItem[]>([]);

// ===== 数据加载 =====
async function loadAll() {
  refreshing.value = true;

  const loaders = [
    { fn: fetchRadarData,         loading: radarLoading,        empty: radarEmpty,        data: radarData },
    { fn: fetchScoreCardsData,    loading: scoreLoading,        empty: scoreEmpty,        data: scoreData },
    { fn: fetchPieData,           loading: pieLoading,          empty: pieEmpty,          data: pieData },
    { fn: fetchWordCloudData,     loading: wordCloudLoading,    empty: wordCloudEmpty,    data: wordCloudData },
    { fn: fetchSentimentTrendData, loading: sentimentLoading,   empty: sentimentEmpty,    data: sentimentData },
    { fn: fetchHotTopicsData,     loading: hotTopicsLoading,    empty: hotTopicsEmpty,    data: hotTopicsData },
  ] as const;

  // 重置为 loading
  loaders.forEach((l) => {
    (l.loading as any).value = true;
    (l.empty as any).value = false;
  });

  // 并行加载
  await Promise.all(
    loaders.map(async (l) => {
      try {
        const result = await l.fn();
        (l.data as any).value = result;
        (l.empty as any).value = !result || result.length === 0;
      } catch (e) {
        console.error('数据加载失败', e);
        (l.empty as any).value = true;
      } finally {
        (l.loading as any).value = false;
      }
    })
  );

  refreshing.value = false;
}

function handleRefresh() {
  loadAll();
}

onMounted(() => {
  loadAll();
});
</script>

<template>
  <div class="app">
    <AppHeader
      v-model="timeRange"
      @refresh="handleRefresh"
    />

    <main class="app__main">
      <!-- 顶部三列：雷达图 + AI 评分 + 平台占比 -->
      <div class="app__row app__row--top">
        <div class="app__col app__col--3">
          <RadarChart
            :data="radarData"
            :loading="radarLoading"
            :empty="radarEmpty"
          />
        </div>
        <div class="app__col app__col--3">
          <ScoreCards
            :items="scoreData"
            :loading="scoreLoading"
            :empty="scoreEmpty"
          />
        </div>
        <div class="app__col app__col--3">
          <PieChart
            :data="pieData"
            :loading="pieLoading"
            :empty="pieEmpty"
          />
        </div>
      </div>

      <!-- 中间一整行：词云 -->
      <div class="app__row app__row--middle">
        <div class="app__col app__col--1">
          <WordCloud
            :data="wordCloudData"
            :loading="wordCloudLoading"
            :empty="wordCloudEmpty"
          />
        </div>
      </div>

      <!-- 底部两列：情感趋势 + 热点话题 -->
      <div class="app__row app__row--bottom">
        <div class="app__col app__col--2">
          <SentimentTrend
            :data="sentimentData"
            :loading="sentimentLoading"
            :empty="sentimentEmpty"
          />
        </div>
        <div class="app__col app__col--2">
          <HotTopicList
            :data="hotTopicsData"
            :loading="hotTopicsLoading"
            :empty="hotTopicsEmpty"
          />
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped lang="scss">
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--color-bg-page);

  &__main {
    flex: 1;
    padding: 20px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  &__row {
    display: grid;
    gap: 20px;

    &--top {
      grid-template-columns: repeat(3, 1fr);
    }

    &--middle {
      grid-template-columns: 1fr;
    }

    &--bottom {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  &__col {
    min-height: 380px;

    &--1 { grid-column: span 1; }
    &--2 { grid-column: span 1; }
    &--3 { grid-column: span 1; }
  }
}

// 响应式
@media (max-width: 1200px) {
  .app__row--top {
    grid-template-columns: 1fr;
  }
  .app__row--bottom {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .app__main {
    padding: 12px;
    gap: 12px;
  }
  .app__col {
    min-height: 260px;
  }
}
</style>
