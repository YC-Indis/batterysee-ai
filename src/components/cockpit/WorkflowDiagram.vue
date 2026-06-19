<script setup lang="ts">
import { demoWorkflowNodes } from '../../mock/cockpitDemo';

const nodes = demoWorkflowNodes;
</script>

<template>
  <div class="workflow-diagram">
    <div
      v-for="node in nodes"
      :key="node.id"
      class="workflow-node"
      :style="{ gridRow: node.row + 1, gridColumn: node.col + 1 }"
    >
      <div class="workflow-node__head">
        <span class="workflow-node__title">{{ node.title }}</span>
        <span class="workflow-node__tag">{{ node.tag }}</span>
      </div>
      <p class="workflow-node__desc">{{ node.desc }}</p>
      <div class="workflow-node__foot">{{ node.status }}</div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.workflow-diagram {
  display: grid;
  grid-template-columns: 1fr 1.2fr 1fr;
  grid-template-rows: repeat(6, auto);
  gap: 16px;
  padding: 8px 0;
}

.workflow-node {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  box-shadow: var(--shadow-sm);
  transition: box-shadow 0.15s;

  &:hover {
    box-shadow: var(--shadow-md);
    border-color: var(--color-primary-light);
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text-primary);
  }

  &__tag {
    font-size: 10px;
    padding: 2px 8px;
    border-radius: 10px;
    background: var(--color-bg-page);
    color: var(--color-text-secondary);
    flex-shrink: 0;
  }

  &__desc {
    font-size: 12px;
    color: var(--color-text-secondary);
    margin: 0 0 10px;
    line-height: 1.4;
  }

  &__foot {
    font-size: 11px;
    color: var(--color-primary);
    padding-top: 8px;
    border-top: 1px solid var(--color-border-light);
  }
}

@media (max-width: 900px) {
  .workflow-diagram {
    grid-template-columns: 1fr;
    grid-template-rows: auto;
  }

  .workflow-node {
    grid-row: auto !important;
    grid-column: auto !important;
  }
}
</style>
