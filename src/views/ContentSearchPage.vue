<script setup lang="ts">
import PageHeader from '../components/cockpit/PageHeader.vue';
import ContentSearchPanel from '../components/home/ContentSearchPanel.vue';
</script>

<template>
  <div class="page">
    <PageHeader
      title="内容检索 · 工作流交互"
      subtitle="选择 A–F 标签，提交检索词，一键触发 n8n 四平台采集"
    />
    <ContentSearchPanel />
  </div>
</template>

<style scoped lang="scss">
.page {
  padding: 20px 24px 100px;
}
</style>
