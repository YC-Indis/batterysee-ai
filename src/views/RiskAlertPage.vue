<script setup lang="ts">
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import StatCards from '../components/layout/StatCards.vue';
import { demoRiskCategories } from '../mock/cockpitDemo';

const statCards = [
  { label: 'L1 紧急', value: 0, sub: '1h 脚本 / 24h 上线' },
  { label: 'L2 重大', value: 0, sub: '24-48h 响应' },
  { label: 'L3 热点', value: 0, sub: '24-48h 跟进' },
  { label: 'L4 常态', value: 0, sub: '周排期' },
];

const levelColors = ['#ef4444', '#f97316', '#eab308', '#6b7280'];
</script>

<template>
  <div class="page">
    <PageHeader
      title="风险预警 · 舆情分级监测"
      subtitle="看板型模块 · 安全事件 / 政策变化 / 行业争议（演示骨架，后续迭代）"
    />
    <FlowStrip active="风险预警" />

    <StatCards :items="statCards" />

    <div class="risk-grid">
      <div
        v-for="cat in demoRiskCategories"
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
        <h3>预警事件列表</h3>
        <span class="badge">演示 · 暂无真实告警</span>
      </div>
      <div class="alert-empty">
        <p>当监测到 Battery Fire、Recall、Policy Change 等关键词时将在此展示。</p>
        <p class="sub">数据来源：检索帖文 + 关键词规则 + AI 定级（待接入）</p>
      </div>
    </div>

    <div class="level-legend">
      <span v-for="(lv, i) in ['L1 紧急', 'L2 重大', 'L3 热点', 'L4 常态']" :key="lv" class="level-tag" :style="{ borderColor: levelColors[i], color: levelColors[i] }">{{ lv }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.risk-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}

.risk-card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-top: 3px solid var(--accent);
  border-radius: var(--radius-md);
  padding: 16px;
  text-align: center;
  box-shadow: var(--shadow-sm);

  &__count {
    font-size: 32px;
    font-weight: 700;
    color: var(--accent);
    line-height: 1;
  }

  &__label {
    font-size: 12px;
    font-weight: 600;
    margin-top: 8px;
    color: var(--color-text-primary);
  }

  &__zh {
    font-size: 11px;
    color: var(--color-text-secondary);
    margin-top: 4px;
  }
}

.alert-panel {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  margin-bottom: 16px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    h3 { font-size: 15px; margin: 0; }
  }
}

.badge {
  font-size: 11px;
  padding: 4px 10px;
  background: var(--color-bg-page);
  border-radius: 12px;
  color: var(--color-text-secondary);
}

.alert-empty {
  text-align: center;
  padding: 48px 24px;
  border: 1px dashed var(--color-border);
  border-radius: 8px;
  color: var(--color-text-secondary);
  font-size: 13px;

  .sub { font-size: 12px; color: var(--color-text-placeholder); margin-top: 8px; }
}

.level-legend {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.level-tag {
  font-size: 11px;
  padding: 4px 12px;
  border: 1px solid;
  border-radius: 12px;
  background: #fff;
}

@media (max-width: 900px) {
  .risk-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
