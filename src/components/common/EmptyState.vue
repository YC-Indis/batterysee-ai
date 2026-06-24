<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '../../i18n';

const props = defineProps<{
  text?: string;
}>();

const { t } = useI18n();
const displayText = computed(() => props.text || t('common.noData'));
</script>

<template>
  <div class="empty-state">
    <div class="empty-state__icon">📭</div>
    <div class="empty-state__text">{{ displayText }}</div>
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
