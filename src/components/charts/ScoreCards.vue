<script setup lang="ts">
import { computed } from 'vue';
import type { ScoreCardsProps, ScoreItem } from '../../types/trendRadar';
import LoadingState from '../common/LoadingState.vue';
import EmptyState from '../common/EmptyState.vue';
import { useI18n } from '../../i18n';

const { t } = useI18n();

const props = withDefaults(defineProps<ScoreCardsProps>(), {
  loading: false,
  empty: false,
});

function scoreColor(score: number): string {
  if (score >= 80) return '#52C41A';
  if (score >= 60) return '#4A90D9';
  if (score >= 40) return '#FAAD14';
  return '#FF4D4F';
}

function scoreLabel(score: number): string {
  if (score >= 80) return t('charts.scoreExcellent');
  if (score >= 60) return t('charts.scoreGood');
  if (score >= 40) return t('charts.scoreFair');
  return t('charts.scoreWeak');
}

const totalScore = computed(() => {
  if (!props.items?.length) return 0;
  return Math.round(props.items.reduce((s, i) => s + i.score, 0) / props.items.length);
});
</script>

<template>
  <div class="dashboard-card">
    <div class="dashboard-card__title">{{ t('charts.aiTrend') }}</div>
    <div class="dashboard-card__body">
      <LoadingState v-if="loading" />
      <EmptyState v-else-if="empty || !items?.length" />
      <div v-else class="score-cards">
        <div class="score-cards__total">
          <div class="score-cards__total-value" :style="{ color: scoreColor(totalScore) }">
            {{ totalScore }}
          </div>
          <div class="score-cards__total-label">{{ t('charts.compositeIndex') }}</div>
          <div v-if="statusText" class="score-cards__total-status">{{ statusText }}</div>
        </div>
        <div class="score-cards__list">
          <div
            v-for="item in items"
            :key="item.label"
            class="score-card"
          >
            <div class="score-card__header">
              <span class="score-card__label">{{ item.label }}</span>
              <span class="score-card__tag" :style="{ color: scoreColor(item.score), borderColor: scoreColor(item.score) }">
                {{ scoreLabel(item.score) }}
              </span>
            </div>
            <div class="score-card__value" :style="{ color: scoreColor(item.score) }">
              {{ item.score }}
            </div>
            <div v-if="item.description" class="score-card__desc">{{ item.description }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.score-cards {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 16px;

  &__total {
    text-align: center;
    padding: 12px 0;
    border-bottom: 1px solid var(--color-border-light);

    &-value {
      font-size: 36px;
      font-weight: 700;
      line-height: 1;
    }
    &-label {
      font-size: 12px;
      color: var(--color-text-secondary);
      margin-top: 4px;
    }
    &-status {
      font-size: 11px;
      color: var(--color-text-secondary);
      margin-top: 6px;
    }
  }

  &__list {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 12px;
    align-content: start;
  }
}

.score-card {
  background: #FAFBFC;
  border-radius: 8px;
  padding: 12px;
  border: 1px solid var(--color-border-light);

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  &__label {
    font-size: 12px;
    color: var(--color-text-regular);
    font-weight: 500;
  }

  &__tag {
    font-size: 10px;
    padding: 1px 6px;
    border: 1px solid;
    border-radius: 10px;
  }

  &__value {
    font-size: 24px;
    font-weight: 700;
    line-height: 1.2;
  }

  &__desc {
    font-size: 11px;
    color: var(--color-text-secondary);
    margin-top: 6px;
    line-height: 1.4;
  }
}
</style>
