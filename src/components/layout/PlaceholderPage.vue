<script setup lang="ts">
import { computed } from 'vue';
import type { PageId } from '../../types/navigation';
import { PAGE_TITLES, PAGE_PLACEHOLDER } from '../../types/navigation';

const props = defineProps<{
  pageId: PageId;
  description?: string;
}>();

const displayDesc = computed(
  () =>
    props.description ||
    PAGE_PLACEHOLDER[props.pageId] ||
    '该模块正在开发中，敬请期待。当前可先使用「趋势雷达」查看舆情数据。'
);
</script>

<template>
  <div class="placeholder">
    <div class="placeholder__icon">🚧</div>
    <h2 class="placeholder__title">{{ PAGE_TITLES[pageId] }}</h2>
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
