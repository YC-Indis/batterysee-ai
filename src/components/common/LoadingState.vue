<script setup lang="ts">
import { useI18n } from '../../i18n';

const { t } = useI18n();
</script>

<template>
  <div class="loading-state">
    <div class="loading-spinner" />
    <div class="loading-state__text">{{ t('common.loading') }}</div>
  </div>
</template>

<style scoped lang="scss">
.loading-state {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  margin: 0 auto 8px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-state__text {
  font-size: 12px;
  color: var(--color-text-secondary);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
