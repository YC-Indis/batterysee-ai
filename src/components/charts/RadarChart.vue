<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import * as echarts from 'echarts';
import type { RadarChartProps } from '../../types/trendRadar';
import LoadingState from '../common/LoadingState.vue';
import EmptyState from '../common/EmptyState.vue';

import { useI18n } from '../../i18n';

const { t } = useI18n();

const props = withDefaults(defineProps<RadarChartProps>(), {
  loading: false,
  empty: false,
});

const chartRef = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

function renderChart() {
  if (!chartRef.value || !props.data?.length) return;

  const el = chartRef.value;
  // 确保容器有实际尺寸
  if (el.clientWidth === 0 || el.clientHeight === 0) return;

  if (!chart) {
    chart = echarts.init(el);
  }

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#E5E7EB',
      borderWidth: 1,
      textStyle: { color: '#1F2937', fontSize: 13 },
    },
    radar: {
      indicator: props.data.map((d) => ({
        name: d.dimension,
        max: d.max ?? 100,
      })),
      shape: 'polygon',
      splitNumber: 5,
      center: ['50%', '52%'],
      radius: '65%',
      axisName: {
        color: '#4B5563',
        fontSize: 11,
      },
      splitLine: {
        lineStyle: { color: '#E5E7EB' },
      },
      splitArea: {
        areaStyle: {
          color: ['rgba(74,144,217,0.02)', 'rgba(74,144,217,0.05)'],
        },
      },
      axisLine: {
        lineStyle: { color: '#E5E7EB' },
      },
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: props.data.map((d) => d.value),
            name: '当前数值',
            areaStyle: {
              color: new echarts.graphic.RadialGradient(0.5, 0.5, 0.5, [
                { offset: 0, color: 'rgba(74,144,217,0.15)' },
                { offset: 1, color: 'rgba(74,144,217,0.35)' },
              ]),
            },
            lineStyle: { color: '#4A90D9', width: 2 },
            itemStyle: { color: '#4A90D9' },
            symbolSize: 6,
          },
        ],
      },
    ],
  };

  chart.setOption(option);
}

function handleResize() {
  chart?.resize();
}

onMounted(() => {
  // 用 ResizeObserver 确保容器有尺寸后再初始化
  if (chartRef.value) {
    resizeObserver = new ResizeObserver(() => {
      if (!props.loading && !props.empty) {
        renderChart();
      }
    });
    resizeObserver.observe(chartRef.value);
  }
  // 首次渲染：等 DOM 布局完成
  nextTick(() => {
    if (!props.loading && !props.empty) {
      renderChart();
    }
  });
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
    if (!props.loading && !props.empty) {
      nextTick(() => renderChart());
    } else {
      chart?.clear();
    }
  },
  { deep: true }
);
</script>

<template>
  <div class="dashboard-card">
    <div class="dashboard-card__title">{{ title || t('charts.radarDefault') }}</div>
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
</style>
