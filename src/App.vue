<script setup lang="ts">
import { ref } from 'vue';
import AppSidebar from './components/layout/AppSidebar.vue';
import ChatBar from './components/layout/ChatBar.vue';
import PlaceholderPage from './components/layout/PlaceholderPage.vue';
import TrendRadarPage from './views/TrendRadarPage.vue';
import type { PageId } from './types/navigation';
const currentPage = ref<PageId>('trend-radar');

function navigate(page: PageId) {
  currentPage.value = page;
}

function onChatSend(message: string) {
  if (currentPage.value !== 'trend-radar') {
    currentPage.value = 'trend-radar';
  }
  console.info('[ChatBar]', message);
}
</script>

<template>
  <div class="app-shell">
    <AppSidebar :current-page="currentPage" @navigate="navigate" />

    <div class="app-shell__main">
      <main class="app-shell__content">
        <TrendRadarPage v-if="currentPage === 'trend-radar'" />
        <PlaceholderPage v-else :page-id="currentPage" />
      </main>

      <ChatBar :current-page="currentPage" @send="onChatSend" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  display: flex;
  height: 100vh;
  background: var(--color-bg-page);
  overflow: hidden;
}

.app-shell__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.app-shell__content {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}
</style>
