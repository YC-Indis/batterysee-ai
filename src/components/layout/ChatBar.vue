<script setup lang="ts">
import { ref } from 'vue';
import { formatAiText } from '../../utils/formatAiText';
import type { PageId } from '../../types/navigation';
import { pageLabel, useI18n } from '../../i18n';

export interface ChatSource {
  platform: string;
  title: string;
  link: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
}

const props = defineProps<{
  currentPage: PageId;
  messages: ChatMessage[];
  loading: boolean;
}>();

const emit = defineEmits<{
  send: [message: string];
}>();

const { t } = useI18n();
const input = ref('');

function handleSend() {
  const text = input.value.trim();
  if (!text) return;
  emit('send', text);
  input.value = '';
}
</script>

<template>
  <div class="chat-bar">
    <div v-if="messages.length" class="chat-bar__history">
      <div
        v-for="(msg, i) in messages.slice(-4)"
        :key="i"
        class="chat-msg"
        :class="msg.role"
      >
        <span class="chat-msg__role">{{ msg.role === 'user' ? t('chat.you') : t('chat.agent') }}</span>
        <p>{{ formatAiText(msg.content) }}</p>
        <div v-if="msg.sources && msg.sources.length" class="chat-msg__sources">
          <span class="src-label">{{ t('chat.cite') }}</span>
          <a
            v-for="(s, si) in msg.sources.slice(0, 6)"
            :key="si"
            :href="s.link"
            target="_blank"
            rel="noopener"
            class="src-chip"
            :title="s.title"
          >[{{ si + 1 }}] {{ s.platform }}</a>
        </div>
      </div>
    </div>

    <div class="chat-bar__input-row">
      <input
        v-model="input"
        class="chat-bar__input"
        :disabled="loading"
        :placeholder="t('chat.placeholder', { page: pageLabel(currentPage) })"
        @keydown.enter="handleSend"
      />
      <button class="chat-bar__send" :disabled="loading" @click="handleSend" :title="t('chat.send')">
        <span v-if="loading" class="spinner">…</span>
        <svg v-else width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M2 8l12-6-4 12-2-4-6-2z" fill="currentColor"/>
        </svg>
      </button>
    </div>
    <p class="chat-bar__hint">{{ t('chat.hint') }}</p>
  </div>
</template>

<style scoped lang="scss">
.chat-bar {
  position: sticky;
  bottom: 0;
  z-index: 20;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  border-top: 1px solid var(--color-border);
  padding: 10px 24px 14px;

  &__history {
    max-width: 900px;
    margin: 0 auto 10px;
    max-height: 160px;
    overflow-y: auto;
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
    &::placeholder { color: var(--color-text-placeholder); }
    &:disabled { opacity: 0.6; }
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
    &:disabled { opacity: 0.6; cursor: not-allowed; }
  }

  &__hint {
    text-align: center;
    font-size: 11px;
    color: var(--color-text-placeholder);
    margin-top: 6px;
  }
}

.chat-msg {
  margin-bottom: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.5;

  &.user {
    background: rgba(74, 144, 217, 0.08);
    margin-left: 12%;
  }

  &.assistant {
    background: var(--color-bg-page);
    margin-right: 8%;
  }

  &__role {
    display: block;
    font-size: 10px;
    color: var(--color-text-secondary);
    margin-bottom: 4px;
  }

  p { margin: 0; white-space: pre-wrap; }

  &__sources {
    margin-top: 6px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;

    .src-label { font-size: 10px; color: var(--color-text-secondary); }
    .src-chip {
      font-size: 10px;
      padding: 1px 6px;
      border-radius: 6px;
      background: rgba(74, 144, 217, 0.1);
      color: var(--color-primary);
      text-decoration: none;
      &:hover { background: rgba(74, 144, 217, 0.2); }
    }
  }
}

.spinner { font-size: 18px; line-height: 1; }
</style>
