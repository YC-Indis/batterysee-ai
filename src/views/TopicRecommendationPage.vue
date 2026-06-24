<script setup lang="ts">
import { ref, computed } from 'vue';
import { pageSession } from '../store/pageSession';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import StatCards from '../components/layout/StatCards.vue';
import { demoTopicTitle, demoPlatforms } from '../mock/cockpitDemo';
import { chatLlm } from '../api/llm';
import { buildPostsContext } from '../store/dashboard';
import { pageTitle, useI18n } from '../i18n';

const { t } = useI18n();

const topic = computed({
  get: () => pageSession.topicRecommendation.topic || demoTopicTitle,
  set: v => { pageSession.topicRecommendation.topic = v; },
});
const angle = computed({
  get: () => pageSession.topicRecommendation.angle,
  set: v => { pageSession.topicRecommendation.angle = v; },
});
const previewText = computed({
  get: () => pageSession.topicRecommendation.previewText,
  set: v => { pageSession.topicRecommendation.previewText = v; },
});

const activePlatform = ref<(typeof demoPlatforms)[number]>('TikTok');
const generating = ref(false);

const statCards = computed(() => [
  { label: t('topic.genTopics'), value: 1, sub: t('topic.resultTitle') },
  { label: t('production.idea'), value: 'Solid State', sub: demoTopicTitle },
  { label: t('topic.pickPlatform'), value: '4', sub: demoPlatforms.join(' / ') },
]);

async function generateTopic() {
  generating.value = true;
  pageSession.topicRecommendation.previewText = '';
  try {
    const reply = await chatLlm(
      'topic',
      `为 ${activePlatform.value} 平台生成选题方案。`,
      {
        page: '选题推荐',
        topic: topic.value,
        platform: activePlatform.value,
        angle: angle.value,
        posts: buildPostsContext(8),
      },
    );
    pageSession.topicRecommendation.previewText = reply.content;
  } catch (e) {
    const msg = e instanceof Error ? e.message : t('common.unknownError');
    pageSession.topicRecommendation.previewText = t('topic.genFailed', { msg });
  } finally {
    generating.value = false;
  }
}
</script>

<template>
  <div class="page">
    <PageHeader :title="pageTitle('topic-recommendation')" />
    <FlowStrip active="topic-recommendation" />

    <StatCards :items="statCards" />

    <div class="topic-bar">
      <label>{{ t('production.idea') }}</label>
      <input v-model="topic" class="topic-input" />
    </div>

    <div class="platform-tabs">
      <button
        v-for="p in demoPlatforms"
        :key="p"
        class="tab"
        :class="{ active: activePlatform === p }"
        @click="activePlatform = p"
      >{{ p }}</button>
    </div>

    <div class="split-panel">
      <div class="config-card">
        <h3>{{ activePlatform }} · {{ t('topic.pickPlatform') }}</h3>
        <div class="field">
          <label>{{ t('production.reference') }}</label>
          <textarea v-model="angle" :placeholder="t('production.referencePh')" rows="3" />
        </div>
        <button class="btn-primary" :disabled="generating" @click="generateTopic">
          {{ generating ? t('topic.generating') : t('topic.genTopics') }}
        </button>
      </div>

      <div class="preview-card">
        <h3>{{ t('topic.resultTitle') }}</h3>
        <div v-if="generating" class="preview-empty">{{ t('topic.generating') }} · {{ activePlatform }}</div>
        <pre v-else-if="previewText" class="preview-text">{{ previewText }}</pre>
        <div v-else class="preview-empty">
          {{ t('topic.empty') }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.topic-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  label { font-size: 12px; color: var(--color-text-secondary); white-space: nowrap; }
}

.topic-input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 13px;
}

.platform-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.tab {
  padding: 8px 18px;
  border: 1px solid var(--color-border);
  background: #fff;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  &.active {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: #fff;
  }
}

.split-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.config-card, .preview-card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  min-height: 280px;

  h3 {
    font-size: 15px;
    margin: 0 0 12px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.field {
  margin-bottom: 16px;
  label {
    display: block;
    font-size: 12px;
    color: var(--color-text-secondary);
    margin-bottom: 6px;
  }
  textarea {
    width: 100%;
    padding: 10px;
    border: 1px solid var(--color-border);
    border-radius: 6px;
    font-size: 13px;
    resize: vertical;
  }
}

.btn-primary {
  padding: 10px 20px;
  border: none;
  background: var(--color-primary);
  color: #fff;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  &:disabled { opacity: 0.6; }
}

.preview-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-placeholder);
  border: 1px dashed var(--color-border);
  border-radius: 8px;
  padding: 20px;
}

.preview-text {
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  margin: 0;
  color: var(--color-text-regular);
}

@media (max-width: 900px) {
  .split-panel { grid-template-columns: 1fr; }
}
</style>
