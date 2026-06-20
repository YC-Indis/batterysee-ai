<script setup lang="ts">
import { ref } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import { COCKPIT_FLOW, NAV_ITEMS, type PageId } from '../types/navigation';

const emit = defineEmits<{
  navigate: [page: PageId];
}>();

const modules = COCKPIT_FLOW.map((name) => {
  const nav = NAV_ITEMS.find(n => n.label === name);
  return { name, id: nav?.id as PageId, icon: nav?.icon ?? '📌' };
});

const dataNote = ref([
  '左侧「内容检索」提交 A–F 标签与检索词，点击「开始采集」触发 n8n',
  '「系统设置」可更换 DeepSeek API Key 与模型',
  '上云后使用 docker compose up 一键启动，无需分别开前后端',
]);
</script>

<template>
  <div class="page">
    <PageHeader
      title="首页 · 驾驶舱总览"
      subtitle="趋势发现 → 内容机会 → 选题推荐 → 内容生产 → 风险预警 → 账号分发"
    />

    <FlowStrip />

    <div class="module-grid">
      <button
        v-for="mod in modules"
        :key="mod.id"
        class="module-card"
        @click="emit('navigate', mod.id)"
      >
        <span class="module-card__icon">{{ mod.icon }}</span>
        <span class="module-card__name">{{ mod.name }}</span>
        <span class="module-card__hint">点击进入模块</span>
      </button>
    </div>

    <div class="info-card">
      <h3>平台说明</h3>
      <ul>
        <li v-for="(line, i) in dataNote" :key="i">{{ line }}</li>
      </ul>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page {
  padding: 20px 24px 100px;
  max-width: 1200px;
}

.module-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.module-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 16px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.15s;
  box-shadow: var(--shadow-sm);

  &:hover {
    border-color: var(--color-primary);
    box-shadow: var(--shadow-md);
    transform: translateY(-2px);
  }

  &__icon { font-size: 28px; }
  &__name { font-size: 16px; font-weight: 600; color: var(--color-text-primary); }
  &__hint { font-size: 11px; color: var(--color-text-placeholder); }
}

.info-card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;

  h3 {
    font-size: 14px;
    margin: 0 0 10px;
    color: var(--color-text-primary);
  }

  ul {
    margin: 0;
    padding-left: 18px;
    font-size: 13px;
    color: var(--color-text-secondary);
    line-height: 1.8;
  }
}

@media (max-width: 768px) {
  .module-grid { grid-template-columns: 1fr 1fr; }
}
</style>
