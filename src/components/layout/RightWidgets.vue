<script setup lang="ts">
const widgets = [
  {
    title: '云端数据资产',
    items: [
      '电池热点监控.xlsx（飞书同步）',
      'YouTube / X / TikTok / Google',
      'LinkedIn 暂由 Google 新闻补充',
    ],
  },
  {
    title: '后台进程',
    items: [
      'n8n 五路并行采集',
      'n8n → 飞书 Bitable',
      '定时增量更新',
    ],
    status: 'running',
  },
  {
    title: '驾驶舱模块',
    items: [
      '趋势雷达 · 内容机会 · 选题推荐',
      '内容生产 · 风险预警（看板）',
      '账号分发 · 矩阵人设匹配',
    ],
  },
];
</script>

<template>
  <aside class="widgets">
    <div v-for="widget in widgets" :key="widget.title" class="widget-card">
      <div class="widget-card__header">
        <h4 class="widget-card__title">{{ widget.title }}</h4>
        <span v-if="widget.status === 'running'" class="widget-card__status">
          <span class="dot"></span>运行中
        </span>
      </div>
      <ul class="widget-card__list">
        <li v-for="item in widget.items" :key="item">{{ item }}</li>
      </ul>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.widgets {
  width: 240px;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 0 0 16px;
  flex-shrink: 0;
}

.widget-card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  box-shadow: var(--shadow-sm);

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text-primary);
    margin: 0;
  }

  &__status {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: var(--color-success);

    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--color-success);
      animation: pulse 2s infinite;
    }
  }

  &__list {
    list-style: none;
    margin: 0;
    padding: 0;

    li {
      font-size: 12px;
      color: var(--color-text-secondary);
      padding: 5px 0;
      border-bottom: 1px solid var(--color-border-light);
      line-height: 1.4;

      &:last-child {
        border-bottom: none;
      }

      &::before {
        content: '·';
        margin-right: 6px;
        color: var(--color-primary);
      }
    }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

@media (max-width: 1400px) {
  .widgets {
    display: none;
  }
}
</style>
