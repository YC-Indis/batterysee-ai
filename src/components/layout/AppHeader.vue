<script setup lang="ts">
// AppHeader - 简化版（不再需要 timeRange v-model，筛选交给 filter bar）
</script>

<template>
  <header class="app-header">
    <div class="brand">
      <span class="logo">⚡</span>
      <span class="title">Battery Overseas AI</span>
      <span class="subtitle">· 电池舆情趋势雷达</span>
    </div>
    <div class="status">
      <span class="dot"></span>
      数据已同步
    </div>
  </header>
</template>

<style scoped lang="scss">
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  height: 52px;
  background: #0b1220;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
}
.brand {
  display: flex;
  align-items: baseline;
  gap: 6px;
  .logo { font-size: 18px; }
  .title { font-size: 15px; font-weight: 600; color: #f1f5f9; }
  .subtitle { font-size: 12px; color: #64748b; }
}
.status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #4ade80;
  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #4ade80;
    box-shadow: 0 0 8px #4ade80;
  }
}
</style>
