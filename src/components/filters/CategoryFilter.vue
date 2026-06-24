<script setup lang="ts">
import { ref, computed } from 'vue';
import { useStore } from '../../store/dashboard';
import { useI18n } from '../../i18n';
import { categoryDisplayLabel } from '../../i18n/display';

const { state, allCategories, toggleCategory } = useStore();
const { t } = useI18n();
const open = ref(false);

function toggle() { open.value = !open.value; }

function isActive(c: string) {
  return state.filters.categories.size === 0 || state.filters.categories.has(c);
}

const triggerLabel = computed(() => {
  const n = state.filters.categories.size;
  if (n === 0) return t('filters.all');
  if (n === 1) return categoryDisplayLabel([...state.filters.categories][0]);
  return t('common.results', { n });
});
</script>

<template>
  <div class="filter-group">
    <span class="filter-label">{{ t('filters.category') }}</span>
    <div class="dropdown">
      <button class="dropdown-trigger" @click="toggle">
        {{ triggerLabel }}
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none">
          <path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
      <div v-if="open" class="dropdown-menu" @click.stop>
        <button
          v-for="c in allCategories"
          :key="c"
          class="dropdown-item"
          :class="{ active: isActive(c) }"
          @click="toggleCategory(c)"
        >
          <span class="check">{{ isActive(c) ? '✓' : '' }}</span>{{ categoryDisplayLabel(c) }}
        </button>
      </div>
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
.dropdown {
  position: relative;
}
.dropdown-trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-text-primary);
  font-size: 12px;
  border-radius: 6px;
  cursor: pointer;
  min-width: 100px;
  &:hover { border-color: var(--color-primary); }
}
.dropdown-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  min-width: 180px;
  max-height: 280px;
  overflow-y: auto;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 4px 0;
  z-index: 100;
  box-shadow: var(--shadow-md);
}
.dropdown-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 6px 12px;
  border: none;
  background: transparent;
  color: var(--color-text-primary);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
  &:hover { background: var(--color-bg-hover); }
  &.active .check { color: var(--color-primary); }
  .check { width: 14px; color: transparent; }
}
</style>
