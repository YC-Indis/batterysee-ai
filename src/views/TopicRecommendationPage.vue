<script setup lang="ts">
import { ref } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import StatCards from '../components/layout/StatCards.vue';
import { demoTopicTitle, demoPlatforms } from '../mock/cockpitDemo';

const topic = ref(demoTopicTitle);
const activePlatform = ref<(typeof demoPlatforms)[number]>('TikTok');
const generating = ref(false);
const previewText = ref('');

const statCards = [
  { label: '待生成选题', value: 1, sub: '来自 Idea 策略库' },
  { label: '当前话题', value: 'Solid State', sub: '固态电池量产进展' },
  { label: '覆盖平台', value: '4', sub: 'TikTok / YouTube / X / LinkedIn' },
];

const platformHints: Record<string, string> = {
  TikTok: '短视频种草 · 15-60s · 痛点切入',
  YouTube: '深度解读 · 3-8min · 技术对比',
  X: '快讯 thread · 280字 · 行业观点',
  LinkedIn: '专业长文 · Google 新闻清洗补充',
};

function generateTopic() {
  generating.value = true;
  previewText.value = '';
  setTimeout(() => {
    previewText.value = `【${activePlatform.value} 选题 · 演示】\n\n话题：${topic.value}\n\n标题建议：固态电池离量产还有多远？三大瓶颈一次说清\n\n要点：\n1. 电解质材料进展\n2. 成本 vs 液态锂电\n3. 车企时间表对比\n\n* 接入 Dify 后将流式输出完整脚本 *`;
    generating.value = false;
  }, 800);
}
</script>

<template>
  <div class="page">
    <PageHeader
      title="选题推荐 · 分平台选题"
      subtitle="一个热点 → 四套平台选题变体（演示骨架）"
    />
    <FlowStrip active="选题推荐" />

    <StatCards :items="statCards" />

    <div class="topic-bar">
      <label>当前话题</label>
      <input v-model="topic" class="topic-input" />
    </div>

    <div class="platform-tabs">
      <button
        v-for="p in demoPlatforms"
        :key="p"
        class="tab"
        :class="{ active: activePlatform === p }"
        @click="activePlatform = p"
      >{{ p }}</button>
    </div>

    <div class="split-panel">
      <div class="config-card">
        <h3>{{ activePlatform }} 选题配置</h3>
        <p class="hint">{{ platformHints[activePlatform] }}</p>
        <div class="field">
          <label>参考角度（可选）</label>
          <textarea placeholder="例如：对比宁德时代 / 丰田固态电池路线…" rows="3" />
        </div>
        <button class="btn-primary" :disabled="generating" @click="generateTopic">
          {{ generating ? '生成中…' : '生成平台选题' }}
        </button>
      </div>

      <div class="preview-card">
        <h3>选题预览 <span class="tag">流式输出</span></h3>
        <div v-if="generating" class="preview-empty">AI 正在生成 {{ activePlatform }} 选题…</div>
        <pre v-else-if="previewText" class="preview-text">{{ previewText }}</pre>
        <div v-else class="preview-empty">
          选择平台并点击「生成平台选题」，预览将在此显示。
        </div>
      </div>
    </div>

    <div class="platform-grid">
      <div v-for="p in demoPlatforms" :key="p" class="platform-chip-card">
        <span class="name">{{ p }}</span>
        <span class="status">{{ p === activePlatform ? '编辑中' : '待生成' }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.topic-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;

  label { font-size: 12px; color: var(--color-text-secondary); white-space: nowrap; }
}

.topic-input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 13px;
}

.platform-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.tab {
  padding: 8px 18px;
  border: 1px solid var(--color-border);
  background: #fff;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;

  &.active {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: #fff;
  }
}

.split-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.config-card, .preview-card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  min-height: 280px;

  h3 {
    font-size: 15px;
    margin: 0 0 12px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.tag {
  font-size: 10px;
  padding: 2px 8px;
  background: var(--color-bg-page);
  border-radius: 10px;
  font-weight: 400;
  color: var(--color-text-secondary);
}

.hint {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin: 0 0 16px;
}

.field {
  margin-bottom: 16px;

  label {
    display: block;
    font-size: 12px;
    color: var(--color-text-secondary);
    margin-bottom: 6px;
  }

  textarea {
    width: 100%;
    padding: 10px;
    border: 1px solid var(--color-border);
    border-radius: 6px;
    font-size: 13px;
    resize: vertical;
  }
}

.btn-primary {
  padding: 10px 20px;
  border: none;
  background: var(--color-primary);
  color: #fff;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  &:disabled { opacity: 0.6; }
}

.preview-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-placeholder);
  border: 1px dashed var(--color-border);
  border-radius: 8px;
  padding: 20px;
}

.preview-text {
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  margin: 0;
  color: var(--color-text-regular);
}

.platform-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.platform-chip-card {
  display: flex;
  justify-content: space-between;
  padding: 12px 14px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 12px;

  .name { font-weight: 600; }
  .status { color: var(--color-text-placeholder); }
}

@media (max-width: 900px) {
  .split-panel, .platform-grid { grid-template-columns: 1fr; }
}
</style>
