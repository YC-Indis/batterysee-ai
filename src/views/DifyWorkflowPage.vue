<script setup lang="ts">
import PageHeader from '../components/cockpit/PageHeader.vue';
import WorkflowDiagram from '../components/cockpit/WorkflowDiagram.vue';
</script>

<template>
  <div class="page">
    <PageHeader
      title="Dify 多智能体编排与 RAG"
      subtitle="工作流拓扑演示 · 接入后将驱动 AI 分析与选题生成"
    />

    <div class="demo-banner">
      <span class="dot"></span>
      演示模式 · 节点状态为静态 mock，双击节点配置（待接入 Dify API）
    </div>

    <WorkflowDiagram />

    <div class="footer-note">
      <p>流程：输入网关 → 意图鉴权 → RAG 检索 + SQL 代理 → 多 Agent 协同 → 合规审计 → 输出</p>
      <p>后续可替换为 n8n 编排或 Dify 工作流 API 实时状态。</p>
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

  p { margin: 0 0 6px; &:last-child { margin: 0; } }
}
</style>
