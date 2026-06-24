<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import * as echarts from 'echarts';
import type { PieChartProps } from '../../types/trendRadar';
import LoadingState from '../common/LoadingState.vue';
import EmptyState from '../common/EmptyState.vue';

import { useI18n } from '../../i18n';

const { t } = useI18n();

const props = withDefaults(defineProps<PieChartProps>(), {
  loading: false,
  empty: false,
});

const chartRef = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

function renderChart() {
  if (!chartRef.value || !props.data?.length) return;
  const el = chartRef.value;
  if (el.clientWidth === 0 || el.clientHeight === 0) return;

  if (!chart) {
    chart = echarts.init(el);
  }

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#E5E7EB',
      borderWidth: 1,
      textStyle: { color: '#1F2937', fontSize: 13 },
    },
    legend: {
      orient: 'horizontal',
      bottom: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 12,
      textStyle: { color: '#4B5563', fontSize: 12 },
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '62%'],
        center: ['50%', '42%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 6,
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: true,
          formatter: '{b}\n{d}%',
          color: '#4B5563',
          fontSize: 11,
          overflow: 'none',
        },
        labelLine: {
          length: 10,
          length2: 15,
        },
        emphasis: {
          label: { show: true, fontSize: 14, fontWeight: 'bold' },
          itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0,0,0,0.2)' },
        },
        data: props.data.map((d) => ({
          name: d.name,
          value: d.value,
          itemStyle: { color: d.color },
        })),
      },
    ],
  };

  chart.setOption(option);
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
    <div class="dashboard-card__title">{{ title || t('charts.pie') }}</div>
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
