<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStore } from '../../store/dashboard';
import type { UnifiedPost } from '../../types/post';

const { filteredPosts, selectPost } = useStore();

// 分页
const page = ref(1);
const pageSize = 15;
const totalPages = computed(() => Math.max(1, Math.ceil(filteredPosts.value.length / pageSize)));
const pagedPosts = computed(() => {
  const start = (page.value - 1) * pageSize;
  return filteredPosts.value.slice(start, start + pageSize);
});
function goPage(n: number) {
  if (n >= 1 && n <= totalPages.value) page.value = n;
}

function fmtDate(s: string | null) {
  if (!s) return '—';
  const d = new Date(s);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
function fmtNum(n: number | undefined) {
  if (n == null) return '—';
  if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}
function totalEngagement(p: UnifiedPost): number {
  const m = p.metrics;
  return (m.views || 0) + (m.likes || 0) + (m.comments || 0) + (m.shares || 0) + (m.reposts || 0) + (m.replies || 0) + (m.quotes || 0);
}

const platformColor: Record<string, string> = {
  YouTube: '#ff0000',
  Facebook: '#1877f2',
  TikTok: '#00f2ea',
  X: '#1d9bf0',
  Google: '#4285f4',
};

function openLink(url: string) {
  window.open(url, '_blank', 'noopener');
}
</script>

<template>
  <div class="post-table-wrapper">
    <div class="table-header">
      <h3 class="title">帖子明细</h3>
      <span class="count">共 {{ filteredPosts.length }} 条 · 第 {{ page }}/{{ totalPages }} 页</span>
    </div>
    <div class="table-scroll">
      <table class="post-table">
        <thead>
          <tr>
            <th style="width: 60px">平台</th>
            <th>标题</th>
            <th style="width: 90px">分类</th>
            <th style="width: 70px">日期</th>
            <th style="width: 70px">热度</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="post in pagedPosts"
            :key="post.id"
            class="row"
            @click="selectPost(post)"
          >
            <td>
              <span class="platform-tag" :style="{ background: platformColor[post.platform] + '22', color: platformColor[post.platform] }">
                {{ post.platform }}
              </span>
            </td>
            <td class="title-cell" :title="post.title">{{ post.title }}</td>
            <td><span class="category-tag">{{ post.category || '—' }}</span></td>
            <td class="muted">{{ fmtDate(post.publishedAt) }}</td>
            <td class="num">{{ fmtNum(totalEngagement(post)) }}</td>
          </tr>
          <tr v-if="pagedPosts.length === 0">
            <td colspan="5" class="empty-row">无符合条件的数据</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="pagination" v-if="totalPages > 1">
      <button @click="goPage(1)" :disabled="page === 1">«</button>
      <button @click="goPage(page - 1)" :disabled="page === 1">‹</button>
      <span class="page-info">{{ page }} / {{ totalPages }}</span>
      <button @click="goPage(page + 1)" :disabled="page === totalPages">›</button>
      <button @click="goPage(totalPages)" :disabled="page === totalPages">»</button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.post-table-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px 8px;
  .title { font-size: 14px; font-weight: 600; margin: 0; }
  .count { font-size: 12px; color: var(--color-text-secondary); }
}
.table-scroll {
  flex: 1;
  overflow: auto;
  min-height: 0;
}
.post-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  thead {
    position: sticky;
    top: 0;
    background: var(--color-bg-page);
    z-index: 1;
    th {
      padding: 8px 12px;
      text-align: left;
      font-weight: 500;
      color: var(--color-text-secondary);
      border-bottom: 1px solid var(--color-border);
    }
  }
  tbody .row {
    cursor: pointer;
    transition: background 0.1s;
    &:hover { background: var(--color-bg-hover); }
    td {
      padding: 8px 12px;
      border-bottom: 1px solid var(--color-border-light);
      color: var(--color-text-primary);
      vertical-align: middle;
    }
  }
}
.title-cell {
  max-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.platform-tag {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 500;
}
.category-tag {
  display: inline-block;
  padding: 2px 6px;
  background: var(--color-bg-page);
  border-radius: 3px;
  font-size: 11px;
  color: var(--color-text-secondary);
}
.muted { color: var(--color-text-secondary); }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.empty-row { text-align: center; padding: 32px 0; color: var(--color-text-placeholder); }
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid var(--color-border);
  button {
    padding: 4px 10px;
    border: 1px solid var(--color-border);
    background: #fff;
    color: var(--color-text-primary);
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
    &:hover:not(:disabled) { border-color: var(--color-primary); color: var(--color-primary); }
    &:disabled { opacity: 0.4; cursor: not-allowed; }
  }
  .page-info { font-size: 12px; color: var(--color-text-secondary); }
}
</style>
