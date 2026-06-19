<script setup lang="ts">
import { ref } from 'vue';

export type TimeRange = 7 | 14 | 30;

const props = defineProps<{
  modelValue: TimeRange;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: TimeRange];
  refresh: [];
}>();

const ranges: { label: string; value: TimeRange }[] = [
  { label: '近 7 天',  value: 7 },
  { label: '近 14 天', value: 14 },
  { label: '近 30 天', value: 30 },
];

const isRefreshing = ref(false);

function handleRefresh() {
  if (isRefreshing.value) return;
  isRefreshing.value = true;
  emit('refresh');
  setTimeout(() => { isRefreshing.value = false; }, 800);
}
</script>

<template>
  <header class="app-header">
    <div class="app-header__left">
      <div class="app-header__logo">
        <span class="app-header__logo-icon">⚡</span>
        <span class="app-header__logo-text">Battery Overseas AI</span>
      </div>
      <span class="app-header__divider"></span>
      <span class="app-header__module">趋势雷达</span>
    </div>

    <div class="app-header__right">
      <div class="time-range">
        <button
          v-for="r in ranges"
          :key="r.value"
          class="time-range__btn"
          :class="{ 'is-active': modelValue === r.value }"
          @click="emit('update:modelValue', r.value)"
        >
          {{ r.label }}
        </button>
      </div>
      <button
        class="refresh-btn"
        :class="{ 'is-loading': isRefreshing }"
        @click="handleRefresh"
      >
        <span class="refresh-btn__icon">↻</span>
        <span>{{ isRefreshing ? '刷新中...' : '刷新' }}</span>
      </button>
    </div>
  </header>
</template>

<style scoped lang="scss">
.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 60px;
  padding: 0 24px;
  background: #FFFFFF;
  border-bottom: 1px solid var(--color-border);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);

  &__left {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  &__logo {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 700;
    color: var(--color-text-primary);

    &-icon { font-size: 20px; }
  }

  &__divider {
    width: 1px;
    height: 20px;
    background: var(--color-border);
  }

  &__module {
    font-size: 13px;
    color: var(--color-text-secondary);
    font-weight: 500;
  }

  &__right {
    display: flex;
    align-items: center;
    gap: 16px;
  }
}

.time-range {
  display: flex;
  background: #F3F4F6;
  border-radius: 6px;
  padding: 2px;

  &__btn {
    padding: 6px 14px;
    font-size: 12px;
    border: none;
    background: transparent;
    color: var(--color-text-secondary);
    cursor: pointer;
    border-radius: 4px;
    transition: all 0.2s;

    &:hover { color: var(--color-text-primary); }

    &.is-active {
      background: #FFFFFF;
      color: var(--color-primary);
      font-weight: 500;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    }
  }
}

.refresh-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  font-size: 12px;
  border: 1px solid var(--color-border);
  background: #FFFFFF;
  color: var(--color-text-regular);
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;

  &:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }

  &.is-loading {
    opacity: 0.7;
    cursor: not-allowed;
  }

  &__icon {
    display: inline-block;
    font-size: 14px;
    transition: transform 0.3s;
  }

  &.is-loading &__icon {
    animation: rotate 0.8s linear infinite;
  }
}

@keyframes rotate {
  to { transform: rotate(360deg); }
}
</style>
