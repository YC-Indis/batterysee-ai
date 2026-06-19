<script setup lang="ts">
import { ref } from 'vue';
import type { PageId } from '../../types/navigation';

defineProps<{
  currentPage: PageId;
}>();

const emit = defineEmits<{
  send: [message: string];
}>();

const input = ref('');

const quickTags = [
  '电池热点数据集',
  '趋势雷达',
  '内容机会',
];

function handleSend() {
  const text = input.value.trim();
  if (!text) return;
  emit('send', text);
  input.value = '';
}
</script>

<template>
  <div class="chat-bar">
    <div class="chat-bar__tags">
      <span v-for="tag in quickTags" :key="tag" class="chat-bar__tag">{{ tag }}</span>
    </div>
    <div class="chat-bar__input-row">
      <input
        v-model="input"
        class="chat-bar__input"
        placeholder="输入具体监测话题，例如：固态电池 · 续航焦虑 · 按 Enter 发送"
        @keydown.enter="handleSend"
      />
      <button class="chat-bar__attach" title="上传附件">📎</button>
      <button class="chat-bar__send" @click="handleSend" title="发送">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M2 8l12-6-4 12-2-4-6-2z" fill="currentColor"/>
        </svg>
      </button>
    </div>
    <p class="chat-bar__hint">AI 将结合雷达数据与您的输入，实时生成分析建议（演示模式）</p>
  </div>
</template>

<style scoped lang="scss">
.chat-bar {
  position: sticky;
  bottom: 0;
  z-index: 20;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  border-top: 1px solid var(--color-border);
  padding: 10px 24px 14px;

  &__tags {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;
    flex-wrap: wrap;
  }

  &__tag {
    font-size: 11px;
    padding: 3px 10px;
    border-radius: 12px;
    background: var(--color-bg-page);
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border);
    cursor: default;
  }

  &__input-row {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 900px;
    margin: 0 auto;
    background: #fff;
    border: 1px solid var(--color-border);
    border-radius: 24px;
    padding: 4px 6px 4px 16px;
    box-shadow: var(--shadow-sm);

    &:focus-within {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 3px rgba(74, 144, 217, 0.12);
    }
  }

  &__input {
    flex: 1;
    border: none;
    outline: none;
    font-size: 13px;
    color: var(--color-text-primary);
    background: transparent;

    &::placeholder {
      color: var(--color-text-placeholder);
    }
  }

  &__attach {
    width: 32px;
    height: 32px;
    border: none;
    background: transparent;
    cursor: pointer;
    border-radius: 50%;
    font-size: 14px;
    display: flex;
    align-items: center;
    justify-content: center;

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__send {
    width: 36px;
    height: 36px;
    border: none;
    background: var(--color-primary);
    color: #fff;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: background 0.15s;

    &:hover {
      background: var(--color-primary-dark);
    }
  }

  &__hint {
    text-align: center;
    font-size: 11px;
    color: var(--color-text-placeholder);
    margin-top: 6px;
  }
}
</style>
