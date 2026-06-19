<script setup lang="ts">
import { COCKPIT_FLOW } from '../../types/navigation';

defineProps<{
  active?: string;
}>();
</script>

<template>
  <div class="flow-strip">
    <template v-for="(step, i) in COCKPIT_FLOW" :key="step">
      <span class="flow-strip__step" :class="{ active: active === step }">{{ step }}</span>
      <span v-if="i < COCKPIT_FLOW.length - 1" class="flow-strip__arrow">→</span>
    </template>
  </div>
</template>

<style scoped lang="scss">
.flow-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  margin-bottom: 20px;
  font-size: 12px;
}

.flow-strip__step {
  padding: 4px 10px;
  border-radius: 12px;
  color: var(--color-text-secondary);
  background: var(--color-bg-page);

  &.active {
    background: rgba(74, 144, 217, 0.12);
    color: var(--color-primary);
    font-weight: 600;
  }
}

.flow-strip__arrow {
  color: var(--color-text-placeholder);
}
</style>
