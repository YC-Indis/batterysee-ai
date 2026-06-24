import { reactive, watch } from 'vue';
import type { PageId } from '../types/navigation';
import type { ChatMessage } from '../components/layout/ChatBar';

const STORAGE_KEY = 'batterysee-chat';

type ChatStore = Record<string, ChatMessage[]>;

function loadChats(): ChatStore {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ChatStore) : {};
  } catch {
    return {};
  }
}

export const chatStore = reactive<{ byPage: ChatStore; loading: boolean }>({
  byPage: loadChats(),
  loading: false,
});

watch(
  () => chatStore.byPage,
  () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(chatStore.byPage));
    } catch {
      /* ignore */
    }
  },
  { deep: true },
);

export function getChatMessages(page: PageId): ChatMessage[] {
  return chatStore.byPage[page] ?? [];
}

export function appendChatMessage(page: PageId, msg: ChatMessage) {
  if (!chatStore.byPage[page]) chatStore.byPage[page] = [];
  chatStore.byPage[page].push(msg);
}

export function clearChatMessages(page: PageId) {
  chatStore.byPage[page] = [];
}
