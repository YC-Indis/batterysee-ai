<script setup lang="ts">
// 通用 Empty 状态组件

defineProps<{
  text?: string;
}>();
</script>

<template>
  <div class="empty-state">
    <div class="empty-state__icon">📭</div>
    <div class="empty-state__text">{{ text || '暂无数据' }}</div>
  </div>
</template>

<style scoped lang="scss">
.empty-state {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  color: var(--color-text-secondary);

  &__icon {
    font-size: 40px;
    margin-bottom: 8px;
    opacity: 0.5;
  }

  &__text {
    font-size: 13px;
  }
}
</style>
