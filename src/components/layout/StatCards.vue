<script setup lang="ts">
export interface StatCardItem {
  label: string;
  value: string | number;
  sub?: string;
  bars?: Array<{ name: string; percent: number; color: string }>;
}

defineProps<{
  items: StatCardItem[];
}>();
</script>

<template>
  <div class="stat-cards">
    <div v-for="(item, i) in items" :key="i" class="stat-card">
      <div class="stat-card__label">{{ item.label }}</div>
      <div class="stat-card__value">{{ item.value }}</div>
      <div v-if="item.sub" class="stat-card__sub">{{ item.sub }}</div>
      <div v-if="item.bars" class="stat-card__bars">
        <div v-for="bar in item.bars" :key="bar.name" class="bar-row">
          <span class="bar-name">{{ bar.name }}</span>
          <div class="bar-track">
            <div class="bar-fill" :style="{ width: bar.percent + '%', background: bar.color }"></div>
          </div>
          <span class="bar-pct">{{ bar.percent }}%</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.stat-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 16px 20px;
  box-shadow: var(--shadow-sm);

  &__label {
    font-size: 12px;
    color: var(--color-text-secondary);
    margin-bottom: 6px;
  }

  &__value {
    font-size: 28px;
    font-weight: 700;
    color: var(--color-text-primary);
    line-height: 1.1;
  }

  &__sub {
    font-size: 11px;
    color: var(--color-text-placeholder);
    margin-top: 6px;
    line-height: 1.4;
  }

  &__bars {
    margin-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
}

.bar-row {
  display: grid;
  grid-template-columns: 72px 1fr 36px;
  align-items: center;
  gap: 8px;
  font-size: 11px;
}

.bar-name {
  color: var(--color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-track {
  height: 6px;
  background: var(--color-border-light);
  border-radius: 3px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.3s ease;
}

.bar-pct {
  text-align: right;
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 900px) {
  .stat-cards {
    grid-template-columns: 1fr;
  }
}
</style>
