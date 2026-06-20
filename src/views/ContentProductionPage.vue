<script setup lang="ts">
import { ref, computed } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import FlowStrip from '../components/cockpit/FlowStrip.vue';
import StatCards from '../components/layout/StatCards.vue';
import { demoIdeas } from '../mock/cockpitDemo';
import { chatLlm } from '../api/llm';
import { buildPostsContext } from '../store/dashboard';

const selectedPlatform = ref('TikTok');
const selectedIdea = ref(demoIdeas[0]?.title || '');
const referenceText = ref('');
const generating = ref(false);
const previewText = ref('');
const platforms = ['TikTok', 'YouTube', 'X', 'LinkedIn'];

async function generateScript() {
  generating.value = true;
  previewText.value = '';
  try {
    previewText.value = await chatLlm(
      'production',
      `为 ${selectedPlatform.value} 生成完整内容脚本。`,
      {
        page: '内容生产',
        platform: selectedPlatform.value,
        idea: selectedIdea.value,
        angle: referenceText.value,
        posts: buildPostsContext(6),
      },
    );
  } catch (e) {
    previewText.value = '生成失败：' + (e instanceof Error ? e.message : '未知错误');
  } finally {
    generating.value = false;
  }
}

const statCards = computed(() => [
  { label: '备选库待生产', value: demoIdeas.length, sub: '来自 Idea 策略库' },
  { label: '当前预选渠道', value: selectedPlatform.value, sub: 'DeepSeek 脚本' },
  { label: '脚本状态', value: '就绪', sub: '已关联创意' },
]);
</script>

<template>
  <div class="page">
    <PageHeader
      title="内容生产 · 排期与剪辑规划"
      subtitle="三栏创作工作流 · DeepSeek 脚本生成"
    />
    <FlowStrip active="内容生产" />

    <StatCards :items="statCards" />

    <div class="workspace">
      <div class="col">
        <h3>IDEA 策略库</h3>
        <div
          v-for="idea in demoIdeas"
          :key="idea.id"
          class="idea-card"
          :class="{ active: selectedIdea === idea.title }"
          @click="selectedIdea = idea.title"
        >
          <div class="idea-card__title">{{ idea.title }}</div>
          <div class="idea-card__tags">
            <span v-for="p in idea.platforms" :key="p">{{ p }}</span>
          </div>
        </div>
      </div>

      <div class="col">
        <h3>内容配置</h3>
        <div class="field">
          <label>发布平台</label>
          <div class="pills">
            <button
              v-for="p in platforms"
              :key="p"
              class="pill"
              :class="{ active: selectedPlatform === p }"
              @click="selectedPlatform = p"
            >{{ p }}</button>
          </div>
        </div>
        <div class="field">
          <label>粘贴参考文案（可选）</label>
          <textarea v-model="referenceText" placeholder="AI 将模仿此风格生成脚本…" rows="4" />
        </div>
        <button class="btn-generate" :disabled="generating" @click="generateScript">
          ✨ {{ generating ? '生成中…' : '生成内容脚本' }}
        </button>
      </div>

      <div class="col">
        <h3>内容预览 <span class="sub">DeepSeek</span></h3>
        <div v-if="generating" class="preview-empty">正在生成 {{ selectedPlatform }} 脚本…</div>
        <pre v-else-if="previewText" class="preview-text">{{ previewText }}</pre>
        <div v-else class="preview-empty">
          从左侧选择 Idea，配置平台后点击「生成内容脚本」。
        </div>
        <p class="note">内容由 DeepSeek 生成，请人工审核后发布。</p>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; }

.workspace {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.col {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  min-height: 360px;
  display: flex;
  flex-direction: column;

  h3 {
    font-size: 15px;
    margin: 0 0 14px;
    .sub { font-size: 11px; color: var(--color-text-placeholder); font-weight: 400; }
  }
}

.idea-card {
  padding: 12px;
  border: 1px solid var(--color-border-light);
  border-radius: 8px;
  margin-bottom: 10px;
  cursor: pointer;

  &.active {
    border-color: var(--color-primary);
    background: rgba(74, 144, 217, 0.06);
  }

  &__title { font-size: 13px; font-weight: 500; margin-bottom: 8px; }
  &__tags span {
    font-size: 11px;
    padding: 2px 8px;
    background: var(--color-bg-page);
    border-radius: 4px;
    margin-right: 4px;
    color: var(--color-text-secondary);
  }
}

.field { margin-bottom: 14px;
  label { display: block; font-size: 12px; color: var(--color-text-secondary); margin-bottom: 6px; }
  textarea { width: 100%; padding: 8px; border: 1px solid var(--color-border); border-radius: 6px; font-size: 12px; }
}

.pills { display: flex; flex-wrap: wrap; gap: 6px; }
.pill {
  padding: 6px 12px; border: 1px solid var(--color-border); background: #fff; border-radius: 6px; font-size: 12px; cursor: pointer;
  &.active { background: var(--color-primary); color: #fff; border-color: var(--color-primary); }
}

.btn-generate {
  width: 100%;
  padding: 12px;
  border: none;
  background: linear-gradient(135deg, #4a90d9, #2563eb);
  color: #fff;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  margin-top: auto;
  &:disabled { opacity: 0.7; }
}

.preview-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-placeholder);
  border: 1px dashed var(--color-border);
  border-radius: 8px;
  padding: 16px;
}

.preview-text {
  flex: 1;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  margin: 0;
  overflow-y: auto;
}

.note { font-size: 11px; color: var(--color-text-placeholder); margin-top: 10px; }

@media (max-width: 1000px) {
  .workspace { grid-template-columns: 1fr; }
}
</style>
