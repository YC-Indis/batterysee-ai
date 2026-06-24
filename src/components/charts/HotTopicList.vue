<script setup lang="ts">
import { computed } from 'vue';
import type { HotTopicListProps } from '../../types/trendRadar';
import LoadingState from '../common/LoadingState.vue';
import EmptyState from '../common/EmptyState.vue';

import { useI18n } from '../../i18n';

const { t } = useI18n();

const props = withDefaults(defineProps<HotTopicListProps>(), {
  loading: false,
  empty: false,
});

function rankColor(rank: number): string {
  if (rank <= 3) return '#FF4D4F';
  return '#9CA3AF';
}

function changeColor(change: number): string {
  return change >= 0 ? '#52C41A' : '#FF4D4F';
}

function changeText(change: number): string {
  return change >= 0 ? `↑ ${change.toFixed(1)}%` : `↓ ${Math.abs(change).toFixed(1)}%`;
}
</script>

<template>
  <div class="dashboard-card">
    <div class="dashboard-card__title">{{ t('charts.hotTopicsTitle') }}</div>
    <div class="dashboard-card__body">
      <LoadingState v-if="loading" />
      <EmptyState v-else-if="empty || !data?.length" />
      <div v-else class="hot-topics">
        <div
          v-for="item in data"
          :key="item.rank"
          class="topic-item"
        >
          <div class="topic-item__rank" :style="{ color: rankColor(item.rank) }">
            {{ item.rank }}
          </div>
          <div class="topic-item__main">
            <div class="topic-item__name">{{ item.topic }}</div>
            <div class="topic-item__meta">
              <span class="topic-item__volume">{{ item.volume.toLocaleString() }} {{ t('charts.volume') }}</span>
              <span class="topic-item__change" :style="{ color: changeColor(item.changePercent) }">
                {{ changeText(item.changePercent) }}
              </span>
            </div>
            <!-- 情感占比迷你条 -->
            <div class="topic-item__bar">
              <div
                class="topic-item__bar-positive"
                :style="{ width: `${item.sentimentBreakdown.positive}%` }"
              ></div>
              <div
                class="topic-item__bar-neutral"
                :style="{ width: `${item.sentimentBreakdown.neutral}%` }"
              ></div>
              <div
                class="topic-item__bar-negative"
                :style="{ width: `${item.sentimentBreakdown.negative}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.hot-topics {
  height: 100%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 4px;
}

.topic-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 8px;
  border-radius: 6px;
  transition: background 0.15s;

  &:hover {
    background: #F9FAFB;
  }

  &__rank {
    font-size: 18px;
    font-weight: 700;
    width: 24px;
    text-align: center;
    line-height: 1.2;
    flex-shrink: 0;
    padding-top: 2px;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__name {
    font-size: 13px;
    color: var(--color-text-primary);
    font-weight: 500;
    line-height: 1.4;
    margin-bottom: 4px;
  }

  &__meta {
    display: flex;
    gap: 12px;
    align-items: center;
    margin-bottom: 6px;
  }

  &__volume {
    font-size: 11px;
    color: var(--color-text-secondary);
  }

  &__change {
    font-size: 11px;
    font-weight: 500;
  }

  &__bar {
    display: flex;
    height: 4px;
    border-radius: 2px;
    overflow: hidden;
    background: #F3F4F6;

    &-positive { background: #52C41A; }
    &-neutral  { background: #D1D5DB; }
    &-negative { background: #FF4D4F; }
  }
}
</style>
