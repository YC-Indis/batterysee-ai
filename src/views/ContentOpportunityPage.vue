<script setup lang="ts">
import { ref, computed } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import WordCloud from '../components/charts/WordCloud.vue';
import { useStore, buildPostsContext } from '../store/dashboard';
import { chatLlm } from '../api/llm';
import type { TagCategory } from '../types/trendRadar';

const { wordCloudData, state } = useStore();

const selectedTag = ref<string | null>(null);
const adoptedIdeas = ref<string[]>([]);
const strategyText = ref('');
const strategyLoading = ref(false);

const loading = computed(() => state.loading);
const empty = computed(() => !state.loading && wordCloudData.value.length === 0);

const wordCloudChartData = computed(() =>
  wordCloudData.value.map(w => ({
    text: w.name,
    weight: w.value,
    category: (w.category === '电池技术' || w.category === '储能系统' ? 'content' : 'audience') as TagCategory,
  }))
);

async function onTagClick(text: string) {
  selectedTag.value = '#' + text;
  strategyLoading.value = true;
  strategyText.value = '';
  try {
    strategyText.value = await chatLlm(
      'opportunity',
      `围绕标签「${text}」输出可落地的海外营销策略。`,
      {
        page: '内容机会',
        tag: text,
        posts: buildPostsContext(8),
      },
    );
  } catch (e) {
    strategyText.value = '生成失败：' + (e instanceof Error ? e.message : '未知错误');
  } finally {
    strategyLoading.value = false;
  }
}

function adoptStrategy() {
  if (selectedTag.value && strategyText.value && !adoptedIdeas.value.includes(selectedTag.value)) {
    adoptedIdeas.value.push(selectedTag.value + ' · ' + strategyText.value.slice(0, 40) + '…');
  }
}
</script>

<template>
  <div class="page">
    <PageHeader
      title="内容机会 · 热点话题识别"
      subtitle="点击词云标签，DeepSeek 实时生成营销策略"
    />
    <FlowStrip active="内容机会" />

    <div class="wordcloud-section">
      <WordCloud
        :data="wordCloudChartData"
        :loading="loading"
        :empty="empty"
        :on-item-click="(item) => onTagClick(item.text)"
      />
    </div>

    <div class="dual-panel">
      <div class="panel-card">
        <h3>AI 营销策略推荐</h3>
        <div v-if="!selectedTag" class="panel-empty">
          点击上方词云任意关键词，DeepSeek 将生成营销策略。
        </div>
        <div v-else-if="strategyLoading" class="panel-empty">AI 正在分析 {{ selectedTag }}…</div>
        <div v-else class="strategy-card">
          <div class="strategy-card__tag">{{ selectedTag }}</div>
          <pre class="strategy-card__text">{{ strategyText }}</pre>
          <button class="btn-primary" @click="adoptStrategy">采纳至 Idea 库</button>
        </div>
        <p class="panel-note">内容由 DeepSeek 基于监测数据库生成，仅供参考。</p>
      </div>

      <div class="panel-card">
        <h3>Idea 策略库 <span class="badge">{{ adoptedIdeas.length }}</span></h3>
        <div v-if="!adoptedIdeas.length" class="panel-empty">
          采纳策略后将显示在此，可流转至「选题推荐」「内容生产」。
        </div>
        <ul v-else class="idea-list">
          <li v-for="idea in adoptedIdeas" :key="idea">{{ idea }}</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.wordcloud-section {
  min-height: 320px;
  margin-bottom: 16px;
  :deep(.dashboard-card) { min-height: 300px; }
}

.dual-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.panel-card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  min-height: 240px;
  display: flex;
  flex-direction: column;

  h3 {
    font-size: 15px;
    margin: 0 0 14px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.badge {
  font-size: 11px;
  padding: 1px 8px;
  background: var(--color-bg-page);
  border-radius: 10px;
  color: var(--color-text-secondary);
  font-weight: 400;
}

.panel-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-placeholder);
  padding: 24px;
  border: 1px dashed var(--color-border);
  border-radius: 8px;
}

.strategy-card {
  flex: 1;

  &__tag {
    display: inline-block;
    padding: 4px 12px;
    background: rgba(74, 144, 217, 0.1);
    color: var(--color-primary);
    border-radius: 6px;
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 12px;
  }

  &__text {
    font-size: 13px;
    line-height: 1.7;
    color: var(--color-text-regular);
    margin: 0 0 16px;
    white-space: pre-wrap;
    font-family: inherit;
  }
}

.btn-primary {
  padding: 8px 16px;
  border: none;
  background: var(--color-primary);
  color: #fff;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}

.panel-note {
  font-size: 11px;
  color: var(--color-text-placeholder);
  margin: 12px 0 0;
}

.idea-list {
  flex: 1;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    padding: 10px 12px;
    border: 1px solid var(--color-border-light);
    border-radius: 6px;
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--color-text-regular);
  }
}

@media (max-width: 900px) {
  .dual-panel { grid-template-columns: 1fr; }
}
</style>
