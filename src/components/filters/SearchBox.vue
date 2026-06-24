<script setup lang="ts">
import { useStore } from '../../store/dashboard';
import { useI18n } from '../../i18n';

const { state, setKeyword } = useStore();
const { t } = useI18n();

function onInput(e: Event) {
  setKeyword((e.target as HTMLInputElement).value);
}
</script>

<template>
  <div class="search-box">
    <svg class="icon" width="14" height="14" viewBox="0 0 14 14" fill="none">
      <circle cx="6" cy="6" r="5" stroke="currentColor" stroke-width="1.5"/>
      <path d="M10 10L13 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
    <input
      type="text"
      :value="state.filters.keyword"
      @input="onInput"
      :placeholder="t('filters.searchPh')"
      class="input"
    />
    <button
      v-if="state.filters.keyword"
      class="clear"
      @click="setKeyword('')"
    >×</button>
  </div>
</template>

<style scoped lang="scss">
.search-box {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--color-border);
  background: #fff;
  border-radius: 6px;
  width: 220px;
  &:focus-within { border-color: var(--color-primary); }
}
.icon {
  color: var(--color-text-secondary);
  flex-shrink: 0;
}
.input {
  flex: 1;
  border: none;
  background: transparent;
  color: var(--color-text-primary);
  font-size: 12px;
  outline: none;
  &::placeholder { color: var(--color-text-placeholder); }
}
.clear {
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 16px;
  cursor: pointer;
  line-height: 1;
  padding: 0;
  &:hover { color: var(--color-text-primary); }
}
</style>
