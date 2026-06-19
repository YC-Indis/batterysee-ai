<script setup lang="ts">
import { ref } from 'vue';
import AppSidebar from './components/layout/AppSidebar.vue';
import ChatBar from './components/layout/ChatBar.vue';
import PlaceholderPage from './components/layout/PlaceholderPage.vue';
import HomePage from './views/HomePage.vue';
import TrendRadarPage from './views/TrendRadarPage.vue';
import ContentOpportunityPage from './views/ContentOpportunityPage.vue';
import TopicRecommendationPage from './views/TopicRecommendationPage.vue';
import ContentProductionPage from './views/ContentProductionPage.vue';
import RiskAlertPage from './views/RiskAlertPage.vue';
import AccountDistributionPage from './views/AccountDistributionPage.vue';
import DifyWorkflowPage from './views/DifyWorkflowPage.vue';
import type { PageId } from './types/navigation';

const currentPage = ref<PageId>('trend-radar');

function navigate(page: PageId) {
  currentPage.value = page;
}

function onChatSend(message: string) {
  console.info('[ChatBar]', message);
}
</script>

<template>
  <div class="app-shell">
    <AppSidebar :current-page="currentPage" @navigate="navigate" />

    <div class="app-shell__main">
      <main class="app-shell__content">
        <HomePage v-if="currentPage === 'home'" @navigate="navigate" />
        <TrendRadarPage v-else-if="currentPage === 'trend-radar'" />
        <ContentOpportunityPage v-else-if="currentPage === 'content-opportunity'" />
        <TopicRecommendationPage v-else-if="currentPage === 'topic-recommendation'" />
        <ContentProductionPage v-else-if="currentPage === 'content-production'" />
        <RiskAlertPage v-else-if="currentPage === 'risk-alert'" />
        <AccountDistributionPage v-else-if="currentPage === 'account-distribution'" />
        <DifyWorkflowPage v-else-if="currentPage === 'dify-workflow'" />
        <PlaceholderPage v-else-if="currentPage === 'help'" page-id="help" />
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
