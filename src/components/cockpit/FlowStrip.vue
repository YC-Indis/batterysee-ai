<script setup lang="ts">
import { computed } from 'vue';
import { COCKPIT_FLOW_IDS, type PageId } from '../../types/navigation';
import { useI18n } from '../../i18n';

const props = defineProps<{
  active?: PageId;
}>();

const { t } = useI18n();

const steps = computed(() =>
  COCKPIT_FLOW_IDS.map(id => ({ id, label: t(`nav.${id}`) })),
);
</script>

<template>
  <div class="flow-strip">
    <template v-for="(step, i) in steps" :key="step.id">
      <span class="flow-strip__step" :class="{ active: active === step.id }">{{ step.label }}</span>
      <span v-if="i < steps.length - 1" class="flow-strip__arrow">→</span>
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
