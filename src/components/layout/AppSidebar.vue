<script setup lang="ts">
import { computed } from 'vue';
import { NAV_ITEMS, type PageId } from '../../types/navigation';
import { useI18n } from '../../i18n';

const props = defineProps<{
  currentPage: PageId;
}>();

const emit = defineEmits<{
  navigate: [page: PageId];
}>();

const { t, locale, setLocale } = useI18n();

const groupedItems = computed(() => {
  const groups: Array<{ title?: string; items: typeof NAV_ITEMS }> = [];

  for (const item of NAV_ITEMS) {
    const groupTitle = item.group ? t(`navGroup.${item.group}`) : undefined;
    const last = groups[groups.length - 1];
    if (!last || last.title !== groupTitle) {
      groups.push({ title: groupTitle, items: [item] });
    } else {
      last.items.push(item);
    }
  }

  return groups;
});

function toggleLocale() {
  setLocale(locale.value === 'zh' ? 'en' : 'zh');
}
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar__brand">
      <div class="sidebar__logo" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 2L28 9v14L16 30 4 23V9L16 2z" fill="url(#logo-grad)" />
          <path d="M12 10h8l-1 12h-6L12 10z" fill="#fff" fill-opacity="0.95"/>
          <defs>
            <linearGradient id="logo-grad" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
              <stop stop-color="#5B9FED"/>
              <stop offset="1" stop-color="#2563EB"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
      <span class="sidebar__name">BatterySee AI</span>
    </div>

    <nav class="sidebar__nav">
      <template v-for="(group, gi) in groupedItems" :key="gi">
        <div class="sidebar__group-block">
          <div v-if="group.title" class="sidebar__group-title">{{ group.title }}</div>
          <button
            v-for="item in group.items"
            :key="item.id"
            class="sidebar__item"
            :class="{ active: currentPage === item.id }"
            @click="emit('navigate', item.id)"
          >
            <span class="sidebar__item-icon">{{ item.icon }}</span>
            <span class="sidebar__item-label">{{ t(`nav.${item.id}`) }}</span>
          </button>
        </div>
      </template>
    </nav>

    <div class="sidebar__footer">
      <button type="button" class="sidebar__lang" :title="t('lang.switch')" @click="toggleLocale">
        <span class="sidebar__lang-icon">🌐</span>
        <span>{{ locale === 'zh' ? t('lang.en') : t('lang.zh') }}</span>
      </button>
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
    gap: 12px;
    padding: 20px 16px;
    border-bottom: 1px solid var(--color-border);
  }

  &__logo {
    width: 32px;
    height: 32px;
    flex-shrink: 0;

    svg {
      width: 100%;
      height: 100%;
      display: block;
    }
  }

  &__name {
    font-size: 15px;
    font-weight: 700;
    color: var(--color-text-primary);
    letter-spacing: -0.02em;
  }

  &__nav {
    flex: 1;
    overflow-y: auto;
    padding: 8px 10px 12px;
  }

  &__group-title {
    font-size: 11px;
    font-weight: 600;
    color: var(--color-text-placeholder);
    letter-spacing: 0.02em;
    padding: 14px 10px 6px;

    &:first-child {
      padding-top: 6px;
    }
  }

  &__group-block + &__group-block {
    margin-top: 6px;
    padding-top: 10px;
    border-top: 1px solid var(--color-border);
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
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__lang {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 8px 10px;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    background: var(--color-bg-page);
    font-size: 12px;
    color: var(--color-text-secondary);
    cursor: pointer;
    transition: all 0.15s;

    &:hover {
      border-color: var(--color-primary);
      color: var(--color-primary);
    }
  }

  &__lang-icon {
    font-size: 14px;
  }

  &__version {
    font-size: 11px;
    color: var(--color-text-placeholder);
    text-align: center;
  }
}
</style>
