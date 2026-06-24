<script setup lang="ts">
import PageHeader from '../components/cockpit/PageHeader.vue';
import ContentSearchPanel from '../components/home/ContentSearchPanel.vue';
import { pageSubtitle, pageTitle } from '../i18n';
</script>

<template>
  <div class="page">
    <PageHeader
      :title="pageTitle('content-search')"
      :subtitle="pageSubtitle('content-search')"
    />
    <ContentSearchPanel />
  </div>
</template>

<style scoped lang="scss">
.page {
  padding: 20px 24px 100px;
}
</style>
