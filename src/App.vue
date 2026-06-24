<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue';
import AppSidebar from './components/layout/AppSidebar.vue';
import ChatBar from './components/layout/ChatBar.vue';
import HomePage from './views/HomePage.vue';
import TrendRadarPage from './views/TrendRadarPage.vue';
import ContentSearchPage from './views/ContentSearchPage.vue';
import DataLibraryPage from './views/DataLibraryPage.vue';
import ContentOpportunityPage from './views/ContentOpportunityPage.vue';
import TopicRecommendationPage from './views/TopicRecommendationPage.vue';
import ContentProductionPage from './views/ContentProductionPage.vue';
import RiskAlertPage from './views/RiskAlertPage.vue';
import AccountDistributionPage from './views/AccountDistributionPage.vue';
import SettingsPage from './views/SettingsPage.vue';
import ApiConnectionModal from './components/layout/ApiConnectionModal.vue';
import ApiQuotaModal from './components/layout/ApiQuotaModal.vue';
import { chatLlm } from './api/llm';
import { chatStore, getChatMessages, appendChatMessage } from './store/chatStore';
import { formatAiText } from './utils/formatAiText';
import { loadPosts, buildPostsContext } from './store/dashboard';
import { startApiHealthWatcher } from './store/apiHealth';
import { registerQuotaModal } from './store/quotaModal';
import { initCollectJobWatcher } from './store/collectJob';
import { pageLabel, useI18n } from './i18n';
import type { PageId } from './types/navigation';

const currentPage = ref<PageId>('trend-radar');
const chatLoading = computed(() => chatStore.loading);
const chatMessages = computed(() => getChatMessages(currentPage.value));
const { t } = useI18n();
const quotaModalRef = ref<InstanceType<typeof ApiQuotaModal> | null>(null);

onMounted(async () => {
  loadPosts();
  initCollectJobWatcher();
  startApiHealthWatcher();
  await nextTick();
  if (quotaModalRef.value) {
    registerQuotaModal(detail => quotaModalRef.value?.open(detail));
  }
});

function navigate(page: PageId) {
  currentPage.value = page;
}

async function onChatSend(message: string) {
  const history = chatMessages.value
    .filter(m => m.content)
    .slice(-8)
    .map(m => ({ role: m.role, content: m.content }));
  appendChatMessage(currentPage.value, { role: 'user', content: message });
  chatStore.loading = true;
  try {
    const reply = await chatLlm(
      'agent',
      message,
      { page: pageLabel(currentPage.value), posts: buildPostsContext(10) },
      history,
    );
    appendChatMessage(currentPage.value, {
      role: 'assistant',
      content: reply.content,
      sources: reply.sources,
    });
  } catch (e) {
    appendChatMessage(currentPage.value, {
      role: 'assistant',
      content: formatAiText(t('common.requestFailed', { msg: e instanceof Error ? e.message : t('common.unknownError') })),
    });
  } finally {
    chatStore.loading = false;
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
        <DataLibraryPage v-else-if="currentPage === 'data-library'" />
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

    <ApiConnectionModal />
    <ApiQuotaModal ref="quotaModalRef" />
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
