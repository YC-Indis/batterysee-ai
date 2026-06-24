<script setup lang="ts">
import { useStore } from '../../store/dashboard';
import { useI18n } from '../../i18n';

const { state, allPlatforms, togglePlatform } = useStore();
const { t } = useI18n();

const platformColors: Record<string, string> = {
  YouTube: '#ff0000',
  TikTok: '#00f2ea',
  X: '#1d9bf0',
  Google: '#4285f4',
  LinkedIn: '#0a66c2',
};
</script>

<template>
  <div class="filter-group">
    <span class="filter-label">{{ t('filters.platform') }}</span>
    <div class="platform-list">
      <button
        v-for="p in allPlatforms"
        :key="p"
        class="platform-chip"
        :class="{ active: state.filters.platforms.size === 0 || state.filters.platforms.has(p) }"
        :style="{ '--chip-color': platformColors[p] }"
        @click="togglePlatform(p)"
      >
        <span class="dot"></span>{{ p }}
      </button>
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
.platform-list {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.platform-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-text-secondary);
  font-size: 12px;
  border-radius: 14px;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: all 0.15s;
  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--chip-color);
    opacity: 0.5;
    flex-shrink: 0;
  }
  &:hover {
    color: var(--color-text-primary);
    border-color: var(--chip-color);
  }
  &.active {
    color: var(--color-text-primary);
    border-color: var(--chip-color);
    background: color-mix(in srgb, var(--chip-color) 8%, white);
    .dot { opacity: 1; }
  }
}
</style>
