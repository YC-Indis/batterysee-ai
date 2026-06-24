<script setup lang="ts">
import { ref, computed } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import WordCloud from '../components/charts/WordCloud.vue';
import { useStore, buildPostsContext } from '../store/dashboard';
import { chatLlm } from '../api/llm';
import type { TagCategory } from '../types/trendRadar';
import { pageSession } from '../store/pageSession';
import { pageSubtitle, pageTitle, useI18n } from '../i18n';

const { t } = useI18n();
const { wordCloudData, state } = useStore();

const selectedTag = computed({
  get: () => pageSession.contentOpportunity.selectedTag || null,
  set: v => { pageSession.contentOpportunity.selectedTag = v || ''; },
});
const adoptedIdeas = ref<string[]>([]);
const strategyText = computed({
  get: () => pageSession.contentOpportunity.strategyText,
  set: v => { pageSession.contentOpportunity.strategyText = v; },
});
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
  pageSession.contentOpportunity.strategyText = '';
  try {
    const reply = await chatLlm(
      'opportunity',
      `围绕标签「${text}」输出可落地的海外营销策略。`,
      {
        page: '内容机会',
        tag: text,
        posts: buildPostsContext(8),
      },
    );
    pageSession.contentOpportunity.strategyText = reply.content;
  } catch (e) {
    const msg = e instanceof Error ? e.message : t('common.unknownError');
    pageSession.contentOpportunity.strategyText = t('opportunity.genFailed', { msg });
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
      :title="pageTitle('content-opportunity')"
      :subtitle="pageSubtitle('content-opportunity')"
    />
    <FlowStrip active="content-opportunity" />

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
        <h3>{{ t('opportunity.strategyTitle') }}</h3>
        <div v-if="!selectedTag" class="panel-empty">
          {{ t('opportunity.pickTag') }}
        </div>
        <div v-else-if="strategyLoading" class="panel-empty">{{ t('opportunity.analyzing', { tag: selectedTag }) }}</div>
        <div v-else class="strategy-card">
          <div class="strategy-card__tag">{{ selectedTag }}</div>
          <pre class="strategy-card__text">{{ strategyText }}</pre>
          <button class="btn-primary" @click="adoptStrategy">{{ t('opportunity.adopt') }}</button>
        </div>
        <p class="panel-note">{{ t('opportunity.note') }}</p>
      </div>

      <div class="panel-card">
        <h3>{{ t('opportunity.ideaTitle') }} <span class="badge">{{ adoptedIdeas.length }}</span></h3>
        <div v-if="!adoptedIdeas.length" class="panel-empty">
          {{ t('opportunity.ideaEmpty') }}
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
