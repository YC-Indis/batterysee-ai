<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import StatCards from '../components/layout/StatCards.vue';
import { fetchRiskAlerts, type RiskAlert, type RiskSummary } from '../api/risk';
import { demoRiskCategories } from '../mock/cockpitDemo';
import { pageSubtitle, pageTitle, useI18n } from '../i18n';

const { t } = useI18n();

const alerts = ref<RiskAlert[]>([]);
const summary = ref<RiskSummary | null>(null);
const loading = ref(true);
const error = ref('');

const statCards = computed(() => [
  { label: t('risk.l1'), value: summary.value?.L1 ?? 0, sub: t('risk.l1sub') },
  { label: t('risk.l2'), value: summary.value?.L2 ?? 0, sub: t('risk.l2sub') },
  { label: t('risk.l3'), value: summary.value?.L3 ?? 0, sub: t('risk.l3sub') },
  { label: t('risk.l4'), value: summary.value?.L4 ?? 0, sub: t('risk.l4sub') },
]);

const levelColors = ['#ef4444', '#f97316', '#eab308', '#6b7280'];

const levelTags = computed(() => [
  t('risk.l1'),
  t('risk.l2'),
  t('risk.l3'),
  t('risk.l4'),
]);

const categoryCounts = computed(() => {
  const byType = summary.value?.byType ?? {};
  return demoRiskCategories.map(cat => ({
    ...cat,
    count: byType[cat.id] ?? 0,
  }));
});

function levelColor(lv: number) {
  return levelColors[Math.min(Math.max(lv, 1), 4) - 1];
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const data = await fetchRiskAlerts(80);
    alerts.value = data.alerts;
    summary.value = data.summary;
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('common.loadFailed');
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="page">
    <PageHeader
      :title="pageTitle('risk-alert')"
      :subtitle="pageSubtitle('risk-alert')"
    />
    <FlowStrip active="risk-alert" />

    <div class="toolbar">
      <button class="btn-refresh" :disabled="loading" @click="load">{{ loading ? t('common.loading') : t('risk.refresh') }}</button>
      <span v-if="error" class="err">{{ error }}</span>
    </div>

    <StatCards :items="statCards" />

    <div class="risk-grid">
      <div
        v-for="cat in categoryCounts"
        :key="cat.id"
        class="risk-card"
        :style="{ '--accent': cat.color }"
      >
        <div class="risk-card__count">{{ cat.count }}</div>
        <div class="risk-card__label">{{ cat.label }}</div>
        <div class="risk-card__zh">{{ cat.labelZh }}</div>
      </div>
    </div>

    <div class="alert-panel">
      <div class="alert-panel__header">
        <h3>{{ t('risk.eventsTitle') }}</h3>
        <span class="badge">{{ alerts.length ? t('common.results', { n: alerts.length }) : t('risk.empty') }}</span>
      </div>

      <div v-if="!alerts.length" class="alert-empty">
        <p>{{ t('risk.empty') }}</p>
      </div>

      <div v-else class="alert-list">
        <div v-for="a in alerts" :key="a.id" class="alert-item">
          <span class="lv" :style="{ borderColor: levelColor(a.level), color: levelColor(a.level) }">L{{ a.level }}</span>
          <div class="body">
            <div class="title">{{ a.title }}</div>
            <div class="meta">
              {{ a.platform }} · {{ a.region || t('common.dash') }} · {{ a.category }}
              <span v-if="a.riskType"> · {{ a.riskType }}</span>
            </div>
            <div v-if="a.reason" class="reason">{{ a.reason }}</div>
          </div>
          <a :href="a.link" target="_blank" rel="noopener" class="open">{{ t('common.open') }}</a>
        </div>
      </div>
    </div>

    <div class="level-legend">
      <span v-for="(lv, i) in levelTags" :key="lv" class="level-tag" :style="{ borderColor: levelColors[i], color: levelColors[i] }">{{ lv }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.btn-refresh {
  padding: 6px 14px; border: 1px solid var(--color-border); background: #fff;
  border-radius: 6px; font-size: 12px; cursor: pointer;
}
.err { font-size: 12px; color: #dc2626; }

.risk-grid {
  display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 20px;
}

.risk-card {
  background: #fff; border: 1px solid var(--color-border); border-top: 3px solid var(--accent);
  border-radius: var(--radius-md); padding: 16px; text-align: center; box-shadow: var(--shadow-sm);
  &__count { font-size: 32px; font-weight: 700; color: var(--accent); line-height: 1; }
  &__label { font-size: 12px; font-weight: 600; margin-top: 8px; }
  &__zh { font-size: 11px; color: var(--color-text-secondary); margin-top: 4px; }
}

.alert-panel {
  background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md);
  padding: 20px; margin-bottom: 16px;
  &__header {
    display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;
    h3 { font-size: 15px; margin: 0; }
  }
}

.badge {
  font-size: 11px; padding: 4px 10px; background: var(--color-bg-page);
  border-radius: 12px; color: var(--color-text-secondary);
}

.alert-empty {
  text-align: center; padding: 48px 24px; border: 1px dashed var(--color-border);
  border-radius: 8px; color: var(--color-text-secondary); font-size: 13px;
  .sub { font-size: 12px; color: var(--color-text-placeholder); margin-top: 8px; }
}

.alert-list { display: flex; flex-direction: column; gap: 10px; }
.alert-item {
  display: flex; align-items: flex-start; gap: 12px; padding: 12px;
  border: 1px solid var(--color-border-light); border-radius: 8px;
  .lv { font-size: 11px; font-weight: 700; padding: 4px 8px; border: 1px solid; border-radius: 6px; flex: none; }
  .body { flex: 1; min-width: 0; }
  .title { font-size: 13px; font-weight: 500; margin-bottom: 4px; }
  .meta { font-size: 11px; color: var(--color-text-secondary); }
  .reason { font-size: 12px; color: var(--color-text-regular); margin-top: 6px; }
  .open { font-size: 12px; color: var(--color-primary); flex: none; text-decoration: none; }
}

.level-legend { display: flex; gap: 10px; flex-wrap: wrap; }
.level-tag {
  font-size: 11px; padding: 4px 12px; border: 1px solid; border-radius: 12px; background: #fff;
}

@media (max-width: 900px) {
  .risk-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
