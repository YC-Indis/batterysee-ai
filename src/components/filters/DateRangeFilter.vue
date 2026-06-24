<script setup lang="ts">
import { computed } from 'vue';
import { useStore } from '../../store/dashboard';
import { useI18n } from '../../i18n';

const { state, setQuickRange } = useStore();
const { t } = useI18n();

const options = computed(() => [
  { label: t('filters.all'), value: null as 7 | 14 | 30 | null },
  { label: t('filters.last7'), value: 7 as const },
  { label: t('filters.last14'), value: 14 as const },
  { label: t('filters.last30'), value: 30 as const },
]);

function active(v: 7 | 14 | 30 | null) {
  return state.filters.quickRange === v && !state.filters.dateRange;
}
</script>

<template>
  <div class="filter-group">
    <span class="filter-label">{{ t('filters.time') }}</span>
    <div class="filter-btns">
      <button
        v-for="opt in options"
        :key="String(opt.value)"
        class="filter-btn"
        :class="{ active: active(opt.value) }"
        @click="setQuickRange(opt.value)"
      >{{ opt.label }}</button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
}
.filter-label {
  font-size: 12px;
  color: var(--color-text-secondary);
  white-space: nowrap;
}
.filter-btns {
  display: flex;
  gap: 4px;
  background: var(--color-bg-page);
  border-radius: 6px;
  padding: 2px;
  border: 1px solid var(--color-border);
}
.filter-btn {
  padding: 4px 10px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s;
  &:hover { color: var(--color-text-primary); }
  &.active {
    background: var(--color-primary);
    color: #fff;
  }
}
</style>
