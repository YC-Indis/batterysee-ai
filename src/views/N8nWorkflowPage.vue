<script setup lang="ts">
import PageHeader from '../components/cockpit/PageHeader.vue';
import WorkflowDiagram from '../components/cockpit/WorkflowDiagram.vue';
</script>

<template>
  <div class="page">
    <PageHeader
      title="n8n 数据采集编排"
      subtitle="WF1 · youtube138 GET /search/（与旧飞书管线相同）"
    />

    <div class="demo-banner">
      <span class="dot"></span>
      工作流：<code>BatterySee WF1 — YouTube138 Search</code> · 只改「2. 搜索词配置」
    </div>

    <WorkflowDiagram />

    <div class="footer-note">
      <p>流程：手动触发 → <strong>搜索词配置</strong> → YouTube 搜索 → Format → Dedup → POST ingest</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page {
  padding: 20px 24px 100px;
  max-width: 1100px;
}

.demo-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: rgba(74, 144, 217, 0.08);
  border: 1px solid rgba(74, 144, 217, 0.2);
  border-radius: 8px;
  font-size: 12px;
  color: var(--color-primary);
  margin-bottom: 20px;

  code {
    font-size: 11px;
    background: rgba(255, 255, 255, 0.6);
    padding: 2px 6px;
    border-radius: 4px;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--color-primary);
    animation: pulse 2s infinite;
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.footer-note {
  margin-top: 24px;
  padding: 16px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 12px;
  color: var(--color-text-secondary);
  line-height: 1.7;

  code {
    font-size: 11px;
    background: var(--color-bg-page);
    padding: 1px 5px;
    border-radius: 3px;
  }

  p { margin: 0 0 6px; &:last-child { margin: 0; } }
}
</style>
