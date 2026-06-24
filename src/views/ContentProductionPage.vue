<script setup lang="ts">
import { ref, computed } from 'vue';
import { pageSession } from '../store/pageSession';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import StatCards from '../components/layout/StatCards.vue';
import { demoIdeas } from '../mock/cockpitDemo';
import { chatLlm } from '../api/llm';
import { buildPostsContext } from '../store/dashboard';
import { pageTitle, useI18n } from '../i18n';
import { PRODUCTION_PLATFORMS } from '../constants/platforms';

const { t } = useI18n();

const selectedPlatform = ref('TikTok');
const selectedIdea = ref(demoIdeas[0]?.title || '');
const referenceText = computed({
  get: () => pageSession.contentProduction.referenceText,
  set: v => { pageSession.contentProduction.referenceText = v; },
});
const generating = ref(false);
const previewText = computed({
  get: () => pageSession.contentProduction.previewText,
  set: v => { pageSession.contentProduction.previewText = v; },
});
const platforms = [...PRODUCTION_PLATFORMS];

async function generateScript() {
  generating.value = true;
  pageSession.contentProduction.previewText = '';
  try {
    const reply = await chatLlm(
      'production',
      `为 ${selectedPlatform.value} 生成完整内容脚本。`,
      {
        page: '内容生产',
        platform: selectedPlatform.value,
        idea: selectedIdea.value,
        angle: referenceText.value,
        posts: buildPostsContext(6),
      },
    );
    pageSession.contentProduction.previewText = reply.content;
  } catch (e) {
    const msg = e instanceof Error ? e.message : t('common.unknownError');
    pageSession.contentProduction.previewText = t('production.genFailed', { msg });
  } finally {
    generating.value = false;
  }
}

const statCards = computed(() => [
  { label: t('opportunity.ideaTitle'), value: demoIdeas.length, sub: t('production.idea') },
  { label: t('production.platform'), value: selectedPlatform.value, sub: t('production.preview') },
  { label: t('production.generate'), value: '✓', sub: t('production.previewEmpty').slice(0, 20) },
]);
</script>

<template>
  <div class="page">
    <PageHeader :title="pageTitle('content-production')" />
    <FlowStrip active="content-production" />

    <StatCards :items="statCards" />

    <div class="workspace">
      <div class="col">
        <h3>{{ t('opportunity.ideaTitle') }}</h3>
        <div
          v-for="idea in demoIdeas"
          :key="idea.id"
          class="idea-card"
          :class="{ active: selectedIdea === idea.title }"
          @click="selectedIdea = idea.title"
        >
          <div class="idea-card__title">{{ idea.title }}</div>
          <div class="idea-card__tags">
            <span v-for="p in idea.platforms" :key="p">{{ p }}</span>
          </div>
        </div>
      </div>

      <div class="col">
        <h3>{{ t('production.platform') }}</h3>
        <div class="field">
          <label>{{ t('production.platform') }}</label>
          <div class="pills">
            <button
              v-for="p in platforms"
              :key="p"
              class="pill"
              :class="{ active: selectedPlatform === p }"
              @click="selectedPlatform = p"
            >{{ p }}</button>
          </div>
        </div>
        <div class="field">
          <label>{{ t('production.reference') }}</label>
          <textarea v-model="referenceText" :placeholder="t('production.referencePh')" rows="4" />
        </div>
        <button class="btn-generate" :disabled="generating" @click="generateScript">
          ✨ {{ generating ? t('production.generating') : t('production.generate') }}
        </button>
      </div>

      <div class="col">
        <h3>{{ t('production.preview') }}</h3>
        <div v-if="generating" class="preview-empty">{{ t('production.generating') }} · {{ selectedPlatform }}</div>
        <pre v-else-if="previewText" class="preview-text">{{ previewText }}</pre>
        <div v-else class="preview-empty">
          {{ t('production.previewEmpty') }}
        </div>
        <p class="note">{{ t('opportunity.note') }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.workspace {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.col {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  min-height: 360px;
  display: flex;
  flex-direction: column;

  h3 {
    font-size: 15px;
    margin: 0 0 14px;
    .sub { font-size: 11px; color: var(--color-text-placeholder); font-weight: 400; }
  }
}

.idea-card {
  padding: 12px;
  border: 1px solid var(--color-border-light);
  border-radius: 8px;
  margin-bottom: 10px;
  cursor: pointer;

  &.active {
    border-color: var(--color-primary);
    background: rgba(74, 144, 217, 0.06);
  }

  &__title { font-size: 13px; font-weight: 500; margin-bottom: 8px; }
  &__tags span {
    font-size: 11px;
    padding: 2px 8px;
    background: var(--color-bg-page);
    border-radius: 4px;
    margin-right: 4px;
    color: var(--color-text-secondary);
  }
}

.field { margin-bottom: 14px;
  label { display: block; font-size: 12px; color: var(--color-text-secondary); margin-bottom: 6px; }
  textarea { width: 100%; padding: 8px; border: 1px solid var(--color-border); border-radius: 6px; font-size: 12px; }
}

.pills { display: flex; flex-wrap: wrap; gap: 6px; }
.pill {
  padding: 6px 12px; border: 1px solid var(--color-border); background: #fff; border-radius: 6px; font-size: 12px; cursor: pointer;
  &.active { background: var(--color-primary); color: #fff; border-color: var(--color-primary); }
}

.btn-generate {
  width: 100%;
  padding: 12px;
  border: none;
  background: linear-gradient(135deg, #4a90d9, #2563eb);
  color: #fff;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  margin-top: auto;
  &:disabled { opacity: 0.7; }
}

.preview-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-placeholder);
  border: 1px dashed var(--color-border);
  border-radius: 8px;
  padding: 16px;
}

.preview-text {
  flex: 1;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  margin: 0;
  overflow-y: auto;
}

.note { font-size: 11px; color: var(--color-text-placeholder); margin-top: 10px; }

@media (max-width: 1000px) {
  .workspace { grid-template-columns: 1fr; }
}
</style>
