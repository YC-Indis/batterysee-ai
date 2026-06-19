<script setup lang="ts">
import { computed } from 'vue';
import { NAV_ITEMS, type PageId } from '../../types/navigation';

const props = defineProps<{
  currentPage: PageId;
}>();

const emit = defineEmits<{
  navigate: [page: PageId];
}>();

const groupedItems = computed(() => {
  const groups: Array<{ title?: string; items: typeof NAV_ITEMS }> = [];

  for (const item of NAV_ITEMS) {
    const last = groups[groups.length - 1];
    if (!last || last.title !== item.group) {
      groups.push({ title: item.group, items: [item] });
    } else {
      last.items.push(item);
    }
  }

  return groups;
});
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar__brand">
      <span class="sidebar__logo">⚡</span>
      <div class="sidebar__brand-text">
        <span class="sidebar__name">BatterySee AI</span>
        <span class="sidebar__tagline">热点舆情驾驶舱</span>
      </div>
    </div>

    <nav class="sidebar__nav">
      <template v-for="(group, gi) in groupedItems" :key="gi">
        <div v-if="group.title" class="sidebar__group-title">{{ group.title }}</div>
        <button
          v-for="item in group.items"
          :key="item.id"
          class="sidebar__item"
          :class="{ active: currentPage === item.id }"
          @click="emit('navigate', item.id)"
        >
          <span class="sidebar__item-icon">{{ item.icon }}</span>
          <span class="sidebar__item-label">{{ item.label }}</span>
        </button>
      </template>
    </nav>

    <div class="sidebar__footer">
      <span class="sidebar__version">MVP v1.0</span>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.sidebar {
  width: 220px;
  min-width: 220px;
  height: 100%;
  background: #fff;
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;

  &__brand {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 18px 16px;
    border-bottom: 1px solid var(--color-border);
  }

  &__logo {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #4a90d9, #2563eb);
    border-radius: 10px;
    font-size: 18px;
  }

  &__brand-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__name {
    font-size: 15px;
    font-weight: 700;
    color: var(--color-text-primary);
    letter-spacing: -0.02em;
  }

  &__tagline {
    font-size: 11px;
    color: var(--color-text-secondary);
  }

  &__nav {
    flex: 1;
    overflow-y: auto;
    padding: 12px 10px;
  }

  &__group-title {
    font-size: 11px;
    font-weight: 600;
    color: var(--color-text-placeholder);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    padding: 12px 10px 6px;
  }

  &__item {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 12px;
    border: none;
    background: transparent;
    border-radius: 8px;
    cursor: pointer;
    text-align: left;
    color: var(--color-text-regular);
    font-size: 13px;
    transition: all 0.15s ease;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &.active {
      background: rgba(74, 144, 217, 0.1);
      color: var(--color-primary);
      font-weight: 600;
    }
  }

  &__item-icon {
    font-size: 15px;
    width: 20px;
    text-align: center;
    flex-shrink: 0;
  }

  &__footer {
    padding: 12px 16px;
    border-top: 1px solid var(--color-border);
  }

  &__version {
    font-size: 11px;
    color: var(--color-text-placeholder);
  }
}
</style>
