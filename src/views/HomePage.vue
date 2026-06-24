<script setup lang="ts">
import { computed } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import { COCKPIT_FLOW_IDS, NAV_ITEMS, type PageId } from '../types/navigation';
import { useI18n } from '../i18n';

const emit = defineEmits<{
  navigate: [page: PageId];
}>();

const { t, tList } = useI18n();

const modules = computed(() =>
  COCKPIT_FLOW_IDS.map(id => {
    const nav = NAV_ITEMS.find(n => n.id === id);
    return { id, icon: nav?.icon ?? '📌', name: t(`nav.${id}`) };
  }),
);

const dataNote = computed(() => tList('pages.home.notes'));
</script>

<template>
  <div class="page">
    <PageHeader
      :title="t('pages.home.title')"
      :subtitle="t('pages.home.subtitle')"
    />

    <FlowStrip />

    <div class="module-grid">
      <button
        v-for="mod in modules"
        :key="mod.id"
        class="module-card"
        @click="emit('navigate', mod.id)"
      >
        <span class="module-card__icon">{{ mod.icon }}</span>
        <span class="module-card__name">{{ mod.name }}</span>
        <span class="module-card__hint">{{ t('pages.home.enterModule') }}</span>
      </button>
    </div>

    <div class="info-card">
      <h3>{{ t('pages.home.platformGuide') }}</h3>
      <ul>
        <li v-for="(line, i) in dataNote" :key="i">{{ line }}</li>
      </ul>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page {
  padding: 20px 24px 100px;
  max-width: 1200px;
}

.module-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.module-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 16px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.15s;
  box-shadow: var(--shadow-sm);

  &:hover {
    border-color: var(--color-primary);
    box-shadow: var(--shadow-md);
    transform: translateY(-2px);
  }

  &__icon { font-size: 28px; }
  &__name { font-size: 16px; font-weight: 600; color: var(--color-text-primary); }
  &__hint { font-size: 11px; color: var(--color-text-placeholder); }
}

.info-card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;

  h3 {
    font-size: 14px;
    margin: 0 0 10px;
    color: var(--color-text-primary);
  }

  ul {
    margin: 0;
    padding-left: 18px;
    font-size: 13px;
    color: var(--color-text-secondary);
    line-height: 1.8;
  }
}

@media (max-width: 768px) {
  .module-grid { grid-template-columns: 1fr 1fr; }
}
</style>
