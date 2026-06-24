<script setup lang="ts">
import { ref } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import { pageSubtitle, pageTitle, useI18n } from '../i18n';
import { regionLabel } from '../i18n/display';

const { t } = useI18n();

/** 按传播方向拟定的人设（前端演示；后续可接地区/语言维度） */
const PERSONA_DIRECTIONS = [
  {
    id: 'ev-owner',
    platforms: ['YouTube', 'X', 'TikTok'],
    regions: ['北美', '欧洲', '东南亚'],
  },
  {
    id: 'biz-energy',
    platforms: ['LinkedIn', 'YouTube', 'X'],
    regions: ['北美', '欧洲', '拉美'],
  },
  {
    id: 'ridehail',
    platforms: ['TikTok', 'X', 'LinkedIn'],
    regions: ['东南亚', '拉美', '中东'],
  },
  {
    id: 'family-buyer',
    platforms: ['YouTube', 'TikTok', 'LinkedIn'],
    regions: ['北美', '欧洲', '大洋洲'],
  },
  {
    id: 'esg-corp',
    platforms: ['LinkedIn', 'X', 'YouTube'],
    regions: ['欧洲', '北美', '中东'],
  },
  {
    id: 'outdoor-power',
    platforms: ['TikTok', 'YouTube', 'LinkedIn'],
    regions: ['北美', '大洋洲', '东南亚'],
  },
] as const;

const selectedTopic = ref(t('account.defaultTopic'));
const matchedIds = ref<string[]>([]);

function personaName(id: string) {
  return t(`account.personas.${id}.name`);
}

function personaDesc(id: string) {
  return t(`account.personas.${id}.desc`);
}

function formatRegions(regions: readonly string[]) {
  return regions.map(r => regionLabel(r)).join(' / ');
}

function autoMatch() {
  const topic = selectedTopic.value.toLowerCase();
  matchedIds.value = PERSONA_DIRECTIONS
    .filter(p => {
      if (/储能|bess|电力|峰谷|工厂|园区/.test(topic)) return p.id === 'biz-energy' || p.id === 'esg-corp';
      if (/网约车|营运|司机|出租车/.test(topic)) return p.id === 'ridehail';
      if (/家庭|购车|suv|首购/.test(topic)) return p.id === 'family-buyer';
      if (/户外|便携|露营|离网/.test(topic)) return p.id === 'outdoor-power';
      if (/续航|充电|车主|ev/.test(topic)) return p.id === 'ev-owner';
      return p.id === 'biz-energy' || p.id === 'ev-owner';
    })
    .map(p => p.id);
}
</script>

<template>
  <div class="page">
    <PageHeader
      :title="pageTitle('account-distribution')"
      :subtitle="pageSubtitle('account-distribution')"
    />
    <FlowStrip active="account-distribution" />

    <div class="topic-row">
      <label>{{ t('account.topicLabel') }}</label>
      <input v-model="selectedTopic" class="topic-input" />
      <button class="btn-primary" @click="autoMatch">{{ t('account.autoMatch') }}</button>
    </div>

    <div class="layout">
      <div class="account-list">
        <h3>{{ t('account.personaTitle') }}</h3>
        <p class="hint">{{ t('account.personaHint') }}</p>
        <div
          v-for="acc in PERSONA_DIRECTIONS"
          :key="acc.id"
          class="account-card"
          :class="{ matched: matchedIds.includes(acc.id) }"
        >
          <div class="account-card__head">
            <span class="name">{{ personaName(acc.id) }}</span>
            <span v-if="matchedIds.includes(acc.id)" class="match-tag">✓</span>
          </div>
          <div class="account-card__persona">{{ personaDesc(acc.id) }}</div>
          <div class="account-card__platforms">
            <span v-for="p in acc.platforms" :key="p">{{ p }}</span>
          </div>
          <div class="account-card__audience">{{ t('account.regions') }}：{{ formatRegions(acc.regions) }}</div>
        </div>
      </div>

      <div class="match-panel">
        <h3>{{ t('account.matchedTitle') }}</h3>
        <div v-if="!matchedIds.length" class="panel-empty">
          {{ t('account.matchedEmpty') }}
        </div>
        <div v-else class="match-result">
          <p class="summary">{{ selectedTopic }} · {{ t('common.results', { n: matchedIds.length }) }}</p>
          <ul>
            <li v-for="id in matchedIds" :key="id">
              {{ personaName(id) }}
              → {{ PERSONA_DIRECTIONS.find(a => a.id === id)?.platforms.join(' / ') }}
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.topic-row {
  display: flex; align-items: center; gap: 12px; margin-bottom: 20px; flex-wrap: wrap;
  label { font-size: 12px; color: var(--color-text-secondary); }
}

.topic-input {
  flex: 1; min-width: 200px; padding: 10px 14px;
  border: 1px solid var(--color-border); border-radius: 8px; font-size: 13px;
}

.btn-primary {
  padding: 10px 18px; border: none; background: var(--color-primary);
  color: #fff; border-radius: 8px; font-size: 13px; cursor: pointer;
}

.layout { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

.account-list, .match-panel {
  background: #fff; border: 1px solid var(--color-border);
  border-radius: var(--radius-md); padding: 20px; box-shadow: var(--shadow-sm);
  h3 { font-size: 15px; margin: 0 0 8px; }
}

.hint { font-size: 12px; color: var(--color-text-secondary); margin: 0 0 14px; }

.account-card {
  padding: 14px; border: 1px solid var(--color-border-light); border-radius: 8px; margin-bottom: 10px;
  &.matched { border-color: var(--color-primary); background: rgba(74, 144, 217, 0.04); }
  &__head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
  &__persona { font-size: 12px; color: var(--color-text-secondary); margin-bottom: 8px; line-height: 1.5; }
  &__platforms span {
    font-size: 11px; padding: 2px 8px; background: var(--color-bg-page); border-radius: 4px; margin-right: 4px;
  }
  &__audience { font-size: 11px; color: var(--color-text-placeholder); margin-top: 8px; }
}

.name { font-weight: 600; font-size: 14px; }
.match-tag { font-size: 10px; padding: 2px 8px; background: var(--color-primary); color: #fff; border-radius: 10px; }

.panel-empty {
  padding: 40px 20px; text-align: center; font-size: 13px; color: var(--color-text-placeholder);
  border: 1px dashed var(--color-border); border-radius: 8px;
}

.match-result {
  .summary { font-size: 13px; margin: 0 0 12px; }
  ul { margin: 0 0 16px; padding-left: 20px; font-size: 13px; line-height: 1.8; }
}

@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; }
}
</style>
