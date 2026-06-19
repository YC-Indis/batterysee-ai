<script setup lang="ts">
import { useStore } from '../../store/dashboard';
const { state, setQuickRange } = useStore();
const options: Array<{ label: string; value: 7 | 14 | 30 | null }> = [
  { label: '全部', value: null },
  { label: '近7天', value: 7 },
  { label: '近14天', value: 14 },
  { label: '近30天', value: 30 },
];
function active(v: 7 | 14 | 30 | null) {
  return state.filters.quickRange === v && !state.filters.dateRange;
}
</script>

<template>
  <div class="filter-group">
    <span class="filter-label">时间</span>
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
