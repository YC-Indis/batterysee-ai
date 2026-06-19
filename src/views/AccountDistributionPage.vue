<script setup lang="ts">
import { ref } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import { demoAccounts, demoTopicTitle } from '../mock/cockpitDemo';

const selectedTopic = ref(demoTopicTitle);
const matchedIds = ref<string[]>([]);

function autoMatch() {
  matchedIds.value = demoAccounts
    .filter(a => a.persona === '技术解读' || a.persona === '行业趋势')
    .map(a => a.id);
}
</script>

<template>
  <div class="page">
    <PageHeader
      title="账号分发 · 矩阵人设匹配"
      subtitle="将选题匹配至矩阵账号人设，辅助多平台分发决策（演示骨架）"
    />
    <FlowStrip active="账号分发" />

    <div class="topic-row">
      <label>待分发选题</label>
      <input v-model="selectedTopic" class="topic-input" />
      <button class="btn-primary" @click="autoMatch">AI 智能匹配</button>
    </div>

    <div class="layout">
      <div class="account-list">
        <h3>矩阵账号 · 人设库</h3>
        <div
          v-for="acc in demoAccounts"
          :key="acc.id"
          class="account-card"
          :class="{ matched: matchedIds.includes(acc.id) }"
        >
          <div class="account-card__head">
            <span class="name">{{ acc.name }}</span>
            <span v-if="matchedIds.includes(acc.id)" class="match-tag">已匹配</span>
          </div>
          <div class="account-card__persona">{{ acc.persona }}</div>
          <div class="account-card__platforms">
            <span v-for="p in acc.platforms" :key="p">{{ p }}</span>
          </div>
          <div class="account-card__audience">受众：{{ acc.audience }}</div>
        </div>
      </div>

      <div class="match-panel">
        <h3>匹配结果</h3>
        <div v-if="!matchedIds.length" class="panel-empty">
          点击「AI 智能匹配」，系统将根据选题与人设标签推荐分发账号。
        </div>
        <div v-else class="match-result">
          <p class="summary">为「{{ selectedTopic }}」推荐 {{ matchedIds.length }} 个账号：</p>
          <ul>
            <li v-for="id in matchedIds" :key="id">
              {{ demoAccounts.find(a => a.id === id)?.name }}
              → {{ demoAccounts.find(a => a.id === id)?.platforms.join(' / ') }}
            </li>
          </ul>
          <button class="btn-outline">导出分发计划（演示）</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.topic-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;

  label { font-size: 12px; color: var(--color-text-secondary); }
}

.topic-input {
  flex: 1;
  min-width: 200px;
  padding: 10px 14px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 13px;
}

.btn-primary {
  padding: 10px 18px;
  border: none;
  background: var(--color-primary);
  color: #fff;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
}

.layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.account-list, .match-panel {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  box-shadow: var(--shadow-sm);

  h3 { font-size: 15px; margin: 0 0 14px; }
}

.account-card {
  padding: 14px;
  border: 1px solid var(--color-border-light);
  border-radius: 8px;
  margin-bottom: 10px;
  transition: border-color 0.15s;

  &.matched {
    border-color: var(--color-primary);
    background: rgba(74, 144, 217, 0.04);
  }

  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
  }

  &__persona { font-size: 12px; color: var(--color-text-secondary); margin-bottom: 8px; }

  &__platforms span {
    font-size: 11px;
    padding: 2px 8px;
    background: var(--color-bg-page);
    border-radius: 4px;
    margin-right: 4px;
  }

  &__audience {
    font-size: 11px;
    color: var(--color-text-placeholder);
    margin-top: 8px;
  }
}

.name { font-weight: 600; font-size: 14px; }
.match-tag {
  font-size: 10px;
  padding: 2px 8px;
  background: var(--color-primary);
  color: #fff;
  border-radius: 10px;
}

.panel-empty {
  padding: 40px 20px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-placeholder);
  border: 1px dashed var(--color-border);
  border-radius: 8px;
}

.match-result {
  .summary { font-size: 13px; margin: 0 0 12px; color: var(--color-text-regular); }
  ul { margin: 0 0 16px; padding-left: 20px; font-size: 13px; line-height: 1.8; }
}

.btn-outline {
  padding: 8px 16px;
  border: 1px solid var(--color-primary);
  background: #fff;
  color: var(--color-primary);
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}

@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; }
}
</style>
