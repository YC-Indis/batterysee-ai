<script setup lang="ts">
import { ref, onMounted } from 'vue';
import AppSidebar from './components/layout/AppSidebar.vue';
import ChatBar, { type ChatMessage } from './components/layout/ChatBar.vue';
import HomePage from './views/HomePage.vue';
import TrendRadarPage from './views/TrendRadarPage.vue';
import ContentSearchPage from './views/ContentSearchPage.vue';
import ContentOpportunityPage from './views/ContentOpportunityPage.vue';
import TopicRecommendationPage from './views/TopicRecommendationPage.vue';
import ContentProductionPage from './views/ContentProductionPage.vue';
import RiskAlertPage from './views/RiskAlertPage.vue';
import AccountDistributionPage from './views/AccountDistributionPage.vue';
import SettingsPage from './views/SettingsPage.vue';
import { chatLlm } from './api/llm';
import { loadPosts, buildPostsContext } from './store/dashboard';
import { PAGE_LABELS, type PageId } from './types/navigation';

const currentPage = ref<PageId>('trend-radar');
const chatMessages = ref<ChatMessage[]>([]);
const chatLoading = ref(false);

onMounted(() => {
  loadPosts();
});

function navigate(page: PageId) {
  currentPage.value = page;
}

async function onChatSend(message: string) {
  chatMessages.value.push({ role: 'user', content: message });
  chatLoading.value = true;
  try {
    const reply = await chatLlm('agent', message, {
      page: PAGE_LABELS[currentPage.value],
      posts: buildPostsContext(10),
    });
    chatMessages.value.push({ role: 'assistant', content: reply });
  } catch (e) {
    chatMessages.value.push({
      role: 'assistant',
      content: '请求失败：' + (e instanceof Error ? e.message : '未知错误'),
    });
  } finally {
    chatLoading.value = false;
  }
}
</script>

<template>
  <div class="app-shell">
    <AppSidebar :current-page="currentPage" @navigate="navigate" />

    <div class="app-shell__main">
      <main class="app-shell__content">
        <HomePage v-if="currentPage === 'home'" @navigate="navigate" />
        <ContentSearchPage v-else-if="currentPage === 'content-search'" />
        <TrendRadarPage v-else-if="currentPage === 'trend-radar'" />
        <ContentOpportunityPage v-else-if="currentPage === 'content-opportunity'" />
        <TopicRecommendationPage v-else-if="currentPage === 'topic-recommendation'" />
        <ContentProductionPage v-else-if="currentPage === 'content-production'" />
        <RiskAlertPage v-else-if="currentPage === 'risk-alert'" />
        <AccountDistributionPage v-else-if="currentPage === 'account-distribution'" />
        <SettingsPage v-else-if="currentPage === 'settings'" />
      </main>

      <ChatBar
        :current-page="currentPage"
        :messages="chatMessages"
        :loading="chatLoading"
        @send="onChatSend"
      />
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
