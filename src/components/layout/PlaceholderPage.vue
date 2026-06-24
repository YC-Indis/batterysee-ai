<script setup lang="ts">
import { computed } from 'vue';
import type { PageId } from '../../types/navigation';
import { pageTitle, useI18n } from '../../i18n';

const props = defineProps<{
  pageId: PageId;
  description?: string;
}>();

const { t } = useI18n();

const displayTitle = computed(() => pageTitle(props.pageId));
const displayDesc = computed(
  () => props.description || t('nav.placeholderHint'),
);
</script>

<template>
  <div class="placeholder">
    <div class="placeholder__icon">🚧</div>
    <h2 class="placeholder__title">{{ displayTitle }}</h2>
    <p class="placeholder__desc">{{ displayDesc }}</p>
  </div>
</template>

<style scoped lang="scss">
.placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 420px;
  text-align: center;
  padding: 40px;

  &__icon {
    font-size: 48px;
    margin-bottom: 16px;
    opacity: 0.6;
  }

  &__title {
    font-size: 20px;
    font-weight: 600;
    color: var(--color-text-primary);
    margin: 0 0 12px;
  }

  &__desc {
    font-size: 14px;
    color: var(--color-text-secondary);
    max-width: 480px;
    line-height: 1.6;
    margin: 0;
  }
}
</style>
