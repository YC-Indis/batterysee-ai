<script setup lang="ts">
import { useStore } from '../../store/dashboard';
import type { PostMetrics } from '../../types/post';

const { state, selectPost } = useStore();

const platformColor: Record<string, string> = {
  YouTube: '#ff0000',
  Facebook: '#1877f2',
  TikTok: '#00f2ea',
  X: '#1d9bf0',
  Google: '#4285f4',
  LinkedIn: '#0a66c2',
};

function fmtDate(s: string | null) {
  if (!s) return '—';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function openLink() {
  if (state.selectedPost?.link) {
    window.open(state.selectedPost.link, '_blank', 'noopener');
  }
}

const metricLabels: Array<[string, keyof PostMetrics]> = [
  ['播放', 'views'],
  ['点赞', 'likes'],
  ['评论', 'comments'],
  ['分享', 'shares'],
  ['转发', 'reposts'],
  ['回复', 'replies'],
  ['引用', 'quotes'],
];
</script>

<template>
  <Teleport to="body">
    <div v-if="state.selectedPost" class="modal-mask" @click="selectPost(null)">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <span class="platform-tag" :style="{ background: platformColor[state.selectedPost.platform] + '22', color: platformColor[state.selectedPost.platform] }">
            {{ state.selectedPost.platform }}
          </span>
          <span class="category-tag">{{ state.selectedPost.category || '未分类' }}</span>
          <span class="date">{{ fmtDate(state.selectedPost.publishedAt) }}</span>
          <button class="close-btn" @click="selectPost(null)">×</button>
        </div>
        <div class="modal-body">
          <h3 class="post-title">{{ state.selectedPost.title }}</h3>
          <div class="meta-row">
            <span class="meta-item">作者：{{ state.selectedPost.author || '—' }}</span>
            <span class="meta-item">批次：{{ state.selectedPost.batch || '—' }}</span>
          </div>
          <div class="metrics-grid">
            <div
              v-for="[label, key] in metricLabels"
              :key="key"
              class="metric-card"
              :class="{ zero: !state.selectedPost.metrics[key] }"
            >
              <div class="metric-label">{{ label }}</div>
              <div class="metric-value">{{ (state.selectedPost.metrics[key] ?? 0).toLocaleString() }}</div>
            </div>
          </div>
          <div class="link-row">
            <button class="link-btn" @click="openLink">
              查看原文 →
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal {
  width: min(640px, 92vw);
  max-height: 85vh;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}
.modal-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border-bottom: 1px solid var(--color-border);
  .date { margin-left: auto; font-size: 12px; color: var(--color-text-secondary); }
  .close-btn {
    margin-left: 12px;
    border: none;
    background: transparent;
    color: var(--color-text-secondary);
    font-size: 20px;
    cursor: pointer;
    line-height: 1;
    &:hover { color: var(--color-text-primary); }
  }
}
.platform-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}
.category-tag {
  padding: 2px 8px;
  background: var(--color-bg-page);
  border-radius: 4px;
  font-size: 12px;
  color: var(--color-text-secondary);
}
.modal-body {
  padding: 20px;
  overflow-y: auto;
}
.post-title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
  margin: 0 0 12px;
  color: var(--color-text-primary);
}
.meta-row {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
  .meta-item { font-size: 12px; color: var(--color-text-secondary); }
}
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 8px;
  margin-bottom: 20px;
}
.metric-card {
  padding: 10px 12px;
  background: var(--color-bg-page);
  border-radius: 8px;
  &.zero { opacity: 0.4; }
  .metric-label { font-size: 11px; color: var(--color-text-secondary); margin-bottom: 2px; }
  .metric-value { font-size: 16px; font-weight: 600; color: var(--color-text-primary); font-variant-numeric: tabular-nums; }
}
.link-row {
  display: flex;
  justify-content: flex-end;
}
.link-btn {
  padding: 8px 16px;
  border: none;
  background: var(--color-primary);
  color: #fff;
  font-size: 12px;
  border-radius: 6px;
  cursor: pointer;
  &:hover { opacity: 0.9; }
}
</style>
