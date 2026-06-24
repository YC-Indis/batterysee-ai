<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import * as echarts from 'echarts';
import 'echarts-wordcloud';
import type { WordCloudProps, WordCloudItem } from '../../types/trendRadar';
import LoadingState from '../common/LoadingState.vue';
import EmptyState from '../common/EmptyState.vue';
import { useI18n } from '../../i18n';

const { t } = useI18n();

const props = withDefaults(defineProps<WordCloudProps>(), {
  loading: false,
  empty: false,
});

const chartRef = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

function categoryColor(category?: string): string {
  switch (category) {
    case 'audience': return '#4A90D9';
    case 'content':  return '#52C41A';
    case 'region':   return '#FAAD14';
    default:         return '#6B7280';
  }
}

function renderChart() {
  if (!chartRef.value || !props.data?.length) return;
  const el = chartRef.value;
  if (el.clientWidth === 0 || el.clientHeight === 0) return;

  if (!chart) {
    chart = echarts.init(el);
  }

  const maxSize = 56;
  const minSize = 14;
  const maxWeight = Math.max(...props.data.map((d) => d.weight));

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      show: true,
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#E5E7EB',
      borderWidth: 1,
      textStyle: { color: '#1F2937', fontSize: 13 },
      formatter: (params: any) => {
        const item = props.data.find((d) => d.text === params.name);
        if (!item) return params.name;
        const cat = item.category === 'audience' ? '受众标签' :
                    item.category === 'content'  ? '内容标签' :
                    item.category === 'region'   ? '区域标签' : '其他';
        return `${params.name}<br/>权重: ${item.weight} | ${cat}`;
      },
    },
    series: [
      {
        type: 'wordCloud',
        shape: 'circle',
        left: 'center',
        top: 'center',
        width: '90%',
        height: '90%',
        sizeRange: [minSize, maxSize],
        rotationRange: [-30, 30],
        rotationStep: 15,
        gridSize: 8,
        drawOutOfBound: false,
        textStyle: {
          fontFamily: 'sans-serif',
          fontWeight: 'bold',
        },
        emphasis: {
          textStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0,0,0,0.3)',
          },
        },
        data: props.data.map((d) => ({
          name: d.text,
          value: d.weight,
          textStyle: {
            color: d.color || categoryColor(d.category),
          },
        })),
      },
    ],
  };

  chart.setOption(option);

  // 点击事件
  chart.off('click');
  chart.on('click', (params: any) => {
    const item = props.data.find((d) => d.text === params.name);
    if (item && props.onItemClick) {
      props.onItemClick(item);
    }
  });
}

function handleResize() {
  chart?.resize();
}

onMounted(() => {
  if (chartRef.value) {
    resizeObserver = new ResizeObserver(() => {
      if (!props.loading && !props.empty) renderChart();
    });
    resizeObserver.observe(chartRef.value);
  }
  nextTick(() => { if (!props.loading && !props.empty) renderChart(); });
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  resizeObserver?.disconnect();
  chart?.dispose();
  chart = null;
});

watch(
  () => [props.data, props.loading, props.empty],
  () => {
    if (!props.loading && !props.empty) nextTick(() => renderChart());
    else chart?.clear();
  },
  { deep: true }
);
</script>

<template>
  <div class="dashboard-card">
    <div class="dashboard-card__title">
      {{ t('charts.wordCloud') }}
      <span class="legend">
        <span class="legend__item"><span class="legend__dot legend__dot--audience"></span>{{ t('charts.wordCloudLegendAudience') }}</span>
        <span class="legend__item"><span class="legend__dot legend__dot--content"></span>{{ t('charts.wordCloudLegendContent') }}</span>
        <span class="legend__item"><span class="legend__dot legend__dot--region"></span>{{ t('charts.wordCloudLegendRegion') }}</span>
      </span>
    </div>
    <div class="dashboard-card__body">
      <LoadingState v-if="loading" />
      <EmptyState v-else-if="empty || !data?.length" />
      <div v-else ref="chartRef" class="chart-container" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.chart-container {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.legend {
  margin-left: auto;
  display: flex;
  gap: 16px;
  font-size: 11px;
  font-weight: 400;
  color: var(--color-text-secondary);

  &__item {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;

    &--audience { background: #4A90D9; }
    &--content  { background: #52C41A; }
    &--region   { background: #FAAD14; }
  }
}
</style>
